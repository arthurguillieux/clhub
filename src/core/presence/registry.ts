import { tellEach } from "./ears";
import { placeOf, type Place } from "./places";

/**
 * Who is here right now, in the server's memory only: nothing is written down, no history is kept, and a restart
 * simply starts from an empty club that fills again within a minute. Only the place is kept, never the page's address.
 */
export const BEAT_MS = 15_000;
/** A few missed beats and a member is gone (a closed tab, a phone back in a pocket). */
export const GONE_MS = 100_000;

export interface Here {
  id: string;
  name: string;
  image: string | null;
  place: Place;
}

interface Entry extends Here {
  seen: number;
}

// On globalThis so every route bundle (and dev hot reloads) share one registry.
const holder = globalThis as typeof globalThis & { __clhubPresence?: Map<string, Entry> };
const here = () => (holder.__clhubPresence ??= new Map());

export function beat(member: { id: string; name: string; image: string | null }, path: string, now = Date.now()): void {
  const was = here().get(member.id);
  const place = placeOf(path);
  here().set(member.id, { ...member, place, seen: now });
  // The others are told at once of who comes, and of who goes somewhere else.
  if (!was || now - was.seen > GONE_MS || was.place.href !== place.href || was.place.label !== place.label) tellOthers(member.id);
}
const tellOthers = (about: string) => tellEach("here", (id) => (id === about ? undefined : othersThan(id)));

export function leave(memberId: string): void {
  if (here().delete(memberId)) tellOthers(memberId);
}

export const isHere = (memberId: string, now = Date.now()): boolean => now - (here().get(memberId)?.seen ?? -Infinity) <= GONE_MS;

/** The others, by name. */
export function othersThan(memberId: string, now = Date.now()): Here[] {
  const map = here();
  for (const [id, e] of map) if (now - e.seen > GONE_MS) map.delete(id);
  return [...map.values()]
    .filter((e) => e.id !== memberId)
    .map(({ id, name, image, place }) => ({ id, name, image, place }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}
