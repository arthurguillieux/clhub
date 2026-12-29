import * as T from "three";
import { PLOT } from "../domain/lots";
import { HOLE, LADDER, MARELLE, SAND, SEESAW, SLIDE, SPIN, SWINGS, TREE, WIRE, CAT_HOUSE, GAMES, PARENTS, PORTRAIT, isGate, playAt } from "../domain/playground";
import { shade } from "./bricks";
import { string } from "./festive";
import { lampPost } from "./nature";
import { world } from "./state";

/** The children's park (domain/playground.ts): what stands there for good. What moves is in playthings.js. */
const WOOD = "#b98350";
const DARK = "#8a5a34";
const PLANK = "#d9a56c";
export const REDS = "#ef6a5b";
const SUN = "#f7c948";
const SEA = "#3fb8af";
const SKY = "#6fb7e8";
const GRAPE = "#a784d6";
const GAY = [REDS, SUN, SEA, SKY, GRAPE];
const ROPE = "#e8d9b0";

/** A stain of soft ground, in one colour, under each game. */
function stain(b, m, x, y, r, c, z) {
  const col = m.snow ? shade("#ffffff", 0.97) : c;
  for (const [u, v, k] of [[0, 0, 1], [0.55, 0.3, 0.72], [-0.5, 0.42, 0.7], [0.1, -0.5, 0.75]]) b.cyl(x + u * r, y + v * r, 0, r * k, r * k, 0.1 + z + k * 0.001, col, "m", 30);
}

/** Pickets of every colour, rounded, never the same height. */
function fence(b, m) {
  const put = (x, y, i, along) => {
    const h = 0.52 + ((i * 7) % 5) * 0.035,
      c = GAY[i % 5];
    b.box(x - (along ? 0.11 : 0.045), y - (along ? 0.045 : 0.11), 0.02, along ? 0.22 : 0.09, along ? 0.09 : 0.22, h, c, "m", 0.03).sph(x, y, h + 0.03, 0.11, c, "m", along ? 1 : 0.42, along ? 0.42 : 1, 0.8, 8);
    if (m.snow) b.sph(x, y, h + 0.13, 0.09, "#ffffff", "sn", 1, 1, 0.5, 6);
  };
  let i = 0;
  for (const [side, along] of [["n", 1], ["s", 1], ["w", 0], ["e", 0]])
    for (let p = 0.35; p < PLOT - 0.2; p += 0.36, i++) {
      if (isGate(side, Math.floor(p))) continue;
      const q = side == "n" || side == "w" ? 0.28 : PLOT - 0.28;
      put(along ? p : q, along ? q : p, i, along);
    }
  // The way in, from the Agora: two posts, an arch, and what it is called.
  const [x0, x1, y] = [6, 10, PLOT - 0.28];
  for (const x of [x0, x1]) b.cyl(x, y, 0, 0.13, 0.16, 2.35, WOOD, "m", 10).sph(x, y, 2.45, 0.2, x == x0 ? SUN : SEA, "m");
  const N = 14;
  for (let k = 0; k < N; k++) {
    const at = (u) => [x0 + (x1 - x0) * u, y, 2.3 + Math.sin(u * Math.PI) * 0.75];
    b.rod(at(k / N), at((k + 1) / N), 0.075, GAY[k % 5], "m", 8);
  }
  if (m.dec == "noel" || m.dec == "nye") string(b, [x0, y + 0.1, 2.3], [x1, y + 0.1, 2.3], -0.5, 12);
}

/** The great tree, its hut, the ladder to climb up, the wire to come down. */
function tree(b, m) {
  const { x, y, deck: z } = TREE,
    bark = "#8d6242";
  b.cyl(x, y, 0, 0.62, 1.05, z + 0.4, bark, "m", 12).cyl(x, y, z + 0.4, 0.42, 0.62, 2.4, bark, "m", 12);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3;
    b.rod([x + Math.cos(a) * 0.7, y + Math.sin(a) * 0.7, 0.55], [x + Math.cos(a) * 1.55, y + Math.sin(a) * 1.55, 0.02], 0.2, shade(bark, 0.94), "m", 7);
  }
  // What hides whoever is behind goes apart: the hut and its floor, then the leaves.
  const loft = (b) => {
  // Boughs that carry the floor, and those that carry the leaves.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.4;
    b.rod([x, y, z - 1.1], [x + Math.cos(a) * 1.75, y + Math.sin(a) * 1.75, z - 0.08], 0.11, bark, "m", 7);
  }
  for (const [u, v, w] of [[-1.6, -0.9, 2.9], [0.2, -1.7, 3.0], [-1.0, 0.9, 2.8], [1.0, -0.6, 3.1]]) b.rod([x, y, z + 1.6], [x + u, y + v, z + w], 0.15, bark, "m", 7);
  // The floor: planks, and the railing of rope on the sides one could fall from.
  const { x0, y0, x1, y1 } = TREE.floor;
  for (let k = 0, u = x0; u < x1 - 0.01; k++, u += 0.4) b.box(u + 0.012, y0, z - 0.1, 0.376, y1 - y0, 0.11, shade(PLANK, 0.93 + ((k * 3) % 4) * 0.04), "m", 0.015);
  b.box(x0, y0, z - 0.22, x1 - x0, 0.12, 0.14, DARK, "m", 0.02).box(x0, y1 - 0.12, z - 0.22, x1 - x0, 0.12, 0.14, DARK, "m", 0.02);
  const rail = (p, q) => {
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.85)),
      at = (i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n];
    for (let i = 0; i <= n; i++) b.cyl(...at(i), z, 0.05, 0.06, 0.78, WOOD, "m", 7).sph(...at(i), z + 0.8, 0.07, WOOD, "m", 1, 1, 1, 7);
    for (let i = 0; i < n; i++) for (const h of [0.34, 0.68]) b.rod([...at(i), z + h], [...at(i + 1), z + h], 0.026, ROPE, "m", 5);
  };
  rail([x0 + 0.08, y0 + 0.08], [x1 - 0.08, y0 + 0.08]);
  rail([x0 + 0.08, y0 + 0.08], [x0 + 0.08, y1 - 0.08]);
  rail([x0 + 0.08, y1 - 0.08], [LADDER.x - 0.42, y1 - 0.08]);
  rail([x1 - 0.08, y0 + 0.08], [x1 - 0.08, WIRE.from[1] - 0.6]);
  rail([x1 - 0.08, WIRE.from[1] + 0.6], [x1 - 0.08, y1 - 0.08]);
  // The hut: boards that don't quite line up, a round window, and a roof a little askew.
  const h = TREE.hut,
    [w, d, t] = [h.x1 - h.x0, h.y1 - h.y0, 1.42];
  const wall = (u, v, ww, dd, zz, hh, i) => b.box(u, v, z + zz, ww, dd, hh, shade(WOOD, 0.95 + ((i * 5) % 4) * 0.05), "m", 0.015);
  for (let i = 0; i < 6; i++) {
    const zz = i * (t / 6),
      hh = t / 6 - 0.014;
    wall(h.x0, h.y0, w, 0.09, zz, hh, i);
    wall(h.x0, h.y0, 0.09, d, zz, hh, i + 1);
    // To the south, the round window; to the east, the door.
    if (i == 2 || i == 3) wall(h.x0, h.y1 - 0.09, w * 0.32, 0.09, zz, hh, i + 2), wall(h.x1 - w * 0.32, h.y1 - 0.09, w * 0.32, 0.09, zz, hh, i + 3);
    else wall(h.x0, h.y1 - 0.09, w, 0.09, zz, hh, i + 2);
    if (i < 5) wall(h.x1 - 0.09, h.y0, 0.09, d * 0.28, zz, hh, i), wall(h.x1 - 0.09, h.y1 - d * 0.28, 0.09, d * 0.28, zz, hh, i + 2);
    else wall(h.x1 - 0.09, h.y0, 0.09, d, zz, hh, i);
  }
  const [cx, cy] = [(h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2];
  b.tor(cx, h.y1 + 0.01, z + t * 0.5, 0.33, 0.055, SUN, 0, "m").box(cx - 0.4, h.y1 - 0.07, z + t * 0.5 - 0.3, 0.8, 0.03, 0.6, m.lit ? "#ffdf8a" : "#6b4a32", m.lit ? "on" : "m", 0);
  if (m.lit) b.halo(cx, h.y1 + 0.3, z + t * 0.5, 2.6, "#a8702c");
  // The roof: two slopes, shingles of three reds.
  const roof = m.snow ? ["#ffffff", "#f3f6fb", "#ffffff"] : [REDS, "#e25a4d", "#f47c6b"];
  for (let i = 0; i < 5; i++) {
    const u = i / 5,
      half = (d / 2 + 0.28) * (1 - u),
      zz = z + t - 0.02 + u * 0.86;
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) b.box(h.x0 - 0.2 + (k * (w + 0.4)) / 5 + 0.01, cy + (s > 0 ? half - 0.34 : -half), zz, (w + 0.4) / 5 - 0.02, 0.34, 0.16, roof[(i + k) % 3], m.snow ? "sn" : "m", 0.03);
    b.box(h.x0, cy - half + 0.12, zz - 0.02, 0.09, Math.max(0.05, half * 2 - 0.24), 0.18, WOOD, "m", 0.01).box(h.x1 - 0.09, cy - half + 0.12, zz - 0.02, 0.09, Math.max(0.05, half * 2 - 0.24), 0.18, WOOD, "m", 0.01);
  }
  b.box(h.x0 - 0.22, cy - 0.09, z + t + 0.86, w + 0.44, 0.18, 0.1, DARK, "m", 0.03);
  // Its flag, and a lantern by the door.
  b.cyl(h.x1 - 0.1, cy, z + t + 0.9, 0.025, 0.03, 0.95, DARK, "m", 6).poly([[h.x1 - 0.1, cy, z + t + 1.82], [h.x1 - 0.1, cy, z + t + 1.42], [h.x1 + 0.52, cy, z + t + 1.62]], SEA, "m").poly([[h.x1 - 0.1, cy, z + t + 1.42], [h.x1 - 0.1, cy, z + t + 1.82], [h.x1 + 0.52, cy, z + t + 1.62]], SEA, "m");
  b.sph(h.x1 + 0.1, h.y0 + 0.2, z + 1.2, 0.1, m.lit ? "#ffd98a" : "#fff3d0", m.lit ? "on" : "gl");
  // The ladder, under a gap of the railing.
  for (const s of [-0.26, 0.26]) b.rod([LADDER.x + s, y1 + 0.62, 0], [LADDER.x + s, y1 - 0.02, z + 0.62], 0.05, WOOD, "m", 7);
  for (let i = 1; i < 10; i++) {
    const u = i / 10.6;
    b.rod([LADDER.x - 0.26, y1 + 0.62 - u * 0.64, u * (z + 0.62)], [LADDER.x + 0.26, y1 + 0.62 - u * 0.64, u * (z + 0.62)], 0.035, GAY[i % 5], "m", 6);
  }
  };
  // A tyre hangs from a bough, for whoever passes.
  b.rod([x - 2.1, y + 1.4, z - 0.1], [x - 2.1, y + 1.4, 1.02], 0.022, ROPE, "m", 5).tor(x - 2.1, y + 1.4, 0.7, 0.27, 0.1, "#3c4048", 0, "m");
  // The leaves, high above the hut: apart, so that they thin out when one is up there.
  const leaves = (b) => {
    const g = m.snow ? ["#dfeee6", "#ffffff", "#cfe3d8"] : m.dec == "hall" ? ["#d9822b", "#c9662a", "#e3a53b"] : ["#5fae58", "#4e9b4d", "#74c069"];
    for (const [i, [u, v, w, r]] of [[-1.7, -1.1, 3.2, 1.55], [0.3, -1.9, 3.4, 1.6], [-0.2, -0.2, 4.35, 1.85], [1.4, -0.9, 3.7, 1.3], [-1.5, 0.75, 3.5, 1.25], [0.9, 0.5, 4.3, 1.2], [-2.3, -0.2, 4.0, 1.1]].entries()) b.sph(x + u, y + v, z + w, r, g[i % 3], m.snow ? "sn" : "m", 1, 1, 0.84, 9);
  };
  return { loft, leaves };
}

function wire(b, m) {
  const [x0, y0, z0] = WIRE.from,
    [x1, y1, z1] = WIRE.to;
  // The post at the end, its two stays, and the tyre that stops one gently.
  b.cyl(x1 + 0.45, y1, 0, 0.12, 0.15, z1 + 0.28, WOOD, "m", 10).sph(x1 + 0.45, y1, z1 + 0.32, 0.17, SUN, "m");
  for (const s of [-1, 1]) b.rod([x1 + 0.45, y1, z1], [x1 + 0.95, y1 + s * 0.85, 0], 0.05, WOOD, "m", 7);
  b.tor(x1 + 0.24, y1, z1 - 0.55, 0.24, 0.09, "#3c4048", 0, "m");
  // At the start it hangs from a beam above the floor.
  for (const s of [-0.55, 0.55]) b.cyl(x0 - 0.12, y0 + s, TREE.deck, 0.06, 0.07, z0 - TREE.deck + 0.12, WOOD, "m", 8);
  b.rod([x0 - 0.12, y0 - 0.66, z0 + 0.1], [x0 - 0.12, y0 + 0.66, z0 + 0.1], 0.07, DARK, "m", 8);
  const N = 16,
    at = (u) => [x0 + (x1 + 0.45 - x0) * u, y0 + (y1 - y0) * u, z0 + (z1 - z0) * u - Math.sin(u * Math.PI) * 0.16];
  for (let i = 0; i < N; i++) b.rod(at(i / N), at((i + 1) / N), 0.024, "#5a6270", "me", 5);
  b.box(x1 - 1.5, y1 - 0.8, 0, 2.1, 1.6, 0.2, m.snow ? "#f4f7ff" : SKY, "m", 0.08);
}

function slide(b, m) {
  const { x, y, up: z } = SLIDE;
  // A little tower with a pointed roof, steps behind, the chute to the south.
  for (const [u, v] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.cyl(x + u, y + v, 0, 0.07, 0.08, z + 1.75, SEA, "m", 8);
  b.box(x - 0.68, y - 0.68, z - 0.1, 1.36, 1.36, 0.12, PLANK, "m", 0.03);
  for (const s of [-1, 1]) b.box(x + s * 0.62 - 0.03, y - 0.55, z + 0.12, 0.06, 1.1, 0.5, s < 0 ? SUN : GRAPE, "m", 0.03);
  b.cyl(x, y, z + 1.7, 0.05, 1.12, 0.85, m.snow ? "#ffffff" : SUN, m.snow ? "sn" : "m", 4 * 4).sph(x, y, z + 2.6, 0.12, REDS, "m");
  for (let i = 0; i < 4; i++) b.box(x - 0.42, y - 0.68 - (4 - i) * 0.27, 0, 0.84, 0.27, ((i + 1) * z) / 5, GAY[i % 5], "m", 0.03);
  const N = 14,
    at = (u) => [y + 0.66 + u * 2.35, z - (z - 0.2) * (u < 0.86 ? (Math.sin((u / 0.86) * Math.PI - Math.PI / 2) + 1) / 2 : 1)];
  for (let i = 0; i < N; i++) {
    const [v0, h0] = at(i / N),
      [v1, h1] = at((i + 1) / N);
    b.poly([[x - 0.36, v0, h0], [x - 0.36, v1, h1], [x + 0.36, v1, h1], [x + 0.36, v0, h0]], REDS, "pl").poly([[x + 0.36, v0, h0 - 0.05], [x + 0.36, v1, h1 - 0.05], [x - 0.36, v1, h1 - 0.05], [x - 0.36, v0, h0 - 0.05]], REDS, "pl");
    for (const s of [-0.38, 0.38]) b.rod([x + s, v0, h0 + 0.1], [x + s, v1, h1 + 0.1], 0.07, shade(REDS, 1.08), "pl", 7);
  }
}

/** What carries the swings: the seats are apart. */
function swings(b) {
  const { x0, x1, y, h } = SWINGS;
  for (const x of [x0, x1]) for (const s of [-1, 1]) b.rod([x, y, h], [x, y + s * 0.95, 0], 0.075, x == x0 ? SKY : GRAPE, "m", 8);
  b.rod([x0 - 0.2, y, h], [x1 + 0.2, y, h], 0.085, SUN, "m", 9);
}

function sand(b, m) {
  const { x, y, r } = SAND;
  b.cyl(x, y, 0, r, r, 0.17, m.snow ? "#ffffff" : "#f0d79a", "m", 34);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283;
    b.cyl(x + Math.cos(a) * r, y + Math.sin(a) * r, 0, 0.2, 0.22, 0.24 + ((i * 3) % 4) * 0.04, i % 2 ? WOOD : PLANK, "m", 9);
  }
  if (m.snow) return;
  // Somebody's castle, a bucket, a spade.
  for (const [u, v, w, t] of [[-0.55, -0.45, 0.2, 0.42], [0.05, -0.62, 0.17, 0.34], [-0.72, 0.12, 0.17, 0.32], [-0.2, -0.05, 0.26, 0.3]]) b.cyl(x + u, y + v, 0.15, w * 0.86, w, t, "#e6c67d", "m", 10).cyl(x + u, y + v, 0.15 + t, w, w * 0.92, 0.07, "#e6c67d", "m", 10);
  b.cyl(x - 0.2, y - 0.05, 0.5, 0.01, 0.012, 0.36, DARK, "m", 5).box(x - 0.2, y - 0.055, 0.7, 0.2, 0.012, 0.13, REDS, "m", 0);
  b.cyl(x + 0.8, y + 0.15, 0.16, 0.2, 0.15, 0.28, SKY, "pl", 12).tor(x + 0.8, y + 0.15, 0.44, 0.19, 0.016, "#ffffff", 0, "m", Math.PI);
  b.rod([x + 0.35, y + 0.75, 0.2], [x + 0.75, y + 0.95, 0.24], 0.03, SUN, "m", 6).box(x + 0.16, y + 0.62, 0.17, 0.24, 0.2, 0.035, SUN, "m", 0.01);
}

/** The house of the cat of the village: a door to its size, a cushion, a bowl, a name to come above it. */
export function catHouse(b, m) {
  const { x, y } = CAT_HOUSE;
  b.at(x, y, 0.08, 0, 1, () => {
    b.box(-0.62, -0.55, 0, 1.24, 1.02, 0.1, DARK, "m", 0.02).box(-0.55, -0.5, 0.1, 1.1, 0.9, 0.68, "#fff3dc", "m", 0.03);
    // The way in, round like a cat's back.
    b.box(-0.2, 0.395, 0.1, 0.4, 0.02, 0.26, "#4a3527", "m", 0).at(0, 0.405, 0.36, 0, 1, () => b.sph(0, 0, 0, 0.2, "#4a3527", "m", 1, 0.06, 1, 14));
    b.tor(0, 0.42, 0.36, 0.22, 0.035, SEA, 0, "m", Math.PI);
    const c = m.snow ? "#ffffff" : "#e07a5f";
    for (const s of [-1, 1]) b.poly(s < 0 ? [[-0.72, 0.52, 0.72], [0, 0.52, 1.3], [0, -0.62, 1.3], [-0.72, -0.62, 0.72]] : [[0.72, -0.62, 0.72], [0, -0.62, 1.3], [0, 0.52, 1.3], [0.72, 0.52, 0.72]], c, m.snow ? "sn" : "m");
    b.poly([[-0.55, 0.4, 0.78], [0.55, 0.4, 0.78], [0, 0.4, 1.24]], "#fff3dc", "m").poly([[0.55, -0.5, 0.78], [-0.55, -0.5, 0.78], [0, -0.5, 1.24]], "#fff3dc", "m");
    // Two ears on the roof, and whiskers of brass on the front.
    for (const s of [-1, 1]) b.cyl(s * 0.36, 0.3, 1.0, 0.012, 0.13, 0.26, c, "m", 4);
    b.sph(0, 0.42, 0.86, 0.045, "#e58aa0", "m");
    for (const s of [-1, 1]) for (const k of [-0.05, 0.03]) b.rod([s * 0.07, 0.42, 0.86], [s * 0.27, 0.43, 0.86 + k], 0.009, "#5a4636", "m", 4);
    b.cyl(0.82, 0.62, 0, 0.14, 0.17, 0.09, SKY, "pl", 14).cyl(0.82, 0.62, 0.05, 0.11, 0.11, 0.045, "#a0673c", "m", 12);
    b.sph(-0.8, 0.68, 0.09, 0.09, REDS, "m");
  });
}

const bench = (b, { x, y, a }) =>
  b.at(x, y, 0.08, a, 1, () => {
    for (const u of [-0.7, 0.7]) b.box(u - 0.06, -0.16, 0, 0.12, 0.36, 0.4, DARK, "m", 0.02);
    b.box(-0.95, -0.2, 0.4, 1.9, 0.44, 0.08, PLANK, "m", 0.03).box(-0.95, -0.24, 0.56, 1.9, 0.07, 0.3, SEA, "m", 0.03);
  });

/** All that never moves, on its own plot. Gives back what draws the hut and the leaves, each apart. */
export function playGround(b, m) {
  const path = m.snow ? "#dfe0ea" : "#ecd3a4";
  b.box(0, 0, -0.02, PLOT, PLOT, 0.1, m.snow ? m.lot : "#a9dd8c", "gr", 0);
  // The way winds in from the Agora.
  for (const [x, y, r] of [[8, 15.3, 1.7], [8.1, 13.9, 1.6], [8.3, 12.5, 1.5], [8.2, 11.1, 1.5], [7.8, 9.8, 1.5], [7, 8.7, 1.4], [6.4, 7.9, 1.2], [6.3, 9.4, 1.1], [4.9, 9.4, 0.9], [3.6, 9.3, 0.85], [2.3, 9.4, 0.85], [0.9, 9.4, 1]]) b.cyl(x, y, 0, r, r, 0.103, path, "m", 26);
  stain(b, m, SWINGS.x0 / 2 + SWINGS.x1 / 2, SWINGS.y, 1.9, "#bfe3f5", 0.002);
  stain(b, m, SWINGS.x0 / 2 + SWINGS.x1 / 2 + 1.9, SWINGS.y + 0.2, 1.4, "#bfe3f5", 0.002);
  stain(b, m, SLIDE.x, SLIDE.y + 1.6, 1.7, "#ffd9c7", 0.005);
  stain(b, m, SPIN.x, SPIN.y, 1.6, "#dccbf3", 0.007);
  stain(b, m, SEESAW.x, SEESAW.y, 1.35, "#fdeaa8", 0.009);
  fence(b, m);
  const apart = tree(b, m);
  wire(b, m);
  slide(b, m);
  swings(b);
  sand(b, m);
  catHouse(b, m);
  easel(b, m);
  // Hopscotch, chalked on the way in: earth, eight squares, heaven.
  MARELLE.forEach(([x, y], i) => {
    b.box(x - 0.31, y - 0.31, 0.1, 0.62, 0.62, 0.012, m.snow ? "#ffffff" : GAY[i % 5], "m", 0.005);
    b.decal(x, y, 0.16, 0.5, String(i + 1), true);
  });
  PARENTS.forEach((o) => bench(b, o));
  // Mushrooms to hop on, from the way to the sand.
  HOLE.forEach(([x, y, r], i) => b.cyl(x, y, 0.05, r * 0.42, r * 0.5, 0.2, "#fff6e6", "m", 10).cap(x, y, 0.22, r, [REDS, SUN, GRAPE][i % 3], 0.62));
  for (const [x, y] of [[5.4, 14.9], [14.9, 8.2], [1.1, 7.2]]) lampPost(b, x, y, m.lit);
  return apart;
}

/** The portrait of the mayor: posts, a gilded frame, a little roof against the rain. The picture itself comes with playthings.js. */
function easel(b, m) {
  b.at(PORTRAIT.x, PORTRAIT.y, 0.08, 0, 1, () => {
    const g = new T.Vector2(Math.cos(PORTRAIT.a), -Math.sin(PORTRAIT.a)),
      at = (u, v) => [u * g.x + v * -g.y, u * g.y + v * g.x];
    for (const s of [-1, 1]) b.rod([...at(s * 0.68, -0.06), 0], [...at(s * 0.68, -0.06), 2.5], 0.05, DARK, "m", 8);
    const P = [[-0.6, 0.38], [0.6, 0.38], [0.6, 2.2], [-0.6, 2.2]].map(([u, z]) => [...at(u, 0), z]);
    P.forEach((p, i) => b.rod(p, P[(i + 1) % 4], 0.06, "#d9ac4c", "me", 8).sph(...p, 0.09, "#e6c56c", "me", 1, 1, 1, 10));
    b.poly([[-0.6, -0.05], [0.6, -0.05], [0.6, -0.05], [-0.6, -0.05]].map(([u, v], i) => [...at(u, v), i > 1 ? 2.2 : 0.42]), "#4a3527", "m");
    const c = m.snow ? "#ffffff" : "#e07a5f";
    for (const s of [-1, 1]) b.poly([[-0.9, 0], [0.9, 0], [0.9, s * 0.42], [-0.9, s * 0.42]].map(([u, v], i) => [...at(u, v), i > 1 ? 2.45 : 2.75]), c, m.snow ? "sn" : "m");
    if (m.lit) b.sph(...at(0, 0.3), 2.42, 0.05, "#ffd98a", "on", 1, 1, 1, 8).halo(...at(0, 0.34), 2.35, 1.1, "#6a4418");
  });
}

/** What one does there, and what can be touched; `whole`: a plain box around something. */
export function playActs(acts, labs, whole) {
  const o = playAt(world.play);
  if (!world.edit) labs.push({ x: o.x + TREE.x, y: o.y + TREE.y, z: 7.6, n: "Le parc des enfants", t: "walk:" + [o.x + GAMES.tree0.at[0], o.y + GAMES.tree0.at[1]], c: "far" });
  const seen = new Set();
  for (const [k, g] of Object.entries(GAMES)) {
    const at = g.at + "";
    if (k == "jump" || k == "down" || /tree[1-3]/.test(k) || seen.has(at + g.n)) continue;
    seen.add(at + g.n);
    const act = { t: "jeu:" + k, n: g.n };
    if (k == "wire") continue;
    acts.push({ x: o.x + g.at[0], y: o.y + g.at[1], rd: 1.35, k: 0.2, ...act, ...(k == "tree0" ? { all: [act, { t: "jeu:wire", n: GAMES.wire.n }] } : {}) });
  }
  const portrait = { t: "maire", n: "Admirer Mme la Maire" };
  acts.push({ x: o.x + PORTRAIT.x + 0.3, y: o.y + PORTRAIT.y + 0.6, rd: 1.2, k: 0.1, ...portrait });
  whole(o.x + PORTRAIT.x, o.y + PORTRAIT.y, 1.4, 0.7, 2.6, "maire");
  const f = TREE.floor;
  whole(o.x + (f.x0 + f.x1) / 2, o.y + (f.y0 + f.y1) / 2, f.x1 - f.x0, f.y1 - f.y0, 4.6, "jeu:tree0");
  whole(o.x + SLIDE.x, o.y + SLIDE.y + 0.8, 1.4, 4, 2.6, "jeu:slide");
  whole(o.x + SAND.x, o.y + SAND.y, 3.4, 3.4, 0.6, "jeu:sand0");
  MARELLE.forEach(([x, y]) => whole(o.x + x, o.y + y, 0.62, 0.62, 0.14, "jeu:hop"));
}
