/**
 * Where a player is in the pelotes, kept on their own device (the Salon has no scores): which one is open, which
 * ones they have untangled (and stay untangled until they choose to redo them), and the game in progress on the others.
 */
export interface Progress {
  cur: number;
  done: number[];
  runs: Record<number, number[]>;
}

export const EMPTY: Progress = { cur: 1, done: [], runs: {} };

const LIMIT = 5000;
const level = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= 100_000 ? x : null);

/** Reads what was stored, whatever its state: a damaged value gives a fresh start, never an error. */
export function parseProgress(raw: string | null, legacy?: { pos: string | null; run: string | null }): Progress {
  if (raw) {
    try {
      const v = JSON.parse(raw) as { cur?: unknown; done?: unknown; runs?: unknown };
      const done = [...new Set((Array.isArray(v.done) ? v.done : []).map(level).filter((x): x is number => x !== null))].sort((a, b) => a - b);
      const runs: Record<number, number[]> = {};
      if (v.runs && typeof v.runs === "object") {
        for (const [k, ids] of Object.entries(v.runs as Record<string, unknown>)) {
          const n = level(Number(k));
          if (n !== null && Array.isArray(ids)) runs[n] = ids.filter((i): i is number => typeof i === "number" && Number.isInteger(i) && i >= 0).slice(0, LIMIT);
        }
      }
      return { cur: level(v.cur) ?? 1, done, runs };
    } catch {
      return EMPTY;
    }
  }
  // The first version kept "level:furthest" and one game in progress: every level before the furthest was done.
  if (legacy?.pos) {
    const [a, b] = legacy.pos.split(":").map((x) => Number.parseInt(x, 10));
    const cur = level(a) ?? 1;
    const furthest = Math.min(level(b) ?? cur, 500);
    const runs: Record<number, number[]> = {};
    if (legacy.run) {
      const [lv, list] = legacy.run.split(":");
      const n = level(Number.parseInt(lv ?? "", 10));
      const ids = (list ?? "").split(",").map((x) => Number.parseInt(x, 10)).filter((x) => Number.isInteger(x) && x >= 0);
      if (n !== null && ids.length > 0) runs[n] = ids.slice(0, LIMIT);
    }
    return { cur, done: Array.from({ length: Math.max(0, furthest - 1) }, (_, i) => i + 1), runs };
  }
  return EMPTY;
}

export const serialize = (p: Progress) => JSON.stringify(p);

export const isDone = (p: Progress, n: number) => p.done.includes(n);

/** The first pelote not untangled yet: the one to go to. */
export function firstUnsolved(p: Progress): number {
  let n = 1;
  while (p.done.includes(n)) n++;
  return n;
}

export const goTo = (p: Progress, n: number): Progress => ({ ...p, cur: Math.max(1, n) });

/** A level is untangled: it stays so, and its game in progress is forgotten. */
export function markDone(p: Progress, n: number): Progress {
  const runs = Object.fromEntries(Object.entries(p.runs).filter(([k]) => Number(k) !== n));
  return { ...p, done: p.done.includes(n) ? p.done : [...p.done, n].sort((a, b) => a - b), runs };
}

/** The player chose to redo it: it is not done any more. */
export const reopen = (p: Progress, n: number): Progress => ({ ...p, done: p.done.filter((x) => x !== n), runs: Object.fromEntries(Object.entries(p.runs).filter(([k]) => Number(k) !== n)) });

/** The game in progress on a level (an empty list means nothing to keep). */
export function withRun(p: Progress, n: number, ids: number[]): Progress {
  if (ids.length === 0) return { ...p, runs: Object.fromEntries(Object.entries(p.runs).filter(([k]) => Number(k) !== n)) };
  return { ...p, runs: { ...p.runs, [n]: ids } };
}
