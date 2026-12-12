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

/**
 * Level n. Threads are laid in the reverse of the order they will leave: each new one has a clear road at the time
 * it is laid (so, until it leaves, only the threads laid after it can be in its way), which makes every level
 * solvable. They are laid from the middle of the board outwards, in several passes from long to short, and each is
 * given whichever of its two ends has a free road: that is what lets the board fill up almost completely.
 */
export function makeLevel(n: number): Level {
  const { cols, rows } = sizeOf(n);
  const rand = mulberry32(n * 7919 + 104729);
  const owner = new Int32Array(cols * rows).fill(-1);
  const threads: Thread[] = [];
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && owner[y * cols + x] === -1;
  const maxLen = Math.min(7 + n, 16);
  const DIRS = ["up", "down", "left", "right"] as const;
  const clear = (cells: Cell[], mine: Set<number>) => road({ cols, rows }, { id: 0, cells, tint: 0 }).every(([x, y]) => owner[y * cols + x] === -1 && !mine.has(y * cols + x));

  /** Tries to lay one thread from (sx, sy); true if it fits, with the end that has a clear road as its head. */
  const lay = (sx: number, sy: number, len: number, minLen: number): boolean => {
    const cells: Cell[] = [[sx, sy]];
    const mine = new Set([sy * cols + sx]);
    let dir: Dir = DIRS[Math.floor(rand() * 4)]!;
    while (cells.length < len) {
      const [cx, cy] = cells[cells.length - 1]!;
      const options = DIRS.filter((d) => {
        const x = cx + STEP[d][0];
        const y = cy + STEP[d][1];
        return free(x, y) && !mine.has(y * cols + x);
      });
      if (options.length === 0) break;
      // winding: only now and then straight on
      dir = options.includes(dir) && rand() < 0.4 ? dir : options[Math.floor(rand() * options.length)]!;
      const next: Cell = [cx + STEP[dir][0], cy + STEP[dir][1]];
      cells.push(next);
      mine.add(next[1] * cols + next[0]);
    }
    if (cells.length < minLen) return false;
    const forward = clear(cells, mine);
    const backward = clear(cells.toReversed(), mine);
    if (!forward && !backward) return false;
    const headFirst = forward && backward ? rand() < 0.5 : backward;
    const laid = headFirst ? cells.toReversed() : cells;
    const t: Thread = { id: threads.length, cells: laid, tint: Math.floor(rand() * TINTS) };
    for (const [x, y] of laid) owner[y * cols + x] = t.id;
    threads.push(t);
    return true;
  };

  // The cells from the middle outwards, with some jitter so that the rings are not too regular.
  const depth = (x: number, y: number) => Math.min(x, y, cols - 1 - x, rows - 1 - y);
  const order: { x: number; y: number; k: number }[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) order.push({ x, y, k: -depth(x, y) + rand() * 3.5 });
  order.sort((a, b) => a.k - b.k);
  for (const [minLen, longest] of [[4, maxLen], [3, 7], [2, 4], [2, 3]] as const) {
    for (const { x, y } of order) {
      if (!free(x, y)) continue;
      for (let tries = 0; tries < 3 && free(x, y); tries++) lay(x, y, minLen + Math.floor(rand() * (longest - minLen + 1)), minLen);
    }
  }
  // the last laid leaves first: number them in the order they leave, which is also the order of the hint
  const ordered = threads.toReversed().map((t, i) => ({ ...t, id: i }));
  return { n, cols, rows, threads: ordered };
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
