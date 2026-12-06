/**
 * Le Déménagement: moving boxes fall into a truck; a full row is « chargée » and leaves.
 * Our own take on the falling-blocks genre — seven box shapes, a 7-bag so no shape is starved,
 * a ghost, a next box, a speed that rises every ten rows. Pure: the caller hands the randomness in.
 */
export const COLS = 10;
export const ROWS = 20;

export type Kind = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export const KINDS: Kind[] = ["I", "O", "T", "S", "Z", "J", "L"];

/** Rotation 0 of each box, as cells inside its square. */
const SHAPES: Record<Kind, [number, number][]> = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};
const SIZE: Record<Kind, number> = { I: 4, O: 4, T: 3, S: 3, Z: 3, J: 3, L: 3 };

/** The cells of a box in a rotation (0-3, clockwise), relative to its corner. */
export function cells(kind: Kind, rot: number): [number, number][] {
  const n = SIZE[kind];
  let c = SHAPES[kind];
  if (kind === "O") return c;
  for (let i = 0; i < ((rot % 4) + 4) % 4; i++) c = c.map(([x, y]) => [n - 1 - y, x] as [number, number]);
  return c;
}

export interface Falling {
  kind: Kind;
  rot: number;
  x: number;
  y: number;
}

export interface TruckState {
  /** ROWS × COLS: 0 empty, else 1 + the index of the box kind that filled it. */
  board: number[][];
  piece: Falling;
  next: Kind;
  bag: Kind[];
  score: number;
  /** Rows loaded. */
  lines: number;
  alive: boolean;
}

const emptyBoard = () => Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));

function shuffled<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** The next kind from the bag, refilled (shuffled) when it runs dry. */
function draw(bag: Kind[], rand: () => number): [Kind, Kind[]] {
  const b = bag.length ? bag : shuffled(KINDS, rand);
  return [b[0]!, b.slice(1)];
}

const spawn = (kind: Kind): Falling => ({ kind, rot: 0, x: Math.floor((COLS - SIZE[kind]) / 2), y: kind === "I" ? -1 : 0 });

export function collides(board: number[][], p: Falling): boolean {
  return cells(p.kind, p.rot).some(([cx, cy]) => {
    const x = p.x + cx;
    const y = p.y + cy;
    return x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y]![x] !== 0);
  });
}

export function newGame(rand: () => number): TruckState {
  const [first, bag1] = draw([], rand);
  const [next, bag] = draw(bag1, rand);
  return { board: emptyBoard(), piece: spawn(first), next, bag, score: 0, lines: 0, alive: true };
}

export const levelOf = (lines: number) => Math.floor(lines / 10) + 1;
/** Milliseconds a box takes to fall one row: quicker each level, never absurd. */
/**
 * Milliseconds between two falls. It speeds up with every line loaded (not every 10): a game starts quicker
 * and gets hard sooner, so it stays a quick one. The score still counts by level (levelOf), unchanged, so the
 * records of before stay comparable.
 */
export const fallDelay = (lines: number) => Math.max(60, Math.round(480 * Math.pow(0.86, lines / 10)));

const LINE_POINTS = [0, 100, 300, 500, 800];

function withPiece(s: TruckState, piece: Falling): TruckState {
  return collides(s.board, piece) ? s : { ...s, piece };
}

export function move(s: TruckState, dx: number): TruckState {
  if (!s.alive) return s;
  return withPiece(s, { ...s.piece, x: s.piece.x + dx });
}

/** Turns the box (dir 1 clockwise, -1 the other way), nudging it off a wall if that makes room. */
export function rotate(s: TruckState, dir: 1 | -1 = 1): TruckState {
  if (!s.alive || s.piece.kind === "O") return s;
  const rot = (s.piece.rot + dir + 4) % 4;
  for (const dx of [0, -1, 1, -2, 2]) {
    const p = { ...s.piece, rot, x: s.piece.x + dx };
    if (!collides(s.board, p)) return { ...s, piece: p };
  }
  for (const dy of [-1]) {
    const p = { ...s.piece, rot, y: s.piece.y + dy };
    if (!collides(s.board, p)) return { ...s, piece: p };
  }
  return s;
}

/** Where the box would land if dropped now. */
export function landingY(s: TruckState): number {
  let y = s.piece.y;
  while (!collides(s.board, { ...s.piece, y: y + 1 })) y++;
  return y;
}

/** Fixes the box in the truck, loads full rows, and brings the next box (or ends the game). */
function lockPiece(s: TruckState, rand: () => number): TruckState {
  const board = s.board.map((r) => [...r]);
  const idx = KINDS.indexOf(s.piece.kind) + 1;
  let aboveTruck = false;
  for (const [cx, cy] of cells(s.piece.kind, s.piece.rot)) {
    const y = s.piece.y + cy;
    if (y < 0) aboveTruck = true;
    else board[y]![s.piece.x + cx] = idx;
  }
  const kept = board.filter((r) => r.some((c) => c === 0));
  const cleared = ROWS - kept.length;
  const filled = [...Array.from({ length: cleared }, () => new Array<number>(COLS).fill(0)), ...kept];
  const lines = s.lines + cleared;
  const score = s.score + LINE_POINTS[cleared]! * levelOf(s.lines);
  const [next, bag] = draw(s.bag, rand);
  const piece = spawn(s.next);
  const alive = !aboveTruck && !collides(filled, piece);
  return { board: filled, piece: alive ? piece : s.piece, next, bag, score, lines, alive };
}

/** Gravity: the box falls one row, or settles if it can't. */
export function tick(s: TruckState, rand: () => number): TruckState {
  if (!s.alive) return s;
  const down = { ...s.piece, y: s.piece.y + 1 };
  return collides(s.board, down) ? lockPiece(s, rand) : { ...s, piece: down };
}

/** The player pushes the box down one row: 1 point a row. */
export function softDrop(s: TruckState, rand: () => number): TruckState {
  if (!s.alive) return s;
  const down = { ...s.piece, y: s.piece.y + 1 };
  if (collides(s.board, down)) return lockPiece(s, rand);
  return { ...s, piece: down, score: s.score + 1 };
}

/** Drops the box straight down and settles it: 2 points a row. */
export function hardDrop(s: TruckState, rand: () => number): TruckState {
  if (!s.alive) return s;
  const y = landingY(s);
  return lockPiece({ ...s, piece: { ...s.piece, y }, score: s.score + 2 * (y - s.piece.y) }, rand);
}
