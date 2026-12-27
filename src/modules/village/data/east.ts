import { eq, inArray } from "drizzle-orm";
import { isViewingAsMember } from "@/core/auth/admin";
import { db } from "@/core/db/client";
import { clubSetting, member } from "@/core/db/schema";

/**
 * Who sees the way to the tower of the east. It is a surprise: whoever opens its page first keeps it (app/(club)/admin/village/tour),
 * and for everybody else, admins included, nothing of it exists until the keeper lets them in, or opens it to the whole club.
 */
const KEY = "village.east";
const UUID = /^[0-9a-f-]{36}$/i;
export interface East {
  keeper: string;
  guests: string[];
  open: boolean;
  /** On the stone by the gate; empty: no stone. */
  plaque: string;
}
function read(v: unknown): East | null {
  const { keeper, guests, open, plaque } = (v ?? {}) as Record<string, unknown>;
  if (typeof keeper !== "string" || !UUID.test(keeper)) return null;
  return {
    keeper,
    guests: Array.isArray(guests) ? [...new Set(guests.filter((g): g is string => typeof g === "string" && UUID.test(g)))] : [],
    open: open === true,
    plaque: typeof plaque === "string" ? plaque.trim().slice(0, 280) : "",
  };
}
export async function east(): Promise<East | null> {
  const [row] = await db.select({ value: clubSetting.value }).from(clubSetting).where(eq(clubSetting.key, KEY));
  return read(row?.value);
}
/** The tower has a keeper from now on, unless it had one already. True when it is this member. */
export async function keepEast(me: string): Promise<boolean> {
  await db
    .insert(clubSetting)
    .values({ key: KEY, value: { keeper: me, guests: [], open: false, plaque: "" } satisfies East })
    .onConflictDoNothing();
  return (await east())?.keeper === me;
}
/** Only its keeper decides. */
export async function saveEast(me: string, wanted: { guests: unknown; open: unknown; plaque: unknown }): Promise<boolean> {
  const now = await east();
  if (now?.keeper !== me) return false;
  const next = read({ ...wanted, keeper: me })!;
  const there = next.guests.length ? await db.select({ id: member.id }).from(member).where(inArray(member.id, next.guests)) : [];
  await db
    .update(clubSetting)
    .set({ value: { ...next, guests: there.map((m) => m.id) }, updatedAt: new Date() })
    .where(eq(clubSetting.key, KEY));
  return true;
}
/** What this member may know of it: null, nothing at all. Seeing the club as a member, its keeper sees what the members see. */
export async function eastFor(me: string): Promise<{ plaque: string } | null> {
  const e = await east();
  if (!e) return null;
  const sees = e.open || e.guests.includes(me) || (e.keeper === me && !(await isViewingAsMember()));
  return sees ? { plaque: e.plaque } : null;
}
