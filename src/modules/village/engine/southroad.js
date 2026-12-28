import * as T from "three";
import { FROM_VILLAGE, LONG, MAP, PLATES, WIDE, hop, inGrass, signOf, steps, walkable } from "../domain/south";
import { ROAD, WAYS } from "../domain/lots";
import { Batch, clamp, now, pick, rand, shade, still } from "./bricks";
import { leafyTree, pine } from "./nature";
import { air } from "./sun";
import { world } from "./state";

/** The road to the south and the town at its end (domain/south.ts draws their plan), and what lives in its tall grass. */

export const SOUTH_ENTRY = FROM_VILLAGE;
const cells = (letters) => MAP.flatMap((row, y) => [...row].flatMap((c, x) => (letters.includes(c) ? [[x, y]] : [])));

/** Blades of grass, from both sides. */
export function blades(b, n, green, r0 = 0.36) {
  for (let j = 0; j < n; j++) {
    const a = j * 2.4 + rand(),
      r = 0.05 + Math.sqrt(j / n) * r0,
      h = 0.46 + rand() * 0.24,
      [x, y] = [Math.cos(a) * r, Math.sin(a) * r],
      tip = [x * 1.45 + (rand() - 0.5) * 0.12, y * 1.45, h],
      c = shade(green, 0.8 + rand() * 0.36);
    b.poly([[x - 0.055, y, 0], [x + 0.055, y, 0], tip], c).poly([[x + 0.055, y, 0], [x - 0.055, y, 0], tip], shade(c, 0.86));
  }
}
const fence = (b, x, y, m) => {
  for (const u of [0.1, 0.9]) b.box(x + u - 0.05, y + 0.45, 0, 0.1, 0.1, 0.62, "#8f6a48", "wv", 0.02);
  for (const z of [0.2, 0.42]) b.box(x, y + 0.47, z, 1, 0.06, 0.09, "#a87d56", "wv", 0.02);
  if (m.snow) b.box(x, y + 0.45, 0.51, 1, 0.1, 0.04, "#ffffff", "sn", 0.02);
};
const post = (b, x, y, m) => {
  b.box(x + 0.44, y + 0.46, 0, 0.12, 0.1, 0.9, "#7a5638", "wv", 0.02).box(x + 0.02, y + 0.54, 0.62, 0.96, 0.08, 0.5, "#b5854f", "wv", 0.03);
  for (const [z, w] of [[0.94, 0.6], [0.8, 0.44]]) b.box(x + 0.5 - w / 2, y + 0.622, z, w, 0.01, 0.05, "#5a3b22", "m", 0);
  if (m.snow) b.box(x, y + 0.52, 1.12, 1, 0.13, 0.06, "#ffffff", "sn", 0.03);
};
/** Two slopes over a building, its ridge running east to west. */
function roof(b, x, y, w, d, z, high, col, m, wall, over = 0.35) {
  const top = z + (high * d) / (d + over * 2);
  b.poly([[x, y, z], [x, y + d, z], [x, y + d / 2, top]], wall).poly([[x + w, y + d, z], [x + w, y, z], [x + w, y + d / 2, top]], wall);
  const [x0, x1, y0, y1, mid] = [x - over, x + w + over, y - over, y + d + over, y + d / 2];
  b.slab([[x0, y1, z], [x1, y1, z], [x1, mid, z + high], [x0, mid, z + high]], 0.14, m.snow ? "#eef2ff" : col, m.snow ? "sn" : "ti", col);
  b.slab([[x1, y0, z], [x0, y0, z], [x0, mid, z + high], [x1, mid, z + high]], 0.14, m.snow ? "#eef2ff" : col, m.snow ? "sn" : "ti", col);
}
const glass = (b, x, y, z, w, h, lit) =>
  b.box(x - 0.06, y - 0.02, z - 0.06, w + 0.12, 0.08, h + 0.12, "#f3ead8", "m", 0.02).box(x, y + 0.03, z, w, 0.05, h, lit ? "#ffd58a" : "#46587c", lit ? "on" : "gl", 0.01).box(x + w / 2 - 0.02, y + 0.07, z, 0.04, 0.03, h, "#f3ead8", "m", 0);
const door = (b, x, y, w, h, col) =>
  b.box(x - 0.08, y - 0.02, 0, w + 0.16, 0.1, h + 0.1, "#f3ead8", "m", 0.02).box(x, y + 0.04, 0.02, w, 0.07, h, col, "wv", 0.02).sph(x + w - 0.13, y + 0.13, h * 0.48, 0.045, "#ffd76a", "me", 1, 1, 1, 8);

/** The laboratory: white, a dome on its roof, and a telescope that looks the wrong way. */
export function laboratory(b, x, y, m) {
  b.box(x, y, 0, 4, 4, 2.3, "#eef0ea", "pl").box(x - 0.08, y - 0.08, 0, 4.16, 4.16, 0.28, "#9aa6a2", "st").box(x - 0.12, y - 0.12, 2.3, 4.24, 4.24, 0.2, "#5f9a86");
  if (m.snow) b.box(x - 0.1, y - 0.1, 2.48, 4.2, 4.2, 0.08, "#ffffff", "sn");
  b.cyl(x + 1.3, y + 1.9, 2.5, 1.02, 1.02, 0.3, "#dfe4dc", "m", 28).cap(x + 1.3, y + 1.9, 2.8, 1, "#7fb8a6", 0.5, 0, "gl");
  b.mat(new T.Matrix4().makeTranslation(x + 1.7, 3.5, y + 2.4).multiply(new T.Matrix4().makeRotationX(0.75)), () => b.cyl(0, 0, 0, 0.15, 0.19, 1.05, "#d9a93a", "me", 14).cyl(0, 0, 1, 0.19, 0.19, 0.1, "#6b4a2a", "m", 14));
  b.box(x + 3, y + 1, 2.5, 0.5, 0.5, 0.9, "#a5584a", "br");
  door(b, x + 1.55, y + 4, 0.9, 1.5, "#4f8a78");
  // A paper on the door, long there.
  b.box(x + 1.8, y + 4.12, 0.85, 0.32, 0.02, 0.36, "#f0e2ae", "m", 0);
  glass(b, x + 0.35, y + 4, 0.8, 0.8, 0.85);
  glass(b, x + 2.9, y + 4, 0.8, 0.8, 0.85);
  // Its flasks behind the window.
  for (const [i, c] of ["#7fe0a0", "#ff9ec6", "#ffcf5a"].entries()) b.sph(x + 3.08 + i * 0.22, y + 4.1, 0.92, 0.08, c, "gl", 1, 0.5, 1, 8);
}
/** The station: a clock that has stopped, a platform, and rails that go nowhere yet. */
export function station(b, x, y, m) {
  b.box(x, y + 0.6, 0, 5, 3.4, 2, "#c9705a", "br").box(x - 0.08, y + 0.52, 0, 5.16, 3.56, 0.26, "#8d8a92", "st");
  roof(b, x, y + 0.6, 5, 3.4, 2, 1.05, "#4a5f8a", m, "#c9705a");
  b.box(x + 1.7, y + 3.4, 0, 1.6, 0.9, 2.9, "#d88670", "br");
  b.poly([[x + 1.5, y + 4.4, 2.9], [x + 3.5, y + 4.4, 2.9], [x + 2.5, y + 4.4, 3.8]], "#4a5f8a").slab([[x + 1.4, y + 4.5, 2.86], [x + 2.5, y + 4.5, 3.9], [x + 2.5, y + 3, 3.9], [x + 1.4, y + 3, 2.86]].reverse(), 0.1, m.snow ? "#eef2ff" : "#4a5f8a", "m", "#4a5f8a").slab([[x + 3.6, y + 4.5, 2.86], [x + 3.6, y + 3, 2.86], [x + 2.5, y + 3, 3.9], [x + 2.5, y + 4.5, 3.9]].reverse(), 0.1, m.snow ? "#eef2ff" : "#4a5f8a", "m", "#4a5f8a");
  b.mat(new T.Matrix4().makeTranslation(x + 2.5, 2.42, y + 4.32).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)), () => b.cyl(0, 0, -0.04, 0.42, 0.42, 0.1, "#f3ead8", "m", 26).cyl(0, 0, 0.04, 0.35, 0.35, 0.04, "#fffdf4", "m", 26));
  b.box(x + 2.48, y + 4.41, 2.42, 0.04, 0.02, 0.25, "#26242b", "m", 0).box(x + 2.5, y + 4.41, 2.4, 0.18, 0.02, 0.04, "#26242b", "m", 0);
  door(b, x + 2.05, y + 4.3, 0.9, 1.5, "#3f5684");
  for (const u of [0.4, 3.75]) glass(b, x + u, y + 4, 0.75, 0.85, 0.85);
}
/** The grand hotel: too large for this town, all its windows dark but one. */
export function hotel(b, x, y, m) {
  b.box(x, y, 0, 6, 3.6, 3.5, "#ead9b4", "pl").box(x - 0.1, y - 0.1, 0, 6.2, 3.8, 0.34, "#8d7f74", "st").box(x - 0.08, y - 0.08, 1.72, 6.16, 3.76, 0.12, "#a5584a");
  roof(b, x, y, 6, 3.6, 3.5, 1.3, "#7a3f3a", m, "#ead9b4", 0.3);
  b.box(x + 4.6, y + 0.7, 3.6, 0.5, 0.5, 1.5, "#a5584a", "br");
  for (let i = 0; i < 5; i++) glass(b, x + 0.35 + i * 1.15, y + 3.6, 2.2, 0.62, 0.8, i == 3);
  for (const i of [0, 1, 3, 4]) glass(b, x + 0.35 + i * 1.15, y + 3.6, 0.65, 0.62, 0.8);
  door(b, x + 2.5, y + 3.6, 1, 1.42, "#7a2f3a");
  // Its awning, and its name nobody has painted yet.
  b.slab([[x + 2.1, y + 4.5, 1.72], [x + 3.9, y + 4.5, 1.72], [x + 3.9, y + 3.6, 2.02], [x + 2.1, y + 3.6, 2.02]], 0.07, "#a83a48", "m", "#8a2c3a");
  b.halo(x + 0.35 + 3 * 1.15 + 0.31, y + 3.75, 2.6, 1.6, "#7a5420");
}

// ───────── Seen from the village ─────────

/** What lies along the two roads once out of the village, down to where the ground ends: x, then how far south; and their size. */
const MEADOWS = [[14, 2, 5, 3], [23, 4, 4, 4], [33, 1, 5, 3], [4, 1, 4, 3], [3, 7, 6, 6], [15, 9, 6, 5], [22, 14, 5, 5], [33, 8, 6, 6], [2, 26, 7, 6], [33, 25, 6, 5], [15, 33, 5, 5], [23, 36, 4, 5], [4, 46, 6, 5], [34, 44, 6, 6], [18, 52, 7, 4]];
const BANKS = [19, 41];
const POOL = [21.5, 26];
const roadAt = (x, d = 0) => WAYS.some((a) => x > a - d && x < a + ROAD + d);
/** A pine one only sees from afar: the same, with a fifth of the work. */
function farPine(b, x, y, s, snow, c) {
  b.cyl(x, y, 0, 0.14 * s, 0.18 * s, 0.5 * s, "#8a6244", "m", 5);
  for (const [i, [w, z, h]] of [[0.96, 0.36, 0.95], [0.76, 0.92, 0.85], [0.52, 1.42, 0.8]].entries()) {
    b.cyl(x, y, z * s, w * 0.14 * s, w * s, h * s, shade(c, 1.05 + i * 0.13), "m", 7);
    if (snow) b.cyl(x, y, (z + h * 0.42) * s, w * 0.12 * s, w * 0.66 * s, h * 0.62 * s, "#eef2ff", "sn", 7);
  }
}
/** The first steps of the road to the south as one sees it from the village: the same grass, the same banks, and nothing tall in front of the town. */
export function southFields(m) {
  const b = new Batch(),
    y0 = world.bounds.y1,
    green = m.snow ? "#5d9c7a" : m.dec ? "#a99a4a" : "#58a24c";
  world.seed = 911;
  const inMeadow = (x, v, d = 0) => MEADOWS.some(([a, c, w, h]) => x > a - d && x < a + w + d && v > c - d && v < c + h + d);
  for (const [a, c, w, h] of MEADOWS)
    for (let x = a; x < a + w; x++)
      for (let v = c; v < c + h; v++) {
        // Their corners are never quite square.
        if ((x == a || x == a + w - 1) && (v == c || v == c + h - 1)) continue;
        for (const [p, q] of [[0.28, 0.3], [0.72, 0.74], [0.7, 0.24], [0.26, 0.76]].slice(v > 20 ? 1 : 0)) b.at(x + p + (rand() - 0.5) * 0.2, y0 + v + q + (rand() - 0.5) * 0.2, 0, 0, 1.12, () => blades(b, v > 20 ? 4 : 5, green, 0.22));
        if (m.snow && rand() < 0.3) b.sph(x + rand(), y0 + v + rand(), 0.02, 0.19, "#ffffff", "sn", 1.3, 1.1, 0.4, 6);
      }
  // Two of those who live there, that think nobody sees them.
  for (const [i, x, v] of [[0, 19.6, 13.4], [2, 7.2, 12.2], [1, 34.6, 28.6]]) b.at(x, y0 + v, 0.04, 2, 1.1, () => SHY[i](b));
  // A bank from one edge to the other, that opens on fences where a road goes through.
  const [W0, W1] = WAYS;
  for (const v of BANKS) {
    for (const [x0, x1] of [[-4, W0 - 2], [W0 + ROAD + 2, W1 - 2], [W1 + ROAD + 2, 46]])
      b.box(x0, y0 + v + 0.12, 0, x1 - x0, 0.62, 0.36, shade(m.lot, 0.98), m.snow ? "sn" : "m", 0.1).box(x0, y0 + v + 0.66, 0, x1 - x0, 0.12, 0.26, m.snow ? "#a5968c" : "#a87f52", "m", 0.04);
    for (const a of WAYS) for (const d of [-2, -1, ROAD, ROAD + 1]) fence(b, a + d, y0 + v, m);
  }
  // Fences along the road, here and there; and the first sign of each.
  for (const [x, v, n] of [[9, 4, 5], [13.9, 24, 6], [28, 9, 5], [32.9, 30, 6], [9, 45, 5], [28, 47, 5]]) for (let i = 0; i < n; i++) b.at(x, y0 + v + i, 0, 1, 1, () => fence(b, 0, -0.5, m));
  for (const a of WAYS) b.at(a + ROAD + 1.1, y0 + 7.4, 0, 2, 1.15, () => post(b, -0.5, -0.5, m));
  b.at(...[POOL[0], y0 + POOL[1]], 0, 0, 1, () => b.mat(new T.Matrix4().makeScale(1, 1, 0.68), () => b.cyl(0, 0, -0.06, 4.6, 4.8, 0.1, shade(m.g, 1.06), "m", 36).cyl(0, 0, -0.02, 4.1, 4.1, 0.08, m.snow ? "#b8dcf0" : "#4f9fc4", "gl", 36)));
  const inPool = (x, v, d) => Math.hypot(x - POOL[0], (v - POOL[1]) / 0.68) < 4.8 + d;
  // Flowers, or small heaps of snow, on both sides of the way.
  for (let i = 0; i < 210; i++) {
    const a = WAYS[i % 2],
      x = a + ROAD / 2 + (i % 4 < 2 ? -1 : 1) * (2.2 + rand() * 4.6),
      v = 2 + rand() * 60;
    if (inMeadow(x, v, 0.2) || inPool(x, v, 0) || BANKS.some((q) => Math.abs(v - q - 0.5) < 0.8)) continue;
    if (m.snow) b.sph(x, y0 + v, 0.03, 0.16 + rand() * 0.2, "#ffffff", "sn", 1.3, 1, 0.5, 6);
    else b.cyl(x, y0 + v, 0, 0.015, 0.02, 0.24, "#4f9a4a", "m", 4).sph(x, y0 + v, 0.27, 0.1, ["#ff6f7d", "#ffd23f", "#ffffff", "#b98bf0"][i % 4], "m", 1, 1, 0.6, 6);
  }
  const grown = [];
  for (let i = 0; i < 700 && grown.length < 120; i++) {
    const x = -7 + rand() * 56,
      v = 3 + rand() * 62;
    if (roadAt(x, 1.7) || inMeadow(x, v, 0.5) || inPool(x, v, 0.8) || BANKS.some((q) => Math.abs(v - q - 0.5) < 1.1) || grown.some((g) => Math.hypot(g[0] - x, g[1] - v) < 2.1)) continue;
    grown.push([x, v]);
    // Between the two roads they stay low: the town is right behind.
    const mid = x > 1 && x < 41,
      s = mid ? 0.55 + rand() * 0.3 : 1 + rand() * 0.8;
    if (mid && rand() < 0.4) b.sph(x, y0 + v, 0.25, 0.5 + rand() * 0.2, m.snow ? "#e8eefc" : shade(m.leaf, 0.95 + rand() * 0.2), m.snow ? "sn" : "m", 1.1, 1, 0.85, 9);
    else if (v > 9 && (m.snow || i % 3)) farPine(b, x, y0 + v, s, m.snow, ["#2c6b4a", "#357553", "#2a5f56"][i % 3]);
    else if (m.snow || i % 3) pine(b, x, y0 + v, s, m.snow, 0, ["#2c6b4a", "#357553", "#2a5f56"][i % 3]);
    else leafyTree(b, x, y0 + v, s, m.dec ? ["#e8863c", "#d25a3a"][i % 2] : ["#5fb757", "#7cc862"][i % 2], 0);
  }
  const g = b.group();
  g.name = "southFields";
  return g;
}

const animal = (f) => {
  const b = new Batch();
  f(b);
  const g = b.group();
  g.traverse((o) => (o.castShadow = false));
  g.visible = false;
  return g;
};
const gaze = (b, y, z, apart, r) => {
  for (const s of [-1, 1]) b.sph(s * apart, y, z, r, "#ffffff", "m", 1, 0.6, 1.1, 9).sph(s * apart, y + r * 0.5, z, r * 0.55, "#1b1826", "gl", 1, 0.6, 1.1, 8);
};
/** Those who live in the tall grass, all shy: one of moss, one that carries its lantern, one that thinks it is a stone. */
export const SHY = [
  (b) => {
    b.sph(0, 0, 0.34, 0.34, "#6fae52", "m", 1, 0.95, 0.95, 12).sph(0, 0.06, 0.2, 0.26, "#d9e8b0", "m", 1, 1, 0.7, 10);
    for (const s of [-1, 1]) b.mat(new T.Matrix4().makeTranslation(s * 0.18, 0.62, 0).multiply(new T.Matrix4().makeRotationZ(-s * 0.5)), () => b.sph(0, 0, 0.12, 0.09, "#4f9a4a", "m", 1, 0.4, 2.2, 8));
    gaze(b, 0.3, 0.44, 0.12, 0.075);
  },
  (b) => {
    b.sph(0, 0, 0.26, 0.26, "#7d6bc4", "m", 1, 1.25, 0.95, 12).sph(0, 0.2, 0.4, 0.2, "#9a89dc", "m", 1, 1, 1, 11);
    b.cyl(0, -0.02, 0.5, 0.014, 0.018, 0.4, "#5a4a9a", "m", 5).sph(0, 0.02, 0.94, 0.09, "#ffe08a", "on", 1, 1, 1, 8).halo(0, 0.02, 0.94, 0.9, "#a8832e");
    gaze(b, 0.38, 0.46, 0.085, 0.06);
  },
  (b) => {
    b.sph(0, 0, 0.24, 0.36, "#8d939c", "m", 1.1, 1, 0.82, 9).sph(-0.14, -0.05, 0.46, 0.16, "#a3a9b2", "m", 1, 1, 0.7, 8).sph(0.12, -0.1, 0.44, 0.13, "#6fae52", "m", 1, 1, 0.5, 8);
    gaze(b, 0.33, 0.3, 0.11, 0.065);
  },
];

export function southScene() {
  const m = air(),
    b = new Batch(),
    G = [],
    acts = [],
    labs = [],
    green = m.snow ? "#5d9c7a" : m.dec ? "#a99a4a" : "#58a24c",
    dirt = m.snow ? "#d3c3b4" : shade(m.rd, 1.05);
  world.seed = 907;
  for (let y = -12; y < LONG + 12; y += 8) for (let x = -20; x < WIDE + 20; x += 8) b.box(x, y, -0.16, 8, 8, 0.16, m.g, "gr", 0);
  // The path: a round touch a cell, and one between two of them, so that it has no corners.
  for (const [x, y] of cells("=s")) {
    if (signOf(x, y) == "s") continue;
    b.cyl(x + 0.5, y + 0.5, -0.02, 0.66 + rand() * 0.08, 0.7, 0.045, shade(dirt, 0.97 + rand() * 0.05), "m", 14);
    for (const [u, v] of [[1, 0], [0, 1]]) if (signOf(x + u, y + v) == "=") b.cyl(x + 0.5 + u / 2, y + 0.5 + v / 2, -0.02, 0.64, 0.68, 0.043, dirt, "m", 14);
  }
  // On to the village, out of sight.
  b.box(9.9, LONG - 0.6, -0.02, 2.2, 9.6, 0.04, dirt, "m", 0);
  for (const [x, y] of cells(",")) for (const [u, v] of [[0.28, 0.3], [0.72, 0.74], [0.7, 0.24], [0.26, 0.76]]) b.at(x + u + (rand() - 0.5) * 0.12, y + v + (rand() - 0.5) * 0.12, 0, 0, 0.92, () => blades(b, 7, green, 0.2));
  if (m.snow) for (const [x, y] of cells(",")) if (rand() < 0.4) b.sph(x + 0.2 + rand() * 0.6, y + 0.2 + rand() * 0.6, 0.02, 0.17, "#ffffff", "sn", 1.3, 1.1, 0.4, 7);
  // The banks: grass above, earth on the side one lands on.
  for (const [x, y] of cells("L")) b.box(x, y + 0.12, 0, 1, 0.62, 0.36, shade(m.lot, 0.98), m.snow ? "sn" : "m", 0.1).box(x + 0.02, y + 0.66, 0, 0.96, 0.12, 0.26, m.snow ? "#a5968c" : "#a87f52", "m", 0.04);
  for (const [x, y] of cells("f")) fence(b, x, y, m);
  for (const [x, y] of cells("s")) post(b, x, y, m);
  for (const [x, y] of cells("~"))
    for (let i = 0; i < 4; i++) {
      const [u, v] = [x + 0.2 + rand() * 0.6, y + 0.2 + rand() * 0.6];
      if (m.snow) b.sph(u, v, 0.05, 0.2, "#ffffff", "sn", 1.2, 1, 0.5, 6);
      else b.cyl(u, v, 0, 0.015, 0.02, 0.24, "#4f9a4a", "m", 4).sph(u, v, 0.27, 0.085, ["#ff6f7d", "#ffd23f", "#ffffff", "#b98bf0"][i], "m", 1, 1, 0.6, 6);
    }
  // The pond, frozen when the village's is.
  b.at(14, 32, 0, 0, 1, () => b.mat(new T.Matrix4().makeScale(1, 1, 0.68), () => b.cyl(0, 0, -0.06, 3.3, 3.4, 0.09, shade(m.g, 1.06), "m", 36).cyl(0, 0, -0.02, 2.95, 2.95, 0.07, m.snow ? "#b8dcf0" : "#4f9fc4", "gl", 36)));
  laboratory(b, 4, 4, m);
  station(b, 14, 4, m);
  hotel(b, 13, 12, m);
  // The trees: whole ones where they hide nothing, bushes right below a path.
  const open = (x, y) => walkable(x, y) || /[A-C~w]/.test(signOf(x, y));
  const grown = [];
  for (let i = 0; i < 1500 && grown.length < 300; i++) {
    const x = -7 + rand() * (WIDE + 14),
      y = -6 + rand() * (LONG + 11),
      [cx, cy] = [Math.floor(x), Math.floor(y)];
    if (signOf(cx, cy) != "#" || (y > LONG - 1 && Math.abs(x - 11) < 2) || grown.some((g) => Math.hypot(g[0] - x, g[1] - y) < 1.25)) continue;
    if ([-0.45, 0.45].some((u) => open(Math.floor(x + u), cy) || open(cx, Math.floor(y + u)))) continue;
    grown.push([x, y]);
    let above = 9;
    for (let k = 1; k < 5; k++) if (open(cx, cy - k)) above = Math.min(above, k);
    const s = above < 3 ? 0.55 + rand() * 0.15 : 0.95 + rand() * 0.55;
    if (above < 3 && rand() < 0.5) b.sph(x, y, 0.25, 0.5, m.snow ? "#e8eefc" : shade(m.leaf, 0.95 + rand() * 0.2), m.snow ? "sn" : "m", 1.1, 1, 0.85, 9);
    else if (m.snow || i % 3) pine(b, x, y, s, m.snow, 0, ["#2c6b4a", "#357553", "#2a5f56"][i % 3]);
    else leafyTree(b, x, y, s, m.dec ? ["#e8863c", "#d25a3a"][i % 2] : ["#5fb757", "#7cc862"][i % 2], 0);
  }
  G.push(b.group());
  const shy = SHY.map(animal);
  // The tuft I walk through.
  const tuft = new Batch();
  blades(tuft, 16, shade(green, 1.12), 0.42);
  const rustle = tuft.group();
  rustle.traverse((o) => (o.castShadow = false));
  rustle.visible = false;
  G.push(...shy, rustle);
  for (const [k, p] of Object.entries(PLATES)) acts.push({ x: p.at[0], y: p.at[1], t: "lire:" + k, n: p.act, rd: k == "route" ? 2.6 : 1.5 });
  for (const [k, x, y, z] of [["labo", 6, 7, 4.3], ["gare", 16.5, 7, 4.6], ["hotel", 16, 15, 5.3]]) labs.push({ x, y, z, n: PLATES[k].n, t: "aller:lire:" + k, c: "zn", col: "#fff2c8" });
  return {
    w: WIDE, h: LONG, G, bl: new Set(), soft: new Set(), acts, labs, items: [], shy, rustle,
    LT: m.lit ? [[16, 16, 2.4, "#ffcf8a"], [11, 9, 2.6, "#ffcf8a"]] : [],
    snow: m.snow ? 1 : 0,
    name: "La route du sud",
    exit: [10.5, LONG - 1],
    ok: walkable, pass: steps, lift: hop,
    look: { a: 0, p: 0.86 },
  };
}

// ───────── What lives there ─────────

/** The one being seen: { g, x, y, t0, dx }; and when the next one may be. */
let seen = null;
let next = 0;
let moved = 0;
/** Now and then, in the tall grass, someone looks at me, and runs. */
export function southLife(t, dt, walking) {
  const { scene, stage, me } = world;
  if (scene.t != "sud" || !stage.shy) return void (seen = null);
  // Nobody stays in the air over a bank: the hop ends by itself.
  if (!me.path && hop(me.x, me.y) > 0) me.y += dt * 0.0056;
  const deep = inGrass(me.x, me.y);
  if (!deep) moved = 0;
  else if (walking) moved = t;
  const { rustle } = stage,
    k = clamp(1 - (t - moved) / 420, 0, 1);
  rustle.visible = k > 0 && !still;
  if (rustle.visible) {
    rustle.position.set(me.x + 0.5, 0.02, me.y + 0.5);
    rustle.rotation.set(Math.sin(t * 0.021) * 0.24 * k, 0, Math.cos(t * 0.017) * 0.24 * k);
  }
  if (!seen) {
    if (!deep || !walking || t < next || still) return;
    next ||= t + 1600;
    if (t < next) return;
    const near = cells(",").filter(([x, y]) => {
      const d = Math.hypot(x - me.x, y - me.y);
      return d > 1.6 && d < 4;
    });
    if (!near.length) return;
    const [x, y] = pick(near);
    seen = { g: pick(stage.shy), x: x + 0.5, y: y + 0.5, t0: t, a: Math.atan2(x - me.x, y - me.y) };
    return;
  }
  const { g, x, y, t0, a } = seen,
    u = t - t0;
  g.visible = true;
  // Up out of the grass, a look at me, then away, hopping.
  const up = clamp(u / 260, 0, 1),
    run = Math.max(0, u - 1250),
    d = run * 0.0062;
  g.position.set(x + Math.sin(a) * d, -0.5 + 0.62 * up * (2 - up) + (run ? Math.abs(Math.sin(run * 0.012)) * 0.34 : 0), y + Math.cos(a) * d);
  g.rotation.y = run ? a : a + Math.PI;
  g.scale.setScalar(run ? clamp(1.5 - run / 640, 0.01, 1) : 1);
  if (run > 900) {
    g.visible = false;
    seen = null;
    next = now() + 3500 + Math.random() * 5000;
  }
}
