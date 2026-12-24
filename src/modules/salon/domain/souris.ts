/**
 * La souris: a sliding-block puzzle on a 6×6 board. The mouse is a block of two cells lying on row 2; every other block
 * slides along its own axis only. The mouse leaves by the door in the right-hand edge of that row, once nothing is in
 * its way. The levels are a fixed table (no score, no clock), each one checked solvable by a search.
 */
import { LEVEL_COUNT, LEVEL_MOVES, levelLayout } from "./sourisLevels";

export const N = 6;
export const EXIT_ROW = 2;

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

/** The cells taken by every block but `skip`, as a flat 6×6 grid. */
function occupied(bs: Layout, pos: Positions, skip: number): Uint8Array {
  const g = new Uint8Array(N * N);
  bs.forEach((b, i) => {
    if (i === skip) return;
    for (let k = 0; k < b.len; k++) {
      const r = b.h ? b.r : pos[i]! + k;
      const c = b.h ? pos[i]! + k : b.c;
      g[r * N + c] = 1;
    }
  });
  return g;
}

/** The furthest a block can slide each way: [lowest position, highest position] along its axis. */
export function slideRange(bs: Layout, pos: Positions, i: number): [number, number] {
  const b = bs[i]!;
  const g = occupied(bs, pos, i);
  const free = (p: number) => (b.h ? g[b.r * N + p] : g[p * N + b.c]) === 0;
  let lo = pos[i]!;
  let hi = lo;
  while (lo > 0 && free(lo - 1)) lo--;
  while (hi + b.len < N && free(hi + b.len)) hi++;
  return [lo, hi];
}

/** The mouse is home when it stands against the right-hand edge, facing the door. */
export const isWon = (pos: Positions) => pos[0] === N - 2;

/** The fewest slides (a slide is any distance in one go) that free the mouse, or null if there is none (or the search is too long). */
export function solveMoves(bs: Layout, from: Positions = positionsOf(bs), cap = 150_000): number | null {
  const key = (p: Positions) => String.fromCharCode(...p.map((x) => x + 48));
  const seen = new Set([key(from)]);
  let frontier = [from];
  for (let depth = 0; frontier.length > 0; depth++) {
    const next: Positions[] = [];
    for (const p of frontier) {
      if (isWon(p)) return depth;
      for (let i = 0; i < bs.length; i++) {
        const [lo, hi] = slideRange(bs, p, i);
        for (let q = lo; q <= hi; q++) {
          if (q === p[i]) continue;
          const n = p.slice();
          n[i] = q;
          const k = key(n);
          if (seen.has(k)) continue;
          seen.add(k);
          if (seen.size > cap) return null;
          next.push(n);
        }
      }
    }
    frontier = next;
  }
  return null;
}

/** The puzzle of a level: always the same for a given number, always solvable, longer to solve as the levels go up. */
export function makeSouris(level: number): { blocks: Layout; moves: number } {
  const n = Math.min(Math.max(Math.trunc(level), 1), LEVEL_COUNT);
  return { blocks: levelLayout(n), moves: LEVEL_MOVES[n - 1]! };
}
