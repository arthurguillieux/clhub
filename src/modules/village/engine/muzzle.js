import * as T from "three";
import { linear, shade } from "./bricks";
import { ball, bar, dig, melt } from "./face";

/** The head of a capuchin, sculpted in one piece like the lioness's (face.js), and the locks of its fur. x to his left, y forward, z up. */
const { min, max, hypot, abs, cos, sin, PI } = Math;
const two = (f) => (f(-1), f(1));
/** Where his eyes are. */
export const EX = 0.074,
  EZ = 0.042;
const flesh = (x, y, z) => {
  const X = abs(x);
  let d = ball(x, y, z, [0, -0.045, 0.04], [0.235, 0.24, 0.222]);
  d = melt(d, ball(X, y, z, [0.135, 0, -0.045], [0.125, 0.15, 0.155]), 0.1); // the ruff of his cheeks
  d = melt(d, ball(x, y, z, [0, 0.02, -0.165], [0.165, 0.15, 0.095]), 0.1); // the beard
  d = melt(d, ball(x, y, z, [0, 0.115, -0.005], [0.145, 0.115, 0.15]), 0.05); // the bare face
  d = melt(d, ball(x, y, z, [0, 0.222, -0.098], [0.094, 0.088, 0.062]), 0.05); // muzzle
  d = melt(d, ball(x, y, z, [0, 0.222, -0.155], [0.058, 0.056, 0.034]), 0.028); // chin
  d = melt(d, bar(X, y, z, [0, 0.222, 0.094], [0.128, 0.178, 0.086], 0.029, 0.02), 0.03); // brow
  d = dig(d, ball(X, y, z, [EX, 0.262, EZ], [0.047, 0.056, 0.036]), 0.028); // sockets
  d = melt(d, bar(x, y, z, [0, 0.206, 0.06], [0, 0.284, -0.034], 0.014, 0.02), 0.026); // the flat nose
  d = melt(d, ball(X, y, z, [0.031, 0.286, -0.042], [0.022, 0.019, 0.013]), 0.016);
  d = dig(d, bar(x, y, z, [-0.07, 0.3, -0.121], [0.07, 0.3, -0.121], 0.006, 0.006), 0.012); // between the lips
  return d;
};
const along = (dx, dy, dz, t = 0.05) => {
  for (let i = 0; i < 70; i++) {
    const d = flesh(dx * t, dy * t, dz * t);
    if (abs(d) < 4e-4) break;
    t -= d * 0.7;
  }
  return t;
};
const skinAt = (x, z, y = 0.6) => {
  for (let i = 0; i < 80; i++) {
    const d = flesh(x, y, z);
    if (abs(d) < 5e-4) break;
    y -= d * 0.75;
  }
  return y;
};
const slope = (x, y, z) => {
  const e = 0.004,
    n = [flesh(x + e, y, z) - flesh(x - e, y, z), flesh(x, y + e, z) - flesh(x, y - e, z), flesh(x, y, z + e) - flesh(x, y, z - e)],
    l = hypot(...n) || 1;
  return n.map((v) => v / l);
};
const soft = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const rgb = (c) => {
  const l = linear(c);
  return [l.r, l.g, l.b];
};

/** White all around the face, or brown with a dark cap and dark whiskers. */
export const KINDS = [
  { face: "#e2a48c", flush: "#c9705f", pale: "#f0c4ac", fur: "#f3e3bf", deep: "#d3ab6c", cap: "#1d1518", back: "#241a1c", ear: "#d99a86", deepskin: "#8f4c44", lid: "#c47f6c", iris: "#7a4316", lip: "#6e2f2c", hand: "#2a2022" },
  { face: "#8d7672", flush: "#6d5552", pale: "#b19a90", fur: "#c79a5e", deep: "#7d5530", cap: "#1c1312", back: "#3a261b", ear: "#7d625c", deepskin: "#4a3634", lid: "#6a5350", iris: "#c8761c", lip: "#33201f", hand: "#2a1c18" },
];
/** 0 to 1: how much of him is bare there, and how much is his cap. */
const bare = (x, y, z) => soft(1.07, 0.9, hypot(x / (0.132 - 0.02 * soft(-0.03, -0.15, z)), (z + 0.028 + 0.022 * soft(0.05, 0, abs(x))) / (z > -0.028 ? 0.142 : 0.152))) * soft(0.06, 0.12, y);
const capped = (x, y, z, k) => soft(-0.016, 0.016, z - ((k ? 0.118 : 0.142) - 0.05 * soft(0.07, 0, abs(x)) + (y < 0.1 ? (y - 0.1) * (k ? 0.75 : 0.95) : 0)));
function coat([x, y, z], p, k) {
  const X = abs(x);
  let q = blend(p.fur, p.deep, soft(0.08, 0.26, -y + X * 0.5) * 0.7 + soft(-0.12, -0.24, z) * 0.35);
  if (k) {
    // Pale over the brows, and the dark whiskers that frame him down to the chin.
    q = blend(q, p.pale, soft(0.05, 0.1, z) * soft(0.05, 0.14, y) * 0.8);
    q = blend(q, p.cap, soft(0.05, 0.02, abs(hypot(X / 0.95, z + 0.02) - 0.185)) * soft(0.05, 0.09, X) * soft(0.09, -0.02, z) * soft(-0.05, 0.03, y) * 0.92);
  }
  q = blend(q, p.cap, capped(x, y, z, k));
  let f = blend(p.face, p.flush, soft(0.05, 0.015, hypot((X - 0.03) / 1.2, z + 0.055)) * 0.35 + soft(0.06, 0.03, hypot(X - EX, (z - EZ) * 1.2)) * 0.62);
  f = blend(f, p.pale, soft(0.05, 0.02, hypot(X - 0.095, z + 0.035)) * 0.5 + soft(-0.08, -0.11, z) * soft(0.09, 0.05, X) * 0.45);
  f = blend(f, p.deepskin, soft(0.036, 0.012, hypot(X * 0.8, z + 0.078)) * 0.35 + soft(0.022, 0.006, X) * soft(0.02, 0.05, z) * soft(0.12, 0.08, z) * 0.45);
  f = blend(f, p.flush, soft(0.012, 0.004, abs(z + 0.118)) * soft(0.075, 0.055, X) * 0.55);
  return blend(q, f, bare(x, y, z));
}
/** Which way the hair lies there: away from the face, then back and down. */
const lie = (x, y, z, n) => {
  const up = soft(0.06, 0.16, z),
    v = [x * 1.5, -0.12 - up * 0.3, (z + 0.03) * 0.9 - 0.1 * (1 - up)],
    k = v[0] * n[0] + v[1] * n[1] + v[2] * n[2],
    w = v.map((q, i) => q - n[i] * k),
    l = hypot(...w) || 1;
  return w.map((q) => q / l);
};

/** Puts a shape in the batch and colours it point by point: `paint(i)` gives linear red, green, blue. */
export const tinted = (b, g, m, k, paint) => {
  const from = b.pile(k)?.len ?? 0;
  b.geo(g, m, "#ffffff", k);
  const c = b.pile(k).c,
    n = g.attributes.position.count;
  for (let i = 0; i < n; i++) paint(i).forEach((q, j) => (c[(from + i) * 4 + j] = max(0, min(1, q)) * 65535));
};
/** Sculpted once: finer in front, where the face is. */
let shape = null;
function sculpted() {
  if (shape) return shape;
  const R = 44,
    S = 56,
    at = [],
    P = [];
  for (let i = 0; i <= R; i++) {
    const a = PI * (i / R) ** 1.5,
      row = [];
    let t;
    for (let j = 0; j <= S / 2; j++) {
      const q = (j / S) * PI * 2 - PI / 2,
        d = [sin(a) * cos(q), cos(a), sin(a) * sin(q)];
      t = along(...d, t);
      const p = d.map((v) => v * t);
      row.push([p, slope(...p)]);
    }
    for (let j = S / 2 - 1; j >= 0; j--) row.push(row[j].map(([x, y, z]) => [-x, y, z]));
    at.push(...row);
  }
  for (let i = 0; i < R; i++)
    for (let j = 0; j < S; j++) {
      const a = i * (S + 1) + j,
        b = a + S + 1;
      if (i) P.push(at[a], at[b], at[a + 1]);
      if (i < R - 1) P.push(at[a + 1], at[b], at[b + 1]);
    }
  const g = new T.BufferGeometry(),
    turned = (n) => new T.Float32BufferAttribute(P.flatMap((q) => [q[n][0], q[n][2], q[n][1]]), 3);
  g.setAttribute("position", turned(0));
  g.setAttribute("normal", turned(1));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(P.length * 2), 2));
  return (shape = { g, P });
}

const ONE = new T.Vector3(1, 1, 1);
export const placed = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), ONE);
/** The whole head around 0, 0, C. */
export function muzzle(b, C, kind, shut) {
  const p = KINDS[kind],
    q = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, rgb(v)])),
    { g, P } = sculpted();
  tinted(b, g, placed(0, 0, C), "m", (i) => coat(P[i][0], q, kind));
  two((s) => {
    // Ears, half lost in the fur.
    b.mat(placed(s * 0.236, -0.03, C + 0.028, 0, s * 0.75, -s * 0.16), () => b.sph(0, 0, 0, 0.066, p.ear, "m", 0.95, 0.36, 1.12, 12).sph(0, 0.016, -0.003, 0.046, p.flush, "m", 0.9, 0.3, 1.1, 10));
    const ey = skinAt(EX, EZ) + 0.002,
      r = 0.037;
    if (shut) {
      const at = (i) => [s * EX + (i / 4 - 1) * 0.038, ey + 0.012, C + EZ - 0.012 + (i / 4 - 1) ** 2 * 0.012];
      for (let i = 0; i < 8; i++) b.rod(at(i), at(i + 1), 0.0055, "#1a0f10", "m", 5);
    } else {
      // The eye: a brown ball, its pupil, a light, the lid that comes down over it.
      b.sph(s * EX, ey - 0.006, C + EZ, r * 1.14, "#1a0f10", "m", 1.1, 0.62, 0.98, 14).sph(s * EX, ey + 0.002, C + EZ, r, p.iris, "gl", 1.05, 0.62, 1, 14);
      b.sph(s * EX, ey + 0.0195, C + EZ, 0.0225, "#0d0708", "gl", 1, 0.42, 1, 12).sph(s * EX - 0.009, ey + 0.028, C + EZ + 0.011, 0.0078, "#ffffff", "on", 1, 0.6, 1, 6);
      b.mat(placed(s * EX, ey - 0.004, C + EZ + r * 0.86, 0, 0, -s * 0.12), () => b.sph(0, 0, 0, r * 1.12, p.lid, "m", 1.22, 0.86, 0.6, 12));
    }
    b.mat(placed(s * 0.027, skinAt(s * 0.027, -0.046) + 0.0005, C - 0.046, 0, 0, s * 0.5), () => b.sph(0, 0, 0, 0.0095, "#2a1213", "m", 1.35, 0.5, 0.62, 8));
  });
  // The mouth, wide and thin, its corners up.
  let last = null;
  for (let i = 0; i <= 12; i++) {
    const t = i / 6 - 1,
      z = -0.121 + 0.012 * t * t,
      x = t * 0.074,
      at = [x, skinAt(x, z) + 0.0005, C + z];
    if (last) b.rod(last, at, 0.0036 + (1 - t * t) * 0.0012, p.lip, "m", 5);
    last = at;
  }
}

const UP = new T.Vector3(0, 1, 0);
/** A lock of hair, lit as what it lies on: all of them together make a fur, not scales. `n`, `w`: which way is out, which way it lies. */
export function lock(b, at, w, n, r, long, col) {
  const from = b.pile("m")?.len ?? 0,
    d = new T.Vector3(w[0], w[2], w[1]).normalize();
  b.mat(new T.Matrix4().compose(new T.Vector3(at[0], at[2], at[1]), new T.Quaternion().setFromUnitVectors(UP, d), ONE), () => b.cyl(0, 0, 0, 0, r, long, col, "m", 4));
  const p = b.pile("m"),
    out = new T.Vector3(n[0], n[2], n[1]).transformDirection(b.M),
    q = new T.Vector3();
  for (let i = from; i < p.len; i++) {
    q.fromArray(p.n, i * 4).normalize().multiplyScalar(0.3).add(out).normalize();
    for (let j = 0; j < 3; j++) p.n[i * 4 + j] = q.getComponent(j) * 127;
  }
}
/** The locks of his fur, all around the face. Under a hat, those of the cap are spared. */
export function tufts(b, C, kind, hatted) {
  const q = Object.fromEntries(Object.entries(KINDS[kind]).map(([k, v]) => [k, rgb(v)])),
    N = 520;
  for (let i = 0; i < N; i++) {
    const c = 1 - (2 * (i + 0.5)) / N,
      a = i * 2.39996,
      s = Math.sqrt(1 - c * c),
      d = [s * cos(a), c, s * sin(a)],
      t = along(...d, 0.2),
      v = d.map((w) => w * t),
      cap = capped(...v, kind);
    if (bare(...v) > 0.25 || v[1] < -0.16 || (hatted && cap > 0.4 && v[1] < 0.12) || (cap > 0.4 && v[1] < 0.02) || (hatted && cap > 0.12 && abs(v[0]) < 0.07)) continue;
    const n = slope(...v),
      l = lie(...v, n),
      w = n.map((e, j) => e * (cap > 0.4 ? 0.12 : 0.24) + l[j] + (((i * (7 + j * 6)) % 11) / 11 - 0.5) * 0.34),
      col = new T.Color(...coat(v, q, kind)).convertLinearToSRGB();
    lock(b, [v[0] - n[0] * 0.016, v[1] - n[1] * 0.016, C + v[2] - n[2] * 0.016], w, n, 0.03, (cap > 0.4 ? 0.066 : 0.08) + ((i * 5) % 7) * 0.007, shade("#" + col.getHexString(), 0.95 + ((i * 7) % 5) * 0.03));
  }
}
