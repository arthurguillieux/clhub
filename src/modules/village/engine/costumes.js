import * as T from "three";
import { Batch, shade } from "./bricks";
import { villager } from "./people";

/** The children dressed up (domain/costumes.ts): their own face and size, other clothes, and what goes with them. */

const GREEN = "#2f9e6b",
  LEATHER = "#8a5a3a",
  STEEL = "#c9d0dc",
  RED = "#e8404d",
  NAVY = "#1f3a5f",
  GOLD = "#ffd76a";
/** What each puts on, over the child's own look. */
const CLOTHES = [
  { to: 4, co: 1, mo: 0, bt: 0, bc: 9, sc: 8, ht: 0, ac: 0 },
  { to: 0, co: 11, mo: 0, bt: 0, bc: 10, sc: 10, ht: 0, ac: 0 },
  { to: 0, co: 0, mo: 0, bt: 0, bc: 2, sc: 12, ht: 0, ac: 0, gl: 0 },
];
/** The head is drawn larger than it is told (people.js). */
const HK = 1.46,
  HZ = -0.9;

/** A cape from the shoulders, a little open at the bottom. */
function cape(b, c) {
  const at = (i, j) => {
    const a = Math.PI + (i / 6 - 0.5) * (1.7 + j * 0.12),
      r = 0.25 + j * 0.055 + (i % 2) * 0.012 * j;
    return [Math.sin(a) * r, Math.cos(a) * r, 1.14 - j * 0.2];
  };
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 6; i++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      b.poly(q, shade(c, i % 2 ? 1 : 0.9)).poly([...q].reverse(), shade(c, 0.72));
    }
  b.tor(0, 0, 1.14, 0.2, 0.035, c);
}
const PARTS = [
  {
    // A pointed cap that falls back, a belt, a wooden sword, a small round shield.
    head(b) {
      b.cap(0, -0.03, 1.5, 0.325, GREEN, 0.42, -0.32).tor(0, -0.03, 1.565, 0.3, 0.032, shade(GREEN, 0.8), 1.25);
      let p = [0, -0.12, 1.74];
      [[0, -0.27, 1.8, 0.15], [0, -0.41, 1.76, 0.115], [0.02, -0.52, 1.66, 0.08], [0.03, -0.58, 1.54, 0.045]].forEach(([x, y, z, r]) => {
        b.rod(p, [x, y, z], r, GREEN, "m", 10).sph(x, y, z, r, GREEN);
        p = [x, y, z];
      });
    },
    body(b) {
      b.cyl(0, 0, 0.62, 0.29, 0.31, 0.07, LEATHER, "m", 20).box(-0.05, 0.27, 0.61, 0.1, 0.05, 0.09, GOLD, "me", 0.01);
    },
    right(b) {
      b.rod([0, 0.02, -0.44], [0, 0.14, -0.41], 0.026, shade(LEATHER, 0.7)).box(-0.1, 0.13, -0.435, 0.2, 0.035, 0.05, LEATHER, "m", 0.01);
      b.rod([0, 0.16, -0.41], [0, 0.74, -0.28], 0.036, "#d9a869").sph(0, 0.74, -0.28, 0.036, "#d9a869");
    },
    left(b) {
      b.mat(new T.Matrix4().compose(new T.Vector3(-0.13, -0.36, 0.03), new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI / 2)), new T.Vector3(1, 1, 1)), () =>
        b.cyl(0, 0, 0, 0.2, 0.2, 0.035, LEATHER, "m", 18).tor(0, 0, 0.03, 0.19, 0.022, STEEL).sph(0, 0, 0.035, 0.055, STEEL, "me", 1, 1, 0.6),
      );
    },
  },
  {
    // A helmet with two small wings, a red cape, discs on the chest, a hammer.
    head(b) {
      b.cap(0, -0.02, 1.5, 0.33, STEEL, 0.43, -0.3, "me").tor(0, -0.02, 1.57, 0.31, 0.026, GOLD, 1.27, "me");
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) b.mat(new T.Matrix4().makeTranslation(s * (0.33 + i * 0.012), 1.62 - i * 0.012, -0.04 - i * 0.07).multiply(new T.Matrix4().makeRotationZ(-s * (0.3 + i * 0.1))), () => b.sph(0, 0, 0.12 - i * 0.02, 0.045, i % 2 ? "#e6e9f2" : "#ffffff", "m", 0.5, 1, 3.4 - i * 0.7));
    },
    body(b) {
      cape(b, RED);
      for (const s of [-1, 1]) for (const z of [0.72, 0.92]) b.sph(s * 0.1, 0.21 + (0.92 - z) * 0.14, z, 0.055, STEEL, "me", 1, 0.45, 1);
      b.cyl(0, 0, 0.55, 0.268, 0.276, 0.06, shade(NAVY, 0.6), "m", 20).sph(0, 0.27, 0.58, 0.04, GOLD, "me", 1.2, 0.5, 1);
    },
    right(b) {
      b.rod([0, -0.06, -0.45], [0, 0.32, -0.4], 0.026, LEATHER).box(-0.15, 0.3, -0.49, 0.3, 0.17, 0.18, "#aab2c0", "me", 0.03);
    },
  },
  {
    // A hood with large white eyes, threads on it, a spider on the chest; the face stays free below.
    head(b) {
      b.cap(0, -0.015, 1.45, 0.335, RED, 0.52, -0.42);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        let was = null;
        for (let j = 0; j <= 4; j++) {
          const v = (j / 4) * 1.2,
            // From the top of the hood, that leans back.
            d = new T.Vector3(Math.sin(a) * Math.sin(v), Math.cos(v), Math.cos(a) * Math.sin(v)).applyAxisAngle(new T.Vector3(1, 0, 0), -0.42).multiplyScalar(0.338),
            q = [d.x, d.z - 0.015, d.y + 1.45];
          if (was) b.rod(was, q, 0.006, "#5a1420", "m", 4);
          was = q;
        }
      }
      for (const s of [-1, 1]) b.sph(s * 0.12, 0.225, 1.68, 0.085, "#22202c", "m", 1.15, 0.5, 0.85).sph(s * 0.12, 0.25, 1.685, 0.066, "#ffffff", "gl", 1.15, 0.5, 0.8);
    },
    body(b) {
      b.sph(0, 0.235, 0.88, 0.045, "#22202c", "m", 0.8, 0.5, 1.2).sph(0, 0.225, 0.95, 0.028, "#22202c", "m", 1, 0.6, 1);
      for (const s of [-1, 1]) for (const [z, u] of [[0.95, 0.07], [0.91, 0.02], [0.87, -0.03], [0.84, -0.08]]) b.rod([s * 0.02, 0.24, z], [s * 0.09, 0.225, z + u], 0.008, "#22202c", "m", 4).rod([s * 0.09, 0.225, z + u], [s * 0.115, 0.215, z + u - 0.05], 0.008, "#22202c", "m", 4);
      b.cyl(0, 0, 0.5, 0.272, 0.282, 0.07, "#3f7fe0", "m", 20);
    },
    right: (b) => b.sph(0, 0.01, -0.44, 0.096, RED).tor(0, 0, -0.35, 0.078, 0.016, "#5a1420"),
    left: (b) => b.sph(0, 0.01, -0.44, 0.096, RED).tor(0, 0, -0.35, 0.078, 0.016, "#5a1420"),
  },
];

export function costumed({ cos, ...o }) {
  const g = villager({ ...o, ...CLOTHES[cos] }),
    { I, A, torso } = g.userData,
    p = PARTS[cos],
    on = (f, where, wrap) => {
      if (!f) return;
      const b = new Batch();
      wrap ? wrap(b, () => f(b)) : f(b);
      where.add(b.group());
    };
  on(p.head, I, (b, f) => b.at(0, 0, HZ, 0, HK, f));
  // Closer to the body of each: slender or round.
  const w = [0.9, 1, 1.17][o.si ?? 1];
  on(p.body, torso, (b, f) => b.mat(new T.Matrix4().makeScale(w, 1, w), f));
  on(p.left, A[0]);
  on(p.right, A[1]);
  return g;
}
