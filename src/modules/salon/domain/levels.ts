/**
 * Where a player is in a game made of numbered levels, kept on their own device (the Salon has no scores):
 * the level they are on, and the furthest one they have opened.
 */
export interface Levels {
  cur: number;
  best: number;
}

export const FIRST: Levels = { cur: 1, best: 1 };
const MAX = 100_000;
const level = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= MAX ? x : null);

/** Reads what was stored, whatever its state: a damaged value gives a fresh start, never an error. */
export function parseLevels(raw: string | null): Levels {
  if (!raw) return FIRST;
  try {
    const v = JSON.parse(raw) as { cur?: unknown; best?: unknown };
    const best = level(v.best) ?? 1;
    const cur = Math.min(level(v.cur) ?? 1, best);
    return { cur, best };
  } catch {
    return FIRST;
  }
}

export const serializeLevels = (l: Levels) => JSON.stringify(l);

/** Opens a level the player may go to (any level up to the furthest). */
export const goLevel = (l: Levels, n: number): Levels => (level(n) !== null && n <= l.best ? { ...l, cur: n } : l);

/** A level has been finished: the next one opens. */
export const finishLevel = (l: Levels, n: number): Levels => ({ ...l, best: Math.min(MAX, Math.max(l.best, n + 1)) });
