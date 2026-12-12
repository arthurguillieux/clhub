/**
 * La pelote de laine: threads tangled on a grid, each ending in an arrow. A thread can be pulled out, sliding along
 * itself in the way its arrow points, only if nothing lies on its road once it comes out: no other thread, not even
 * a bit of itself. The goal is an empty board. Pure; no score, no clock.
 */
export type Dir = "up" | "down" | "left" | "right";
export type Cell = [number, number];

export interface Thread {
  id: number;
  /** From the tail to the head: each cell touches the next one. */
  cells: Cell[];
  /** An index into the colours. */
  tint: number;
}

export interface Level {
  n: number;
  cols: number;
  rows: number;
  threads: Thread[];
}

export const STEP: Record<Dir, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const TINTS = 6;

/** The same tangle for everyone, level by level. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Level 1 is already a good tangle (24 × 36); the boards grow level by level up to a dense 40 × 64, like the video's. */
export const sizeOf = (n: number) => {
  const k = Math.max(0, n - 1);
  return { cols: Math.min(24 + 4 * k, 40), rows: Math.min(36 + 7 * k, 64) };
};

/** The way the head points: where the last step went. */
export function headDir(t: Thread): Dir {
  const [a, b] = [t.cells[t.cells.length - 2]!, t.cells[t.cells.length - 1]!];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up";
}

/** The cells on the road, from just after the head to the edge. */
export function road(level: { cols: number; rows: number }, t: Thread): Cell[] {
  const d = STEP[headDir(t)];
  const head = t.cells[t.cells.length - 1]!;
  const out: Cell[] = [];
  let x = head[0] + d[0];
  let y = head[1] + d[1];
  while (x >= 0 && y >= 0 && x < level.cols && y < level.rows) {
    out.push([x, y]);
    x += d[0];
    y += d[1];
  }
  return out;
}

/** Which thread lies on each cell, among those not yet gone. */
function occupancy(level: Level, gone: ReadonlySet<number>): Map<number, Thread> {
  const at = new Map<number, Thread>();
  for (const u of level.threads) if (!gone.has(u.id)) for (const [x, y] of u.cells) at.set(y * level.cols + x, u);
  return at;
}

function stoppedBy(level: Level, at: Map<number, Thread>, t: Thread): Thread | null {
  for (const [x, y] of road(level, t)) {
    const u = at.get(y * level.cols + x);
    if (u) return u;
  }
  return null;
}

/** What is on the road of a thread, nearest first: the thread that stops it, or null if it can come out. */
export function blocker(level: Level, gone: ReadonlySet<number>, id: number): Thread | null {
  const t = level.threads.find((u) => u.id === id);
  return t ? stoppedBy(level, occupancy(level, gone), t) : null;
}

export const canPull = (level: Level, gone: ReadonlySet<number>, id: number) => !gone.has(id) && blocker(level, gone, id) === null;

/** The ids of every thread that can come out now (one pass over the board). */
export function freeIds(level: Level, gone: ReadonlySet<number>): Set<number> {
  const at = occupancy(level, gone);
  const out = new Set<number>();
  for (const t of level.threads) if (!gone.has(t.id) && stoppedBy(level, at, t) === null) out.add(t.id);
  return out;
}

export const freeThreads = (level: Level, gone: ReadonlySet<number>) => {
  const ids = freeIds(level, gone);
  return level.threads.filter((t) => ids.has(t.id));
};

/** How many threads are free at the very start: a few in the first pelotes, then a single one. */
export const widthOf = (n: number) => Math.max(1, 4 - Math.floor((n - 1) / 2));

/**
 * Level n. A thread "waits for" the threads that lie on its road; the level can be solved exactly when nobody ends up
 * waiting for themselves, however far round. So the board is filled freely, in any order, and a thread is accepted
 * only if (1) that keeps the waiting free of cycles, and (2) it does not leave more than `widthOf(n)` threads free:
 * a new thread either points at one that is already there (so it waits), or it is one of the few free ones. Each new
 * thread is also laid across the roads of free threads whenever it can, to take their freedom away.
 * The result is a dense tangle in which, at any moment, only a handful of threads can leave.
 */
export function makeLevel(n: number): Level {
  const { cols, rows } = sizeOf(n);
  const rand = mulberry32(n * 7919 + 104729);
  const width = widthOf(n);
  const owner = new Int32Array(cols * rows).fill(-1);
  const threads: Thread[] = [];
  const maxLen = Math.min(7 + n, 16);
  const DIRS = ["up", "down", "left", "right"] as const;
  const dims = { cols, rows };
  const empty = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && owner[y * cols + x] === -1;

  const waits: Set<number>[] = []; // thread -> the threads on its road
  const roadCells: number[][] = []; // cell -> the threads whose road runs through it
  for (let i = 0; i < cols * rows; i++) roadCells.push([]);
  const freeNow = new Set<number>();

  const walk = (sx: number, sy: number, len: number): Cell[] => {
    const cells: Cell[] = [[sx, sy]];
    const mine = new Set([sy * cols + sx]);
    let dir: Dir = DIRS[Math.floor(rand() * 4)]!;
    while (cells.length < len) {
      const [cx, cy] = cells[cells.length - 1]!;
      const options = DIRS.filter((d) => empty(cx + STEP[d][0], cy + STEP[d][1]) && !mine.has((cy + STEP[d][1]) * cols + cx + STEP[d][0]));
      if (options.length === 0) break;
      dir = options.includes(dir) && rand() < 0.4 ? dir : options[Math.floor(rand() * options.length)]!;
      const next: Cell = [cx + STEP[dir][0], cy + STEP[dir][1]];
      cells.push(next);
      mine.add(next[1] * cols + next[0]);
    }
    return cells;
  };

  /** Would this thread, laid with this head, keep the level solvable and narrow? Returns what it blocks and waits for. */
  const judge = (cells: Cell[]) => {
    const mine = new Set(cells.map(([x, y]) => y * cols + x));
    const ray = road(dims, { id: 0, cells, tint: 0 }).map(([x, y]) => y * cols + x);
    if (ray.some((i) => mine.has(i))) return null; // it would wait for itself
    const before = new Set<number>(); // the threads on its road
    for (const i of ray) if (owner[i] !== -1) before.add(owner[i]!);
    const after = new Set<number>(); // the threads whose road it lies on
    for (const i of mine) for (const t of roadCells[i]!) after.add(t);
    // narrow: either it waits for someone, or it is one of the few free ones
    const freed = [...after].filter((t) => freeNow.has(t)).length;
    if (before.size === 0 && freeNow.size - freed + 1 > width) return null;
    // acyclic: nothing it waits for may (however far) wait for something that waits for it
    if (after.size > 0 && before.size > 0) {
      const seen = new Set<number>();
      const stack = [...before];
      while (stack.length) {
        const t = stack.pop()!;
        if (after.has(t)) return null;
        if (seen.has(t)) continue;
        seen.add(t);
        for (const u of waits[t]!) stack.push(u);
      }
    }
    return { ray, before, after, freed };
  };

  const place = (cells: Cell[], j: NonNullable<ReturnType<typeof judge>>) => {
    const id = threads.length;
    threads.push({ id, cells, tint: Math.floor(rand() * TINTS) });
    for (const [x, y] of cells) owner[y * cols + x] = id;
    waits.push(new Set(j.before));
    for (const t of j.after) {
      waits[t]!.add(id);
      freeNow.delete(t);
    }
    for (const i of j.ray) roadCells[i]!.push(id);
    if (j.before.size === 0) freeNow.add(id);
  };

  const touching = (x: number, y: number) => DIRS.some((d) => x + STEP[d][0] >= 0 && y + STEP[d][1] >= 0 && x + STEP[d][0] < cols && y + STEP[d][1] < rows && owner[(y + STEP[d][1]) * cols + x + STEP[d][0]] !== -1);
  for (let misses = 0; misses < 2500; ) {
    let best: { cells: Cell[]; j: NonNullable<ReturnType<typeof judge>> } | null = null;
    for (let i = 0; i < 20; i++) {
      const sx = Math.floor(rand() * cols);
      const sy = Math.floor(rand() * rows);
      if (!empty(sx, sy) || (threads.length > 0 && !touching(sx, sy) && rand() < 0.9)) continue;
      const walked = walk(sx, sy, 2 + Math.floor(rand() * (maxLen - 1)));
      if (walked.length < 2) continue;
      for (const cells of [walked, walked.toReversed()]) {
        const j = judge(cells);
        if (!j) continue;
        // prefer the ones that take the most freedom away, then the longest
        if (!best || j.freed > best.j.freed || (j.freed === best.j.freed && cells.length > best.cells.length)) best = { cells, j };
      }
    }
    if (best) {
      place(best.cells, best.j);
      misses = 0;
    } else misses++;
  }
  return { n, cols, rows, threads };
}

/** Is the level solvable by pulling free threads, in any order? (Pulling never blocks another.) */
export function solves(level: Level): boolean {
  const gone = new Set<number>();
  for (;;) {
    const free = freeIds(level, gone);
    if (free.size === 0) break;
    for (const id of free) gone.add(id);
  }
  return gone.size === level.threads.length;
}
