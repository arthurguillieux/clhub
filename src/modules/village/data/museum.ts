import { and, asc, eq, sql } from "drizzle-orm";
import sharp from "sharp";
import { today as clubToday } from "@/core/date";
import { db } from "@/core/db/client";
import { member, museumWord, museumWork, user } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { BY_MAX, isDay, placeFor, TITLE_MAX, WORD_MAX, type Work } from "../domain/museum";

const UUID = /^[0-9a-f-]{36}$/i;
const line = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);
export interface Visitor {
  id: string;
  name: string;
  admin: boolean;
}
export interface Label {
  title: string;
  by: string;
  day: string;
  place: string;
}
/** What is written under a frame, once checked; null when it can't be. */
function labelOf(l: Label) {
  const title = line(l.title, TITLE_MAX);
  const today = String(clubToday());
  if (!title || !isDay(l.day) || l.day > today || l.day < "1900-01-01") return null;
  return { title, madeBy: line(l.by, BY_MAX) || null, day: l.day, place: placeFor(l.place, l.day, today) };
}

/** Everything that hangs, without the pictures. */
export async function works(me: Visitor): Promise<Work[]> {
  const rows = await db
    .select({
      id: museumWork.id,
      title: museumWork.title,
      by: museumWork.madeBy,
      hungById: museumWork.hungBy,
      hungBy: user.name,
      day: museumWork.day,
      place: museumWork.place,
      ratio: museumWork.ratio,
      words: sql<number>`(select count(*)::int from ${museumWord} where ${museumWord.workId} = ${museumWork.id})`,
    })
    .from(museumWork)
    .leftJoin(member, eq(member.id, museumWork.hungBy))
    .leftJoin(user, eq(user.id, member.userId))
    .orderBy(asc(museumWork.day));
  return rows.map(({ hungById, hungBy, ...w }) => ({ ...w, hungBy: hungBy ?? "un ancien membre", mine: hungById === me.id, removable: hungById === me.id || me.admin }));
}

/** Turned upright, lighter, without what a phone hides in it (where it was taken). */
export async function hang(me: Visitor, file: Buffer, label: Label): Promise<string | null> {
  const l = labelOf(label);
  if (!l) return null;
  const upright = sharp(file, { limitInputPixels: 60_000_000 }).rotate().flatten({ background: "#ffffff" });
  const [big, small] = await Promise.all([
    upright.clone().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true }),
    upright.clone().resize(400, 400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer(),
  ]);
  const [row] = await db
    .insert(museumWork)
    .values({ ...l, hungBy: me.id, ratio: big.info.width / big.info.height, picture: big.data, thumb: small })
    .returning({ id: museumWork.id });
  return row!.id;
}
export async function relabel(me: Visitor, id: string, label: Label): Promise<boolean> {
  const l = labelOf(label);
  if (!l || !UUID.test(id)) return false;
  return (await db.update(museumWork).set(l).where(and(eq(museumWork.id, id), eq(museumWork.hungBy, me.id))).returning({ id: museumWork.id })).length > 0;
}
export async function takeDown(me: Visitor, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  return (await db.delete(museumWork).where(and(eq(museumWork.id, id), me.admin ? undefined : eq(museumWork.hungBy, me.id))).returning({ id: museumWork.id })).length > 0;
}
export async function picture(id: string, small: boolean): Promise<Buffer | null> {
  if (!UUID.test(id)) return null;
  const [row] = await db.select({ data: small ? museumWork.thumb : museumWork.picture }).from(museumWork).where(eq(museumWork.id, id));
  return row?.data ?? null;
}

export interface WordUnder {
  id: string;
  author: string;
  text: string;
  mine: boolean;
  removable: boolean;
  /** ISO */
  at: string;
}
export async function wordsUnder(me: Visitor, id: string): Promise<WordUnder[]> {
  if (!UUID.test(id)) return [];
  const rows = await db
    .select({ id: museumWord.id, authorId: museumWord.authorId, author: user.name, text: museumWord.text, at: museumWord.createdAt, owner: museumWork.hungBy })
    .from(museumWord)
    .innerJoin(museumWork, eq(museumWork.id, museumWord.workId))
    .innerJoin(member, eq(member.id, museumWord.authorId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(museumWord.workId, id))
    .orderBy(asc(museumWord.createdAt))
    .limit(200);
  return rows.map(({ authorId, owner, at, ...w }) => ({ ...w, mine: authorId === me.id, removable: me.admin || authorId === me.id || owner === me.id, at: at.toISOString() }));
}
/** A word under a frame; who hung it is told. With `wordId`, mine is written again. */
export async function writeWord(me: Visitor, workId: string, text: string, wordId?: string): Promise<boolean> {
  const t = text.trim().slice(0, WORD_MAX);
  if (!t || !UUID.test(workId)) return false;
  if (wordId) {
    if (!UUID.test(wordId)) return false;
    return (await db.update(museumWord).set({ text: t }).where(and(eq(museumWord.id, wordId), eq(museumWord.authorId, me.id))).returning({ id: museumWord.id })).length > 0;
  }
  const [work] = await db.select({ hungBy: museumWork.hungBy, title: museumWork.title }).from(museumWork).where(eq(museumWork.id, workId));
  if (!work) return false;
  await db.insert(museumWord).values({ workId, authorId: me.id, text: t });
  if (work.hungBy && work.hungBy !== me.id)
    await createNotification({ memberId: work.hungBy, kind: "village.museum", payload: { byName: me.name, title: work.title, workId } }).catch((e: unknown) => console.error("village.museum:", e)); // the word is there all the same
  return true;
}
export async function eraseWord(me: Visitor, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const [word] = await db.select({ authorId: museumWord.authorId, owner: museumWork.hungBy }).from(museumWord).innerJoin(museumWork, eq(museumWork.id, museumWord.workId)).where(eq(museumWord.id, id));
  if (!word || !(me.admin || word.authorId === me.id || word.owner === me.id)) return false;
  await db.delete(museumWord).where(eq(museumWord.id, id));
  return true;
}
