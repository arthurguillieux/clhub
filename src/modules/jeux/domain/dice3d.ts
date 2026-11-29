/**
 * Real dice in a tray: the six polyhedra, a small rigid-body simulation (gravity, the felt floor, the
 * tray's walls, the dice against each other) and the reading of the face that lands on top.
 *
 * The result is drawn fairly beforehand (`Math.random`, like before), then the whole throw is computed
 * in advance and the die's numbers are arranged so that the face which lands on top carries that
 * result, opposite faces still adding up as on a real die. The numbers are set before anything is
 * drawn, so nobody ever sees one change. Pure: no DOM, a seeded random for the throw, tested.
 */

export type Vec = [number, number, number];
/** A rotation, as (w, x, y, z). */
export type Quat = [number, number, number, number];

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
export const normalize = (a: Vec): Vec => {
  const l = length(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export const qmul = (a: Quat, b: Quat): Quat => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
const qnorm = (q: Quat): Quat => {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
/** The vector `v` turned by `q`. */
export function rotate(q: Quat, v: Vec): Vec {
  const [w, x, y, z] = q;
  // t = 2 (q.xyz × v); v' = v + w t + q.xyz × t
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}
export function axisAngle(axis: Vec, angle: number): Quat {
  const a = normalize(axis);
  const s = Math.sin(angle / 2);
  return [Math.cos(angle / 2), a[0] * s, a[1] * s, a[2] * s];
}
/** The shortest rotation taking the direction `from` to the direction `to`. */
export function fromTo(from: Vec, to: Vec): Quat {
  const a = normalize(from);
  const b = normalize(to);
  const d = dot(a, b);
  if (d < -0.999999) {
    const axis = Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]);
    return axisAngle(axis, Math.PI);
  }
  const c = cross(a, b);
  return qnorm([1 + d, c[0], c[1], c[2]]);
}
export function slerp(a: Quat, b: Quat, t: number): Quat {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  let bb = b;
  if (d < 0) {
    d = -d;
    bb = [-b[0], -b[1], -b[2], -b[3]];
  }
  if (d > 0.9995) return qnorm([a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t]);
  const th = Math.acos(d);
  const s = Math.sin(th);
  const ka = Math.sin((1 - t) * th) / s;
  const kb = Math.sin(t * th) / s;
  return [a[0] * ka + bb[0] * kb, a[1] * ka + bb[1] * kb, a[2] * ka + bb[2] * kb, a[3] * ka + bb[3] * kb];
}

/** A seeded random (mulberry32): the same seed gives the same throw. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── The solids ────────────────────────────────────────────────────────────────────────────────────

export type Shape = "d4" | "d6" | "d8" | "d10" | "d12" | "d20";

export interface Face {
  /** The corners, in turn around the face. */
  idx: number[];
  normal: Vec;
  center: Vec;
  /** Where the top of the number points, in the face's plane. */
  up: Vec;
  /** The distance from the centre to the nearest edge: how big the number can be. */
  inradius: number;
  /** The parallel face on the other side (-1 for the d4, which has none). */
  opposite: number;
}

export interface Solid {
  shape: Shape;
  vertices: Vec[];
  faces: Face[];
  /** The farthest corner from the centre. */
  radius: number;
  /** The radius used when two dice knock: between the inner and outer radius. */
  bump: number;
}

const PHI = (1 + Math.sqrt(5)) / 2;
const signs = (n: number) => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, b) => ((m >> b) & 1 ? -1 : 1)));

/** About the size of each die in the tray (the outer radius, the tray being 12 wide). */
const SIZE: Record<Shape, number> = { d4: 1.3, d6: 1.02, d8: 1.1, d10: 1.08, d12: 1.12, d20: 1.17 };

function polygon(vertices: Vec[], idx: number[], outward: Vec, up?: Vec): Omit<Face, "opposite"> {
  const center = scale(idx.reduce<Vec>((s, i) => add(s, vertices[i]!), [0, 0, 0]), 1 / idx.length);
  const normal = normalize(outward);
  const ref = normalize(sub(vertices[idx[0]!]!, center));
  const side = cross(normal, ref);
  const sorted = [...idx].sort((a, b) => {
    const da = sub(vertices[a]!, center);
    const db = sub(vertices[b]!, center);
    return Math.atan2(dot(da, side), dot(da, ref)) - Math.atan2(dot(db, side), dot(db, ref));
  });
  let inradius = Infinity;
  for (let k = 0; k < sorted.length; k++) {
    const a = vertices[sorted[k]!]!;
    const b = vertices[sorted[(k + 1) % sorted.length]!]!;
    const ab = normalize(sub(b, a));
    const ac = sub(center, a);
    inradius = Math.min(inradius, length(sub(ac, scale(ab, dot(ac, ab)))));
  }
  return { idx: sorted, normal, center, up: up ? normalize(sub(up, scale(normal, dot(up, normal)))) : ref, inradius };
}

/** The faces of the convex solid around these corners: every plane through three corners with all the others behind it. */
function hull(vertices: Vec[]): Omit<Face, "opposite">[] {
  const seen = new Set<string>();
  const faces: Omit<Face, "opposite">[] = [];
  const n = vertices.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        const [a, b, c] = [vertices[i]!, vertices[j]!, vertices[k]!];
        let nrm = cross(sub(b, a), sub(c, a));
        if (length(nrm) < 1e-9) continue;
        nrm = normalize(nrm);
        if (dot(nrm, a) < 0) nrm = scale(nrm, -1);
        const d = dot(nrm, a);
        if (vertices.some((v) => dot(nrm, v) > d + 1e-9)) continue;
        const idx = vertices.flatMap((v, m) => (Math.abs(dot(nrm, v) - d) < 1e-9 ? [m] : []));
        const key = idx.join(",");
        if (seen.has(key)) continue;
        seen.add(key);
        faces.push(polygon(vertices, idx, nrm));
      }
  return faces;
}

function build(shape: Shape): Solid {
  let vertices: Vec[];
  let faces: Omit<Face, "opposite">[];
  const icosa: Vec[] = signs(2).flatMap(([a, b]) => [
    [0, a!, b! * PHI],
    [a!, b! * PHI, 0],
    [a! * PHI, 0, b!],
  ]) as Vec[];
  const dodeca: Vec[] = [
    ...(signs(3) as Vec[]),
    ...signs(2).flatMap(([a, b]) => [
      [0, a! / PHI, b! * PHI],
      [a! / PHI, b! * PHI, 0],
      [a! * PHI, 0, b! / PHI],
    ]),
  ] as Vec[];
  switch (shape) {
    case "d4":
      vertices = [
        [1, 1, 1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1],
      ];
      faces = hull(vertices);
      break;
    case "d6":
      vertices = signs(3) as Vec[];
      faces = hull(vertices);
      break;
    case "d8":
      vertices = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ];
      faces = hull(vertices);
      break;
    case "d12":
      vertices = dodeca;
      faces = hull(vertices);
      break;
    case "d20":
      vertices = icosa;
      faces = hull(vertices);
      break;
    case "d10": {
      // The pentagonal trapezohedron: two poles and a zigzag ring. Its kites are flat only when the
      // ring's height is a = h (1 − cos 36°) / (1 + cos 36°) for poles at ±h.
      const c36 = Math.cos(Math.PI / 5);
      const a = (1 - c36) / (1 + c36);
      const ring: Vec[] = Array.from({ length: 10 }, (_, k) => [Math.cos((k * Math.PI) / 5), Math.sin((k * Math.PI) / 5), k % 2 ? -a : a]);
      vertices = [[0, 0, 1], [0, 0, -1], ...ring];
      const r = (k: number) => 2 + (k % 10);
      faces = [];
      for (let j = 0; j < 5; j++) {
        const up = [0, r(2 * j), r(2 * j + 1), r(2 * j + 2)];
        const down = [1, r(2 * j + 1), r(2 * j + 2), r(2 * j + 3)];
        for (const [idx, pole] of [
          [up, 0],
          [down, 1],
        ] as const) {
          const [p, b, c] = [vertices[idx[0]!]!, vertices[idx[1]!]!, vertices[idx[2]!]!];
          let n = normalize(cross(sub(b, p), sub(c, p)));
          const centre = scale(idx.reduce<Vec>((s, i) => add(s, vertices[i]!), [0, 0, 0]), 1 / 4);
          if (dot(n, centre) < 0) n = scale(n, -1);
          faces.push(polygon(vertices, idx, n, sub(vertices[pole]!, centre)));
        }
      }
      break;
    }
  }
  const far = Math.max(...vertices.map(length));
  const k = SIZE[shape] / far;
  vertices = vertices.map((v) => scale(v, k));
  faces = faces.map((f) => ({ ...f, center: scale(f.center, k), inradius: f.inradius * k }));
  const withOpposite: Face[] = faces.map((f) => {
    if (shape === "d4") return { ...f, opposite: -1 };
    let best = -1;
    let bestDot = 1;
    faces.forEach((g, i) => {
      const d = dot(f.normal, g.normal);
      if (d < bestDot) [best, bestDot] = [i, d];
    });
    return { ...f, opposite: best };
  });
  const inner = Math.min(...withOpposite.map((f) => length(f.center)));
  return { shape, vertices, faces: withOpposite, radius: SIZE[shape], bump: (inner + SIZE[shape]) / 2 };
}

const SOLIDS = new Map<Shape, Solid>();
export function solid(shape: Shape): Solid {
  let s = SOLIDS.get(shape);
  if (!s) SOLIDS.set(shape, (s = build(shape)));
  return s;
}

// ── The numbers ──────────────────────────────────────────────────────────────────────────────────

/** What a die is: its solid and how its numbers read (the d100 is a tens d10 and a units d10). */
export type DieKind = Shape | "d10-tens" | "d10-units";
export const shapeOf = (kind: DieKind): Shape => (kind === "d10-tens" || kind === "d10-units" ? "d10" : kind);

/**
 * The numbers of a fresh die, per face (per corner for the d4, read at the top corner). Opposite faces
 * add up like on a real die: 7 on a d6, 21 on a d20, 9 on a d10 (0 to 9).
 */
export function freshLabels(kind: DieKind): number[] {
  const s = solid(shapeOf(kind));
  if (s.shape === "d4") return [1, 2, 3, 4];
  const zeroBased = s.shape === "d10";
  const n = s.faces.length;
  const labels = new Array<number>(n).fill(-1);
  let next = zeroBased ? 0 : 1;
  s.faces.forEach((f, i) => {
    if (labels[i] !== -1) return;
    labels[i] = next;
    labels[f.opposite] = zeroBased ? n - 1 - next : n + 1 - next;
    next++;
  });
  return labels;
}

/** The face turned most towards the sky (the corner, on a d4). */
export function topOf(shape: Shape, q: Quat): number {
  const s = solid(shape);
  const items = s.shape === "d4" ? s.vertices : s.faces.map((f) => f.normal);
  let best = 0;
  let bestZ = -Infinity;
  items.forEach((v, i) => {
    const z = rotate(q, v)[2];
    if (z > bestZ) [best, bestZ] = [i, z];
  });
  return best;
}

/** The numbers arranged so that `top` carries `value`, opposite faces still adding up. */
export function withTop(shape: Shape, labels: number[], top: number, value: number): number[] {
  const out = [...labels];
  const at = out.indexOf(value);
  if (at === -1 || at === top) return out;
  const swap = (i: number, j: number) => ([out[i], out[j]] = [out[j]!, out[i]!]);
  const s = solid(shape);
  if (s.shape === "d4") {
    swap(top, at);
    return out;
  }
  const topOpp = s.faces[top]!.opposite;
  if (at === topOpp) swap(top, at);
  else {
    swap(top, at);
    swap(topOpp, s.faces[at]!.opposite);
  }
  return out;
}

/** What a die reads, from the number on top: 0 is 10 on a d10, 00 and 0 make 100 on the d100. */
export function faceValue(kind: DieKind, label: number): number {
  if (kind === "d10") return label === 0 ? 10 : label;
  if (kind === "d10-tens") return label * 10;
  return label;
}

/** The text printed on a face. */
export function faceText(kind: DieKind, label: number): string {
  if (kind === "d10-tens") return label === 0 ? "00" : String(label * 10);
  return String(label);
}

// ── The throw ────────────────────────────────────────────────────────────────────────────────────

export interface Tray {
  w: number;
  h: number;
}
export interface DieState {
  p: Vec;
  q: Quat;
}
export interface Hit {
  frame: number;
  strength: number;
  kind: "die" | "wall" | "floor";
}
export interface Throw {
  /** One state per die per frame (60 a second). */
  frames: DieState[][];
  hits: Hit[];
  /** The face (or the d4's corner) on top of each die once still. */
  tops: number[];
}

const FPS = 60;
const STEPS = 4; // physics steps per frame
const DT = 1 / (FPS * STEPS);
const GRAVITY = 55;
const MAX_SECONDS = 6;

interface Body {
  s: Solid;
  p: Vec;
  v: Vec;
  q: Quat;
  w: Vec;
  invI: number;
  still: number;
  asleep: boolean;
  onFloor: boolean;
}

/** A random rotation, evenly spread. */
function randomTurn(rnd: () => number): Quat {
  const [u1, u2, u3] = [rnd(), rnd(), rnd()];
  const a = Math.sqrt(1 - u1);
  const b = Math.sqrt(u1);
  return [a * Math.sin(2 * Math.PI * u2), a * Math.cos(2 * Math.PI * u2), b * Math.sin(2 * Math.PI * u3), b * Math.cos(2 * Math.PI * u3)];
}

/** The rotation that lays `q` flat on its nearest face, the die keeping its heading. */
function laidFlat(shape: Shape, q: Quat): Quat {
  const s = solid(shape);
  let down = s.faces[0]!.normal;
  let lowest = Infinity;
  for (const f of s.faces) {
    const z = rotate(q, f.normal)[2];
    if (z < lowest) [down, lowest] = [f.normal, z];
  }
  return qmul(fromTo(rotate(q, down), [0, 0, -1]), q);
}
const restHeight = (s: Solid, q: Quat) => -Math.min(...s.vertices.map((v) => rotate(q, v)[2]));

/**
 * The dice lying still in the tray before the first throw, or when the type changes: in a loose row
 * across the middle, each flat on a face, turned any way.
 */
export function restingLayout(shapes: Shape[], tray: Tray, seed: number): DieState[] {
  const rnd = seeded(seed);
  const n = shapes.length;
  // As far apart as the tray allows, never more than a little more than a die.
  const size = Math.max(...shapes.map((s) => solid(s).radius));
  let cols = 1;
  while (cols < n && Math.min((tray.w - 1) / (cols + 1), (tray.h - 1) / Math.ceil(n / (cols + 1))) >= Math.min((tray.w - 1) / cols, (tray.h - 1) / Math.ceil(n / cols))) cols++;
  const rows = Math.ceil(n / cols);
  const gap = Math.min(size * 2.5, (tray.w - 1) / cols, (tray.h - 1) / rows);
  return shapes.map((shape, i) => {
    const s = solid(shape);
    const q = qmul(axisAngle([0, 0, 1], rnd() * Math.PI * 2), laidFlat(shape, randomTurn(rnd)));
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const col = i % cols;
    const x = (col - (inRow - 1) / 2) * gap + (rnd() - 0.5) * 0.2 * gap;
    const y = ((rows - 1) / 2 - row) * gap + (rnd() - 0.5) * 0.2 * gap;
    return { p: [x, y, restHeight(s, q)], q };
  });
}

/**
 * Throws the dice from the right of the tray and lets them roll until they are all still, then lays
 * each one exactly flat (a few frames, invisible when it is already flat).
 */
export function simulate(shapes: Shape[], tray: Tray, seed: number): Throw {
  const rnd = seeded(seed);
  const n = shapes.length;
  const size = Math.max(...shapes.map((s) => solid(s).radius));
  const step = size * 1.9;
  const perCol = Math.max(1, Math.floor((tray.h - 2 * size) / step) + 1);
  const bodies: Body[] = shapes.map((shape, i) => {
    const s = solid(shape);
    const col = Math.floor(i / perCol);
    const row = i % perCol;
    const inCol = Math.min(perCol, n - col * perCol);
    return {
      s,
      // Several columns from the right edge; a crowded handful also starts higher, one above the other.
      p: [tray.w / 2 - size * 1.3 - (col % 3) * step - rnd() * 0.4, (row - (inCol - 1) / 2) * step + (rnd() - 0.5) * 0.5, 1.6 + rnd() * 1.6 + Math.floor(col / 3) * step],
      v: [-tray.w * (0.55 + rnd() * 0.45), (rnd() - 0.5) * 5, 1 + rnd() * 4],
      q: randomTurn(rnd),
      w: scale(normalize([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]), 14 + rnd() * 14),
      invI: 1 / (0.4 * s.bump * s.bump),
      still: 0,
      asleep: false,
      onFloor: false,
    };
  });

  const frames: DieState[][] = [];
  const hits: Hit[] = [];
  const snapshot = () => frames.push(bodies.map((b) => ({ p: [...b.p] as Vec, q: [...b.q] as Quat })));
  snapshot();

  const walls: { n: Vec; d: number; kind: Hit["kind"] }[] = [
    { n: [0, 0, 1], d: 0, kind: "floor" },
    { n: [1, 0, 0], d: -tray.w / 2, kind: "wall" },
    { n: [-1, 0, 0], d: -tray.w / 2, kind: "wall" },
    { n: [0, 1, 0], d: -tray.h / 2, kind: "wall" },
    { n: [0, -1, 0], d: -tray.h / 2, kind: "wall" },
  ];

  /** An impulse at the point `r` (from the centre) along `n`, with bounce `e` and friction. */
  const push = (b: Body, r: Vec, n: Vec, e: number, mu: number): number => {
    const vr = add(b.v, cross(b.w, r));
    const vn = dot(vr, n);
    if (vn >= 0) return 0;
    const rn = cross(r, n);
    const j = (-(1 + e) * vn) / (1 + dot(rn, rn) * b.invI);
    b.v = add(b.v, scale(n, j));
    b.w = add(b.w, scale(rn, j * b.invI));
    // Friction, along the sliding direction, at most mu × the push.
    const vr2 = add(b.v, cross(b.w, r));
    const vt = sub(vr2, scale(n, dot(vr2, n)));
    const st = length(vt);
    if (st > 1e-6) {
      const t = scale(vt, 1 / st);
      const rt = cross(r, t);
      const jt = Math.min(st / (1 + dot(rt, rt) * b.invI), mu * j);
      b.v = sub(b.v, scale(t, jt));
      b.w = sub(b.w, scale(rt, jt * b.invI));
    }
    return -vn;
  };

  const frameCount = MAX_SECONDS * FPS;
  for (let frame = 1; frame <= frameCount; frame++) {
    for (let step = 0; step < STEPS; step++) {
      for (const b of bodies) {
        if (b.asleep) continue;
        b.v = [b.v[0], b.v[1], b.v[2] - GRAVITY * DT];
        b.p = add(b.p, scale(b.v, DT));
        const [w0, w1, w2] = b.w;
        const dq = qmul([0, w0, w1, w2], b.q);
        b.q = qnorm([b.q[0] + 0.5 * DT * dq[0], b.q[1] + 0.5 * DT * dq[1], b.q[2] + 0.5 * DT * dq[2], b.q[3] + 0.5 * DT * dq[3]]);

        let onFloor = false;
        for (const wall of walls) {
          const world = b.s.vertices.map((v) => add(b.p, rotate(b.q, v)));
          let deepest = 0;
          const touching: Vec[] = [];
          for (const x of world) {
            const depth = wall.d - dot(x, wall.n);
            if (depth > 0) {
              touching.push(x);
              deepest = Math.max(deepest, depth);
            }
          }
          if (!touching.length) continue;
          if (wall.kind === "floor") onFloor = true;
          b.p = add(b.p, scale(wall.n, deepest));
          let hardest = 0;
          for (let pass = 0; pass < 2; pass++)
            for (const x of touching) {
              const r = sub(x, b.p);
              const approach = -dot(add(b.v, cross(b.w, r)), wall.n);
              const e = approach > 2 ? (wall.kind === "floor" ? 0.32 : 0.45) : 0;
              hardest = Math.max(hardest, push(b, r, wall.n, e, wall.kind === "floor" ? 0.5 : 0));
            }
          if (hardest > 3) hits.push({ frame, strength: hardest, kind: wall.kind });
          // The tray's padded edge: a die propped up against it is eased back towards the middle.
          if (wall.kind === "wall" && length(b.v) < 1.5 && !b.s.faces.some((f) => rotate(b.q, f.normal)[2] < -0.9995)) b.v = add(b.v, scale(wall.n, 6 * DT));
        }
        b.onFloor = onFloor;
        if (onFloor) {
          // The felt: a die sliding or rocking on it slows down.
          b.v = [b.v[0] * (1 - 1.2 * DT), b.v[1] * (1 - 1.2 * DT), b.v[2]];
          b.w = scale(b.w, 1 - 2.2 * DT);
        }
      }

      // The dice against each other, as balls a little smaller than the dice.
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const a = bodies[i]!;
          const c = bodies[j]!;
          if (a.asleep && c.asleep) continue;
          const d = sub(c.p, a.p);
          const dist = length(d);
          const min = a.s.bump + c.s.bump;
          if (dist >= min || dist < 1e-6) continue;
          const nrm = scale(d, 1 / dist);
          const overlap = min - dist;
          const shareA = a.asleep ? 0 : c.asleep ? 1 : 0.5;
          a.p = sub(a.p, scale(nrm, overlap * shareA));
          c.p = add(c.p, scale(nrm, overlap * (1 - shareA)));
          // A die on top of another slides off it (dice don't stay piled up in a tray).
          const [top, under] = nrm[2] > 0 ? [c, a] : [a, c];
          if (Math.abs(nrm[2]) > 0.25 && !top.onFloor) {
            const side = sub(top.p, under.p);
            const flat = length([side[0], side[1], 0]) > 0.05 ? normalize([side[0], side[1], 0]) : normalize([rnd() - 0.5, rnd() - 0.5, 0]);
            if (!top.asleep) top.v = add(top.v, scale(flat, 14 * DT));
            top.asleep = false;
          }
          const closing = dot(sub(a.v, c.v), nrm);
          if (closing > 0) {
            const j2 = (1.4 * closing) / (a.asleep || c.asleep ? 1 : 2);
            if (!a.asleep) a.v = sub(a.v, scale(nrm, j2));
            if (!c.asleep) c.v = add(c.v, scale(nrm, j2));
            if (closing > 1.5) {
              hits.push({ frame, strength: closing, kind: "die" });
              // A knock wakes a sleeping die up and sets it turning a little.
              for (const b of [a, c]) {
                if (b.asleep && closing > 2.5) {
                  b.asleep = false;
                  b.still = 0;
                }
              }
            }
          }
        }
    }
    // Still, judged on what is seen from one frame to the next (contacts make the speeds themselves
    // shiver), and only once a whole face lies on the felt: a die slowly tipping over an edge goes on.
    const previous = frames[frames.length - 1]!;
    bodies.forEach((b, i) => {
      if (b.asleep) return;
      const was = previous[i]!;
      const moved = length(sub(b.p, was.p)) * FPS;
      const dq = qmul(b.q, [was.q[0], -was.q[1], -was.q[2], -was.q[3]]);
      const turned = 2 * Math.acos(Math.min(1, Math.abs(dq[0]))) * FPS;
      const flat = b.s.faces.some((f) => rotate(b.q, f.normal)[2] < -0.9995);
      if (b.onFloor && moved < 0.12 && turned < 0.12) b.still += 1 / FPS;
      else b.still = 0;
      // Flat and still: done. Still but propped up (against a wall or another die): it stops here and
      // tips over onto its face at the end, see below.
      if ((flat && b.still > 0.2) || b.still > 0.4) {
        b.asleep = true;
        b.v = [0, 0, 0];
        b.w = [0, 0, 0];
      }
    });
    snapshot();
    if (bodies.every((b) => b.asleep)) break;
  }

  // Lays each die exactly flat. Already flat: a few frames, a nudge nobody sees. Propped up: it tips
  // over onto its nearest face, faster and faster like a fall, its lowest corner kept on the felt and
  // its corners inside the tray.
  const last = frames[frames.length - 1]!;
  const plans = bodies.map((b, i) => {
    const q = laidFlat(b.s.shape, last[i]!.q);
    const tilt = 2 * Math.acos(Math.min(1, Math.abs(qmul(q, [last[i]!.q[0], -last[i]!.q[1], -last[i]!.q[2], -last[i]!.q[3]])[0])));
    return { q, steps: tilt < (3 * Math.PI) / 180 ? 6 : Math.round(8 + 14 * Math.min(1, tilt / 0.6)) };
  });
  const longest = Math.max(...plans.map((p) => p.steps));
  const inside = (b: Body, q: Quat, p: Vec): Vec => {
    const world = b.s.vertices.map((v) => rotate(q, v));
    const clamp = (x: number, lo: number, hi: number) => Math.min(Math.max(x, lo), hi);
    const xs = world.map((v) => v[0]);
    const ys = world.map((v) => v[1]);
    return [clamp(p[0], -tray.w / 2 - Math.min(...xs), tray.w / 2 - Math.max(...xs)), clamp(p[1], -tray.h / 2 - Math.min(...ys), tray.h / 2 - Math.max(...ys)), restHeight(b.s, q)];
  };
  for (let k = 1; k <= longest; k++) {
    frames.push(
      last.map((st, i) => {
        const plan = plans[i]!;
        const t = Math.min(1, k / plan.steps);
        const q = slerp(st.q, plan.q, plan.steps > 6 ? t * t : t);
        return { q, p: inside(bodies[i]!, q, st.p) };
      }),
    );
  }
  const end = frames[frames.length - 1]!;
  return { frames, hits, tops: end.map((st, i) => topOf(bodies[i]!.s.shape, st.q)) };
}
