import { randomBytes } from "node:crypto";
import { isLinked, tellEach } from "@/core/presence/ears";
import type { Spot } from "../domain/spot";

/**
 * Where everyone's villager really is, told by their own page while they walk. In memory only, nothing is kept. A page
 * says it with the key it was given when it opened its line, so that a step costs no look into the database.
 */
interface Kept extends Spot {
  key: string;
  /** They chose not to be shown: they still see the others move, who never hear of them. */
  hidden?: boolean;
}
interface Holder {
  member: string;
  shown: boolean;
  /** Their page's lines that are open with this key, and when it was last heard of. */
  lines: number;
  at: number;
}
const holder = globalThis as typeof globalThis & { __clhubSpots?: { spots: Map<string, Kept>; keys: Map<string, Holder> } };
const memory = () => (holder.__clhubSpots ??= { spots: new Map(), keys: new Map() });
/** A phone put back in a pocket: they stay where they were for a while, then leave. */
export const LINGERS_MS = 100_000;

/** Those whose page has closed go, unless it came back meanwhile. */
function sweep(now = Date.now()): void {
  const { spots, keys } = memory();
  const gone = (key: string) => {
    const k = keys.get(key);
    return !k || (!k.lines && now - k.at >= LINGERS_MS);
  };
  for (const [id, s] of [...spots]) if (gone(s.key)) put(id, null);
  for (const k of [...keys.keys()]) if (gone(k)) keys.delete(k);
}

export function keyFor(member: string, shown: boolean, now = Date.now()): string {
  sweep(now);
  const { keys } = memory();
  const key = randomBytes(12).toString("hex");
  keys.set(key, { member, shown, lines: 0, at: now });
  return key;
}
export function holderOf(key: string): Holder | null {
  const who = memory().keys.get(key) ?? null;
  if (who) who.at = Date.now();
  return who;
}
/** They have just chosen to be seen, or not. */
export function showSpot(member: string, shown: boolean): void {
  for (const v of memory().keys.values()) if (v.member === member) v.shown = shown;
  const spot = memory().spots.get(member);
  if (!spot) return;
  // Gone for the others, then back where they stand.
  if (!shown) put(member, null);
  put(member, { ...spot, hidden: !shown });
}

const bare = ({ s, x, y, a, up, pose, how, gear, act }: Kept): Spot => ({ s, x, y, a, up, pose, ...(how ? { how } : {}), ...(gear ? { gear } : {}), ...(act ? { act } : {}) });
export function spotsFor(viewer: string): Record<string, Spot> {
  sweep();
  return Object.fromEntries([...memory().spots].filter(([id, s]) => id !== viewer && !s.hidden).map(([id, s]) => [id, bare(s)]));
}
export const isInVillage = (member: string): boolean => isLinked(member) && memory().spots.has(member);

function put(member: string, spot: Kept | null): void {
  const { spots } = memory();
  const was = spots.get(member);
  if (spot) spots.set(member, spot);
  else if (!spots.delete(member)) return;
  const told = { id: member, spot: spot && bare(spot) };
  if (spot ? spot.hidden : was!.hidden) return;
  // A step only matters to those who see it; a door, to all those who are in the village.
  const steps = !was?.hidden && was?.s === spot?.s;
  tellEach("spot", (id) => (id === member || !spots.has(id) || (steps && spots.get(id)!.s !== spot?.s) ? undefined : told), true);
}
/** « here »: noted; « new »: they have just come into this scene; « unknown »: this key opens nothing any more. */
export function moveTo(key: string, spot: Spot | null): "here" | "new" | "unknown" {
  const who = holderOf(key);
  if (!who) return "unknown";
  const was = memory().spots.get(who.member);
  if (!spot) {
    // Another of their pages may be showing them elsewhere.
    if (was?.key === key) put(who.member, null);
    return "here";
  }
  put(who.member, { ...spot, key, hidden: !who.shown });
  return was?.s === spot.s ? "here" : "new";
}
/** That page has a line open; what is returned says that it has closed. */
export function holdsLine(key: string): () => void {
  const who = holderOf(key);
  if (!who) return () => {};
  who.lines++;
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    who.lines--;
    who.at = Date.now();
    setTimeout(() => sweep(), LINGERS_MS + 1000).unref();
  };
}
