/**
 * Les flacons: a liquid-sorting puzzle. Each tube holds up to four layers; pouring moves the run of same-coloured
 * layers on top of a tube onto another tube whose top is the same colour (or which is empty). The levels are made from
 * their number alone, with two empty tubes, and each one is checked solvable by a search.
 */
export const CAP = 4;

/** A tube is its layers from the bottom to the top, each a colour number. */
export type Tubes = number[][];

export interface Spec {
  colors: number;
  /** How many tubes on each shelf. */
  rows: number[];
}

/** More colours and more tubes (on more shelves) as the levels go up, up to the fifth: the next ones only change the shuffle. */
const SPECS: Spec[] = [
  { colors: 4, rows: [6] },
  { colors: 6, rows: [4, 4] },
  { colors: 8, rows: [5, 5] },
  { colors: 10, rows: [4, 4, 4] },
  { colors: 12, rows: [5, 5, 4] },
];
export const specOf = (level: number): Spec => SPECS[Math.min(Math.max(level, 1), SPECS.length) - 1]!;

const top = (t: number[]) => t[t.length - 1]!;

/** How many layers of the top colour sit together at the top of a tube. */
function runOf(t: number[]): number {
  let n = 0;
  while (n < t.length && t[t.length - 1 - n] === top(t)) n++;
  return n;
}

/** Whether pouring `from` onto `to` is allowed. */
export function canPour(t: Tubes, from: number, to: number): boolean {
  const s = t[from]!;
  const d = t[to]!;
  return from !== to && s.length > 0 && d.length < CAP && (d.length === 0 || top(d) === top(s));
}

/** The tubes after pouring `from` onto `to` (as much of the top run as fits), or null if it is not allowed. */
export function pour(t: Tubes, from: number, to: number): Tubes | null {
  if (!canPour(t, from, to)) return null;
  const next = t.map((x) => x.slice());
  const s = next[from]!;
  const d = next[to]!;
  const c = top(s);
  while (s.length > 0 && top(s) === c && d.length < CAP) d.push(s.pop()!);
  return next;
}

/** Solved: every tube is empty or full of one colour. */
export const isSolved = (t: Tubes) => t.every((x) => x.length === 0 || (x.length === CAP && x.every((c) => c === x[0])));

const canon = (t: Tubes) => t.map((x) => x.join(",")).sort().join("|");

export type Move = [from: number, to: number];

/**
 * A way out of here, pour by pour (depth first, the sensible pours first); null when there is none: everything has been
 * tried. Undefined when the budget ran out before one knew.
 */
export function solve(start: Tubes, budget = 150_000): Move[] | null | undefined {
  interface Step {
    t: Tubes;
    before: Step | null;
    move: Move;
  }
  const seen = new Set([canon(start)]);
  const stack: Step[] = [{ t: start, before: null, move: [0, 0] }];
  while (stack.length > 0) {
    const here = stack.pop()!;
    const { t } = here;
    if (isSolved(t)) {
      const way: Move[] = [];
      for (let s = here; s.before; s = s.before) way.push(s.move);
      return way.reverse();
    }
    const moves: { from: number; to: number; score: number }[] = [];
    for (let from = 0; from < t.length; from++) {
      const s = t[from]!;
      if (s.length === 0 || (s.length === CAP && runOf(s) === CAP)) continue;
      for (let to = 0; to < t.length; to++) {
        if (!canPour(t, from, to)) continue;
        const d = t[to]!;
        // Pouring a tube that is all one colour into an empty tube only moves it about.
        if (d.length === 0 && runOf(s) === s.length) continue;
        moves.push({ from, to, score: (d.length > 0 ? 10 : 0) + Math.min(runOf(s), CAP - d.length) + (runOf(s) === s.length ? 5 : 0) });
      }
    }
    moves.sort((a, b) => a.score - b.score); // the best last, so the stack pops it first
    for (const m of moves) {
      const n = pour(t, m.from, m.to)!;
      const k = canon(n);
      if (seen.has(k)) continue;
      if (seen.size >= budget) return undefined;
      seen.add(k);
      stack.push({ t: n, before: here, move: [m.from, m.to] });
    }
  }
  return null;
}
export const solvable = (start: Tubes): boolean => !!solve(start);

/** How many pours to take back before the level can be finished again: `past`, from its first state to the one before `now`. 0 when nothing is lost. */
export function poursToTakeBack(past: Tubes[], now: Tubes): number {
  if (solve(now) !== null) return 0;
  // Once lost, everything after is lost too: halved each time.
  let [good, lost] = [0, past.length];
  while (lost - good > 1) {
    const mid = (good + lost) >> 1;
    if (solve(past[mid]!) === null) lost = mid;
    else good = mid;
  }
  return past.length - good;
}

/** How many nudges a level gives, however often it is started over. */
export const NUDGES = 3;
type Spent = Record<string, number>;
function spent(raw: string | null): Spent {
  try {
    const all: unknown = JSON.parse(raw ?? "{}");
    return all && typeof all === "object" && !Array.isArray(all) ? (all as Spent) : {};
  } catch {
    return {};
  }
}
/** From what the device kept: how many were spent on that level. */
export function nudgesUsed(raw: string | null, level: number): number {
  const n = spent(raw)[level];
  return typeof n === "number" && n > 0 ? Math.min(NUDGES, Math.trunc(n)) : 0;
}
/** What the device keeps from now on. */
export function withNudges(raw: string | null, level: number, used: number): string {
  const all = spent(raw);
  if (used > 0) all[level] = used;
  else delete all[level];
  return JSON.stringify(all);
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const cache = new Map<number, Tubes>();

/** The tubes of a level: always the same for a given number, always solvable, and never already sorted. */
export function makeFlacons(level: number): Tubes {
  const hit = cache.get(level);
  if (hit) return hit.map((x) => x.slice());
  const { colors } = specOf(level);
  for (let attempt = 0; ; attempt++) {
    const r = rng(level * 7919 + attempt * 104_729 + 3);
    const pool: number[] = [];
    for (let c = 0; c < colors; c++) for (let k = 0; k < CAP; k++) pool.push(c);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [pool[i], pool[j]] = [pool[j]!, pool[i]!];
    }
    const t: Tubes = [];
    for (let c = 0; c < colors; c++) t.push(pool.slice(c * CAP, (c + 1) * CAP));
    t.push([], []);
    if (!isSolved(t) && solvable(t)) {
      cache.set(level, t);
      return t.map((x) => x.slice());
    }
  }
}
