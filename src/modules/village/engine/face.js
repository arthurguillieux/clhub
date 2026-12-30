import * as T from "three";
import { linear } from "./bricks";

/**
 * The head of a lioness, sculpted in one piece: a skull, the long broad nose, the square muzzle, the cheekbones, melted
 * into each other. Measures from its centre: x to her left, y forward, z up.
 */
const { min, max, hypot, abs, cos, sin, PI } = Math;
export const ball = (x, y, z, c, r) => {
  // An ellipsoid, near enough.
  const [a, b, d] = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]],
    k0 = hypot(a, b, d),
    k1 = hypot(a / r[0], b / r[1], d / r[2]);
  return k0 < 1e-6 ? -min(...r) : (k0 * (k0 - 1)) / k1;
};
export const melt = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - (h * h * k) / 4;
};
export const dig = (a, b, k) => {
  const h = max(k - abs(a + b), 0) / k;
  return max(a, -b) + (h * h * k) / 4;
};
export const bar = (x, y, z, p, q, r0, r1, flat = 1) => {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    t = max(0, min(1, ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
  return hypot((x - p[0] - d[0] * t) / flat, y - p[1] - d[1] * t, z - p[2] - d[2] * t) - (r0 + (r1 - r0) * t);
};
const flesh = (x, y, z) => {
  const X = abs(x);
  let d = ball(x, y, z, [0, -0.035, 0.03], [0.242, 0.262, 0.235]);
  d = melt(d, ball(X, y, z, [0.13, 0.055, -0.055], [0.108, 0.15, 0.115]), 0.08); // cheekbones
  d = melt(d, ball(x, y, z, [0, 0.06, -0.135], [0.13, 0.19, 0.08]), 0.09); // jaw
  d = melt(d, ball(x, y, z, [0, 0.225, -0.075], [0.104, 0.15, 0.082]), 0.06); // muzzle
  d = melt(d, bar(x, y, z, [0, 0.165, 0.135], [0, 0.345, -0.002], 0.05, 0.04, 1.22), 0.055); // the straight nose
  d = melt(d, ball(X, y, z, [0.05, 0.325, -0.075], [0.055, 0.062, 0.048]), 0.022); // where whiskers grow
  d = melt(d, ball(x, y, z, [0, 0.285, -0.152], [0.052, 0.062, 0.036]), 0.03); // chin
  d = melt(d, ball(X, y, z, [0.098, 0.185, 0.115], [0.07, 0.04, 0.026]), 0.05); // brow
  d = dig(d, ball(X, y, z, [0.118, 0.27, 0.052], [0.052, 0.045, 0.036]), 0.045); // the sockets
  d = dig(d, bar(x, y, z, [0, 0.405, -0.05], [0, 0.4, -0.1], 0.006, 0.006), 0.016); // the lip's cleft
  return d;
};
/** From the inside out, along (dx, dy, dz): where the skin is. `t`: about where to look. */
const along = (dx, dy, dz, t = 0.05) => {
  for (let i = 0; i < 60; i++) {
    const d = flesh(dx * t, dy * t - 0.0, dz * t);
    if (abs(d) < 0.0004) break;
    t += -d * 0.75;
  }
  return t;
};
/** The skin in front of (x, z). */
export const skinAt = (x, z, y = 0.6) => {
  for (let i = 0; i < 70; i++) {
    const d = flesh(x, y, z);
    if (abs(d) < 0.0006) break;
    y -= d * 0.8;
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
const rgb = (c) => {
  const l = linear(c);
  return [l.r, l.g, l.b];
};
/** Her coat, point by point. `stone`: one colour all over, darker where it is hollow. */
function coat(x, y, z, p) {
  const X = abs(x);
  if (p.stone) return blend(p.stone, p.hollow, soft(0.0, 0.05, 0.04 - hypot((X - 0.118) / 1.3, z - 0.052)) * 0.8);
  let c = blend(p.fur, p.dark, soft(0.12, 0.26, z) * 0.35 + soft(0.05, 0.12, -y) * 0.25);
  c = blend(c, p.light, soft(0.05, 0.0, abs(X - 0.0) - 0.02) * soft(0.1, 0.2, y) * 0.35); // along the nose
  c = blend(c, p.cream, soft(0.052, 0.028, hypot((X - 0.105) / 1.35, (z - 0.004) * 1.5)) * soft(0.1, 0.16, y) * 0.95); // under the eyes
  c = blend(c, p.cream, soft(0.034, 0.018, hypot((X - 0.1) / 1.5, z - 0.112)) * soft(0.1, 0.16, y) * 0.75); // over them
  c = blend(c, p.cream, soft(-0.025, -0.06, z) * soft(0.16, 0.26, y)); // muzzle and chin
  c = blend(c, p.cream, soft(-0.09, -0.15, z) * soft(-0.05, 0.12, y) * 0.9);
  return c;
}
const shapes = {};
/** `far`: seen from the other end of a hall, a quarter of the work is enough. */
export function sculpt(far) {
  if (shapes[far]) return shapes[far];
  const R = far ? 40 : 84,
    S = far ? 52 : 108,
    at = [];
  // The rings are closer together in front, where the face is.
  for (let i = 0; i <= R; i++) {
    const a = PI * (i / R) ** 1.55;
    // One half, each point looked for close to the one before; the other is its mirror.
    const row = [];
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
  const P = [];
  for (let i = 0; i < R; i++)
    for (let j = 0; j < S; j++) {
      const a = i * (S + 1) + j,
        b = a + S + 1;
      if (i) P.push(at[a], at[b], at[a + 1]);
      if (i < R - 1) P.push(at[a + 1], at[b], at[b + 1]);
    }
  const p = new Float32Array(P.length * 3),
    n = new Float32Array(P.length * 3);
  P.forEach(([v, m], i) => {
    p.set([v[0], v[2], v[1]], i * 3);
    n.set([m[0], m[2], m[1]], i * 3);
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setAttribute("normal", new T.BufferAttribute(n, 3));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(P.length * 2), 2));
  return (shapes[far] = g);
}
/** Puts the skin in the batch, coloured point by point. */
function skin(b, C, pal, k, far) {
  const g = sculpt(!!far),
    v = g.attributes.position.array,
    from = b.pile(k)?.len ?? 0;
  b.geo(g, new T.Matrix4().makeTranslation(0, C, 0), "#ffffff", k);
  const c = b.pile(k).c;
  for (let i = 0; i < v.length / 3; i++) {
    const q = coat(v[i * 3], v[i * 3 + 2], v[i * 3 + 1], pal);
    for (let j = 0; j < 3; j++) c[(from + i) * 4 + j] = max(0, min(1, q[j])) * 65535;
  }
}
/** A line drawn on the skin, through (x, z) points: thick in the middle if `swell`. */
function stroke(b, C, pts, r, col, k = "m", swell = false, lift = 0) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, z, 0))),
    n = pts.length * 5;
  let last = null,
    skin;
  for (let i = 0; i <= n; i++) {
    const q = curve.getPoint(i / n),
      p = [q.x, (skin = skinAt(q.x, q.y, skin)) + lift, q.y + C],
      w = r * (swell ? 0.35 + 0.65 * sin((i / n) * PI) : 1);
    if (last) b.rod(last, p, w, col, k, 7);
    b.sph(...p, w, col, k, 1, 1, 1, 7);
    last = p;
  }
}

const LIVING = { fur: "#cf9450", dark: "#a9713a", light: "#e6b878", cream: "#fbecd0", nose: "#8f4f48", line: "#2a1714", rim: "#1d1210", eye: "#f2a51e", ear: "#dcae7a", back: "#4a2c1a" };
/** The whole face, its centre at height `C`. `stone`: { body, line, eye } for a statue. */
export function lionFace(b, C, { shut = false, stone = null } = {}) {
  const c = stone ? { ...LIVING, nose: stone.body, line: stone.line, rim: stone.line, ear: stone.deep, back: stone.body, fur: stone.body, cream: stone.body } : LIVING,
    kind = stone ? "gl" : "m",
    drawn = stone?.glow ? "on" : "m";
  skin(b, C, stone ? { stone: rgb(stone.body), hollow: rgb(stone.deep) } : Object.fromEntries(["fur", "dark", "light", "cream"].map((k) => [k, rgb(c[k])])), kind, stone?.far);
  // The nose: broad at the top, a point below, two nostrils.
  const nz = 0;
  const bump = (x, z) => skinAt(x, nz + z) + 0.004 + 0.014 * max(0, 1 - hypot(x / 0.05, (z + 0.005) / 0.042) ** 2);
  {
    const curve = new T.CatmullRomCurve3([[-0.047, 0.014], [-0.03, 0.024], [0, 0.021], [0.03, 0.024], [0.047, 0.014], [0.036, -0.012], [0.014, -0.036], [0, -0.042], [-0.014, -0.036], [-0.036, -0.012]].map(([x, z]) => new T.Vector3(x, z, 0)), true),
      n = 40,
      rings = [1.05, 1, 0.8, 0.6, 0.4, 0.2, 0],
      p = [],
      f = [];
    for (const k of rings)
      for (let i = 0; i < n; i++) {
        const q = curve.getPoint(i / n);
        p.push(q.x * k, q.y * k + C + nz, k > 1 ? skinAt(q.x, nz + q.y) - 0.012 : bump(q.x * k, q.y * k));
      }
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
      const [a, d] = [r * n + i, r * n + ((i + 1) % n)];
      f.push(a, a + n, d, d, a + n, d + n);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
    g.setIndex(f);
    g.computeVertexNormals();
    const nn = g.attributes.normal;
    for (let i = 0; i < nn.count; i++) if (nn.getZ(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    b.geo(g.toNonIndexed(), new T.Matrix4(), c.nose, "gl");
  }
  for (const s of [-1, 1]) {
    b.sph(s * 0.024, bump(s * 0.024, -0.01) - 0.001, C + nz - 0.011, 0.0085, c.line, drawn, 1.35, 0.6, 0.75, 8);
    // Mouth: down from the nose, then out and slightly up.
    stroke(b, C, [[0, -0.045], [s * 0.004, -0.095], [s * 0.034, -0.116], [s * 0.07, -0.115], [s * 0.098, -0.108]], 0.0052, c.line, drawn, false, -0.001);
    if (!stone) for (const [x, z] of [[0.042, -0.06], [0.064, -0.056], [0.047, -0.08], [0.071, -0.077]]) b.sph(s * x, skinAt(s * x, z), C + z, 0.0052, stone ? stone.line : "#7a4a2c", "m", 1, 1, 1, 6);
    if (!stone) for (const [z, up] of [[-0.058, 0.03], [-0.074, 0.0], [-0.09, -0.03]]) {
      const y = skinAt(s * 0.088, z);
      b.rod([s * 0.085, y, C + z], [s * 0.23, y - 0.035, C + z + up], stone ? 0.0032 : 0.0022, stone ? stone.line : "#fffaf0", stone ? "me" : "m", 5);
    }
    // The eye: an almond that rises outwards, amber, a round pupil; a dark line that runs down beside the nose.
    const [ex, ez] = [s * 0.113, 0.052],
      ey = skinAt(ex, ez);
    const lens = (dy, w, h, r, col, k) =>
      b.mat(new T.Matrix4().compose(new T.Vector3(ex, C + ez, ey + dy), new T.Quaternion().setFromEuler(new T.Euler(-0.1, s * 0.42, s * 0.3)), new T.Vector3(1, 1, 1)), () => b.sph(0, 0, 0, r, col, k, w, 0.5, h, 18));
    if (shut) stroke(b, C, [[s * 0.066, 0.036], [s * 0.112, 0.036], [s * 0.165, 0.07]], 0.0085, c.rim, drawn, true, 0.004);
    else {
      lens(0.004, 1.32, 0.76, 0.045, c.rim, "gl");
      lens(0.013, 1.2, 0.72, 0.037, stone ? stone.eye : c.eye, stone ? "on" : "gl");
      if (stone) b.sph(ex - s * 0.002, ey + 0.031, C + ez + 0.002, 0.014, stone.deep, "gl", 1, 0.45, 1.08, 12);
      if (!stone) b.sph(ex - s * 0.002, ey + 0.031, C + ez + 0.002, 0.0155, "#140d0c", "gl", 1, 0.45, 1.08, 12).sph(ex - 0.008, ey + 0.037, C + ez + 0.012, 0.006, "#ffffff", "on", 1, 0.6, 1, 6);
      stroke(b, C, [[s * 0.058, 0.042], [s * 0.09, 0.083], [s * 0.135, 0.09], [s * 0.185, 0.082]], 0.0095, c.rim, drawn, true, 0.006);
    }
    stroke(b, C, [[s * 0.066, 0.036], [s * 0.056, 0.012], [s * 0.054, -0.018]], 0.0068, c.rim, drawn, true, 0.001);
    stroke(b, C, [[s * 0.16, 0.078], [s * 0.196, 0.092]], 0.0072, c.rim, drawn, false, 0.001);
    // Round ears, set low and wide, black behind.
    b.mat(new T.Matrix4().compose(new T.Vector3(s * 0.198, C + 0.185, -0.045), new T.Quaternion().setFromEuler(new T.Euler(-0.08, s * 0.35, -s * 0.5)), new T.Vector3(1, 1, 1)), () => {
      b.sph(0, 0, 0, 0.083, c.fur, kind, 1, 0.42, 0.98, 20).sph(0, -0.017, 0.012, 0.079, c.back, kind, 0.98, 0.36, 0.98, 18).sph(0, 0.021, -0.004, 0.062, stone ? stone.deep : "#8a5a3c", "m", 0.98, 0.32, 0.98, 18);
      if (!stone) for (let i = -2; i <= 2; i++) b.rod([i * 0.012 - s * 0.012, 0.03, -0.055], [i * 0.02 - s * 0.02, 0.046, 0.012 - abs(i) * 0.012], 0.0085, c.cream, "m", 6);
    });
  }
}
