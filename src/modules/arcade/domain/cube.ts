/**
 * Le Cube: a 3×3×3 Rubik's cube. Pure. The cube is its 54 stickers, each with a place in space (the middle of
 * its small cube, x to the right, y up, z towards the player), the way it faces, and its colour.
 */
export type Face = "U" | "D" | "L" | "R" | "F" | "B";
export type Color = "W" | "Y" | "R" | "O" | "G" | "B";
export type Vec = [number, number, number];

export interface Sticker {
  p: Vec;
  n: Vec;
  c: Color;
}
export type Cube = Sticker[];
/** A quarter turn of a face: `turns` = 1 clockwise (as seen facing that face), -1 anticlockwise (the prime, « ' »). */
export interface Move {
  face: Face;
  turns: 1 | -1;
}

/** White on top, green in front, red on the right: the usual way to hold a cube. */
export const FACE_COLOR: Record<Face, Color> = { U: "W", D: "Y", R: "R", L: "O", F: "G", B: "B" };
const NORMAL: Record<Face, Vec> = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
export const FACES = Object.keys(NORMAL) as Face[];

export function solvedCube(): Cube {
  const cube: Cube = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++)
        for (const f of FACES) {
          const n = NORMAL[f];
          if ((n[0] && x !== n[0]) || (n[1] && y !== n[1]) || (n[2] && z !== n[2])) continue;
          cube.push({ p: [x, y, z], n: [...n], c: FACE_COLOR[f] });
        }
  return cube;
}

/** Turns a vector by +90° (dir 1) or -90° (dir -1) around an axis (right-hand rule). */
export function rotate(v: Vec, axis: 0 | 1 | 2, dir: 1 | -1): Vec {
  const [x, y, z] = v;
  if (axis === 0) return dir > 0 ? [x, -z, y] : [x, z, -y];
  if (axis === 1) return dir > 0 ? [z, y, -x] : [-z, y, x];
  return dir > 0 ? [-y, x, z] : [y, -x, z];
}

/** The axis, the layer on it, and the direction of a clockwise turn (seen from outside the face) of a face. */
export function turnOf(face: Face): { axis: 0 | 1 | 2; layer: -1 | 1; cw: 1 | -1 } {
  const n = NORMAL[face];
  const axis = n[0] ? 0 : n[1] ? 1 : 2;
  const layer = n[axis] as 1 | -1;
  return { axis, layer, cw: layer > 0 ? -1 : 1 };
}

/** Which stickers a move turns. */
export const inLayer = (s: Sticker, face: Face) => {
  const { axis, layer } = turnOf(face);
  return s.p[axis] === layer;
};

export function applyMove(cube: Cube, move: Move): Cube {
  const { axis, cw } = turnOf(move.face);
  const dir = (cw * move.turns) as 1 | -1;
  return cube.map((s) => (inLayer(s, move.face) ? { p: rotate(s.p, axis, dir), n: rotate(s.n, axis, dir), c: s.c } : s));
}

export const applyMoves = (cube: Cube, moves: Move[]): Cube => moves.reduce(applyMove, cube);

export const inverse = (moves: Move[]): Move[] => [...moves].reverse().map((m) => ({ face: m.face, turns: (-m.turns) as 1 | -1 }));

/** « R U R' U2 » → moves (a 2 is two quarter turns). Anything else is ignored. */
export function parseMoves(text: string): Move[] {
  const out: Move[] = [];
  for (const part of text.split(/\s+/)) {
    const m = /^([UDLRFB])(2|')?$/.exec(part);
    if (!m) continue;
    const face = m[1] as Face;
    if (m[2] === "2") out.push({ face, turns: 1 }, { face, turns: 1 });
    else out.push({ face, turns: m[2] === "'" ? -1 : 1 });
  }
  return out;
}

export const moveName = (m: Move) => `${m.face}${m.turns < 0 ? "'" : ""}`;

/** Every face shows one colour. */
export function isSolved(cube: Cube): boolean {
  const seen = new Map<string, Color>();
  for (const s of cube) {
    const k = s.n.join();
    const c = seen.get(k);
    if (c === undefined) seen.set(k, s.c);
    else if (c !== s.c) return false;
  }
  return true;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffle of `length` quarter turns, always the same for the same seed; never two turns of the same face in a row. */
export function scrambleOf(seed: number, length = 25): Move[] {
  const rand = mulberry32(seed);
  const moves: Move[] = [];
  while (moves.length < length) {
    const face = FACES[Math.floor(rand() * FACES.length)]!;
    if (moves.length && moves[moves.length - 1]!.face === face) continue;
    moves.push({ face, turns: rand() < 0.5 ? 1 : -1 });
  }
  return moves;
}

/** One seed per day in Paris, so everybody solves the same shuffle on the same day. */
export function dailySeed(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return Number(parts.replaceAll("-", ""));
}
