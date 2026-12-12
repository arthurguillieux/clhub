import { STEP, headDir, type Cell, type Level } from "./pelote";

/**
 * The pelote as it is played. A thread that is pulled goes along its road as far as it can: out of the board if the
 * road is clear, otherwise up to the thread that stops it ("sa butée"). Its tail follows, so the cells it leaves
 * behind are free again: moving a thread can free another one, or shut a road.
 *
 * That second part (« slides ») is off in the game: playing it at random always ends blocked, and it makes the
 * difficulty hard to tell. Every function takes `slides = false`; the tests keep it working should it come back.
 */
export interface Play {
  /** Where each thread is now, by id: the cells from its tail to its head. */
  readonly cells: readonly (readonly Cell[])[];
  /** Which threads have left the board. */
  readonly gone: readonly boolean[];
}

export type Probe = { kind: "exit" } | { kind: "slide"; steps: number } | { kind: "stuck" };

export const start = (level: Level): Play => ({ cells: level.threads.map((t) => t.cells), gone: level.threads.map(() => false) });

const key = (level: Level, x: number, y: number) => y * level.cols + x;

/** Which live thread lies on each cell. */
function occupancy(level: Level, play: Play): Map<number, number> {
  const at = new Map<number, number>();
  for (const t of level.threads) if (!play.gone[t.id]) for (const [x, y] of play.cells[t.id]!) at.set(key(level, x, y), t.id);
  return at;
}

const dirOf = (cells: readonly Cell[]) => headDir({ id: 0, cells: cells as Cell[], tint: 0 });

function probeWith(level: Level, play: Play, at: Map<number, number>, id: number, slides: boolean): Probe {
  const cells = play.cells[id]!;
  const d = STEP[dirOf(cells)];
  const head = cells[cells.length - 1]!;
  let x = head[0] + d[0];
  let y = head[1] + d[1];
  let steps = 0;
  while (x >= 0 && y >= 0 && x < level.cols && y < level.rows) {
    const t = at.get(key(level, x, y));
    if (t !== undefined && t !== id) return slides && steps > 0 ? { kind: "slide", steps } : { kind: "stuck" };
    steps++;
    x += d[0];
    y += d[1];
  }
  return { kind: "exit" };
}

/** What happens if this thread is pulled: it leaves, it moves up to its stop, or it cannot move at all. */
export const probe = (level: Level, play: Play, id: number, slides = false): Probe => (play.gone[id] ? { kind: "stuck" } : probeWith(level, play, occupancy(level, play), id, slides));

/** The ids of every thread that would leave the board now. */
export function leaving(level: Level, play: Play): Set<number> {
  const at = occupancy(level, play);
  const out = new Set<number>();
  for (const t of level.threads) if (!play.gone[t.id] && probeWith(level, play, at, t.id, false).kind === "exit") out.add(t.id);
  return out;
}

/** Pulls a thread: the new state, or null if it cannot move. */
export function pull(level: Level, play: Play, id: number, slides = false): Play | null {
  const p = probe(level, play, id, slides);
  if (p.kind === "stuck") return null;
  if (p.kind === "exit") return { cells: play.cells, gone: play.gone.map((g, i) => g || i === id) };
  const cells = play.cells[id]!;
  const d = STEP[dirOf(cells)];
  const head = cells[cells.length - 1]!;
  const moved: Cell[] = [...cells.slice(p.steps), ...Array.from({ length: p.steps }, (_, k): Cell => [head[0] + d[0] * (k + 1), head[1] + d[1] * (k + 1)])];
  return { cells: play.cells.map((c, i) => (i === id ? moved.slice(-cells.length) : c)), gone: play.gone };
}

/** The state after a list of pulls (a pull that cannot move is skipped). */
export const replay = (level: Level, ids: readonly number[], slides = false): Play => ids.reduce((play, id) => pull(level, play, id, slides) ?? play, start(level));

export const remaining = (play: Play) => play.gone.filter((g) => !g).length;

/**
 * Can this position still be solved? Searches the moves (depth-first, remembering what it has seen), so it is meant
 * for small boards and for tests; the game itself only needs the cheap `leaving`.
 */
export function canFinish(level: Level, play: Play, budget = 200_000): boolean | null {
  const seen = new Set<string>();
  let spent = 0;
  const name = (p: Play) => p.cells.map((c, i) => (p.gone[i] ? "-" : c.map((q) => q.join(",")).join(";"))).join("|");
  const go = (p: Play): boolean | null => {
    if (remaining(p) === 0) return true;
    if (++spent > budget) return null;
    const k = name(p);
    if (seen.has(k)) return false;
    seen.add(k);
    // leaving is never a mistake: take every thread that can go, then try the slides
    const out = leaving(level, p);
    if (out.size > 0) {
      let q = p;
      for (const id of out) q = pull(level, q, id) ?? q;
      return go(q);
    }
    let unknown = false;
    for (const t of level.threads) {
      if (p.gone[t.id]) continue;
      const q = pull(level, p, t.id, true);
      if (!q) continue;
      const r = go(q);
      if (r) return true;
      if (r === null) unknown = true;
    }
    return unknown ? null : false;
  };
  return go(play);
}

/** Can any thread still move (leave, or go up to its stop)? When none can, the position is blocked. */
export function canMove(level: Level, play: Play): boolean {
  const at = occupancy(level, play);
  return level.threads.some((t) => !play.gone[t.id] && probeWith(level, play, at, t.id, true).kind !== "stuck");
}
