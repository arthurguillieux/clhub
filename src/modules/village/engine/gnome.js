import * as T from "three";
import { DROP, readGnome, SIZES, toneOf } from "../domain/gnomes";
import { shade } from "./bricks";

/** A garden gnome (domain/gnomes.ts), around (0, 0) and looking towards +y. Glazed all over, a single stuff: a village may be full of them. */

const GOLD = "#e2b04a",
  WOOD = "#9a6a42",
  STEEL = "#c9ced8",
  INK = "#241d2b";
/** Tapering beads along a curve: `at(u)` gives [x, y, z, radius] from 0 to 1. */
function trail(b, n, c, at, seg = 9) {
  for (let i = 0; i < n; i++) {
    const [x, y, z, r] = at(i / (n - 1));
    b.sph(x, y, z, r, c, "gl", 1, 1, 1, seg);
  }
}

// ───────── Hats, from the top of the forehead ─────────

/** A ring around him, cheaper than a torus: gardens may be full of them. */
const ring = (b, z, r, h, c, k = "gl") => b.cyl(0, 0, z - h / 2, r, r, h, c, k, 16);
const brim = (b, c) => ring(b, 0.008, 0.172, 0.04, shade(c, 0.88));
const HATS = [
  (b, c) => brim(b, c).cyl(0, 0, 0, 0.012, 0.155, 0.46, c, "gl", 16).sph(0, 0, 0.46, 0.018, c, "gl", 1, 1, 1, 6),
  (b, c) => {
    brim(b, c);
    trail(b, 13, c, (u) => [Math.sin(u * 5.2) * 0.07 * u, -u * 0.03, u * 0.47, 0.15 * (1 - u) + 0.018]);
  },
  (b, c) => brim(b, c).cyl(0, 0, 0, 0.012, 0.155, 0.82, c, "gl", 16).sph(0, 0, 0.83, 0.032, GOLD, "gl", 1, 1, 1, 8),
  (b, c) => {
    brim(b, c);
    trail(b, 17, c, (u) => [Math.sin(u * 2.5) * 0.26 * u + u * 0.1, -0.02 * u, Math.sin(Math.min(1, u * 1.25) * 2.3) * 0.31, 0.15 * (1 - u) + 0.026]);
    b.sph(0.256, -0.02, 0.16, 0.05, "#ffffff", "gl", 1, 1, 1, 9);
  },
  (b, c) => {
    b.cap(0, 0, -0.02, 0.27, c, 0.5, 0, "gl").cyl(0, 0, -0.035, 0.265, 0.17, 0.03, "#f6ead2", "gl", 20);
    for (const [a, e] of [[0.4, 0.45], [1.9, 0.35], [3.3, 0.5], [4.7, 0.4], [1.2, 0.95], [3.9, 1], [5.7, 0.85]]) b.sph(Math.cos(a) * Math.cos(e) * 0.255, Math.sin(a) * Math.cos(e) * 0.255, Math.sin(e) * 0.255 - 0.02, 0.035, "#ffffff", "gl", 1, 1, 0.6, 7);
  },
  (b, c) => b.cyl(0, 0, -0.02, 0.165, 0.18, 0.17, c, "gl", 20).cyl(0, 0, -0.03, 0.193, 0.193, 0.02, shade(c, 0.75), "gl", 18).rod([0.17, 0, 0.07], [0.46, -0.05, 0.1], 0.02, INK, "gl", 8),
  (b, c) => b.cyl(0, 0, -0.012, 0.27, 0.29, 0.022, "#e8c878", "gl", 20).cyl(0, 0, 0, 0.125, 0.155, 0.14, "#efd48c", "gl", 18).cyl(0, 0, 0.012, 0.155, 0.158, 0.04, c, "gl", 18),
  (b, c) => {
    b.cap(0, 0, 0, 0.165, c, 0.5, 0, "gl").cyl(0, 0, -0.022, 0.176, 0.176, 0.062, shade(c, 1.3), "gl", 16).sph(0, 0, 0.225, 0.065, "#ffffff", "gl", 1, 1, 1, 9);
  },
];

// ───────── Beards, from the chin ─────────

const whiskers = (b, c) => [-1, 1].forEach((s) => trail(b, 4, c, (u) => [s * (0.03 + u * 0.12), 0.135 - u * 0.03, 0.055 + Math.sin(u * 3) * 0.012 - u * 0.01, 0.037 - u * 0.022], 6));
const BEARDS = [
  (b, c) => trail(b, 7, c, (u) => [0, 0.066 + Math.sin(u * 2.4) * 0.09, -0.012 - u * 0.27, 0.118 - u * 0.09], 9),
  (b, c) => b.sph(0, 0.1, -0.05, 0.145, c, "gl", 1.05, 0.75, 0.95, 12),
  (b, c) => {
    b.sph(0, 0.085, 0, 0.125, c, "gl", 1, 0.72, 0.85, 11);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.sph(s * 0.022, 0.15 + Math.sin(i * 0.6) * 0.03, -0.085 - i * 0.045 + (s > 0 ? 0.02 : 0), 0.042 - i * 0.004, c, "gl", 1, 0.8, 1, 7);
    b.sph(0, 0.165, -0.31, 0.024, "#d9343f", "gl", 1.3, 1, 0.8, 6).sph(0, 0.165, -0.345, 0.026, c, "gl", 1, 0.8, 1.3, 6);
  },
  (b, c) => {
    b.sph(0, 0.085, 0.005, 0.128, c, "gl", 1, 0.72, 0.8, 11);
    for (const s of [-1, 1]) trail(b, 6, c, (u) => [s * (0.04 + u * 0.09), 0.125 + u * 0.045, -0.04 - u * 0.2 + u * u * 0.05, 0.07 - u * 0.055], 7);
  },
  (b, c) => [-1, 1].forEach((s) => trail(b, 7, c, (u) => [s * (0.02 + u * 0.17), 0.14 - u * 0.03, 0.05 - Math.sin(u * 2) * 0.045 + u * u * 0.09, 0.042 - u * 0.03], 8)),
  (b, c, skin) => b.sph(0, 0.115, -0.012, 0.05, shade(skin, 1.04), "gl", 1.2, 0.8, 0.8, 8),
];

// ───────── Faces ─────────

const eye = (b, s, r = 0.022) => b.sph(s * 0.058, 0.133, 0.1, r, INK, "gl", 0.85, 0.6, 1.15, 7).sph(s * 0.058 + 0.007, 0.142, 0.113, 0.006, "#ffffff", "gl", 1, 1, 1, 4);
const shut = (b, s, up = 1) => b.rod([s * 0.036, 0.137, 0.1], [s * 0.058, 0.14, 0.1 + up * 0.014], 0.0065, INK, "gl", 5).rod([s * 0.058, 0.14, 0.1 + up * 0.014], [s * 0.082, 0.128, 0.1], 0.0065, INK, "gl", 5);
const brow = (b, s, c, inner, outer) => b.rod([s * 0.028, 0.139, 0.14 + inner], [s * 0.088, 0.12, 0.14 + outer], 0.012, c, "gl", 6);
const FACES = [
  (b, c) => [-1, 1].forEach((s) => (eye(b, s), brow(b, s, c, 0.004, 0.002))),
  (b, c) => [-1, 1].forEach((s) => (eye(b, s, 0.019), brow(b, s, c, -0.018, 0.012))),
  (b, c) => [-1, 1].forEach((s) => (shut(b, s, -1), brow(b, s, c, 0.004, -0.004))),
  (b, c) => (eye(b, -1), shut(b, 1), brow(b, -1, c, 0.008, 0.008), brow(b, 1, c, -0.006, -0.002)),
  (b, c) => [-1, 1].forEach((s) => (b.sph(s * 0.06, 0.118, 0.105, 0.037, "#ffffff", "gl", 1, 0.7, 1.1, 9), b.sph(s * 0.058, 0.143, 0.105, 0.014, INK, "gl", 1, 0.6, 1, 6), brow(b, s, c, 0.028, 0.024))),
  (b) => {
    for (const s of [-1, 1]) b.sph(s * 0.06, 0.13, 0.105, 0.046, "#17141c", "gl", 1.05, 0.42, 0.85, 10).rod([s * 0.1, 0.115, 0.115], [s * 0.145, 0.02, 0.115], 0.008, "#17141c", "gl", 5);
    b.rod([-0.03, 0.148, 0.12], [0.03, 0.148, 0.12], 0.008, "#17141c", "gl", 5);
  },
];

// ───────── What he wears: his round body is 0.2 wide, its middle at z = 0 ─────────

const WIDE = 0.2;
/** On the front of his coat, at an angle and a height. */
const on = (a, z, f) => {
  const r = Math.sqrt(Math.max(0, 1 - (z / 0.23) ** 2)) * WIDE;
  f(Math.sin(a) * r, Math.cos(a) * r, z);
};
const COATS = [
  () => {},
  (b, c, d) => [0.1, 0.02, -0.12].forEach((z) => on(0, z, (x, y, h) => b.sph(x, y, h, 0.022, d, "gl", 1, 0.6, 1, 7))),
  (b, c, d) => [-0.15, -0.01, 0.075, 0.15].forEach((z) => ring(b, z, Math.sqrt(1 - (z / 0.23) ** 2) * WIDE + 0.004, 0.032, d)),
  (b, c, d) => [[0, 0.09], [0.75, 0.03], [-0.75, 0.03], [0.35, -0.13], [-0.4, -0.13], [1.4, 0.12], [-1.4, 0.12], [2.2, 0.02], [-2.2, 0.02], [3.1, 0.1], [1.5, -0.12], [-1.5, -0.12]].forEach(([a, z]) => on(a, z, (x, y, h) => b.sph(x, y, h, 0.026, d, "gl", 1, 1, 1, 6))),
  (b, c, d) => {
    b.sph(0, 0, -0.045, 0.205, d, "gl", 1, 1, 0.88, 14).box(-0.1, 0.13, -0.02, 0.2, 0.07, 0.13, d, "gl", 0.02).box(-0.045, 0.198, 0.02, 0.09, 0.012, 0.06, shade(d, 0.82), "gl", 0.006);
    for (const s of [-1, 1]) b.rod([s * 0.08, 0.175, 0.1], [s * 0.1, 0.02, 0.2], 0.016, d, "gl", 6).sph(s * 0.08, 0.203, 0.09, 0.014, GOLD, "gl", 1, 0.6, 1, 6);
  },
  (b, c, d) => {
    for (const s of [-1, 1]) b.sph(s * 0.032, 0.178, 0.055, 0.042, d, "gl", 1, 0.6, 1, 9);
    b.slab([[-0.068, 0.19, 0.045], [0.068, 0.19, 0.045], [0, 0.2, -0.045]], 0.035, d, "gl", d);
  },
];

// ───────── What he has with him: standing on its hand, at (0, 0) ─────────

const HELD = [
  () => {},
  (b) => b.rod([0, 0, -0.34], [0, 0, 0.26], 0.016, WOOD, "gl", 7).box(-0.045, -0.012, 0.25, 0.09, 0.024, 0.03, WOOD, "gl", 0.008).box(-0.06, -0.012, -0.46, 0.12, 0.024, 0.16, STEEL, "gl", 0.012),
  (b, d) => b.cyl(0, 0, -0.2, 0.075, 0.085, 0.14, d, "gl", 14).tor(0, 0, -0.06, 0.06, 0.012, d, 0, "gl", Math.PI).rod([0.06, 0, -0.16], [0.17, 0, -0.05], 0.015, d, "gl", 7).cyl(0.18, 0, -0.055, 0.032, 0.018, 0.03, shade(d, 1.2), "gl", 10),
  (b) => b.tor(0, 0, -0.03, 0.035, 0.008, INK, 0, "gl").cyl(0, 0, -0.09, 0.02, 0.06, 0.035, INK, "gl", 8).cyl(0, 0, -0.19, 0.045, 0.045, 0.1, "#ffd27a", "on", 8).cyl(0, 0, -0.21, 0.055, 0.06, 0.025, INK, "gl", 8).halo(0, 0, -0.14, 0.7, "#a8702a"),
  (b) => b.rod([0, -0.06, -0.12], [0.02, 0.36, 0.46], 0.011, WOOD, "gl", 6).rod([0.02, 0.36, 0.46], [0.02, 0.37, 0.02], 0.0035, "#ffffff", "gl", 4).sph(0.02, 0.37, 0.0, 0.03, "#ff8a5a", "gl", 1, 0.55, 0.75, 8).slab([[0.02, 0.37, 0.02], [0.02, 0.4, 0.05], [0.02, 0.34, 0.05]], 0.012, "#ff8a5a", "gl"),
  (b) => {
    b.rod([0, 0, -0.32], [0, 0, 0.24], 0.013, "#4f9a4a", "gl", 6).sph(0.05, 0, -0.02, 0.045, "#4f9a4a", "gl", 1.2, 0.35, 0.7, 7);
    for (let i = 0; i < 10; i++) b.sph(Math.cos(i * 0.628) * 0.085, 0.022, 0.3 + Math.sin(i * 0.628) * 0.085, 0.036, "#ffc93a", "gl", 1, 0.4, 1, 6);
    b.sph(0, 0.03, 0.3, 0.06, "#6b4226", "gl", 1, 0.5, 1, 10);
  },
  (b) => b.cyl(0, 0, -0.05, 0.052, 0.055, 0.12, "#f2b640", "gl", 12).tor(0.062, 0, 0.01, 0.034, 0.012, "#f2b640", 0, "gl").sph(0, 0, 0.075, 0.055, "#ffffff", "gl", 1, 1, 0.6, 9).sph(0.03, 0.03, 0.09, 0.028, "#ffffff", "gl", 1, 1, 1, 6),
  (b) => b.mat(new T.Matrix4().makeRotationZ(-0.95), () => b.sph(0, 0.03, -0.12, 0.09, "#c9844a", "gl", 1, 0.42, 1, 12).sph(0, 0.03, -0.01, 0.068, "#c9844a", "gl", 1, 0.45, 1, 10).cyl(0, 0.06, -0.075, 0.024, 0.024, 0.001, INK, "gl", 6).sph(0, 0.062, -0.08, 0.028, INK, "gl", 1, 0.3, 1, 8).box(-0.014, 0.03, 0.03, 0.028, 0.022, 0.22, WOOD, "gl", 0.004).box(-0.024, 0.024, 0.24, 0.048, 0.028, 0.055, WOOD, "gl", 0.008)),
  (b) => {
    b.box(-0.07, -0.02, -0.02, 0.14, 0.045, 0.07, INK, "gl", 0.02);
    for (const s of [-1, 1]) b.sph(s * 0.07, 0, -0.01, 0.036, INK, "gl", 1, 0.8, 1.2, 8);
    for (const [x, z, c] of [[0.045, 0.03, "#ff5a5a"], [0.062, 0.012, "#5ad08a"], [-0.045, 0.02, "#e8e8f0"]]) b.sph(x, 0.027, z, 0.011, c, "gl", 1, 0.6, 1, 6);
  },
  (b) => b.box(-0.02, -0.007, 0.06, 0.04, 0.014, 0.4, STEEL, "gl", 0.006).slab([[-0.02, 0, 0.46], [0.02, 0, 0.46], [0, 0, 0.51]], 0.014, STEEL, "gl", STEEL).box(-0.075, -0.018, 0.035, 0.15, 0.036, 0.03, GOLD, "gl", 0.01).rod([0, 0, -0.05], [0, 0, 0.04], 0.015, WOOD, "gl", 7).sph(0, 0, -0.06, 0.022, GOLD, "gl", 1, 1, 1, 7),
];

// ───────── What he stands on: returns how high ─────────

const blades = (b, n, r, c) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = r * (0.72 + ((i * 7) % 5) * 0.055);
    b.cyl(Math.cos(a) * q, Math.sin(a) * q, 0.02, 0.002, 0.014, 0.09 + ((i * 3) % 4) * 0.02, i % 3 ? c : shade(c, 1.2), "gl", 4);
  }
};
const BASES = [
  () => 0,
  (b) => (b.cyl(0, 0, 0, 0.29, 0.34, 0.035, "#5fa04e", "gl", 16), blades(b, 13, 0.33, "#6fb257"), b.sph(0.24, 0.12, 0.05, 0.028, "#ffffff", "gl", 1, 1, 0.6, 6).sph(0.24, 0.12, 0.068, 0.012, "#ffd23f", "gl", 1, 1, 1, 5), 0.035),
  (b) => (b.cyl(0, 0, 0, 0.27, 0.32, 0.2, "#8a5a35", "gl", 14).cyl(0, 0, 0.2, 0.255, 0.27, 0.012, "#e3bd84", "gl", 18).tor(0, 0, 0.212, 0.16, 0.005, "#b98a55", Math.PI / 2, "gl").tor(0, 0, 0.212, 0.08, 0.005, "#b98a55", Math.PI / 2, "gl"), b.sph(0.3, 0.08, 0.1, 0.04, "#d9343f", "gl", 1, 1, 0.55, 8).cyl(0.3, 0.08, 0.05, 0.012, 0.014, 0.06, "#f6ead2", "gl", 6), 0.21),
  (b) => ([[0, 0, 0.23, "#b9bcc4"], [0.22, 0.08, 0.14, "#a4a8b2"], [-0.2, 0.12, 0.15, "#cfd0d4"], [-0.14, -0.2, 0.15, "#9aa0ac"], [0.14, -0.18, 0.16, "#c4c0b8"]].forEach(([x, y, r, c]) => b.sph(x, y, 0, r, c, "gl", 1, 1, 0.42, 10)), 0.085),
  (b) => (b.cyl(0, 0, 0, 0.31, 0.34, 0.06, GOLD, "gl", 24).cyl(0, 0, 0.06, 0.25, 0.27, 0.09, GOLD, "gl", 24).cyl(0, 0, 0.15, 0.29, 0.29, 0.025, shade(GOLD, 1.15), "gl", 24), 0.175),
  (b) => {
    b.cyl(0, 0, 0, 0.35, 0.34, 0.025, "#4f9a5a", "gl", 22);
    for (let i = 0; i < 7; i++) b.rod([0, 0, 0.026], [Math.cos(i * 0.9) * 0.33, Math.sin(i * 0.9) * 0.33, 0.026], 0.005, "#7fc07a", "gl", 4);
    for (let i = 0; i < 7; i++) b.sph(0.26 + Math.cos(i * 0.9) * 0.05, 0.14 + Math.sin(i * 0.9) * 0.05, 0.055, 0.032, "#ffb3d0", "gl", 0.8, 0.8, 1.3, 6);
    b.sph(0.26, 0.14, 0.06, 0.026, "#ffe26a", "gl", 1, 1, 1, 6);
    return 0.03;
  },
];

// ───────── Himself ─────────

const arm = (b, c, skin, s, elbow, hand) => {
  b.rod([s * 0.15, 0, 0.13], elbow, 0.052, c, "gl", 7).sph(...elbow, 0.053, c, "gl", 1, 1, 1, 7).rod(elbow, hand, 0.05, c, "gl", 7);
  b.sph(...hand, 0.05, skin, "gl", 1, 1, 1, 7);
};
/** By pose: how high his middle is, his legs, where his hands go: left, then the one that holds (its elbow, itself). */
const POSES = [
  { up: 0.36, legs: "stand", l: [[-0.24, 0.03, 0.02], [-0.2, 0.12, -0.08]], r: [[0.25, 0.06, 0.03], [0.25, 0.19, 0.04]] },
  { up: 0.36, legs: "stand", l: [[-0.27, 0.02, 0.2], [-0.3, 0.05, 0.36]], r: [[0.27, 0.02, 0.2], [0.3, 0.05, 0.36]] },
  { up: 0.2, legs: "sit", l: [[-0.24, 0.05, 0.0], [-0.17, 0.17, -0.07]], r: [[0.25, 0.08, 0.03], [0.23, 0.2, 0.05]] },
  { up: 0.22, legs: "cross", l: [[-0.25, 0.07, -0.01], [-0.24, 0.2, -0.05]], r: [[0.25, 0.07, -0.01], [0.24, 0.2, -0.05]] },
  { up: 0.36, legs: "stand", l: [[-0.23, 0.04, 0.04], [-0.13, 0.18, 0]], r: [[0.24, -0.04, 0.24], [0.17, 0.0, 0.36]] },
];
const LEGS = {
  stand: (b, d, boot) => {
    for (const s of [-1, 1]) b.cyl(s * 0.085, 0, -0.29, 0.085, 0.075, 0.18, d, "gl", 10).sph(s * 0.09, 0.045, -0.315, 0.075, boot, "gl", 0.95, 1.5, 0.62, 10);
  },
  sit: (b, d, boot) => {
    for (const s of [-1, 1]) b.rod([s * 0.09, 0.05, -0.12], [s * 0.12, 0.29, -0.12], 0.072, d, "gl", 10).sph(s * 0.125, 0.33, -0.09, 0.075, boot, "gl", 0.9, 0.7, 1.45, 10);
  },
  cross: (b, d, boot) => {
    for (const s of [-1, 1]) {
      const y = s > 0 ? 0.03 : 0;
      trail(b, 5, d, (u) => [s * (0.1 + u * 0.15), 0.04 + u * 0.11, -0.13 - u * 0.02, 0.08 - u * 0.012], 9);
      trail(b, 5, d, (u) => [s * (0.25 - u * 0.24), 0.15 + u * 0.1 + y * u, -0.15 - u * 0.005, 0.067 - u * 0.008], 9);
      b.sph(-s * 0.075, 0.265 + y, -0.15, 0.062, boot, "gl", 1.45, 0.95, 0.85, 9);
    }
  },
};
/** `clay`: not painted yet, all of that colour. */
export function gnome(b, code, clay) {
  const g = readGnome(code),
    c = (k) => clay ?? toneOf(k, g[k]),
    skin = c("skin"),
    coat = c("coatTone"),
    legs = c("legsTone"),
    hair = c("beardTone"),
    pose = POSES[g.pose];
  b.at(0, 0, 0, 0, SIZES[g.size], () => {
    const z = BASES[g.base](b);
    const figure = () => {
      LEGS[pose.legs](b, legs, clay ?? INK);
      b.sph(0, 0, 0, WIDE, coat, "gl", 1, 1, 1.15, 14).cyl(0, 0, -0.088, 0.203, 0.198, 0.042, clay ?? INK, "gl", 16).box(-0.036, 0.192, -0.1, 0.072, 0.02, 0.066, clay ?? GOLD, "gl", 0.008);
      COATS[g.coat](b, coat, legs);
      arm(b, coat, skin, -1, ...pose.l);
      arm(b, coat, skin, 1, ...pose.r);
      // His head, large as it should be.
      b.at(0, 0.01, 0.27, 0, 1.12, () => {
        b.sph(0, 0, 0.08, 0.15, skin, "gl", 1, 0.95, 0.95, 13);
        for (const s of [-1, 1]) b.sph(s * 0.152, 0, 0.075, 0.036, skin, "gl", 0.6, 1, 1.25, 6).sph(s * 0.095, 0.108, 0.055, 0.026, clay ?? shade(skin, 0.9), "gl", 1, 0.5, 0.8, 6);
        if (g.beard < 4) whiskers(b, hair);
        BEARDS[g.beard](b, hair, skin);
        if (!clay) FACES[g.face](b, g.beard == 5 ? "#6b4226" : hair);
        b.sph(0, 0.158, 0.07, 0.042, clay ?? shade(skin, 0.93), "gl", 1.05, 0.9, 0.9, 9);
        b.at(0, -0.022, 0.172, 0, 1, () => HATS[g.hat](b, c("hatTone")));
      });
    };
    if (g.pose == 4) {
      // On his side, his head in his hand; what he has with him stands before him.
      b.mat(new T.Matrix4().compose(new T.Vector3(-0.22, z + 0.23, 0), new T.Quaternion().setFromEuler(new T.Euler(0, 0, -1.18)), new T.Vector3(0.85, 0.85, 0.85)), figure);
      // It never goes into the ground.
      b.at(-0.24, 0.27, z + DROP[g.held] * 0.9, 0, 0.9, () => HELD[g.held](b, legs));
    } else
      b.at(0, 0, z + pose.up, 0, 1, () => {
        figure();
        const [x, y, h] = pose.r[1];
        b.at(x, y, Math.max(h, DROP[g.held] - pose.up), 0, 1, () => HELD[g.held](b, legs));
      });
  });
}
