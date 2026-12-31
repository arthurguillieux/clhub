import { GAMES } from "./playground";

/** Where a member's villager really stands: the scene, the cell and its fractions, where they look, how high they sit, and what they do there. */
export interface Spot {
  s: string;
  x: number;
  y: number;
  a: number;
  up: number;
  pose: string | null;
  /** More precisely, for what older pages don't know: they go by `pose`. */
  how?: string | null;
  /** What they have on them that shows: skates, the sword. */
  gear?: Gear;
  /** Their last gesture with it, numbered: the same one again is another. */
  act?: { k: string; n: number };
}
/** Each with what one does with it (engine/skating.js, engine/fencing.js). */
export const GEARS = { patins: ["saut", "toupie", "arabesque", "chute"], epee: ["coup", "garde", "tour", "repos"] };
export type Gear = keyof typeof GEARS;
/** What one does for fun (engine/antics.js), or on their bicycle (engine/bike.js), and what it looks like on a page that doesn't know it. */
export const HOWS: Record<string, string> = { lie: "sit", bath: "sit", curl: "sit", jump: "look", bend: "look", hide: "look", shower: "look", dance: "look", velo: "look", peche: "sit", prise: "sit", orgue: "sit", ...Object.fromEntries(Object.keys(GAMES).map((g) => [g, "look"])) };
/** A house by its home (« :1 »: upstairs), a room of the museum by its name: every page must mean the same one. */
const SCENE = /^(village|agora|bois|sud|est|tour|train|salle:(?:the|bar|atelier|labo)|livres(?::dedale)?|home:[0-9a-f-]{36}(?::1)?|musee:[\w:-]{1,60})$/i;
const POSES = ["sit", "hands", "warm", "read", "look"];
/** One only sits so high; in the library, one climbs, and its labyrinth has no end. */
const HIGHEST = 5,
  AMONG_BOOKS = 500;
const within = (v: unknown, most: number): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= most;

function geared(gear: unknown, act: unknown): Pick<Spot, "gear" | "act"> {
  if (typeof gear !== "string" || !Object.hasOwn(GEARS, gear)) return {};
  const { k, n } = (act ?? {}) as Record<string, unknown>;
  const mine = gear as Gear;
  return { gear: mine, ...(typeof k === "string" && GEARS[mine].includes(k) && Number.isSafeInteger(n) ? { act: { k, n: n as number } } : {}) };
}
/** What a page says of it, or null when it makes no sense. */
export function spotFrom(v: unknown): Spot | null {
  const { s, x, y, a, up, pose, how, gear, act } = (v ?? {}) as Record<string, unknown>;
  if (typeof s !== "string" || !SCENE.test(s) || !within(x, 500) || !within(y, 500) || !within(a, 1000) || !within(up, s.startsWith("livres") ? AMONG_BOOKS : HIGHEST)) return null;
  return { s, x, y, a, up, pose: POSES.includes(pose as string) ? (pose as string) : null, ...(typeof how === "string" && Object.hasOwn(HOWS, how) ? { how } : {}), ...geared(gear, act) };
}
