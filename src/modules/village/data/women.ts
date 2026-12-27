import { eq, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { clubSetting, member } from "@/core/db/schema";

/** The women of the club, ticked in Admin › Le village: they alone write in the grimoire of the wing of Sekhmet. */
const KEY = "village.women";
const UUID = /^[0-9a-f-]{36}$/i;
const read = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === "string" && UUID.test(id)))] : []);

export async function women(): Promise<string[]> {
  const [row] = await db.select({ value: clubSetting.value }).from(clubSetting).where(eq(clubSetting.key, KEY));
  return read(row?.value);
}
export async function saveWomen(ids: unknown): Promise<void> {
  const wanted = read(ids);
  const there = wanted.length ? await db.select({ id: member.id }).from(member).where(inArray(member.id, wanted)) : [];
  const value = there.map((m) => m.id);
  await db.insert(clubSetting).values({ key: KEY, value }).onConflictDoUpdate({ target: clubSetting.key, set: { value, updatedAt: new Date() } });
}
