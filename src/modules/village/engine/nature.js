import * as T from "three";
import { rand, shade } from "./bricks";
import { world } from "./state";

export const pine = (b, x, y, s, snow, orn, c = "#2c6b4a", slim = 1) =>
  b.at(x, y, 0, rand() * 4, s, () => {
    const n = orn ? 12 : world.dim < 1 ? 7 : 9;
    b.cyl(0, 0, 0, 0.14, 0.19, 0.5, "#8a6244", "m", 8);
    [
      [0.98, 0.36, 0.95],
      [0.77, 0.92, 0.85],
      [0.53, 1.42, 0.8],
    ].forEach(([wide, z, h], i) => {
      const r = wide * slim;
      const k = shade(c, (1.05 + i * 0.13) * world.dim);
      b.sph(0, 0, z + 0.2, r, k, "m", 1, 1, 0.3, n).cyl(0, 0, z + 0.24, r * 0.12, r * 0.93, h * 0.86, k, "m", n);
      if (snow)
        b.sph(0, 0, z + 0.42, r * 0.76, shade("#eef2ff", world.dim), "sn", 1, 1, 0.36, n).cyl(
          0,
          0,
          z + 0.52,
          r * 0.1,
          r * 0.66,
          h * 0.6,
          shade("#eef2ff", world.dim),
          "sn",
          n,
        );
    });
    b.sph(0, 0, 2.2, 0.14, snow ? shade("#eef2ff", world.dim) : shade(c, 1.35 * world.dim), "m", 1, 1, 1, 7);
    if (orn) {
      for (let i = 0; i < 30; i++) {
        const t = i / 30,
          a = i * 2.4,
          q = (0.98 * (1 - t) * 0.92 + 0.12) * slim;
        b.bulb(Math.cos(a) * q, Math.sin(a) * q, 0.5 + t * 1.65, i, 0.06);
      }
      b.sph(0, 0, 2.42, 0.16, "#ffe27a", "on", 1, 1, 1, 6).halo(0, 0, 2.42, 1.3, "#ffc95a");
    }
  });

/** `slim`: how much narrower than in the wild, for those that have neighbours. */
export const leafyTree = (b, x, y, s, c, fr, slim = 1) =>
  b.at(x, y, 0, rand() * 4, s, () => {
    b.cyl(0, 0, 0, 0.15, 0.22, 0.9, "#8a6244", "m", 9);
    [
      [0, 0, 1.42, 0.72],
      [0.46, 0.12, 1.2, 0.46],
      [-0.45, 0.16, 1.22, 0.48],
      [0.02, -0.45, 1.24, 0.46],
      [0, 0.42, 1.16, 0.42],
      [0.03, 0, 1.95, 0.46],
    ].forEach(([a, d, z, r], i) => b.sph(a * slim, d * slim, z, r, shade(c, (0.95 + i * 0.045) * world.dim), "m", slim, slim, 0.9, 10));
    if (fr)
      for (const [a, d, z] of [
        [0.52, 0.5, 1.2],
        [-0.5, 0.52, 1.35],
        [0.05, 0.72, 1.5],
        [0.68, -0.1, 1.5],
        [-0.72, -0.1, 1.4],
      ])
        b.sph(a, d, z, 0.13, fr, "gl", 1, 1, 1, 8);
  });

export const snowman = (b) => {
  b.sph(0, 0, 0.28, 0.33, "#ffffff", "sn")
    .sph(0, 0, 0.74, 0.24, "#ffffff", "sn")
    .sph(0, 0, 1.1, 0.18, "#ffffff", "sn")
    .sph(-0.06, 0.165, 1.14, 0.024, "#1b1826")
    .sph(0.06, 0.165, 1.14, 0.024, "#1b1826")
    .tor(0, 0, 0.94, 0.17, 0.045, "#d9343f")
    .cyl(0, 0, 1.22, 0.13, 0.13, 0.2, "#2b2b3a")
    .cyl(0, 0, 1.22, 0.22, 0.22, 0.03, "#2b2b3a");
  b.mat(
    new T.Matrix4().compose(new T.Vector3(0, 1.08, 0.24), new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), new T.Vector3(1, 1, 1)),
    () => b.cyl(0, 0, -0.1, 0, 0.035, 0.2, "#ff7a29", "m", 7),
  );
};

export const pumpkin = (b, x, y, s = 1) =>
  b.at(x, y, 0, 0, s, () => {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      b.sph(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.22, 0.2, i % 2 ? "#ef8322" : "#d96d16", "m", 1, 1, 1.05, 9);
    }
    b.cyl(0, 0, 0.4, 0.03, 0.05, 0.13, "#5f7a35", "m", 6)
      .sph(-0.1, 0.31, 0.27, 0.045, "#ffd23a", "on")
      .sph(0.1, 0.31, 0.27, 0.045, "#ffd23a", "on")
      .box(-0.12, 0.29, 0.12, 0.24, 0.05, 0.05, "#ffd23a", "on", 0)
      .halo(0, 0.4, 0.22, 1.5, "#a84a10");
  });

export const gift = (b, x, y, s, c, q) => {
  b.box(x, y, 0, s, s, s * 0.85, c, "gl");
  b.box(x + s * 0.4, y - 0.01, 0, s * 0.2, s + 0.02, s * 0.87, q, "gl", 0.01);
  b.box(x - 0.01, y + s * 0.4, 0, s + 0.02, s * 0.2, s * 0.87, q, "gl", 0.01);
  b.tor(x + s * 0.38, y + s / 2, s * 0.93, s * 0.13, 0.02, q, 0).tor(x + s * 0.62, y + s / 2, s * 0.93, s * 0.13, 0.02, q, 0);
};

export const lampPost = (b, x, y, on) => {
  b.cyl(x, y, 0, 0.045, 0.07, 1.9, "#33334a", "me", 8)
    .cyl(x, y, 0, 0.12, 0.15, 0.14, "#33334a", "me", 8)
    .cyl(x, y, 2.18, 0, 0.2, 0.16, "#33334a", "me", 6)
    .cyl(x, y, 1.88, 0.13, 0.09, 0.3, on ? "#ffe6a3" : "#f4f0e0", on ? "on" : "gl", 6);
  if (on) b.halo(x, y, 2.02, 2.6, "#ffb65a").pool(x - 2, y - 2, 0.075, 4, 4, "#c98238");
};

/** A trunk, a root, a branch: round, knotty, thinner towards its end. */
export function bough(b, pts, r0, r1, col, sides = 7) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, z, y))),
    n = Math.max(3, Math.round(curve.getLength() / 0.42)),
    g = new T.TubeGeometry(curve, n, 1, sides, false),
    { position: p, normal: q } = g.attributes;
  for (let i = 0; i <= n; i++) {
    const r = r0 + (r1 - r0) * (i / n);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j,
        // From the middle of the tube, whose radius is 1 for now, out to the bark.
        w = r * (1 + Math.sin(i * 1.9 + (j % sides) * 2.6) * 0.09) - 1;
      p.setXYZ(k, p.getX(k) + q.getX(k) * w, p.getY(k) + q.getY(k) * w, p.getZ(k) + q.getZ(k) * w);
    }
  }
  const all = g.toNonIndexed();
  all.computeVertexNormals();
  b.geo(all, new T.Matrix4(), col, "m");
  g.dispose();
  all.dispose();
}
