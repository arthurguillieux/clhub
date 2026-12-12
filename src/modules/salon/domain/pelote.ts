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

export const sizeOf = (n: number) => {
  const k = Math.min(n - 1, 12);
  return { cols: Math.min(5 + Math.floor(k / 2), 10), rows: Math.min(7 + Math.floor((k * 2) / 3), 14) };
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

/** What is on the road of a thread, nearest first: the thread that stops it, or null if it can come out. */
export function blocker(level: Level, gone: ReadonlySet<number>, id: number): Thread | null {
  const t = level.threads.find((u) => u.id === id);
  if (!t) return null;
  const at = new Map<string, Thread>();
  for (const u of level.threads) if (!gone.has(u.id)) for (const [x, y] of u.cells) at.set(`${x},${y}`, u);
  for (const [x, y] of road(level, t)) {
    const u = at.get(`${x},${y}`);
    if (u) return u;
  }
  return null;
}

export const canPull = (level: Level, gone: ReadonlySet<number>, id: number) => !gone.has(id) && blocker(level, gone, id) === null;

export const freeThreads = (level: Level, gone: ReadonlySet<number>) => level.threads.filter((t) => canPull(level, gone, t.id));

/**
 * Level n. Threads are laid in the reverse of the order they will leave: each new one has a clear road at the time
 * it is laid, and the ones laid after it may well block it, so it has to wait for them. Hence always solvable.
 */
export function makeLevel(n: number): Level {
  const { cols, rows } = sizeOf(n);
  const rand = mulberry32(n * 7919 + 104729);
  const owner = new Map<string, number>();
  const threads: Thread[] = [];
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && !owner.has(`${x},${y}`);
  const minLen = 3;
  const maxLen = Math.min(4 + Math.floor(n / 2), 11);
  const target = Math.min(0.78, 0.5 + n * 0.02) * cols * rows;
  let filled = 0;
  let misses = 0;
  while (filled < target && misses < 400) {
    const len = minLen + Math.floor(rand() * (maxLen - minLen + 1));
    const sx = Math.floor(rand() * cols);
    const sy = Math.floor(rand() * rows);
    if (!free(sx, sy)) {
      misses++;
      continue;
    }
    const cells: Cell[] = [[sx, sy]];
    const mine = new Set([`${sx},${sy}`]);
    let dir: Dir = (["up", "down", "left", "right"] as const)[Math.floor(rand() * 4)]!;
    while (cells.length < len) {
      const [cx, cy] = cells[cells.length - 1]!;
      const options = (["up", "down", "left", "right"] as const).filter((d) => {
        const x = cx + STEP[d][0];
        const y = cy + STEP[d][1];
        return free(x, y) && !mine.has(`${x},${y}`);
      });
      if (options.length === 0) break;
      // mostly straight on, now and then a bend
      dir = options.includes(dir) && rand() < 0.62 ? dir : options[Math.floor(rand() * options.length)]!;
      const next: Cell = [cx + STEP[dir][0], cy + STEP[dir][1]];
      cells.push(next);
      mine.add(`${next[0]},${next[1]}`);
    }
    if (cells.length < minLen) {
      misses++;
      continue;
    }
    const t: Thread = { id: threads.length, cells, tint: Math.floor(rand() * TINTS) };
    const clear = road({ cols, rows }, t).every(([x, y]) => !owner.has(`${x},${y}`) && !mine.has(`${x},${y}`));
    if (!clear) {
      misses++;
      continue;
    }
    for (const [x, y] of cells) owner.set(`${x},${y}`, t.id);
    threads.push(t);
    filled += cells.length;
    misses = 0;
  }
  // the last laid leaves first: number them in the order they leave, which is also the order of the hint
  const ordered = threads.toReversed().map((t, i) => ({ ...t, id: i }));
  return { n, cols, rows, threads: ordered };
}

/** Is the level solvable by pulling free threads, in any order? (Pulling never blocks another.) */
export function solves(level: Level): boolean {
  const gone = new Set<number>();
  for (;;) {
    const next = freeThreads(level, gone)[0];
    if (!next) break;
    gone.add(next.id);
  }
  return gone.size === level.threads.length;
}
