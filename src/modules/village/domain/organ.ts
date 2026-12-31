import type { Spot } from "./spot";

/**
 * The organ of the library (engine/pipes.js), played note by note and heard in the whole village as it is played: what goes from
 * the page of whoever plays to the others'.
 */
/** Of the notes of a keyboard (60: the middle C): the lowest and the highest of its pipes. */
export const LOWEST = 24;
export const HIGHEST = 100;
/** How many stops it has: which are drawn is said in bits. */
export const STOPS = 5;
/** So many at a time at most: ten fingers and two feet, struck and let go, several times. */
export const MOST = 80;
/** When, in ms since they sat down; which note; struck (1) or let go (0). */
export type Note = [at: number, note: number, on: 0 | 1];
export interface Played {
  /** Who sits there; null when they chose not to be shown. */
  by: string | null;
  stops: number;
  notes: Note[];
}

const whole = (v: unknown, from: number, to: number): v is number => Number.isInteger(v) && (v as number) >= from && (v as number) <= to;
const isNote = (v: unknown): v is Note => Array.isArray(v) && v.length === 3 && whole(v[0], 0, 86_400_000) && whole(v[1], LOWEST, HIGHEST) && whole(v[2], 0, 1);
/** What a page says it plays, or null when it makes no sense. */
export function playedFrom(v: unknown): Omit<Played, "by"> | null {
  const { stops, notes } = (v ?? {}) as Record<string, unknown>;
  if (!whole(stops, 0, 2 ** STOPS - 1) || !Array.isArray(notes) || !notes.length || notes.length > MOST || !notes.every(isNote)) return null;
  return { stops, notes };
}
/** Is that where one plays it? */
export const organTaken = (spot: Spot | null | undefined): boolean => spot?.s === "livres" && spot.how === "orgue";

/** How it sounds from there: straight from the pipes, from the vault, and how high it still carries (engine/organ.js › listen). */
export type Heard = [dry: number, wet: number, high: number];
/** So far from the Agora, in cells, one hardly hears it any more. */
const FAR = 60;
const FROM: Record<string, Heard> = {
  livres: [0.62, 0.5, 9000],
  "livres:dedale": [0.08, 0.42, 1700],
  agora: [0.14, 0.4, 2400],
  bois: [0.004, 0.13, 620],
  sud: [0.004, 0.1, 560],
  est: [0.004, 0.13, 620],
};
/** `door`: the way into the Agora, which the library is behind. Null: from there, one doesn't hear it. */
export function heardFrom(spot: Pick<Spot, "s" | "x" | "y"> | null, door: readonly [number, number]): Heard | null {
  if (!spot) return null;
  const { s, x, y } = spot;
  if (FROM[s]) return FROM[s];
  if (s === "village") {
    const near = 1 - Math.min(1, Math.hypot(x - door[0], y - door[1]) / FAR);
    return [0.004 + 0.05 * near * near, 0.12 + 0.24 * near, 600 + 1000 * near];
  }
  if (s.startsWith("musee:")) return [0.03, 0.26, 1200];
  if (s.startsWith("home:")) return [0.002, 0.07, 480];
  if (s.startsWith("salle:")) return [0.006, 0.12, 640];
  return null;
}
