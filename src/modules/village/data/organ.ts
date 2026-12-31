import { tellEach } from "@/core/presence/ears";
import type { Played } from "../domain/organ";
import { holderOf, isInVillage } from "./spots";

/**
 * The organ of the library, heard by all those who are in the village as it is played. Nothing is kept but who sits there: one
 * plays at a time.
 */
interface Seat {
  member: string;
  at: number;
}
const holder = globalThis as typeof globalThis & { __clhubOrgan?: { seat: Seat | null } };
const memory = () => (holder.__clhubOrgan ??= { seat: null });
/** So long without a note, and someone else may play. */
export const SEAT_MS = 6000;

/** « unknown »: this key opens nothing any more; « taken »: someone is playing. */
export function playOrgan(key: string, played: Omit<Played, "by">, now = Date.now()): "heard" | "taken" | "unknown" {
  const who = holderOf(key);
  if (!who) return "unknown";
  const { seat } = memory();
  if (seat && seat.member !== who.member && now - seat.at < SEAT_MS) return "taken";
  memory().seat = { member: who.member, at: now };
  const told: Played = { by: who.shown ? who.member : null, ...played };
  tellEach("orgue", (id) => (id === who.member || !isInVillage(id) ? undefined : told), true);
  return "heard";
}
