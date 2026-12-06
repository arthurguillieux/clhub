/** 2048: slide the tiles, equal ones merge, reach 2048 as fast as you can. Pure; the score is the time. */
export const SIZE = 4;
export const TARGET = 2048;

export type Dir = "up" | "down" | "left" | "right";

export interface Grid {
  /** Row by row; 0 is an empty square. */
  cells: number[];
  /** Merges so far, for the little pop of a merged tile: indexes merged by the last move. */
  merged: number[];
  status: "playing" | "won" | "lost";
  moves: number;
}

const spawn = (cells: number[], rand: () => number): number[] => {
  const free = cells.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (!free.length) return cells;
  const out = [...cells];
  out[free[Math.floor(rand() * free.length) % free.length]!] = rand() < 0.9 ? 2 : 4;
  return out;
};

export function newGrid(rand: () => number): Grid {
  return { cells: spawn(spawn(new Array(SIZE * SIZE).fill(0), rand), rand), merged: [], status: "playing", moves: 0 };
}

/** One line slid towards its start: tiles packed, equal neighbours merged once. */
function slideLine(line: number[]): { line: number[]; mergedAt: number[]; moved: boolean } {
  const tiles = line.filter(Boolean);
  const out: number[] = [];
  const mergedAt: number[] = [];
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === tiles[i + 1]) {
      out.push(tiles[i]! * 2);
      mergedAt.push(out.length - 1);
      i++;
    } else out.push(tiles[i]!);
  }
  while (out.length < SIZE) out.push(0);
  return { line: out, mergedAt, moved: out.some((v, i) => v !== line[i]) };
}

/** The squares of line `n`, ordered from where the tiles slide to. */
function lineIndexes(dir: Dir, n: number): number[] {
  const k = Array.from({ length: SIZE }, (_, i) => i);
  switch (dir) {
    case "left": return k.map((i) => n * SIZE + i);
    case "right": return k.map((i) => n * SIZE + (SIZE - 1 - i));
    case "up": return k.map((i) => i * SIZE + n);
    case "down": return k.map((i) => (SIZE - 1 - i) * SIZE + n);
  }
}

const canMove = (cells: number[]) =>
  cells.some((v, i) => !v || (i % SIZE < SIZE - 1 && v === cells[i + 1]) || (i < SIZE * (SIZE - 1) && v === cells[i + SIZE]));

/** A move: nothing changes (same object) when no tile can slide. Reaching 2048 wins at once. */
export function move(grid: Grid, dir: Dir, rand: () => number): Grid {
  if (grid.status !== "playing") return grid;
  const cells = [...grid.cells];
  const merged: number[] = [];
  let moved = false;
  for (let n = 0; n < SIZE; n++) {
    const idx = lineIndexes(dir, n);
    const r = slideLine(idx.map((i) => grid.cells[i]!));
    if (r.moved) moved = true;
    idx.forEach((cell, k) => (cells[cell] = r.line[k]!));
    for (const k of r.mergedAt) merged.push(idx[k]!);
  }
  if (!moved) return grid;
  const won = cells.some((v) => v >= TARGET);
  const next = won ? cells : spawn(cells, rand);
  return { cells: next, merged, status: won ? "won" : canMove(next) ? "playing" : "lost", moves: grid.moves + 1 };
}
