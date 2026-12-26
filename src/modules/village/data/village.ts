import { asc, desc, eq, sql } from "drizzle-orm";
import { today } from "@/core/date";
import { db } from "@/core/db/client";
import { achievement, child, childParent, householdMember, member, memberAchievement, user, villageChild, villageMember } from "@/core/db/schema";
import { GAMES } from "@/modules/arcade/domain/games";
import { isBaby } from "@/modules/children/domain";
import { podium, roofOfChild, roofs, type Roof } from "../domain/homes";
import { defaultHouse, settle, welcome, type House } from "../domain/house";
import { defaultChildLook, defaultLook, readLook, type Look } from "../domain/look";
import { gateOf, lots } from "../domain/lots";
import { gameIcon } from "../engine/icons";
import type { Trophy, VillageData, VillageKid } from "../types";

/** A trophy board has six places. */
const ON_THE_BOARD = 6;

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
    for (const p of podium(played, g.better === "low")) give(p.memberId, { icon: gameIcon(g.id), label: `${["1er", "2e", "3e"][p.rank - 1]} à ${g.name}`, rank: p.rank });
  }
  for (const t of Object.values(out)) t.sort((a, b) => a.rank! - b.rank!);
  for (const b of badges) give(b.memberId, { icon: b.icon, label: b.name });
  for (const id in out) out[id] = out[id]!.slice(0, ON_THE_BOARD);
  return out;
}

const built = new Map<string, House>();
/** Furnishing a house takes the NAS a while, and the same people get the same house: each is only made once. Not to be changed by who reads it. */
function houseOf(roof: Roof, turn: number, gate: [number, number], children: { id: string; baby: boolean; girl: boolean }[]): House {
  const key = JSON.stringify([roof, turn, gate, children.map((c) => [c.id, c.baby, c.girl])]);
  let house = built.get(key);
  if (!house) {
    house = defaultHouse(roof.id, children.length > 0, turn);
    settle(house, gate);
    welcome(house, roof.members, children);
    if (built.size > 300) built.clear();
    built.set(key, house);
  }
  return house;
}

/** The whole village, as this member sees it. */
export async function loadVillage(me: string): Promise<VillageData> {
  const [people, kids, parents, boards] = await Promise.all([
    db
      .select({ id: member.id, name: user.name, number: member.memberNumber, look: villageMember.look, ownHouse: villageMember.ownHouse, householdId: householdMember.householdId })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .leftJoin(villageMember, eq(villageMember.memberId, member.id))
      .leftJoin(householdMember, eq(householdMember.memberId, member.id))
      .orderBy(asc(member.memberNumber)),
    db.select({ id: child.id, name: child.name, kind: child.kind, bornOn: child.bornOn, look: villageChild.look }).from(child).leftJoin(villageChild, eq(villageChild.childId, child.id)).orderBy(asc(child.createdAt)),
    db.select({ childId: childParent.childId, memberId: childParent.memberId }).from(childParent).orderBy(asc(childParent.createdAt)),
    trophies(),
  ]);
  const all = roofs(people.map((p) => ({ id: p.id, householdId: p.householdId, ownHouse: !!p.ownHouse })));
  const now = today();
  const kidsAt = new Map<string, (VillageKid & { girl: boolean })[]>();
  for (const k of kids) {
    const theirs = parents.filter((p) => p.childId === k.id).map((p) => p.memberId);
    const roof = roofOfChild(all, theirs);
    if (!roof) continue;
    const name = k.name || (k.kind === "fille" ? "La fille" : k.kind === "fils" ? "Le fils" : "L'enfant");
    const look = k.look ? readLook(k.look) : defaultChildLook(k.id);
    kidsAt.set(roof.id, [...(kidsAt.get(roof.id) ?? []), { id: k.id, name, named: !!k.name, baby: isBaby(k.bornOn, now), look, mine: theirs.includes(me), girl: k.kind === "fille" }]);
  }
  const plots = lots(all.length);
  const homes = all.map((r, i) => {
    const children = kidsAt.get(r.id) ?? [];
    const house = houseOf(r, people.find((p) => p.id === r.members[0])!.number ?? 0, gateOf(plots[i]!), children);
    return { id: r.id, members: r.members, house, kids: children.map(({ id, name, named, baby, look, mine }) => ({ id, name, named, baby, look, mine })) };
  });
  const mine = people.find((p) => p.id === me);
  return {
    me,
    people: people.map((p) => ({ id: p.id, name: p.name, look: p.look ? readLook(p.look) : defaultLook(p.id), made: !!p.look })),
    homes,
    trophies: boards,
    household: mine?.householdId ? people.filter((p) => p.householdId === mine.householdId && p.id !== me).map((p) => p.name) : [],
    ownHouse: !!mine?.ownHouse,
  };
}

const put = (memberId: string, set: Partial<typeof villageMember.$inferInsert>) =>
  db.insert(villageMember).values({ memberId, ...set }).onConflictDoUpdate({ target: villageMember.memberId, set: { ...set, updatedAt: new Date() } });

export const saveLook = (memberId: string, look: Look) => put(memberId, { look });
export const markDiscovered = (memberId: string) => put(memberId, { discoveredAt: new Date() });
export const saveOwnHouse = (memberId: string, ownHouse: boolean) => put(memberId, { ownHouse });
export const saveChildLook = (childId: string, look: Look) =>
  db.insert(villageChild).values({ childId, look }).onConflictDoUpdate({ target: villageChild.childId, set: { look, updatedAt: new Date() } });
