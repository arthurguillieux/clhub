import * as T from "three";
import { rand, shade } from "./bricks";
import { BLONDS } from "../domain/look";
import { world } from "./state";

/** Her hair: blonde, and very long. */
const GOLD = "#e8b23c";

/** One lock, through `pts`, flat and tapering. */
function lock(b, pts, r, col, flat = 0.6) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, z, y))),
    g = new T.TubeGeometry(curve, 26, 1, 8, false),
    p = g.attributes.position,
    n = g.attributes.normal,
    up = new T.Vector3();
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      c = curve.getPointAt(t),
      out = up.set(c.x, 0, c.z + 0.02).normalize(),
      w = r * (0.45 + 0.55 * Math.min(1, t * 6)) * (t > 0.7 ? 1 - ((t - 0.7) / 0.3) ** 1.7 * 0.86 : 1);
    for (let j = 0; j <= 8; j++) {
      const k = i * 9 + j,
        d = new T.Vector3(n.getX(k), n.getY(k), n.getZ(k)),
        h = d.dot(out);
      d.addScaledVector(out, -h * (1 - flat));
      p.setXYZ(k, c.x + d.x * w, c.y + d.y * w, c.z + d.z * w);
    }
  }
  g.computeVertexNormals();
  b.geo(g.toNonIndexed(), new T.Matrix4(), col, "m");
}
const plait = (b, pts, n, r, C) => {
  const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, z, y)));
  for (let i = 0; i < n; i++) {
    const q = curve.getPointAt(i / (n - 1)),
      s = i % 2 ? 1 : -1,
      k = 1 - (i / n) * 0.45;
    b.mat(new T.Matrix4().compose(new T.Vector3(q.x + s * r * 0.34 * k, q.y, q.z), new T.Quaternion().setFromEuler(new T.Euler(0, 0, s * 0.62)), new T.Vector3(1, 1, 1)), () => b.sph(0, 0, 0, r * k, C(i), "m", 0.72, 0.8, 1.12, 9));
  }
  return curve;
};
/** `style`: see TRESSES. `seated`: it falls behind the back of the seat. */
export function tresses(b, style, blond, seated) {
  const tone = BLONDS[blond] ?? BLONDS[0],
    C = (i) => shade(tone, [1, 0.86, 1.1, 0.93, 1.16, 0.8][Math.abs(i) % 6]),
    was = world.seed;
  world.seed = 5 + style;
  const end = seated ? 0.86 : 0.52;
  // The top of the head, parted in the middle, combed back behind the ears.
  b.cap(0, -0.045, 1.468, 0.268, shade(tone, 0.82), 0.47, -0.52).sph(0, -0.13, 1.4, 0.215, shade(tone, 0.78), "m", 1.04, 0.72, 1.15, 18);
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const a = i / 8;
      lock(b, [[s * 0.006, 0.15 - a * 0.35, 1.655 + Math.sin(a * 2.4) * 0.062 - a * 0.015], [s * 0.12, 0.115 - a * 0.35, 1.668 - a * 0.03], [s * (0.215 + (1 - a) * 0.005), 0.03 - a * 0.25, 1.6 - a * 0.05], [s * (0.24 - a * 0.05), -0.09 - a * 0.13, 1.44 - a * 0.05], [s * (0.2 - a * 0.08), -0.17 - a * 0.06, 1.26]], 0.045, C(i + (s > 0 ? 2 : 0)), 0.55);
    }
  // Behind, from the crown to the nape.
  for (let i = 0; i < 11; i++) {
    const a = i / 5 - 1;
    lock(b, [[a * 0.05, -0.12, 1.715], [a * 0.17, -0.235 + a * a * 0.05, 1.63], [a * 0.225, -0.285 + a * a * 0.1, 1.48], [a * 0.215, -0.275 + a * a * 0.09, 1.34], [a * (style == 2 ? 0.08 : 0.21), -0.245 + a * a * 0.06, 1.2]], 0.052, C(i), 0.6);
  }
  if (style == 2) {
    // All of it in one plait, as thick as an arm, down to the knees.
    b.sph(0, -0.2, 1.3, 0.13, C(0), "m", 1.2, 0.8, 1.1, 16);
    const low = seated ? 0.8 : 0.34,
      line = plait(b, [[0, -0.235, 1.3], [0.01, -0.27, 1.1], [-0.015, -0.25, 0.86], [0.01, -0.27, 0.6], [0, -0.3, low]], seated ? 13 : 24, 0.082, C);
    for (const t of [0.06, 0.5, 1]) {
      const q = line.getPointAt(t);
      b.tor(q.x, q.z, q.y, 0.058 - t * 0.016, 0.014, GOLD, Math.PI / 2, "me");
    }
    lock(b, [[0, -0.3, low], [0.01, -0.31, low - 0.07], [0, -0.3, low - 0.15]], 0.045, C(2));
    for (const s of [-1, 1]) lock(b, [[s * 0.2, 0.05, 1.6], [s * 0.262, 0.05, 1.45], [s * 0.255, 0.07, 1.28], [s * 0.23, 0.1, 1.17]], 0.024, C(4));
    world.seed = was;
    return;
  }
  // Down the back, wave after wave.
  const n = 15;
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < n - k * 3; i++) {
      const a = (i / (n - 1 - k * 3)) * 2 - 1,
        w = Math.sin(i * 2.1 + k) * 0.014,
        q = 1 - a * a,
        z1 = end + Math.abs(a) * 0.13 + rand() * 0.07 + k * 0.05,
        y = -0.12 - q * 0.115 + k * 0.03,
        m = (t) => 1.34 + (z1 - 1.34) * t;
      lock(b, [[a * 0.19, y + 0.05, 1.5], [a * 0.245, y, 1.32], [a * 0.255 + w, y - 0.015, m(0.32)], [a * 0.27 - w, y - 0.035, m(0.62)], [a * 0.25 + w, y - 0.035, m(0.85)], [a * 0.2, y - 0.02, z1]], 0.055, C(i + k * 3));
    }
  // In front, over each shoulder.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const o = i * 0.026;
      lock(b, [[s * (0.21 + o * 0.3), -0.02 - o, 1.58], [s * (0.27 + o * 0.35), 0.0 - o, 1.4], [s * (0.262 + o * 0.4), 0.075 - o * 0.6, 1.18], [s * (0.205 + o * 0.7), 0.165 - o * 0.5, 1.0], [s * (0.18 + o), 0.155 - o * 0.3, 0.86], [s * (0.165 + o * 0.6), 0.15 - o * 0.4, 0.7 + i * 0.03]], 0.04, C(i * 2 + (s > 0 ? 1 : 0)));
    }
    if (style == 1)
      for (let i = 0; i < 2; i++) {
        const line = plait(b, [[s * (0.225 - i * 0.03), 0.09 - i * 0.02, 1.61 + i * 0.05], [s * (0.272 - i * 0.02), 0.045, 1.42], [s * 0.268, 0.11 + i * 0.01, 1.2], [s * (0.185 - i * 0.055), 0.2, 0.98], [s * (0.165 - i * 0.055), 0.185, 0.74]], 46, 0.031, (j) => C(j + 3));
        for (const t of [0.3, 0.55, 0.78, 1]) {
          const q = line.getPointAt(t);
          b.cyl(q.x, q.z, q.y - 0.014, 0.026, 0.026, 0.028, GOLD, "me", 10);
        }
      }
  }
  if (style == 1) {
    // The upper half gathered at the back, in a ring of gold.
    for (const s of [-1, 1]) lock(b, [[s * 0.15, 0.06, 1.69], [s * 0.225, -0.08, 1.63], [s * 0.15, -0.21, 1.585], [0, -0.275, 1.55]], 0.042, C(4));
    b.tor(0, -0.285, 1.545, 0.045, 0.017, GOLD, 0.3, "me").sph(0, -0.3, 1.545, 0.024, "#ab1022", "gl");
    for (let i = -1; i <= 1; i++) lock(b, [[i * 0.02, -0.29, 1.54], [i * 0.07, -0.315, 1.38], [i * 0.08, -0.29, 1.15], [i * 0.06, -0.3, 0.9]], 0.045, C(i + 2));
  }
  world.seed = was;
}
