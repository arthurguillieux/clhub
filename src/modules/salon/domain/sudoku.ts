/**
 * Sudoku: a 9×9 grid, each row, column and 3×3 box holding 1 to 9 once. Pure rules: a grid is made from a seed (always the same
 * for the same seed), with exactly one solution. Three levels, about thirty numbered grids each, picked (see sudokuGrids.ts) for
 * the technique they ask: only « the one digit this cell can take », then also « the one cell left for this digit », then more.
 */
import { GRIDS_PER_LEVEL, SUDOKU_GRIDS } from "./sudokuGrids";

export const LEVELS = ["Facile", "Moyen", "Difficile"] as const;
/** The number of clues a grid of each level is stripped down to, at most (the harder levels keep fewer). */
const TARGETS = [33, 26, 22];

const ROW = (i: number) => Math.floor(i / 9);
const COL = (i: number) => i % 9;
const BOX = (i: number) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);

export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const out: number[] = [];
  for (let j = 0; j < 81; j++) if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) out.push(j);
  return out;
});
const UNITS: number[][] = [
  ...Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, c) => Array.from({ length: 9 }, (_, r) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, b) => Array.from({ length: 81 }, (_, i) => i).filter((i) => BOX(i) === b)),
];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffled = <T,>(a: T[], rand: () => number): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [b[i], b[j]] = [b[j]!, b[i]!];
  }
  return b;
};

const bits = (m: number) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};

/** Backtracking with the most constrained cell first: counts the solutions (up to `limit`) and keeps the first. */
function solve(grid: number[], limit: number, rand?: () => number): { count: number; solution: number[] | null } {
  const g = [...grid];
  const used = Array<number>(27).fill(0); // rows 0-8, columns 9-17, boxes 18-26
  for (let i = 0; i < 81; i++) {
    const d = g[i]!;
    if (d) {
      const bit = 1 << d;
      if (used[ROW(i)]! & bit || used[9 + COL(i)]! & bit || used[18 + BOX(i)]! & bit) return { count: 0, solution: null };
      used[ROW(i)]! |= bit;
      used[9 + COL(i)]! |= bit;
      used[18 + BOX(i)]! |= bit;
    }
  }
  let count = 0;
  let first: number[] | null = null;
  const go = (): void => {
    let best = -1;
    let bestMask = 0;
    let bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const mask = ~(used[ROW(i)]! | used[9 + COL(i)]! | used[18 + BOX(i)]!) & 0x3fe;
      const n = bits(mask);
      if (n < bestN) {
        best = i;
        bestMask = mask;
        bestN = n;
        if (n <= 1) break;
      }
    }
    if (best < 0) {
      count++;
      if (!first) first = [...g];
      return;
    }
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => bestMask & (1 << d));
    for (const d of rand ? shuffled(digits, rand) : digits) {
      const bit = 1 << d;
      g[best] = d;
      used[ROW(best)]! |= bit;
      used[9 + COL(best)]! |= bit;
      used[18 + BOX(best)]! |= bit;
      go();
      used[ROW(best)]! &= ~bit;
      used[9 + COL(best)]! &= ~bit;
      used[18 + BOX(best)]! &= ~bit;
      g[best] = 0;
      if (count >= limit) return;
    }
  };
  go();
  return { count, solution: first };
}

/** How many solutions a grid has, counted up to `limit` (2 is enough to know whether there is exactly one). */
export const countSolutions = (grid: number[], limit = 2): number => solve(grid, limit).count;

/** What a grid asks of the player, from the gentlest technique to the hardest. */
export interface Grade {
  /** naked: every step is a cell with a single possible digit; singles: also needs a digit with a single possible cell; hard: needs more. */
  kind: "naked" | "singles" | "hard";
  /** Digits placed by « the one cell left for this digit » (singles only). */
  hidden: number;
  /** Cells still empty once every single is played (hard only). */
  left: number;
  /** One number to put grids of a level in order: the bigger, the harder. */
  score: number;
}

const candidates = (g: number[], i: number) => {
  let m = 0x3fe;
  for (const p of PEERS[i]!) if (g[p]) m &= ~(1 << g[p]!);
  return m;
};

/** Plays the singles on a copy of the grid. `hiddenToo` adds the digit-with-one-cell move. */
function playSingles(grid: number[], hiddenToo: boolean): { grid: number[]; hidden: number } {
  const g = [...grid];
  let hidden = 0;
  for (let progress = true; progress; ) {
    progress = false;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = candidates(g, i);
      if (bits(m) === 1) {
        g[i] = 31 - Math.clz32(m);
        progress = true;
      }
    }
    if (progress || !hiddenToo) continue;
    for (const unit of UNITS) {
      for (let d = 1; d <= 9; d++) {
        if (unit.some((i) => g[i] === d)) continue;
        const where = unit.filter((i) => !g[i] && candidates(g, i) & (1 << d));
        if (where.length === 1) {
          g[where[0]!] = d;
          hidden++;
          progress = true;
        }
      }
    }
  }
  return { grid: g, hidden };
}

export function gradeGrid(grid: number[]): Grade {
  const empties = grid.filter((d) => !d).length;
  const naked = playSingles(grid, false);
  if (naked.grid.every(Boolean)) return { kind: "naked", hidden: 0, left: 0, score: empties };
  const all = playSingles(grid, true);
  if (all.grid.every(Boolean)) return { kind: "singles", hidden: all.hidden, left: 0, score: all.hidden * 10 + empties };
  const left = all.grid.filter((d) => !d).length;
  return { kind: "hard", hidden: all.hidden, left, score: left * 10 + empties };
}

/** True when the grid falls with only the two single moves. */
export const solvesBySingles = (grid: number[]): boolean => playSingles(grid, true).grid.every(Boolean);

/** A grid for a level (0 easy, 1 medium, 2 hard), with one solution, stripped down to `target` clues if it can be (the easy ones fall to naked singles alone). */
export function makePuzzle(seed: number, level: number, target?: number): { puzzle: number[]; solution: number[] } {
  const rand = rng(seed);
  const solution = solve(Array<number>(81).fill(0), 1, rand).solution!;
  const lv = Math.min(2, Math.max(0, Math.trunc(level)));
  const puzzle = [...solution];
  let clues = 81;
  const ok = (g: number[]) => solve(g, 2).count === 1 && (lv === 2 || playSingles(g, lv === 1).grid.every(Boolean));
  for (const i of shuffled(Array.from({ length: 81 }, (_, k) => k), rand)) {
    if (clues <= (target ?? TARGETS[lv]!)) break;
    const v = puzzle[i]!;
    puzzle[i] = 0;
    if (ok(puzzle)) clues--;
    else puzzle[i] = v;
  }
  return { puzzle, solution };
}

/** The cells whose digit is also in a peer's: shown gently, since the rules are being broken. */
export function conflicts(grid: number[]): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < 81; i++) if (grid[i] && PEERS[i]!.some((p) => grid[p] === grid[i])) out.add(i);
  return out;
}

export interface Sudoku {
  level: number;
  /** The number of the grid in its level, from 1. */
  n: number;
  puzzle: number[];
  solution: number[];
  /** What the player wrote (0 = empty); the clues are not in it. */
  entries: number[];
  /** Pencil notes: a bit per digit (bit d for digit d). */
  notes: number[];
}

/** The grid n (1-based) of a level, empty of the player's digits. */
export function newSudoku(level: number, n: number): Sudoku {
  const lv = Math.min(LEVELS.length - 1, Math.max(0, Math.trunc(level)));
  const k = Math.min(GRIDS_PER_LEVEL, Math.max(1, Math.trunc(n)));
  const [seed, clues] = SUDOKU_GRIDS[lv]![k - 1]!;
  const { puzzle, solution } = makePuzzle(seed, lv, clues);
  return { level: lv, n: k, puzzle, solution, entries: Array<number>(81).fill(0), notes: Array<number>(81).fill(0) };
}

/** The grid as shown: clues and entries together. */
export const gridOf = (s: Sudoku): number[] => s.puzzle.map((c, i) => c || s.entries[i]!);
export const isGiven = (s: Sudoku, i: number) => s.puzzle[i] !== 0;

/** Writes a digit (or erases with 0). The cell's notes go, and so does that digit from the notes of its peers. Null on a clue. */
export function enter(s: Sudoku, i: number, d: number): Sudoku | null {
  if (isGiven(s, i) || d < 0 || d > 9 || s.entries[i] === d) return d === 0 && s.notes[i] ? { ...s, notes: s.notes.map((n, k) => (k === i ? 0 : n)) } : null;
  const entries = s.entries.map((e, k) => (k === i ? d : e));
  const peer = new Set(PEERS[i]);
  const notes = s.notes.map((n, k) => (k === i ? 0 : d && peer.has(k) ? n & ~(1 << d) : n));
  return { ...s, entries, notes };
}

/** Toggles a pencil note in an empty cell. */
export function pencil(s: Sudoku, i: number, d: number): Sudoku | null {
  if (isGiven(s, i) || s.entries[i] || d < 1 || d > 9) return null;
  return { ...s, notes: s.notes.map((n, k) => (k === i ? n ^ (1 << d) : n)) };
}

/** A little help: the right digit in a cell. */
export const reveal = (s: Sudoku, i: number): Sudoku | null => (isGiven(s, i) || s.entries[i] === s.solution[i] ? null : enter(s, i, s.solution[i]!));

/** Where a little help goes: the chosen cell if it needs any, else a wrong digit, else the empty cell with the fewest possible digits. Null once all is right. */
export function helpCell(s: Sudoku, chosen: number | null): number | null {
  const needs = (i: number) => !isGiven(s, i) && s.entries[i] !== s.solution[i];
  if (chosen !== null && needs(chosen)) return chosen;
  const wrong = wrongCells(s)[0];
  if (wrong !== undefined) return wrong;
  const grid = gridOf(s);
  const open = grid.flatMap((d, i) => (d ? [] : [{ i, n: bits(candidates(grid, i)) }]));
  return open.sort((a, b) => a.n - b.n)[0]?.i ?? null;
}

/** The cells holding a digit that is not the right one. */
export const wrongCells = (s: Sudoku): number[] => s.entries.flatMap((e, i) => (e && e !== s.solution[i] ? [i] : []));

export const isDone = (s: Sudoku): boolean => s.solution.every((d, i) => s.puzzle[i] === d || s.entries[i] === d);

/** How many of each digit are on the grid (clues and entries), index 1..9. */
export function placed(s: Sudoku): number[] {
  const n = Array<number>(10).fill(0);
  for (const d of gridOf(s)) if (d) n[d]!++;
  return n;
}

export const emptyCount = (s: Sudoku): number => gridOf(s).filter((d) => !d).length;
