import { tellEach } from "@/core/presence/ears";
import { BOARDING_MS, PLACES, type RouteKey, type Train, tripMs } from "../domain/train";

/**
 * The little train, the same for the whole club: whoever gets on first starts its countdown, and every page is told, so
 * that others can join in at once. In memory only: a ride lasts a minute and a half, and leaves nothing behind.
 */
interface Kept {
  route: RouteKey;
  /** When it leaves. */
  at: number;
  seed: number;
  seats: Map<string, { seat: number; hidden: boolean }>;
  by: string | null;
  loud: boolean;
}
const holder = globalThis as typeof globalThis & { __clhubTrain?: { ride: Kept | null; loudAt: number } };
const memory = () => (holder.__clhubTrain ??= { ride: null, loudAt: -Infinity });
/** Announced everywhere in the club at most that often; in the village, always. */
export const LOUD_EVERY_MS = 10 * 60_000;

function current(now: number): Kept | null {
  const m = memory();
  if (m.ride && now >= m.ride.at + tripMs(m.ride.route)) m.ride = null;
  return m.ride;
}
/** What `viewer` is told of it: those who chose not to be shown are kept from the others. */
export function trainFor(viewer: string, now = Date.now()): Train | null {
  const ride = current(now);
  if (!ride) return null;
  const { route, at, seed, seats, by, loud } = ride;
  const seen = [...seats].filter(([id, s]) => id === viewer || !s.hidden).map(([id, s]) => [id, s.seat] as const);
  return { route, left: at - now, seed, seats: Object.fromEntries(seen), taken: seats.size, by, loud };
}
const tellAll = (now: number) => tellEach("train", (id) => trainFor(id, now), true);

export type Boarded = "aboard" | "full" | "away";
export function getOn(who: { id: string; name: string; shown: boolean }, route: RouteKey = "frissons", now = Date.now()): Boarded {
  const m = memory();
  let ride = current(now);
  if (ride?.seats.has(who.id)) return "aboard";
  if (ride && now >= ride.at) return "away";
  if (ride && ride.seats.size >= PLACES) return "full";
  if (!ride) {
    const loud = now - m.loudAt >= LOUD_EVERY_MS;
    if (loud) m.loudAt = now;
    ride = m.ride = { route, at: now + BOARDING_MS, seed: Math.floor(Math.random() * 1e6), seats: new Map(), by: who.shown ? who.name : null, loud };
  }
  const taken = new Set([...ride.seats.values()].map((s) => s.seat));
  const seat = Array.from({ length: PLACES }, (_, i) => i).find((i) => !taken.has(i))!;
  ride.seats.set(who.id, { seat, hidden: !who.shown });
  tellAll(now);
  return "aboard";
}
/** Off the train, whenever one likes. Nobody left before it leaves: it stays at the platform. */
export function getOff(member: string, now = Date.now()): void {
  const ride = current(now);
  if (!ride?.seats.delete(member)) return;
  if (!ride.seats.size && now < ride.at) memory().ride = null;
  tellAll(now);
}
