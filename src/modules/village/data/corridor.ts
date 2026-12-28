import { randomUUID } from "node:crypto";
import { and, asc, count, eq, inArray, isNotNull } from "drizzle-orm";
import sharp from "sharp";
import { today } from "@/core/date";
import { db } from "@/core/db/client";
import { clubSetting, marchIdea, marchPicture, member, user, womanPortrait } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { SEKHMET } from "../domain/look";
import { dueOn, FIRST_NAME_MAX, IDEAS_EACH, isLifted, MOMENT_MAX, NAME_MAX, TEXT_MAX, VEILED, WORDS_MAX, YEAR, type Moment, type Picture } from "../domain/pictures";
import { hearsOfIt } from "./access";
import { founders } from "./founders";
import type { Visitor } from "./museum";
import { women } from "./women";

/** The corridor of the wing of Sekhmet: the women of our lives in its last frame, and the two pictures of the next 8th of March. */
const UUID = /^[0-9a-f-]{36}$/i;
const line = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");
const src = (id: string) => `/api/village/aile/${id}`;

export interface Portrait {
  id: string;
  name: string;
  words: string;
  by: string;
  mine: boolean;
  removable: boolean;
}
export interface Idea extends Moment {
  id: string;
  by: string;
  mine: boolean;
}
export interface Corridor {
  portraits: Portrait[];
  /** Place by place, those whose veil has lifted. */
  unveiled: (Picture | null)[];
  /** I am a woman of the club: I may hang a portrait and suggest. */
  woman: boolean;
  /** Who chooses the pictures of the year; nobody as long as Sekhmet has no founder. */
  chooser: string | null;
  iChoose: boolean;
  /** All of them for whoever chooses; for the others, their own. */
  ideas: Idea[];
  /** For whoever chooses, what is under each veil. */
  under: ((Moment & { src: string | null }) | null)[];
}

/** The founder whose totem is Sekhmet: this wing is hers. */
const chooserId = async () => (await founders()).find((f) => f.totem === SEKHMET)?.id ?? null;
const nameOf = async (id: string | null) => (id ? ((await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, id)))[0]?.name ?? null) : null);

export async function corridorFor(me: Visitor, day = String(today())): Promise<Corridor> {
  const [all, hers] = await Promise.all([women(), chooserId()]);
  const iChoose = me.id === hers,
    lifted = isLifted(day);
  const [chooser, portraits, ideas, pictures] = await Promise.all([
    nameOf(hers),
    db.select({ id: womanPortrait.id, name: womanPortrait.name, words: womanPortrait.words, by: user.name, byId: womanPortrait.hungBy }).from(womanPortrait).innerJoin(member, eq(member.id, womanPortrait.hungBy)).innerJoin(user, eq(user.id, member.userId)).orderBy(asc(womanPortrait.createdAt)),
    db.select({ id: marchIdea.id, name: marchIdea.name, when: marchIdea.moment, text: marchIdea.text, by: user.name, byId: marchIdea.byMember }).from(marchIdea).innerJoin(member, eq(member.id, marchIdea.byMember)).innerJoin(user, eq(user.id, member.userId)).where(and(eq(marchIdea.year, YEAR), iChoose ? undefined : eq(marchIdea.byMember, me.id))).orderBy(asc(marchIdea.createdAt)),
    iChoose || lifted ? db.select({ place: marchPicture.place, name: marchPicture.name, when: marchPicture.moment, text: marchPicture.text, pictureId: marchPicture.pictureId }).from(marchPicture).where(eq(marchPicture.year, YEAR)) : [],
  ]);
  const at = VEILED.map((v, i) => {
    const p = pictures.find((q) => q.place === i + 1);
    return p ? { id: v.id, name: p.name, when: p.when, text: p.text, src: p.pictureId ? src(p.pictureId) : null } : null;
  });
  return {
    portraits: portraits.map(({ byId, ...p }) => ({ ...p, mine: byId === me.id, removable: byId === me.id || iChoose || me.admin })),
    unveiled: at.map((p) => (lifted && p?.src ? { ...p, src: p.src } : null)),
    woman: all.includes(me.id),
    chooser,
    iChoose,
    ideas: ideas.map(({ byId, ...i }) => ({ ...i, mine: byId === me.id })),
    under: iChoose ? at.map((p) => p && { name: p.name, when: p.when, text: p.text, src: p.src }) : [null, null],
  };
}

/** Turned upright, without what a phone hides in it, cut to its frame around what one looks at. */
const cut = (file: Buffer, w: number, h: number) => sharp(file, { limitInputPixels: 60_000_000 }).rotate().flatten({ background: "#ffffff" }).resize(w, h, { fit: "cover", position: sharp.strategy.attention }).webp({ quality: 82 }).toBuffer();

/** The portrait I hang, or mine written again; another photo takes the place of the first. */
export async function hangWoman(me: Visitor, name: unknown, words: unknown, file: Buffer | null): Promise<"ok" | "name" | "photo" | "no"> {
  if (!(await women()).includes(me.id)) return "no";
  const said = { name: line(name, FIRST_NAME_MAX), words: line(words, WORDS_MAX) };
  if (!said.name) return "name";
  if (!file) return (await db.update(womanPortrait).set(said).where(eq(womanPortrait.hungBy, me.id)).returning({ id: womanPortrait.id })).length ? "ok" : "photo";
  const [picture, thumb] = await Promise.all([cut(file, 960, 1280), cut(file, 240, 320)]);
  const set = { ...said, picture, thumb, id: randomUUID() };
  await db.insert(womanPortrait).values({ ...set, hungBy: me.id }).onConflictDoUpdate({ target: womanPortrait.hungBy, set });
  return "ok";
}
export async function takeDownWoman(me: Visitor, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const any = me.admin || me.id === (await chooserId());
  return (await db.delete(womanPortrait).where(and(eq(womanPortrait.id, id), any ? undefined : eq(womanPortrait.hungBy, me.id))).returning({ id: womanPortrait.id })).length > 0;
}

/** A portrait; or a picture of the year: before its day, for whoever chooses alone. */
export async function corridorPicture(me: Visitor, id: string, small: boolean, day = String(today())): Promise<Buffer | null> {
  if (!UUID.test(id)) return null;
  const [woman] = await db.select({ data: small ? womanPortrait.thumb : womanPortrait.picture }).from(womanPortrait).where(eq(womanPortrait.id, id));
  if (woman) return woman.data;
  if (!isLifted(day) && me.id !== (await chooserId())) return null;
  const [p] = await db.select({ data: marchPicture.picture }).from(marchPicture).where(eq(marchPicture.pictureId, id));
  return p?.data ?? null;
}

const readMoment = (m: Partial<Moment> | null | undefined) => {
  const v = { name: line(m?.name, NAME_MAX), moment: line(m?.when, MOMENT_MAX), text: line(m?.text, TEXT_MAX) };
  return v.name ? v : null;
};
/** What I would like to see there; with `id`, mine is written again. */
export async function suggest(me: Visitor, m: Partial<Moment>, id?: string, day = String(today())): Promise<"ok" | "full" | "no"> {
  const v = readMoment(m);
  if (!v || isLifted(day) || !(await women()).includes(me.id)) return "no";
  const mine = and(eq(marchIdea.byMember, me.id), eq(marchIdea.year, YEAR));
  if (id !== undefined) return UUID.test(id) && (await db.update(marchIdea).set(v).where(and(eq(marchIdea.id, id), mine)).returning({ id: marchIdea.id })).length ? "ok" : "no";
  if ((await db.select({ n: count() }).from(marchIdea).where(mine))[0]!.n >= IDEAS_EACH) return "full";
  await db.insert(marchIdea).values({ ...v, year: YEAR, byMember: me.id });
  return "ok";
}
export async function unsuggest(me: Visitor, id: string): Promise<boolean> {
  return UUID.test(id) && (await db.delete(marchIdea).where(and(eq(marchIdea.id, id), eq(marchIdea.byMember, me.id))).returning({ id: marchIdea.id })).length > 0;
}

const isPlace = (p: number) => p === 1 || p === 2;
const here = (place: number) => and(eq(marchPicture.year, YEAR), eq(marchPicture.place, place));
/** Under that veil: a moment, a copy of what was suggested, so that nobody learns it was chosen. Its picture stays when only the words change. */
export async function putUnder(me: Visitor, place: number, m: Partial<Moment>, keepPicture: boolean): Promise<boolean> {
  const v = readMoment(m);
  if (!v || !isPlace(place) || me.id !== (await chooserId())) return false;
  await db
    .insert(marchPicture)
    .values({ ...v, year: YEAR, place })
    .onConflictDoUpdate({ target: [marchPicture.year, marchPicture.place], set: keepPicture ? v : { ...v, picture: null, pictureId: null } });
  return true;
}
export async function takeFromUnder(me: Visitor, place: number): Promise<boolean> {
  if (!isPlace(place) || me.id !== (await chooserId())) return false;
  return (await db.delete(marchPicture).where(here(place)).returning({ place: marchPicture.place })).length > 0;
}
export async function paintUnder(me: Visitor, place: number, file: Buffer): Promise<boolean> {
  if (!isPlace(place) || me.id !== (await chooserId())) return false;
  const picture = await cut(file, 1280, 960);
  return (await db.update(marchPicture).set({ picture, pictureId: randomUUID() }).where(here(place)).returning({ place: marchPicture.place })).length > 0;
}

/** On 20 February the women of the club are asked; on 1 March whoever chooses is reminded, if a veil has nothing to show. Once each. How many were told. */
export async function tellOfMarch(now = new Date()): Promise<number | null> {
  const [day, hour] = [now.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }), Number(now.toLocaleTimeString("en-GB", { timeZone: "Europe/Paris", hour: "2-digit" }).slice(0, 2))];
  const due = dueOn(day, hour);
  if (!due) return null;
  let to = due === "ask" ? await women() : [await chooserId()].filter((id) => id !== null);
  if (due === "choose" && (await db.select({ n: count() }).from(marchPicture).where(and(eq(marchPicture.year, YEAR), isNotNull(marchPicture.pictureId))))[0]!.n >= VEILED.length) to = [];
  if (!to.length) return null;
  // Whoever writes this line sends them: neither a restart nor a second server does it again.
  const [mine] = await db.insert(clubSetting).values({ key: `village_march_${due}_${YEAR}`, value: now.toISOString() }).onConflictDoNothing().returning();
  if (!mine) return null;
  const them = await db.select({ id: member.id, role: member.role }).from(member).where(inArray(member.id, to));
  const hears = await Promise.all(them.map(hearsOfIt));
  const told = await Promise.allSettled(them.filter((_, i) => hears[i]).map((m) => createNotification({ memberId: m.id, kind: due === "ask" ? "village.moment" : "village.choose" })));
  return told.filter((r) => r.status === "fulfilled").length;
}
/** Looks at the date every ten minutes, and does nothing else all the rest of the year. */
export function watchForMarch(): void {
  setInterval(() => {
    tellOfMarch().catch((error) => console.error("[village] 8 mars", error));
  }, 600_000).unref();
}
