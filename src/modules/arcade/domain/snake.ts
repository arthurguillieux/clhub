/** Serpent: a grid, a snake that never stops, an apple. Pure — the caller hands the randomness in. */
export type Dir = "up" | "down" | "left" | "right";
export interface Pt {
  x: number;
  y: number;
}

export const COLS = 20;
export const ROWS = 20;

export interface SnakeState {
  /** Head first. */
  body: Pt[];
  dir: Dir;
  /** Turns asked since the last step (two quick taps must both count, one per step). */
  queue: Dir[];
  apple: Pt;
  score: number;
  alive: boolean;
  /** Apples eaten. */
  eaten: number;
}

const DELTA: Record<Dir, Pt> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

const same = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;

export function placeApple(body: Pt[], rand: () => number): Pt {
  const free: Pt[] = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!body.some((b) => b.x === x && b.y === y)) free.push({ x, y });
  return free[Math.floor(rand() * free.length)] ?? { x: 0, y: 0 };
}

export function newSnake(rand: () => number): SnakeState {
  const body = [{ x: 6, y: 10 }, { x: 5, y: 10 }, { x: 4, y: 10 }];
  return { body, dir: "right", queue: [], apple: placeApple(body, rand), score: 0, alive: true, eaten: 0 };
}

/** Asks for a turn: ignored if it reverses (or repeats) the last direction asked. */
export function turn(state: SnakeState, dir: Dir): SnakeState {
  const last = state.queue[state.queue.length - 1] ?? state.dir;
  if (dir === last || dir === OPPOSITE[last] || state.queue.length >= 3) return state;
  return { ...state, queue: [...state.queue, dir] };
}

/** Milliseconds between two steps: quicker with each apple, never absurd. */
export const stepDelay = (eaten: number) => Math.max(65, 140 - eaten * 3);

/** One step. Walls and the snake's own body kill; an apple grows it and scores 10 + a little more the longer the game. */
export function step(state: SnakeState, rand: () => number): SnakeState {
  if (!state.alive) return state;
  const [next, ...queue] = state.queue;
  const dir = next ?? state.dir;
  const head = state.body[0]!;
  const to = { x: head.x + DELTA[dir].x, y: head.y + DELTA[dir].y };
  const ate = same(to, state.apple);
  // The tail moves away this step unless an apple was eaten.
  const solid = ate ? state.body : state.body.slice(0, -1);
  if (to.x < 0 || to.y < 0 || to.x >= COLS || to.y >= ROWS || solid.some((b) => same(b, to))) return { ...state, dir, queue, alive: false };
  const body = [to, ...solid];
  if (!ate) return { ...state, body, dir, queue };
  const eaten = state.eaten + 1;
  return { ...state, body, dir, queue, eaten, score: state.score + 10 + Math.floor(eaten / 5) * 5, apple: placeApple(body, rand) };
}
