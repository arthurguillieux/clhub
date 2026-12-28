import { and, asc, count, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { today } from "@/core/date";
import { db } from "@/core/db/client";
import { member, user, villageCrop, villageGoat, villageWaterday } from "@/core/db/schema";
import { BEDS, daysLeft, growthOf, isKind, ripeness, SOUP, soupOf, stageOf, type KindKey } from "../domain/garden";
import { cleanName, OURS, readGoat, type GoatLook } from "../domain/goats";
import type { Commons } from "../types";

/** What everybody looks after together: the goats of the meadow, and the vegetable garden with its pot. */

const GONE = "un ancien membre";
const isId = (v: string) => /^[0-9a-f-]{36}$/i.test(v);
const parisDay = (at: Date) => at.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

export async function commonsFor(me: string): Promise<Commons> {
  const now = today();
  const [names, goats, growing, [picked], last] = await Promise.all([
    db.select({ id: member.id, name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)),
    db.select().from(villageGoat).orderBy(asc(villageGoat.createdAt)),
    db.select().from(villageCrop).where(isNull(villageCrop.pickedAt)),
    db.select({ n: count() }).from(villageCrop).where(isNotNull(villageCrop.pickedAt)),
    db.select().from(villageCrop).where(isNotNull(villageCrop.pickedAt)).orderBy(desc(villageCrop.pickedAt)).limit(SOUP * 2),
  ]);
  const nameOf = (id: string | null) => names.find((p) => p.id === id)?.name ?? GONE;
  const ids = [...growing, ...last].map((c) => c.id);
  const poured = ids.length ? await db.select().from(villageWaterday).where(inArray(villageWaterday.cropId, ids)) : [];
  const on = (id: string) => poured.filter((w) => w.cropId === id);
  return {
    goats: [...OURS, ...goats.map((g) => ({ id: g.id, name: g.name, look: readGoat(g.look), by: g.sponsorId, fresh: parisDay(g.createdAt) === now }))],
    beds: growing.flatMap((c) => {
      if (!isKind(c.kind) || !BEDS[c.bed]) return [];
      const days = on(c.id),
        growth = growthOf(c.sownOn, days.length, now),
        ripe = ripeness(c.kind, growth);
      return [{ bed: c.bed, kind: c.kind, ripe, stage: stageOf(ripe), left: daysLeft(c.kind, growth), dry: ripe < 1 && !days.some((d) => d.day === now), by: nameOf(c.sownBy), mine: c.sownBy === me }];
    }),
    soup: soupOf(
      picked?.n ?? 0,
      last.reverse().flatMap((c) => (isKind(c.kind) ? [{ kind: c.kind, day: parisDay(c.pickedAt!), by: [...new Set([c.sownBy, c.pickedBy, ...on(c.id).map((w) => w.memberId)].filter((id) => id !== null).map(nameOf))] }] : [])),
      now,
    ),
  };
}

// ───────── The goats ─────────

/** A goat for this member, or theirs as they now want it; `id`: one whose friend has left the club. False: they have one already, or someone was quicker. */
export async function keepGoat(me: string, wanted: string, look: GoatLook, id: string | null = null): Promise<boolean> {
  const name = cleanName(wanted);
  if (!name) return false;
  const set = { name, look: readGoat(look) };
  const mine = await db.update(villageGoat).set(set).where(eq(villageGoat.sponsorId, me)).returning({ id: villageGoat.id });
  if (mine.length) return !id;
  if (id) return isId(id) && (await db.update(villageGoat).set({ ...set, sponsorId: me }).where(and(eq(villageGoat.id, id), isNull(villageGoat.sponsorId))).returning({ id: villageGoat.id })).length > 0;
  return (await db.insert(villageGoat).values({ ...set, sponsorId: me }).onConflictDoNothing().returning({ id: villageGoat.id })).length > 0;
}
/** Back to its mountain. */
export const freeGoat = async (me: string) => void (await db.delete(villageGoat).where(eq(villageGoat.sponsorId, me)));

// ───────── The garden ─────────

const inBed = (bed: number) => and(eq(villageCrop.bed, bed), isNull(villageCrop.pickedAt));
/** False when someone has just sown there. */
export async function sow(me: string, bed: number, kind: KindKey): Promise<boolean> {
  if (!BEDS[bed] || !isKind(kind)) return false;
  return (await db.insert(villageCrop).values({ bed, kind, sownBy: me, sownOn: today() }).onConflictDoNothing().returning({ id: villageCrop.id })).length > 0;
}
/** Once a day is enough, whoever does it. */
export async function waterBed(me: string, bed: number): Promise<boolean> {
  const [crop] = await db.select({ id: villageCrop.id }).from(villageCrop).where(inBed(bed));
  if (!crop) return false;
  await db.insert(villageWaterday).values({ cropId: crop.id, day: today(), memberId: me }).onConflictDoNothing();
  return true;
}
/** Into the pot. False: not ripe yet, or picked already. */
export async function pickBed(me: string, bed: number): Promise<boolean> {
  const [crop] = await db.select().from(villageCrop).where(inBed(bed));
  if (!crop || !isKind(crop.kind)) return false;
  const watered = await db.$count(villageWaterday, eq(villageWaterday.cropId, crop.id));
  if (ripeness(crop.kind, growthOf(crop.sownOn, watered, today())) < 1) return false;
  return (await db.update(villageCrop).set({ pickedAt: sql`clock_timestamp()`, pickedBy: me }).where(and(eq(villageCrop.id, crop.id), isNull(villageCrop.pickedAt))).returning({ id: villageCrop.id })).length > 0;
}
/** Whoever sowed may change their mind, as long as it isn't ripe or not. */
export const unsow = async (me: string, bed: number) => (await db.delete(villageCrop).where(and(inBed(bed), eq(villageCrop.sownBy, me))).returning({ id: villageCrop.id })).length > 0;
