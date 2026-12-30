import { and, asc, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { today } from "@/core/date";
import { decorOn } from "@/core/decor/decors";
import { decorMode } from "@/core/decor/server";
import { db } from "@/core/db/client";
import { achievement, child, childParent, householdMember, member, memberAchievement, user, villageChild, villageHome, villageMember } from "@/core/db/schema";
import { GAMES } from "@/modules/arcade/domain/games";
import { goesAlone, isBaby } from "@/modules/children/domain";
import type { Festivity } from "../domain/catalog";
import { readBedtime, type Bedtime } from "../domain/bedtime";
import { chestPiecesIn, opensToo, pendingChests, WELCOME, withoutUngiven } from "../domain/chests";
import { plots, podium, roofOfChild, roofs, type Roof } from "../domain/homes";
import { defaultHouse, isBare, kitOf, piecesOf, settle, welcome, type House } from "../domain/house";
import { defaultChildLook, defaultLook, readLook, type Look } from "../domain/look";
import { thirsty } from "../domain/plants";
import { besideOf, isSide, keptByWoods, openSides, type Side } from "../domain/grove";
import { freeLots, gateOf, lotOf } from "../domain/lots";
import { isWon, prizeOf } from "../domain/prizes";
import { readHouse, readSoundHouse } from "../domain/read";
import { bringSeason, festivityOf, putAwaySeason } from "../domain/seasonal";
import { gameIcon } from "../engine/icons";
import type { Trophy, VillageData, VillageKid } from "../types";
import { givenTo, markOpened, openedBy, sentChests } from "./chests";
import { founders } from "./founders";
import { gnomesOf } from "./gnomes";
import { countUnread, papers } from "./notes";
import { layParks, parksOf, type Parks } from "./park";
import { homeOf, progressOf } from "./prizes";
import { fillTanks, wateredIn } from "./plants";
import { albumOf, birthdaysOn, snowmanOf } from "./souvenirs";

/** The shelf shows the first twelve; the panel lists them all. */
const MOST = 30;

async function trophies(): Promise<Record<string, Trophy[]>> {
  const [scores, badges] = await Promise.all([
    db.execute(sql`
      select distinct on (game, member_id) game, member_id as "memberId", score, created_at as at from arcade_score
      order by game, member_id, case when game = any(array[${sql.join(GAMES.filter((g) => g.better === "low").map((g) => sql`${g.id}`), sql`, `)}]) then score else -score end, created_at`),
    db
      .select({ memberId: memberAchievement.memberId, icon: achievement.icon, name: achievement.name })
      .from(memberAchievement)
      .innerJoin(achievement, eq(achievement.key, memberAchievement.achievementKey))
      .orderBy(desc(memberAchievement.unlockedAt)),
  ]);
  const out: Record<string, Trophy[]> = {};
  const give = (id: string, t: Trophy) => (out[id] ??= []).push(t);
  for (const g of GAMES) {
    const played = scores.rows.filter((r) => r.game === g.id).map((r) => ({ memberId: r.memberId as string, best: Number(r.score), at: new Date(r.at as string).getTime() }));
    for (const p of podium(played, g.better === "low")) give(p.memberId, { game: g.id, icon: gameIcon(g.id), label: `${["1er", "2e", "3e"][p.rank - 1]} à ${g.name.replace(/ ([!?])/g, "\u00a0$1")}`, rank: p.rank });
  }
  for (const t of Object.values(out)) t.sort((a, b) => a.rank! - b.rank!);
  for (const b of badges) give(b.memberId, { icon: b.icon, label: b.name });
  for (const id in out) out[id] = out[id]!.slice(0, MOST);
  return out;
}

const built = new Map<string, House>();
/** Furnishing a house takes the NAS a while, and the same people get the same house: each is only made once. Not to be changed by who reads it. */
function houseOf(roof: Roof, turn: number, gate: [number, number], children: { id: string; baby: boolean; girl: boolean }[], feast: Festivity | null, saved?: Saved): House {
  const key = JSON.stringify([roof, turn, gate, children.map((c) => [c.id, c.baby, c.girl]), saved ? [saved.id, saved.rev, saved.updatedAt] : null, feast]);
  let house = built.get(key);
  if (!house) {
    // Read afresh: what follows changes it.
    const own = readHouse(structuredClone(saved?.house));
    house = own ?? defaultHouse(roof.id, children.length > 0, turn);
    putAwaySeason(house, feast);
    settle(house, gate);
    welcome(house, roof.members, children);
    if (own) bringSeason(house, feast, gate);
    if (built.size > 300) built.clear();
    built.set(key, house);
  }
  return house;
}

interface Saved {
  id: string;
  plot: number | null;
  wood: Side | null;
  house: unknown;
  rev: number;
  /** A home that comes back after having gone counts from 0 again: its number alone wouldn't tell the two apart. */
  updatedAt: Date;
}
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
interface Living extends Roof {
  /** Someone who lives there has made it appear. */
  up: boolean;
}
const standing = (people: { id: string; householdId: string | null; ownHouse: boolean | null; raisedAt: Date | null }[]): Living[] =>
  roofs(people.map((p) => ({ id: p.id, householdId: p.householdId, ownHouse: !!p.ownHouse }))).map((r) => ({ ...r, up: people.some((p) => p.raisedAt && r.members.includes(p.id)) }));
/** Who lives where, once it's our turn to give plots: someone may have come or left since. */
async function whoLivesWhere(tx: Tx): Promise<Living[]> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('village_home'))`);
  return standing(
    await tx
      .select({ id: member.id, ownHouse: villageMember.ownHouse, raisedAt: villageMember.raisedAt, householdId: householdMember.householdId })
      .from(member)
      .leftJoin(villageMember, eq(villageMember.memberId, member.id))
      .leftJoin(householdMember, eq(householdMember.memberId, member.id))
      .orderBy(asc(member.memberNumber))
      .for("key share", { of: member }),
  );
}
type Wooded = { plot: number | null; wood: Side | null }[];
const wooded = (rows: Wooded) => rows.flatMap((r) => (r.plot !== null && isSide(r.wood) ? [{ lot: lotOf(r.plot), wood: r.wood }] : []));
const woodLots = (rows: Wooded) => wooded(rows).map((r) => besideOf(r.lot, r.wood));
/** The plots the woods keep, by their number. */
const woodsIn = (rows: Wooded) => keptByWoods(wooded(rows));
/** On these plots from now on. Whoever left one of them finds another if they come back. */
async function give(tx: Tx, homes: Living[], at: Map<string, number>) {
  await tx.update(villageHome).set({ plot: null, wood: null }).where(inArray(villageHome.plot, [...at.values()]));
  for (const [id, plot] of at)
    await tx
      .insert(villageHome)
      .values({ id, plot, ...ownerOf(id, homes.find((r) => r.id === id)!.members) })
      .onConflictDoUpdate({ target: villageHome.id, set: { plot, wood: null } });
}
/** A home goes with those whose id it has. */
const ownerOf = (id: string, members: string[]) => (members.includes(id) ? { memberId: id } : { householdId: id });

/** Every house that stands, on its plot, and the park on its own. A plot is chosen when the house appears (`raiseHouse`); who takes a house of their own later is given one here. */
async function settled(all: Living[]): Promise<{ saved: Map<string, Saved>; parks: Parks }> {
  const read = () => db.select({ id: villageHome.id, plot: villageHome.plot, wood: villageHome.wood, house: villageHome.house, rev: villageHome.rev, updatedAt: villageHome.updatedAt }).from(villageHome);
  const up = (list: Living[]) => list.filter((r) => r.up).map((r) => r.id);
  const known = (rows: Saved[]) => new Map(rows.flatMap((r) => (r.plot === null ? [] : [[r.id, r.plot] as const])));
  let [rows, parks] = await Promise.all([read(), parksOf()]);
  if (parks === null || plots(up(all), known(rows), [...Object.values(parks), ...woodsIn(rows)]).changed.size) {
    let laid = parks;
    await db.transaction(async (tx) => {
      const homes = await whoLivesWhere(tx);
      const now = await tx.select({ id: villageHome.id, plot: villageHome.plot, wood: villageHome.wood }).from(villageHome);
      const given = new Map(now.flatMap((r) => (r.plot === null ? [] : [[r.id, r.plot] as const])));
      const both = await layParks(tx, [...up(homes).flatMap((id) => given.get(id) ?? []), ...woodsIn(now)]);
      laid = both;
      const { changed } = plots(up(homes), given, [...Object.values(both), ...woodsIn(now)]);
      if (changed.size) await give(tx, homes, changed);
    });
    [rows, parks] = [await read(), laid];
  }
  return { saved: new Map(rows.map((r) => [r.id, r])), parks: parks! };
}

/** The whole village, as this member sees it; whether they lead the works depends on who asks (data/builder.ts). */
export async function loadVillage(me: string): Promise<Omit<VillageData, "builder" | "woman" | "east" | "commons" | "news">> {
  const now = today();
  const [people, kids, parents, boards, sent, opened, board, unread, souvenirs, snowman, birthdays, watered, wing] = await Promise.all([
    db
      .select({ id: member.id, name: user.name, number: member.memberNumber, look: villageMember.look, raisedAt: villageMember.raisedAt, ownHouse: villageMember.ownHouse, householdId: householdMember.householdId })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .leftJoin(villageMember, eq(villageMember.memberId, member.id))
      .leftJoin(householdMember, eq(householdMember.memberId, member.id))
      .orderBy(asc(member.memberNumber)),
    db.select({ id: child.id, name: child.name, kind: child.kind, bornOn: child.bornOn, look: villageChild.look, bedtime: villageChild.bedtime }).from(child).leftJoin(villageChild, eq(villageChild.childId, child.id)).orderBy(asc(child.createdAt)),
    db.select({ childId: childParent.childId, memberId: childParent.memberId }).from(childParent).orderBy(asc(childParent.createdAt)),
    trophies(),
    sentChests(),
    openedBy(),
    papers(),
    countUnread(me),
    albumOf(me),
    snowmanOf(now),
    birthdaysOn(now),
    wateredIn(),
    founders(),
  ]);
  const all = standing(people);
  const kidsAt = new Map<string, (VillageKid & { girl: boolean })[]>();
  for (const k of kids) {
    const theirs = parents.filter((p) => p.childId === k.id).map((p) => p.memberId);
    const roof = roofOfChild(all, theirs);
    if (!roof) continue;
    const name = k.name || (k.kind === "fille" ? "La fille" : k.kind === "fils" ? "Le fils" : "L'enfant");
    const look = k.look ? readLook(k.look) : defaultChildLook(k.id);
    kidsAt.set(roof.id, [...(kidsAt.get(roof.id) ?? []), { id: k.id, name, named: !!k.name, baby: isBaby(k.bornOn, now), alone: goesAlone(k.bornOn, now), look, bed: readBedtime(k.bedtime), mine: theirs.includes(me), girl: k.kind === "fille" }]);
  }
  const feast = festivityOf(decorOn(await decorMode(), now));
  const { saved, parks } = await settled(all);
  const homes = all.flatMap((r) => {
    const children = kidsAt.get(r.id) ?? [];
    const own = saved.get(r.id);
    const plot = r.up ? own?.plot ?? null : null;
    // They left the club while the village was being read: no plot, so no house, rather than one on top of the first.
    if (r.up && plot === null) return [];
    // Two people move in together: they start from the house one of them had made.
    const from = own?.house ? own : r.members.map((id) => saved.get(id)).find((s) => s?.house);
    const house = houseOf(r, people.find((p) => p.id === r.members[0])!.number ?? 0, gateOf(lotOf(plot)), children, feast, from);
    return { id: r.id, members: r.members, up: r.up, plot, wood: plot !== null && isSide(own?.wood) ? own.wood : null, house, rev: own?.rev ?? 0, kids: children.map(({ id, name, named, baby, alone, look, bed, mine }) => ({ id, name, named, baby, alone, look, bed, mine })) };
  });
  const mine = people.find((p) => p.id === me);
  const at = homes.find((h) => h.members.includes(me));
  const mates = at?.members ?? [me];
  return {
    me,
    ...parks,
    people: people.map((p) => ({ id: p.id, name: p.name, look: p.look ? readLook(p.look) : defaultLook(p.id), made: !!p.look, came: !!p.raisedAt })),
    homes,
    trophies: boards,
    household: mine?.householdId ? people.filter((p) => p.householdId === mine.householdId && p.id !== me).map((p) => p.name) : [],
    ownHouse: !!mine?.ownHouse,
    festivity: feast,
    // They wait at the door: there has to be one.
    chests: !at?.up ? [] : pendingChests(opened.get(me) ?? [], sent.filter((c) => !c.withdrawn), feast).map(({ id, title, text, pieces }) => ({ id, title, text, pieces })),
    granted: givenTo(mates, opened, sent),
    gnomes: await gnomesOf(me, mates),
    ...board,
    unread,
    souvenirs,
    snowman,
    birthdays,
    founders: wing.filter((f) => people.some((p) => p.id === f.id)),
    thirsty: Object.fromEntries(homes.flatMap((h) => { const some = thirsty(h.house, watered[h.id] ?? {}, now); return some.length ? [[h.id, some]] : []; })),
  };
}

const put = (memberId: string, set: Partial<typeof villageMember.$inferInsert>) =>
  db.insert(villageMember).values({ memberId, ...set }).onConflictDoUpdate({ target: villageMember.memberId, set: { ...set, updatedAt: new Date() } });

export const saveLook = (memberId: string, look: Look) => put(memberId, { look });
export const markDiscovered = (memberId: string) => put(memberId, { discoveredAt: new Date() });
/**
 * Their house appears on the plot they have chosen, or the first free one; once it stands, asking again changes nothing,
 * unless they `move`: it settles on that plot, with all it holds, and leaves the other. « taken »: someone else has just settled there, or it can't be chosen.
 */
export async function raiseHouse(memberId: string, wish?: number, move = false): Promise<"up" | "taken"> {
  return db.transaction(async (tx) => {
    const homes = await whoLivesWhere(tx);
    const mine = homes.find((r) => r.members.includes(memberId));
    if (mine && (!mine.up || (move && wish !== undefined))) {
      const theirs = homes.filter((r) => r.up).map((r) => r.id);
      const rows = theirs.length ? await tx.select({ id: villageHome.id, plot: villageHome.plot, wood: villageHome.wood }).from(villageHome).where(inArray(villageHome.id, theirs)) : [];
      // Moving away, one leaves one's wood too.
      const lived = [...rows.flatMap((r) => (r.plot === null ? [] : [r.plot])), ...woodsIn(rows.filter((r) => r.id !== mine.id))];
      const free = freeLots([...lived, ...Object.values(await layParks(tx, lived))]);
      const plot = wish ?? free[0]!;
      if (!free.includes(plot)) return "taken";
      await give(tx, homes, new Map([[mine.id, plot]]));
    }
    await tx
      .insert(villageMember)
      .values({ memberId, raisedAt: new Date() })
      .onConflictDoUpdate({ target: villageMember.memberId, set: { raisedAt: sql`coalesce(${villageMember.raisedAt}, now())` } });
    return "up";
  });
}
/** The plot on that side of their house becomes their wood, nobody else will settle there; null: they give it back. « taken »: something stands there. */
export async function keepWood(memberId: string, side: Side | null): Promise<"done" | "taken" | "no"> {
  return db.transaction(async (tx) => {
    const homes = await whoLivesWhere(tx);
    const mine = homes.find((r) => r.up && r.members.includes(memberId));
    const up = homes.filter((r) => r.up).map((r) => r.id);
    const rows = up.length ? await tx.select({ id: villageHome.id, plot: villageHome.plot, wood: villageHome.wood }).from(villageHome).where(inArray(villageHome.id, up)) : [];
    const own = rows.find((r) => r.id === mine?.id);
    if (!own || own.plot === null) return "no";
    if (side) {
      const lived = rows.flatMap((r) => (r.plot === null ? [] : [r.plot]));
      const taken = [...lived, ...Object.values(await layParks(tx, lived))].map(lotOf).concat(woodLots(rows.filter((r) => r.id !== own.id)));
      if (!openSides(lotOf(own.plot), taken).includes(side)) return "taken";
    }
    await tx.update(villageHome).set({ wood: side }).where(eq(villageHome.id, own.id));
    return "done";
  });
}
export const saveOwnHouse = (memberId: string, ownHouse: boolean) => put(memberId, { ownHouse });
const prizesIn = (h: House | null) => (h ? [...[...piecesOf(h), ...h.store].map((o) => prizeOf("in", o.k)), ...[...h.yard, ...h.ystore].map((o) => prizeOf("out", o.k))].filter((p) => !!p) : []);

/**
 * Saves the house of the home this member lives in. « stale »: someone else there changed it meanwhile; « refused »:
 * it isn't theirs, or breaks the rules. Otherwise its new number.
 */
export async function saveHouse(memberId: string, homeId: string, raw: unknown, rev: number): Promise<number | "stale" | "refused"> {
  const mine = await homeOf(memberId);
  if (homeId !== mine?.id) return "refused";
  // Made before it stands anywhere (`loadPlan`): it is kept, and will settle on the plot they choose.
  await db.insert(villageHome).values({ id: homeId, ...ownerOf(homeId, mine.members) }).onConflictDoNothing();
  const [home] = await db.select({ plot: villageHome.plot, house: villageHome.house }).from(villageHome).where(eq(villageHome.id, homeId));
  if (!home) return "refused";
  const [up] = await db.select({ id: villageMember.memberId }).from(villageMember).where(and(inArray(villageMember.memberId, mine.members), isNotNull(villageMember.raisedAt))).limit(1);
  const house = readSoundHouse(raw, gateOf(lotOf(up ? home.plot : null)));
  if (!house) return "refused";
  // A prize that wasn't there yet must have been won.
  const before = prizesIn(readHouse(home.house));
  const more = prizesIn(house).filter((p) => !before.includes(p));
  if (more.length) {
    const won = await progressOf(mine.members);
    if (more.some((p) => !isWon(p, won))) return "refused";
  }
  // So must what comes from a chest have been given.
  const had = chestPiecesIn(readHouse(home.house));
  const added = chestPiecesIn(house).filter((k) => !had.includes(k));
  if (added.length) {
    const given = givenTo(mine.members, await openedBy(), await sentChests());
    if (added.some((k) => !given.includes(k))) return "refused";
  }
  const [done] = await db
    .update(villageHome)
    .set({ house, rev: rev + 1, updatedAt: new Date() })
    .where(and(eq(villageHome.id, homeId), eq(villageHome.rev, rev)))
    .returning({ rev: villageHome.rev });
  if (done) await fillTanks(homeId, readHouse(home.house), house);
  return done?.rev ?? "stale";
}

/**
 * A whole house from a file (Admin › Le village), instead of this member's. A trophy board says « 1 » or « 2 » for the first
 * or second of those who live there: a file knows nobody. False when it isn't a house, or doesn't fit the plot.
 */
export async function loadPlan(memberId: string, raw: unknown): Promise<boolean> {
  const plan = readHouse(raw);
  if (!plan) return false;
  const { homes, granted } = await loadVillage(memberId);
  const home = homes.find((h) => h.members.includes(memberId));
  if (!home) return false;
  const theirs = (list: House["items"]) =>
    list.flatMap((o) => {
      if (o.k !== "tableau") return [o];
      const w = home.members[Number(o.w) - 1];
      return w ? [{ ...o, w }] : [];
    });
  plan.items = theirs(plan.items);
  if (plan.top) plan.top = { ...plan.top, items: theirs(plan.top.items) };
  const gate = gateOf(lotOf(home.plot));
  if (!settle(plan, gate)) return false;
  return typeof (await saveHouse(memberId, home.id, withoutUngiven(plan, granted), home.rev)) === "number";
}

/** The house of a home as a file that `loadPlan` takes back. */
export async function planOf(memberId: string): Promise<House | null> {
  const home = (await loadVillage(memberId)).homes.find((h) => h.members.includes(memberId));
  if (!home) return null;
  const numbered = (list: House["items"]) => list.map((o) => (o.k === "tableau" && o.w ? { ...o, w: String(home.members.indexOf(o.w) + 1) } : o));
  const { items, store, top } = home.house;
  return { ...home.house, items: numbered(items), store: numbered(store), ...(top ? { top: { ...top, items: numbered(top.items) } } : {}) };
}

/**
 * Opens a chest that waits for this member. With the welcome one, a house nobody has furnished gets what it takes to:
 * put away, for them to place, or to have placed all at once. False when no such chest waits.
 */
export async function openChest(memberId: string, id: string): Promise<boolean> {
  for (let tries = 0; tries < 3; tries++) {
    const { chests, homes, festivity } = await loadVillage(memberId);
    if (!chests.some((c) => c.id === id)) return false;
    const home = homes.find((h) => h.members.includes(memberId));
    if (id === WELCOME && home && isBare(home.house)) {
      const [eldest] = await db.select({ number: member.memberNumber }).from(member).where(eq(member.id, home.members[0]!));
      const kit = kitOf(home.house, gateOf(lotOf(home.plot)), home.kids.length > 0, eldest?.number ?? 0);
      const house = { ...home.house, store: [...home.house.store, ...kit.items], ystore: [...home.house.ystore, ...kit.yard] };
      // Someone else at home was changing it: once more, from what it has become.
      if ((await saveHouse(memberId, home.id, house, home.rev)) === "stale") continue;
    }
    await markOpened(memberId, opensToo(id, festivity));
    return true;
  }
  return false;
}

export const saveBedtime = (childId: string, bedtime: Bedtime | null) =>
  db.insert(villageChild).values({ childId, bedtime }).onConflictDoUpdate({ target: villageChild.childId, set: { bedtime, updatedAt: new Date() } });
export const saveChildLook = (childId: string, look: Look) =>
  db.insert(villageChild).values({ childId, look }).onConflictDoUpdate({ target: villageChild.childId, set: { look, updatedAt: new Date() } });
