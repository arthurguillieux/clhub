/**
 * La souris: a sliding-block puzzle on a square board. The mouse is a block of two cells; every other block slides along
 * its own axis only. The mouse leaves by the door in the right-hand edge of its row, once nothing is in its way. The levels
 * are two fixed tables (no score, no clock), each one checked solvable by a search: the small board, 6×6, whose door is
 * always on row 2, and the hard one, 8×8, whose door moves from one level to the next.
 */
import { HARD_LEVELS } from "./sourisHard";
import { SMALL_LEVELS } from "./sourisLevels";

export interface Block {
  /** Horizontal (slides left and right) or vertical (slides up and down). */
  h: boolean;
  len: number;
  /** Row and column of its top-left cell. */
  r: number;
  c: number;
}

/** The blocks of a puzzle: block 0 is always the mouse. */
export type Layout = Block[];

/** Where each block sits along its own axis: the column of a horizontal block, the row of a vertical one. */
export type Positions = number[];

export const positionsOf = (bs: Layout): Positions => bs.map((b) => (b.h ? b.c : b.r));

/** The cells taken by every block but `skip`, as a flat grid. */
function occupied(n: number, bs: Layout, pos: Positions, skip: number): Uint8Array {
  const g = new Uint8Array(n * n);
  bs.forEach((b, i) => {
    if (i === skip) return;
    for (let k = 0; k < b.len; k++) {
      const r = b.h ? b.r : pos[i]! + k;
      const c = b.h ? pos[i]! + k : b.c;
      g[r * n + c] = 1;
    }
  });
  return g;
}

/** The furthest a block can slide each way on a board of `n` cells a side: [lowest position, highest position] along its axis. */
export function slideRange(n: number, bs: Layout, pos: Positions, i: number): [number, number] {
  const b = bs[i]!;
  const g = occupied(n, bs, pos, i);
  const free = (p: number) => (b.h ? g[b.r * n + p] : g[p * n + b.c]) === 0;
  let lo = pos[i]!;
  let hi = lo;
  while (lo > 0 && free(lo - 1)) lo--;
  while (hi + b.len < n && free(hi + b.len)) hi++;
  return [lo, hi];
}

/** The mouse is home when it stands against the right-hand edge, facing the door. */
export const isWon = (n: number, pos: Positions) => pos[0] === n - 2;

/** The fewest slides (a slide is any distance in one go) that free the mouse, or null if there is none (or the search is too long). */
export function solveMoves(n: number, bs: Layout, from: Positions = positionsOf(bs), cap = 150_000): number | null {
  const key = (p: ArrayLike<number>) => {
    let k = "";
    for (let i = 0; i < p.length; i++) k += p[i];
    return k;
  };
  const seen = new Set([key(from)]);
  const g = new Uint8Array(n * n);
  let frontier: Uint8Array[] = [Uint8Array.from(from)];
  for (let depth = 0; frontier.length > 0; depth++) {
    const next: Uint8Array[] = [];
    for (const p of frontier) {
      if (p[0] === n - 2) return depth;
      g.fill(0);
      bs.forEach((b, i) => {
        for (let k = 0; k < b.len; k++) g[b.h ? b.r * n + p[i]! + k : (p[i]! + k) * n + b.c] = 1;
      });
      for (let i = 0; i < bs.length; i++) {
        const b = bs[i]!;
        const [origin, step] = b.h ? [b.r * n, 1] : [b.c, n];
        const at = p[i]!;
        const to = (q: number) => {
          const o = p.slice();
          o[i] = q;
          const k = key(o);
          if (seen.has(k)) return;
          seen.add(k);
          next.push(o);
        };
        for (let q = at - 1; q >= 0 && !g[origin + q * step]; q--) to(q);
        for (let q = at + 1; q + b.len <= n && !g[origin + (q + b.len - 1) * step]; q++) to(q);
        if (seen.size > cap) return null;
      }
    }
    frontier = next;
  }
  return null;
}

/** « h222 »: the way it slides, its length, its row and its column. */
export const readLayout = (code: string): Layout => code.split(" ").map((w): Block => ({ h: w[0] === "h", len: Number(w[1]), r: Number(w[2]), c: Number(w[3]) }));

export interface Board {
  n: number;
  blocks: Layout;
  /** The fewest slides it asks for. */
  moves: number;
}
export type Size = "small" | "hard";
const BOARDS = { small: { n: 6, levels: SMALL_LEVELS }, hard: { n: 8, levels: HARD_LEVELS } } as const;
export const levelCount = (size: Size): number => BOARDS[size].levels.length;

/** The puzzle of a level: always the same for a given number, always solvable, longer to solve as the levels go up. */
export function makeSouris(level: number, size: Size = "small"): Board {
  const { n, levels } = BOARDS[size];
  const [code, moves] = levels[Math.min(Math.max(Math.trunc(level), 1), levels.length) - 1]!;
  return { n, blocks: readLayout(code), moves };
}
