import { eq } from "drizzle-orm";
import { tellEach } from "@/core/presence/ears";
import { db } from "@/core/db/client";
import { member } from "@/core/db/schema";
import type { Played } from "../domain/organ";
import { SITES } from "../domain/sites";
import { mayEnter } from "./builder";
import { holderOf, isInVillage } from "./spots";

/**
 * The organ of the library, heard by all those who are in the village as it is played. Nothing is kept but who sits there: one
 * plays at a time. It comes several times a second, so that the database is only asked now and then who may play and hear.
 */
interface Seat {
  member: string;
  at: number;
}
const holder = globalThis as typeof globalThis & { __clhubOrgan?: { seat: Seat | null; let: Map<string, { yes: boolean; at: number }>; ears: { ids: Set<string>; at: number } | null } };
const memory = () => (holder.__clhubOrgan ??= { seat: null, let: new Map(), ears: null });
/** So long without a note, and someone else may play. */
export const SEAT_MS = 6000;
const FRESH_MS = 60_000;

async function mayPlay(id: string, now: number): Promise<boolean> {
  const known = memory().let.get(id);
  if (known && now - known.at < FRESH_MS) return known.yes;
  const yes = await mayEnter("livres", id);
  memory().let.set(id, { yes, at: now });
  return yes;
}
/** Until the library opens, only those who may go in hear it: the others would wonder where it comes from. Null: everyone. */
async function audience(now: number): Promise<Set<string> | null> {
  if (SITES.livres.open) return null;
  const known = memory().ears;
  if (known && now - known.at < FRESH_MS) return known.ids;
  const admins = await db.select({ id: member.id }).from(member).where(eq(member.role, "admin"));
  const ids = new Set(admins.map((a) => a.id));
  memory().ears = { ids, at: now };
  return ids;
}

/** « unknown »: this key opens nothing any more; « no »: they may not go there; « taken »: someone is playing. */
export async function playOrgan(key: string, played: Omit<Played, "by">, now = Date.now()): Promise<"heard" | "taken" | "no" | "unknown"> {
  const who = holderOf(key);
  if (!who) return "unknown";
  if (!(await mayPlay(who.member, now))) return "no";
  const hears = await audience(now);
  const { seat } = memory();
  if (seat && seat.member !== who.member && now - seat.at < SEAT_MS) return "taken";
  memory().seat = { member: who.member, at: now };
  const told: Played = { by: who.shown ? who.member : null, ...played };
  tellEach("orgue", (id) => (id === who.member || (hears && !hears.has(id)) || !isInVillage(id) ? undefined : told), true);
  return "heard";
}
