import { eq, inArray } from "drizzle-orm";
import { today } from "@/core/date";
import { db } from "@/core/db/client";
import { changelogEntry, clubSetting, member } from "@/core/db/schema";
import { MOTTO_MAX, readFounders, type Founder } from "../domain/founders";

const KEY = "village.founders";
const OPENING = "Au musée du village, on entre maintenant par l'aile des fondateurs : leurs portraits de famille, peints comme dans les vieux manoirs. Va les saluer !";

/** Whose portraits hang in the founders' wing, in order. */
export async function founders(): Promise<Founder[]> {
  const [row] = await db.select({ value: clubSetting.value }).from(clubSetting).where(eq(clubSetting.key, KEY));
  return readFounders(row?.value);
}
const keep = (value: Founder[]) => db.insert(clubSetting).values({ key: KEY, value }).onConflictDoUpdate({ target: clubSetting.key, set: { value, updatedAt: new Date() } });

/** Chosen by an admin (Admin › Le village), with their place and their totem; those who stay keep their motto. The first time, the club hears of it. */
export async function hangFounders(chosen: { id: string; seat: number; totem: number | null }[]): Promise<void> {
  const wanted = readFounders(chosen.map((f) => ({ ...f, motto: null })));
  const there = wanted.length ? await db.select({ id: member.id }).from(member).where(inArray(member.id, wanted.map((f) => f.id))) : [];
  const before = await founders();
  const now = wanted.filter((f) => there.some((m) => m.id === f.id)).map((f) => ({ ...f, motto: before.find((b) => b.id === f.id)?.motto ?? null }));
  await keep(now);
  if (!now.length) return;
  const [told] = await db.select({ id: changelogEntry.id }).from(changelogEntry).where(eq(changelogEntry.summary, OPENING));
  if (!told) await db.insert(changelogEntry).values({ entryDate: String(today()), summary: OPENING });
}
/** Under my own portrait; empty: none. False when I have no portrait there. */
export async function writeMotto(me: string, text: string): Promise<boolean> {
  const all = await founders();
  const mine = all.find((f) => f.id === me);
  if (!mine) return false;
  mine.motto = text.replace(/\s+/g, " ").trim().slice(0, MOTTO_MAX) || null;
  await keep(all);
  return true;
}
