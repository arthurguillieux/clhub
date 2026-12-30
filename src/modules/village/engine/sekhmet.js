import * as T from "three";
import { Batch, shade } from "./bricks";
import { lionFace } from "./face";
import { tresses } from "./tresses";

/** Sekhmet: the slender body of a fighter, the head of a lioness. What she wears is chosen among the parts of her look (domain/look.ts). */

const FUR = "#d79a4c",
  SKIN = "#a8683a",
  GOLD = "#e8b23c",
  DEEP = "#b9822a",
  RED = "#ab1022",
  WINE = "#6a0b1a",
  INK = "#17121a";
const two = (f) => {
  f(-1);
  f(1);
};
const ring = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * Math.PI * 2, i);
};

/** A flat round, seen from both sides. */
function sun(b, r, out, col) {
  const round = Array.from({ length: 32 }, (_, i) => [Math.cos((i / 16) * Math.PI) * r, Math.sin((i / 16) * Math.PI) * r]);
  b.poly(round.map(([x, z]) => [x, -0.03 + out, 1.985 + z]), col, "gl").poly(round.reverse().map(([x, z]) => [x, -0.03 - out, 1.985 + z]), col, "gl");
  b.poly(round.map(([x, z]) => [x, -0.03 + out, 1.985 + z]), col, "gl").poly(round.reverse().map(([x, z]) => [x, -0.03 - out, 1.985 + z]), col, "gl");
  return b;
}
/** `o.stone`: in granite, for the statues. */
export function lioness(b, o) {
  const v = o.v ?? {};
  lionFace(b, 1.44, { shut: o.ex == 4, stone: o.stone });
  if (o.stone) nemes(b, o.stone);
  else tresses(b, v.hair ?? 0, v.blond ?? 0, o.seated);
  // The band of gold, and the cobra that watches from her brow.
  if (!o.stone) b.tor(0, -0.03, 1.608, 0.236, 0.015, GOLD, Math.PI / 2 - 0.3, "me");
  const [cy, cz] = o.stone ? [0, 0] : [-0.035, 0.015];
  for (let i = 0; i < 7; i++) b.sph(0, 0.25 + cy + Math.sin(i * 0.95) * 0.026 - i * 0.004, 1.65 + cz + i * 0.024, 0.017 + (i > 3 ? 0.007 : 0), GOLD, "me", i > 3 ? 1.5 : 1, 0.8, 1, 8);
  b.sph(0, 0.26 + cy, 1.82 + cz, 0.021, GOLD, "me", 1, 1.4, 0.8, 8);
  two((s) => b.sph(s * 0.013, 0.283 + cy, 1.827 + cz, 0.0055, "#ff3b2a", "on", 1, 1, 1, 6));
  if (v.disc ?? true) {
    sun(b, 0.205, 0.016, "#e0341f").tor(0, -0.03, 1.985, 0.205, 0.026, GOLD, 0, "me");
    sun(b, 0.125, 0.026, "#ff6a35");
    two((s) => b.rod([s * 0.06, -0.03, 1.72], [s * 0.1, -0.03, 1.8], 0.018, DEEP, "me", 8));
    b.halo(0, 0.02, 1.985, 1.1, "#7a2410");
  }
}
/** The striped wig of the statues: tight on the brow, behind the ears, two panels on the chest. */
function nemes(b, c) {
  b.cap(0, -0.045, 1.47, 0.272, c.body, 0.44, -0.42, "gl").tor(0, -0.035, 1.6, 0.244, 0.02, GOLD, Math.PI / 2 - 0.26, "me").sph(0, -0.15, 1.3, 0.23, c.body, "gl", 1.18, 0.62, 1.3, 20);
  two((s) => {
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      b.sph(s * (0.225 + Math.sin(t * 2.4) * 0.03 - t * 0.055), -0.03 + t * 0.17, 1.49 - i * 0.043, 0.075, i % 3 == 2 ? GOLD : c.body, i % 3 == 2 ? "me" : "gl", 0.95, 0.72, 0.36, 14);
    }
  });
}

/** Red, gold, black, row upon row: the broad collar of the great of Egypt. */
const collar = (b, wide = 1) => {
  for (const [r, z, c, k] of [[0.088, 1.108, GOLD, "me"], [0.112, 1.094, RED, "gl"], [0.136, 1.078, GOLD, "me"], [0.16, 1.058, INK, "gl"], [0.182, 1.036, GOLD, "me"]])
    b.geo(new T.TorusGeometry(r, 0.0165, 8, 30).toNonIndexed(), new T.Matrix4().compose(new T.Vector3(0, z, 0.008), new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2 + 0.16, 0, 0)), new T.Vector3(1.06 * wide, 0.8, 1)), c, k);
  for (let i = 0; i < 13; i++) {
    const a = 0.25 + (i / 12) * 2.64;
    b.sph(Math.cos(a) * 0.2 * wide, Math.sin(a) * 0.158 + 0.01, 1.018 - Math.sin(a) * 0.028, 0.014, i % 2 ? RED : GOLD, "me", 1, 0.8, 1.6, 7);
  }
};
/** Slim, straight, trained: hips, waist, chest, shoulders, neck. */
const frame = (b, top, belly) => {
  b.sph(0, 0, 0.63, 0.142, SKIN, "m", 1, 0.76, 0.72, 20)
    .cyl(0, 0, 0.64, 0.092, 0.132, 0.12, belly, "m", 22)
    .cyl(0, 0, 0.755, 0.112, 0.092, 0.11, belly, "m", 22)
    .cyl(0, 0, 0.86, 0.136, 0.113, 0.13, top, "m", 22)
    .sph(0, 0, 0.99, 0.138, top, "m", 1.16, 0.84, 0.62, 20)
    .cyl(0, -0.005, 1.02, 0.056, 0.07, 0.2, SKIN, "m", 16);
};
const belt = (b, c = GOLD) => {
  b.tor(0, 0, 0.655, 0.133, 0.022, c, Math.PI / 2, "me").sph(0, 0.135, 0.655, 0.04, c, "me", 1, 0.5, 1, 16).sph(0, 0.153, 0.655, 0.024, RED, "gl", 1, 0.5, 1, 12);
};
/** A length of cloth hanging from the belt, a little curved, with its hem of gold. */
const drape = (b, a, wide, long, c, flare = 0.16, r0 = 0.13) => {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n],
      at = (t, s) => {
        const r = r0 + flare * t ** 0.8,
          q = a + s * (wide / 2) * (1 + t * 0.25);
        return [Math.sin(q) * r, Math.cos(q) * r * 0.86, 0.65 - long * t];
      },
      m = 4;
    for (let j = 0; j < m; j++) {
      const [u, v] = [(j / m) * 2 - 1, ((j + 1) / m) * 2 - 1],
        p = [at(t0, u), at(t0, v), at(t1, v), at(t1, u)],
        col = i == n - 1 ? GOLD : shade(c, j % 2 ? 1.1 : 0.9);
      b.poly(p, col, i == n - 1 ? "me" : "m");
    }
  }
};

/** Seated: the cloth over the thighs, and down from the knees; `long`: to the feet. */
const seat = (b, c, front, long) => {
  belt(b);
  b.sph(0, 0.02, 0.6, 0.17, c, "m", 1.05, 0.95, 0.62, 20);
  two((s) => b.rod([s * 0.07, 0.03, 0.6], [s * 0.082, 0.36, 0.59], 0.079, c, "m", 16).sph(s * 0.082, 0.36, 0.59, 0.079, c, "m", 1, 1, 1, 14));
  b.box(-0.09, 0.05, 0.6, 0.18, 0.36, 0.06, c, "m", 0.025);
  if (long) {
    b.box(-0.165, 0.33, 0.07, 0.33, 0.115, 0.52, c, "m", 0.05).box(-0.17, 0.325, 0.05, 0.34, 0.127, 0.035, GOLD, "me", 0.01);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) if (i % 3 == 0 || j > 9) b.sph((i - 1.5) * 0.085, 0.446, 0.16 + j * 0.085, 0.012, GOLD, "me", 1, 0.7, 1.5, 6);
  }
  b.box(-0.075, 0.08, 0.655, 0.15, 0.36, 0.014, front, "m", 0.004);
  for (let i = 0; i < 4; i++) b.box(-0.075, 0.434 + (i % 2) * 0.004, 0.66 - (i + 1) * 0.115, 0.15, 0.02, 0.118, i == 3 ? GOLD : front, i == 3 ? "me" : "m", 0.004);
};

const DRESS = [
  // The fighter: bandeau, skirt open on the sides, long cloths that fly.
  (b, sit) => {
    frame(b, SKIN, SKIN);
    b.cyl(0, 0, 0.885, 0.143, 0.124, 0.085, RED, "m", 24).tor(0, 0, 0.888, 0.123, 0.011, GOLD, Math.PI / 2, "me").sph(0, 0, 0.965, 0.144, RED, "m", 1.02, 0.86, 0.32, 20);
    b.sph(0, 0.095, 0.79, 0.006, shade(SKIN, 0.6), "m", 1, 0.6, 5, 8);
    two((s) => {
      b.rod([s * 0.05, 0.085, 0.735], [s * 0.062, 0.086, 0.86], 0.004, shade(SKIN, 0.74), "m", 5);
      b.rod([s * 0.12, 0.05, 0.99], [s * 0.075, 0.04, 1.08], 0.016, WINE, "m", 8);
    });
    if (sit) return seat(b, RED, INK);
    b.cyl(0, 0, 0.5, 0.132, 0.172, 0.16, RED, "m", 26);
    drape(b, 0, 0.75, 0.5, RED, 0.12, 0.15);
    drape(b, Math.PI, 1.2, 0.56, WINE, 0.2, 0.14);
    drape(b, 0, 0.36, 0.44, INK, 0.13, 0.16);
    belt(b);
  },
  // The sovereign: a long black sheath, scales of gold, a red girdle down to the feet.
  (b, sit) => {
    frame(b, INK, INK);
    two((s) => b.box(s * 0.075 - 0.024, 0.088, 0.88, 0.048, 0.05, 0.19, GOLD, "me", 0.012));
    b.tor(0, 0, 0.86, 0.118, 0.014, GOLD, Math.PI / 2, "me").tor(0, 0, 0.7, 0.117, 0.02, RED, Math.PI / 2, "gl");
    if (sit) return seat(b, INK, RED, true);
    b.cyl(0, 0, 0.05, 0.134, 0.176, 0.6, INK, "m", 28);
    for (let j = 0; j < 7; j++) {
      const z = 0.1 + j * 0.08,
        r = 0.176 - ((z - 0.05) / 0.6) * 0.042;
      ring(16, (a) => b.sph(Math.cos(a + (j % 2) * 0.196) * r, Math.sin(a + (j % 2) * 0.196) * r, z, 0.013, GOLD, "me", 1, 1, 1.5, 6));
    }
    b.tor(0, 0, 0.065, 0.176, 0.02, GOLD, Math.PI / 2, "me").tor(0, 0, 0.105, 0.173, 0.01, RED, Math.PI / 2, "gl");
    drape(b, 0, 0.5, 0.55, RED, 0.075, 0.15);
    belt(b);
    // A mantle of red gauze, from the shoulders to the ground.
    for (let i = 0; i < 9; i++) {
      const at = (q, z, r) => [Math.sin(q) * r, Math.cos(q) * r * 0.8, z],
        q0 = 1.95 + (i / 9) * 2.38,
        q1 = 1.95 + ((i + 1) / 9) * 2.38,
        c = shade(WINE, i % 2 ? 1.25 : 0.95);
      b.poly([at(q0, 1.04, 0.165), at(q1, 1.04, 0.165), at(q1, 0.5, 0.25), at(q0, 0.5, 0.25)], c).poly([at(q0, 0.5, 0.25), at(q1, 0.5, 0.25), at(q1, 0.05, 0.34), at(q0, 0.05, 0.34)], c).poly([at(q0, 0.05, 0.34), at(q1, 0.05, 0.34), at(q1, 0.02, 0.345), at(q0, 0.02, 0.345)], GOLD, "me");
    }
  },
  // The guardian: black and gold armour, strips of leather, shoulders of a lioness.
  (b, sit) => {
    frame(b, INK, "#241a20");
    b.cyl(0, 0.004, 0.86, 0.147, 0.12, 0.13, "#241a20", "gl", 24);
    for (const z of [0.7, 0.75, 0.8]) b.tor(0, 0.002, z, 0.098 + Math.abs(z - 0.76) * 0.25, 0.017, z == 0.75 ? RED : DEEP, Math.PI / 2, "me");
    // On her chest, the wings of the sun.
    b.sph(0, 0.132, 0.94, 0.034, RED, "gl", 1, 0.5, 1, 14).tor(0, 0.132, 0.94, 0.036, 0.008, GOLD, 0, "me");
    two((s) => {
      for (let i = 0; i < 5; i++) b.sph(s * (0.05 + i * 0.02), 0.128 - i * 0.012, 0.945 + i * 0.007, 0.022, i % 2 ? GOLD : DEEP, "me", 0.5, 0.5, 1.5 - i * 0.12, 8);
    });
    if (sit) return seat(b, INK, RED);
    ring(12, (a, i) => {
      const [x, y] = [Math.sin(a), Math.cos(a) * 0.88];
      b.at(0, 0, 0, 0, 1, () => {
        b.rod([x * 0.13, y * 0.13, 0.64], [x * 0.185, y * 0.185, 0.41], 0.03, i % 2 ? WINE : INK, "m", 8).sph(x * 0.187, y * 0.187, 0.405, 0.029, GOLD, "me", 1, 1, 0.8, 8);
      });
    });
    drape(b, 0, 0.42, 0.42, RED, 0.12, 0.16);
    drape(b, Math.PI, 1.3, 0.6, RED, 0.16, 0.14);
    belt(b);
  },
];

const leg = (b, dress, sit) => {
  if (sit) {
    // The shin alone, straight down from the knee.
    b.at(0, dress == 1 ? 0.4 : 0.37, 0, 0, 1, () => leg(b, dress, false));
    return;
  }
  const armed = dress == 2;
  if (dress != 1) {
    b.cyl(0, 0, -0.29, 0.066, 0.046, 0.31, SKIN, "m", 16).sph(0, 0.008, -0.29, 0.047, SKIN, "m", 1, 1, 1, 12).cyl(0, -0.006, -0.54, 0.047, 0.03, 0.25, SKIN, "m", 14).sph(0, -0.02, -0.37, 0.047, SKIN, "m", 0.9, 0.9, 1.6, 12);
    b.cyl(0, -0.004, -0.53, 0.05, 0.038, armed ? 0.22 : 0.13, armed ? INK : GOLD, armed ? "gl" : "me", 14);
    for (const z of armed ? [-0.53, -0.32] : [-0.53, -0.47, -0.41]) b.tor(0, -0.004, z, 0.045 + (z + 0.53) * 0.05, 0.009, armed ? GOLD : RED, Math.PI / 2, "me");
    if (armed) b.sph(0, 0.036, -0.29, 0.034, GOLD, "me", 1, 0.6, 1.1, 12);
  }
  b.box(-0.042, -0.05, -0.585, 0.084, 0.17, 0.05, SKIN, "m", 0.022).box(-0.047, -0.055, -0.6, 0.094, 0.185, 0.02, GOLD, "me", 0.006).box(-0.046, 0.045, -0.565, 0.092, 0.025, 0.036, GOLD, "me", 0.008);
};
/** An arm down along the body; `bent`: the forearm raised in front, to hold something. */
const arm = (b, dress, bent) => {
  b.sph(0, 0, -0.01, 0.058, dress == 2 ? INK : SKIN, dress == 2 ? "gl" : "m", 1, 1, 1.05, 14).cyl(0, 0, -0.24, 0.043, 0.033, 0.23, SKIN, "m", 14).sph(0, 0.004, -0.11, 0.045, SKIN, "m", 0.95, 1, 1.5, 12);
  if (dress == 2) for (const [z, r] of [[0.035, 0.074], [0, 0.082], [-0.035, 0.078]]) b.sph(0, 0, z, r, z ? GOLD : INK, z ? "me" : "gl", 1.05, 1, 0.42, 14);
  else b.tor(0, 0, -0.13, 0.047, 0.011, GOLD, Math.PI / 2, "me").tor(0, 0, -0.155, 0.045, 0.008, RED, Math.PI / 2, "gl");
  const low = () => {
    b.sph(0, 0, 0, 0.034, SKIN, "m", 1, 1, 1, 10).cyl(0, 0, -0.2, 0.033, 0.025, 0.2, SKIN, "m", 12).cyl(0, 0, -0.19, 0.034, 0.031, 0.085, GOLD, "me", 14).tor(0, 0, -0.147, 0.034, 0.008, dress == 2 ? INK : RED, Math.PI / 2, "gl").sph(0, 0.004, -0.225, 0.036, SKIN, "m", 0.9, 1, 1.15, 12);
  };
  b.mat(new T.Matrix4().compose(new T.Vector3(0, -0.24, 0), new T.Quaternion().setFromEuler(new T.Euler(bent ? -1.45 : -0.16, 0, 0)), new T.Vector3(1, 1, 1)), low);
};

const ankh = (b) => {
  b.tor(0, 0, 0.055, 0.036, 0.013, GOLD, Math.PI / 2, "me").box(-0.013, -0.013, -0.14, 0.026, 0.026, 0.165, GOLD, "me", 0.005).box(-0.013, -0.062, -0.022, 0.026, 0.124, 0.026, GOLD, "me", 0.006);
};
const staff = (b) => {
  b.cyl(0, 0, 0.03, 0.0145, 0.0145, 1.6, "#3a2018", "m", 10);
  for (const z of [0.34, 0.72, 1.18, 1.5]) b.cyl(0, 0, z, 0.021, 0.021, 0.045, GOLD, "me", 12);
  // The was: at its foot a fork, at its top the head of a beast.
  two((s) => b.rod([0, 0, 0.07], [0, s * 0.04, 0], 0.011, GOLD, "me", 8));
  b.rod([0, 0, 1.62], [0, 0.05, 1.74], 0.022, GOLD, "me", 8).sph(0, 0.055, 1.745, 0.034, GOLD, "me", 0.8, 1, 0.8, 12).rod([0, 0.06, 1.745], [0, 0.17, 1.68], 0.02, GOLD, "me", 8).sph(0, 0.17, 1.68, 0.02, GOLD, "me", 1, 1, 1, 8);
  two((s) => b.rod([s * 0.014, 0.035, 1.76], [s * 0.022, -0.02, 1.86], 0.012, GOLD, "me", 6));
  b.sph(0, 0.078, 1.752, 0.008, "#ff3b2a", "on", 2.8, 1, 1, 6);
};
const khopesh = (b) => {
  // Straight, then a wide curve: the sickle sword.
  b.cyl(0, 0, -0.05, 0.016, 0.016, 0.12, INK, "m", 10).sph(0, 0, -0.055, 0.022, GOLD, "me", 1, 1, 1, 10).cyl(0, 0, 0.065, 0.026, 0.022, 0.022, GOLD, "me", 12);
  const p = [[0, 0.08], [0, 0.17], [0, 0.26]];
  for (let i = 0; i <= 12; i++) {
    const a = -1.45 + (i / 12) * 3.0;
    p.push([0.17 + Math.sin(a) * 0.17, 0.44 + -Math.cos(a) * 0.17 + (i / 12) * 0.05]);
  }
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, c] = [p[i], p[i + 1]],
      wide = (k) => (k < 3 ? 0.013 : 0.013 + Math.sin(((k - 2) / 13) * Math.PI) * 0.026),
      d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
      n = [(c[1] - a[1]) / d, -(c[0] - a[0]) / d],
      e = (q, k, t) => [q[0] + n[0] * wide(k) * t, q[1] + n[1] * wide(k) * t];
    for (const s of [-1, 1]) b.poly([e(a, i, -1), e(c, i + 1, -1), e(c, i + 1, 1), e(a, i, 1)].map(([y, z]) => [s * 0.008, y, z]), "#f3e6bd", "me");
    b.rod([0, ...e(a, i, -1)], [0, ...e(c, i + 1, -1)], 0.01, GOLD, "me", 6).rod([0, ...e(a, i, 1)], [0, ...e(c, i + 1, 1)], 0.009, "#fff6d8", "gl", 6);
  }
};
const flame = (b) => {
  for (const [x, y, z, r, c, h] of [[0, 0, 0.07, 0.062, "#ff5a1a", 1.7], [0.03, 0.012, 0.05, 0.044, "#ff7a1f", 1.6], [-0.032, -0.008, 0.055, 0.042, "#ff7a1f", 1.7], [0, 0.008, 0.055, 0.04, "#ffb52e", 1.7], [0, 0.012, 0.04, 0.022, "#fff2b8", 1.7]]) b.sph(x, y, z, r, c, "on", 0.85, 0.85, h, 10);
  b.sph(0.012, 0, 0.2, 0.016, "#ffb52e", "on", 0.8, 0.8, 1.7, 8).halo(0, 0, 0.09, 1.5, "#a83c10");
};
const tail = (b) => {
  let p = [0, -0.12, 0.62];
  for (let i = 1; i <= 11; i++) {
    const t = i / 11,
      q = [Math.sin(t * 5) * 0.06, -0.12 - Math.sin(t * 1.9) * 0.3, 0.62 - Math.sin(t * 3.1) * 0.2 + t * t * 0.24];
    b.rod(p, q, 0.021 - t * 0.006, FUR, "m", 8);
    p = q;
  }
  b.sph(p[0], p[1], p[2] + 0.03, 0.042, "#4a2414", "m", 0.8, 0.8, 1.5, 10);
};

const H = { z: -0.125, k: 1.06 };
/** How she is when she isn't standing: [forward, up, tilt back]. */
const REST = { throne: [0.05, 0.8, 0], chair: [0, -0.04, 0], bath: [0, -0.36, 0], lie: [0, 0.5, 1.02] };
export function sekhmet(o) {
  const v = { dress: o.sd ?? 1, hair: o.sh ?? 0, blond: o.sb ?? 0, hands: o.sm ?? 0, disc: !!o.so, pose: o.pose },
    G = new T.Group(),
    I = new T.Group(),
    L = [],
    A = [],
    throne = v.pose == "throne",
    sit = throne || v.pose == "chair";
  const mk = (f) => {
    const b = new Batch();
    f(b);
    return b.group();
  };
  const head = mk((b) => b.at(0, 0, H.z, 0, H.k, () => lioness(b, { ...o, v, seated: sit })));
  const torso = mk((b) => {
    DRESS[v.dress](b, sit);
    collar(b);
    if (!sit) tail(b);
  });
  I.add(head, torso);
  for (const s of [-1, 1]) {
    const l = mk((b) => leg(b, v.dress, sit));
    l.position.set(s * (sit ? 0.08 : 0.068), 0.61, 0);
    L.push(v.pose ? new T.Group() : l);
    I.add(l);
  }
  // In the right hand, what one leans on or carries in front: that arm stays still when she walks.
  two((s) => {
    const holds = throne || (!v.pose && s < 0 && (v.hands == 0 || v.hands == 2)),
      a = mk((b) => {
        arm(b, v.dress, holds);
        if (v.hands == 1 && !v.pose) b.mat(new T.Matrix4().compose(new T.Vector3(0, -0.455, 0.045), new T.Quaternion().setFromEuler(new T.Euler(1.15, 0, 0)), new T.Vector3(1.05, 1.05, 1.05)), () => khopesh(b));
        if (v.hands == 0 && s > 0 && !v.pose) b.at(0, 0.035, -0.5, 0, 1, () => ankh(b));
        if (v.hands == 2 && s < 0 && (!v.pose || throne)) b.at(0, 0.235, -0.19, 0, 1.15, () => flame(b));
      });
    a.position.set(s * 0.187, 1.0, 0);
    a.rotation.z = s * (throne ? 0.42 : holds ? (v.hands == 0 ? 0.95 : 0.45) : 0.13);
    if (throne) a.rotation.x = -0.12;
    I.add(a);
    if (holds) A.push(new T.Group());
    else A.push(a);
    if (v.hands == 0 && s < 0 && (!v.pose || throne)) {
      const w = mk(staff);
      w.position.set(throne ? -0.33 : -0.41, throne ? -0.12 : 0, throne ? 0.36 : 0.225);
      I.add(w);
    }
  });
  const [fwd, up, back] = REST[v.pose] ?? [0, 0, 0],
    P = new T.Group();
  P.position.set(0, up, fwd);
  P.rotation.x = -back;
  P.add(I);
  G.add(P);
  I.scale.setScalar(1.12 * (v.pose ? 1 : [0.94, 1, 1.05][o.ta ?? 1]));
  G.userData = { I, L, A, torso, head, eye: [0.113 * H.k, 1.492 * H.k + H.z, 0.27 * H.k] };
  return G;
}
