import * as T from "three";
import { cellsOf, sizeOf } from "../domain/house";
import { stopsOne } from "../domain/catalog";
import { blockedIn, ORDERS, ROOMS } from "../domain/rooms";
import { say, walk } from "./actors";
import { anticsOf } from "./antics";
import { Batch, bend, DG, now, pick, rand, shade, still } from "./bricks";
import { turkey } from "./creatures";
import { wayOut } from "./exit";
import { PIECES, pieceModel } from "./furniture";
import { leafyTree, pine } from "./nature";
import { playHome } from "./sound";
import { world } from "./state";
import { air, nightOf, windowSky } from "./sun";
import { catIsOut } from "./wonders";

/** Behind the doors of the square: the tea room and its second-hand books, the games bar (domain/rooms.ts says what stands where). */

const BRASS = "#d3a13f",
  CREAM = "#fbf3e2",
  DARK_WOOD = "#5a3521",
  BOOKS = ["#a8443c", "#c79a4a", "#55799a", "#7a5a86", "#5f8a6a", "#e6d6b4", "#a8623a", "#3f6255"];

/** Which room I am in: « the », « bar », or null. */
export const roomKey = () => (world.scene.t == "salle" ? world.scene.i : null);

// ───────── What both are made of ─────────

/** The floor, the two walls that stand, panelled up to the waist, and the low edges on the side one looks from. */
function shell(b, m, w, h, { wall, k = "pl", panel, trim, floor, high }) {
  b.box(-0.2, -0.2, -0.32, w + 0.3, h + 0.3, 0.3, shade(floor, 0.6), "m", 0).box(0, 0, -0.02, w, h, 0.02, floor, "pq", 0);
  b.box(-0.2, -0.2, -0.3, w + 0.2, 0.2, high + 0.3, wall, k, 0).box(-0.2, 0, -0.3, 0.2, h, high + 0.3, shade(wall, 0.93), k, 0);
  b.box(0, 0, 0, w, 0.07, 1.05, panel, "wv", 0).box(0, 0, 0, 0.07, h, 1.05, shade(panel, 0.94), "wv", 0);
  b.box(0, 0, 1.03, w, 0.12, 0.07, trim, "m", 0.01).box(0, 0, 1.03, 0.12, h, 0.07, trim, "m", 0.01);
  b.box(0, 0, 0, w, 0.1, 0.14, trim, "m", 0.01).box(0, 0, 0, 0.1, h, 0.14, trim, "m", 0.01);
  b.box(-0.24, -0.24, high, w + 0.24, 0.4, 0.12, trim, "m", 0.02).box(-0.24, -0.24, high, 0.4, h + 0.24, 0.12, trim, "m", 0.02);
  b.box(w - 0.08, 0, 0, 0.12, h, 0.2, panel, "m", 0.01);
}
/** The square and its trees, seen beyond the walls. */
function around(b, m, w, h) {
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.56, m.lit ? nightOf(m) : shade(m.g, 0.86), "m", 48);
  world.seed = 31;
  for (let i = 0; i < 34; i++) {
    const side = rand() < 0.5,
      x = side ? -4 - rand() * 13 : -6 + rand() * (w + 12),
      y = side ? -9 + rand() * (h + 6) : -4 - rand() * 12;
    if (m.snow || rand() < 0.4) pine(b, x, y, 1.2 + rand() * 0.8, m.snow, 0);
    else leafyTree(b, x, y, 1.3 + rand() * 0.6, m.leaf);
  }
}
/** A tall window with small panes, drawn as if in the back wall; its middle is at 0. */
function sash(b, m, w, z, h, trim) {
  b.box(-w / 2 - 0.1, -0.02, z - 0.1, w + 0.2, 0.09, h + 0.2, trim, "m", 0.02);
  const n = Math.max(2, Math.round(w / 0.55)),
    u = w / n,
    rows = 3;
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) b.pane(-w / 2 + i * u + 0.035, 0.075, z + (j * h) / rows + 0.035, u - 0.07, h / rows - 0.07, "on", windowSky());
  b.box(-w / 2 - 0.2, 0.02, z - 0.17, w + 0.4, 0.24, 0.08, trim, "m", 0.02);
  if (!m.lit) b.pool(-w / 2 - 0.3, 0.3, 0.02, w + 0.6, 3.2, "#a8925f");
}
const onWest = (b, y, f) => b.at(0, y, 0, 3, 1, f);
/** The light on a table and around it, when it is dark: its lamp would hang from a ceiling nobody sees. */
const lamplight = (b, m, x, y) => m.lit && b.pool(x - 1.5, y - 1.5, 0.045, 3, 3, "#8a5a24");
const IRON = "#2a2d3a";
/** A chair of the house, or a stool when it is high. */
function seat(b, { x, y, to, seat: high }, c) {
  b.at(x + 0.5, y + 0.5, 0, -to, 1, () => {
    const z = high > 0.6 ? 0.66 : 0.38;
    if (high > 0.6) {
      b.cyl(0, 0, 0, 0.2, 0.23, 0.04, IRON, "me", 16).cyl(0, 0, 0.04, 0.035, 0.035, z - 0.04, IRON, "me", 10).tor(0, 0, 0.24, 0.16, 0.014, BRASS, Math.PI / 2, "me").cyl(0, 0, z, 0.21, 0.19, 0.09, c, "pl", 20).tor(0, 0, z + 0.02, 0.205, 0.014, BRASS, Math.PI / 2, "me");
      return;
    }
    b.box(-0.22, -0.2, z - 0.05, 0.44, 0.42, 0.05, "#8a5a35", "wv", 0.015).box(-0.2, -0.18, z, 0.4, 0.38, 0.05, c, "pl", 0.02);
    for (const [u, v] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.18], [0.18, 0.18]]) b.rod([u, v, 0], [u, v, z - 0.04], 0.022, "#8a5a35", "m", 6);
    for (const u of [-0.18, 0.18]) b.rod([u, -0.17, z], [u, -0.23, z + 0.48], 0.022, "#8a5a35", "m", 6);
    b.box(-0.2, -0.25, z + 0.3, 0.4, 0.04, 0.2, c, "pl", 0.02);
  });
}
/** A small round table on its brass foot. */
const table = (b, x, y, c) => b.cyl(x, y, 0, 0.24, 0.27, 0.035, IRON, "me", 18).cyl(x, y, 0.03, 0.04, 0.04, 0.54, IRON, "me", 10).cyl(x, y, 0.565, 0.44, 0.44, 0.045, c, "wv", 28).tor(x, y, 0.587, 0.44, 0.02, BRASS, Math.PI / 2, "me");
const cup = (b, x, y, z, c = "#fffaf0", tea = "#8a4a1c") => b.cyl(x, y, z, 0.09, 0.09, 0.012, c, "gl", 14).cyl(x, y, z + 0.012, 0.058, 0.04, 0.075, c, "gl", 12).cyl(x, y, z + 0.08, 0.048, 0.048, 0.008, tea, "m", 12).tor(x + 0.068, y, z + 0.05, 0.024, 0.009, c, 0, "gl");
function teapot(b, x, y, z, c, s = 1) {
  b.at(x, y, z, 0, s, () => {
    b.sph(0, 0, 0.12, 0.13, c, "gl", 1, 1, 0.86, 16).cyl(0, 0, 0.2, 0.05, 0.07, 0.03, shade(c, 0.85), "gl", 14).sph(0, 0, 0.255, 0.024, BRASS, "me", 1, 1, 1, 8);
    b.rod([0.1, 0, 0.1], [0.21, 0, 0.2], 0.02, c, "gl").tor(-0.13, 0, 0.13, 0.06, 0.014, shade(c, 0.85), 0, "gl");
  });
}
/** Books side by side along x, from `x0` to `x1`; some lean. */
function row(b, x0, x1, y, z, high, seed = 0) {
  let x = x0,
    i = seed;
  while (x < x1 - 0.07) {
    const w = 0.055 + ((i * 7) % 5) * 0.013,
      h = high * (0.66 + ((i * 5) % 7) * 0.05);
    if (i % 11 == 7) {
      x += 0.12;
      i++;
      continue;
    }
    if (x + w > x1) break;
    b.box(x, y, z, w - 0.006, 0.2, h, BOOKS[(i * 3 + ((i / 5) | 0)) % BOOKS.length], "m", 0.006);
    if (i % 3 == 0) b.box(x + 0.006, y + 0.2, z + h * 0.68, w - 0.018, 0.004, 0.03, "#f3d58b", "m", 0);
    x += w;
    i++;
  }
}

// ───────── The tea room ─────────

const SAGE = "#5f8a72";
function bookshop(b) {
  // Shelves up to the ceiling, round the corner; the ladder on its rail.
  const wood = "#8a5a35",
    H = 3.15;
  const unit = (l, seed) => {
    b.box(0, 0, 0, l, 0.4, 0.24, shade(wood, 0.86), "wv", 0.02).box(0, 0, 0, l, 0.05, H, shade(wood, 0.7), "wv", 0).box(-0.03, 0, H, l + 0.06, 0.46, 0.12, wood, "wv", 0.02);
    const n = Math.max(1, Math.round(l / 1.3));
    for (let i = 0; i <= n; i++) b.box((i * (l - 0.07)) / n, 0, 0.2, 0.07, 0.38, H - 0.2, wood, "wv", 0.01);
    for (let j = 0; j < 6; j++) {
      const z = 0.24 + j * 0.485;
      if (j) b.box(0, 0.02, z - 0.045, l, 0.36, 0.045, wood, "wv", 0.01);
      for (let i = 0; i < n; i++) row(b, (i * l) / n + 0.09, ((i + 1) * l) / n - 0.03, 0.1, z, 0.42, seed + i * 5 + j * 13);
    }
  };
  b.at(0.35, 0, 0, 0, 1, () => unit(2.95, 3));
  onWest(b, 6.9, () => unit(6.5, 40));
  onWest(b, 6.9, () => {
    b.rod([0, 0.52, 2.72], [6.4, 0.52, 2.72], 0.022, BRASS, "me", 8);
    for (const s of [0, 0.42]) b.rod([1.35 + s, 1.02, 0], [1.35 + s, 0.52, 2.8], 0.03, "#c08a4e", "m", 6);
    for (let i = 1; i < 9; i++) b.rod([1.35, 1.02 - i * 0.056, i * 0.31], [1.77, 1.02 - i * 0.056, i * 0.31], 0.02, "#c08a4e", "m", 6);
    // A sign, and piles waiting to be sorted.
    for (const [x, y, n] of [[0.35, 0.62, 5], [3.2, 0.6, 3], [5.2, 0.62, 6]]) for (let i = 0; i < n; i++) b.at(x + ((i * 7) % 3) * 0.02, y, i * 0.075, ((i * 5) % 4) * 0.05, 1, () => b.box(-0.17, -0.12, 0, 0.34, 0.25, 0.07, BOOKS[(i * 3 + n) % 8], "m", 0.01).box(-0.16, 0.1, 0.012, 0.32, 0.028, 0.046, CREAM, "m", 0));
  });
}
/** The round table of the recos: a cloth, two tiers, and covers standing on it. `shown`: it already has the club's own (showCovers). */
const DISPLAY = [2.5, 3.5];
const STANDS = [[-0.3, 0.3, 0.7], [0.3, 0.3, 0.7], [0, 0.42, 0.7], [-0.2, -0.02, 1.02], [0.2, -0.02, 1.02]];
function display(b, shown) {
  const [x, y] = DISPLAY;
  b.cyl(x, y, 0, 0.62, 0.7, 0.66, "#8c2f3a", "pl", 28).cyl(x, y, 0.65, 0.66, 0.66, 0.05, "#a8703f", "wv", 28).cyl(x, y - 0.14, 0.7, 0.34, 0.34, 0.3, "#c08a4e", "wv", 24).cyl(x, y - 0.14, 0.99, 0.38, 0.38, 0.03, "#a8703f", "wv", 24);
  for (let i = 0; i < 14; i++) b.sph(x + Math.cos(i * 0.449) * 0.66, y + Math.sin(i * 0.449) * 0.66, 0.6, 0.05, CREAM, "m", 1, 1, 0.8, 7);
  if (!shown) STANDS.forEach(([u, v, z], i) => cover(b, x + u, y + v, z, BOOKS[(i * 3) % 8]));
}
const LEAN = 0.26;
const upright = (x, y, z) => new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromEuler(new T.Euler(-LEAN, Math.PI / 4, 0, "YXZ")), new T.Vector3(1, 1, 1));
const cover = (b, x, y, z, c) => b.mat(upright(x, y, z), () => b.box(-0.13, -0.03, 0, 0.26, 0.05, 0.38, c, "m", 0.008).box(-0.085, 0.021, 0.24, 0.17, 0.004, 0.05, CREAM, "m", 0).box(-0.06, 0.021, 0.1, 0.12, 0.004, 0.02, CREAM, "m", 0));

function yarn(b, x, y, z, r, c) {
  b.sph(x, y, z + r, r, c, "m", 1, 1, 1, 14);
  for (let i = 0; i < 5; i++) b.tor(x, y, z + r, r * 0.99, r * 0.09, shade(c, 0.84), i * 0.62, "m", Math.PI * 2, i * 0.5);
}
function basket(b, x, y) {
  b.cyl(x, y, 0, 0.36, 0.28, 0.3, "#c69a5c", "wv", 18).tor(x, y, 0.3, 0.35, 0.035, "#a8763c", Math.PI / 2, "m");
  for (const [u, v, z, r, c] of [[-0.14, 0.08, 0.2, 0.15, "#c9807a"], [0.15, 0.1, 0.2, 0.14, "#6d93ad"], [0.02, -0.14, 0.22, 0.15, "#c9a64a"], [0.02, 0.05, 0.4, 0.13, "#9a86b4"]]) yarn(b, x + u, y + v, z, r, c);
  yarn(b, x + 0.42, y + 0.42, 0, 0.12, "#6f8c68");
  b.rod([x - 0.1, y - 0.1, 0.5], [x + 0.3, y + 0.05, 0.95], 0.014, "#e8d3a4", "m", 5).rod([x + 0.12, y - 0.16, 0.5], [x - 0.24, y + 0.02, 0.92], 0.014, "#e8d3a4", "m", 5);
}
/** At the foot of the wall: its door ajar, and a nose. */
function mouseHole(b, x) {
  b.at(x, 0.1, 0, 0, 1, () => {
    b.box(-0.2, 0, 0, 0.4, 0.02, 0.24, "#1d1410", "m", 0).cyl(0, 0.01, 0.24, 0.001, 0.001, 0.001, "#1d1410");
    b.mat(new T.Matrix4().makeTranslation(0, 0.24, 0.01).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)), () => b.cyl(0, 0, -0.01, 0.2, 0.2, 0.02, "#1d1410", "m", 20));
    b.tor(0, 0.02, 0.24, 0.215, 0.028, "#e8b33a", 0, "m", Math.PI);
    for (const s of [-1, 1]) b.box(s * 0.215 - 0.028, 0, 0, 0.056, 0.05, 0.24, "#e8b33a", "m", 0.01);
    b.sph(0.03, 0.12, 0.1, 0.1, "#b9b2a8", "m", 0.9, 1.1, 0.85, 12).sph(0.03, 0.225, 0.095, 0.022, "#e88a9a", "gl");
    for (const s of [-1, 1]) b.sph(0.03 + s * 0.07, 0.09, 0.195, 0.05, "#b9b2a8", "m", 1, 0.35, 1, 10).sph(0.03 + s * 0.07, 0.105, 0.195, 0.032, "#f0b8b8", "m", 1, 0.3, 1, 8).sph(0.03 + s * 0.045, 0.195, 0.13, 0.013, "#22202a", "gl");
    b.slab([[0.24, 0.3, 0.02], [0.44, 0.44, 0.02], [0.44, 0.3, 0.02]], 0.09, "#f6cf52", "m");
  });
}
function pastries(b) {
  // The counter along the wall, its case of glass, the urn; behind it, the tins.
  const x0 = 10.05,
    w = 3.95;
  b.box(x0, 1.75, 0, w, 0.95, 0.98, SAGE, "wv", 0.02).box(x0 - 0.06, 1.7, 0.98, w + 0.06, 1.08, 0.08, "#f3ead8", "gl", 0.02);
  for (let i = 0; i < 5; i++) b.box(x0 + 0.12 + i * 0.77, 2.69, 0.14, 0.64, 0.04, 0.7, shade(SAGE, 1.16), "wv", 0.03);
  b.at(10.75, 2.2, 1.06, 0, 1, () => {
    b.box(-0.6, -0.34, 0, 1.2, 0.68, 0.05, BRASS, "me", 0.01).box(-0.6, -0.34, 0.27, 1.2, 0.6, 0.02, "#dff2f4", "gs", 0).box(-0.6, -0.34, 0.05, 1.2, 0.68, 0.52, "#dff2f4", "gs", 0);
    for (const [u, v] of [[-0.59, -0.33], [0.59, -0.33], [-0.59, 0.33], [0.59, 0.33]]) b.rod([u, v, 0], [u, v, 0.58], 0.012, BRASS, "me", 5);
    for (let i = 0; i < 4; i++) b.cyl(-0.42 + i * 0.28, 0.12, 0.06, 0.1, 0.085, 0.07, ["#c9803a", "#f0c0cf", "#8a4a24", "#f3d37a"][i], "m", 14).sph(-0.42 + i * 0.28, 0.12, 0.15, 0.045, ["#d9343f", "#ffffff", "#fff4d9", "#7fae4a"][i], "gl", 1, 1, 1, 8);
    for (let i = 0; i < 3; i++) b.box(-0.45 + i * 0.36, -0.16, 0.29, 0.22, 0.16, 0.1, ["#7a4326", "#f6e3b0", "#e58fb0"][i], "m", 0.02).box(-0.45 + i * 0.36, -0.16, 0.39, 0.22, 0.16, 0.025, ["#f3d9c0", "#c9443f", "#ffffff"][i], "m", 0.01);
  });
  // A cake under its bell.
  b.cyl(12.0, 2.2, 1.06, 0.05, 0.13, 0.16, "#ffffff", "gl", 16).cyl(12.0, 2.2, 1.2, 0.27, 0.27, 0.025, "#ffffff", "gl", 24).cyl(12.0, 2.2, 1.225, 0.2, 0.2, 0.15, "#6b3a22", "m", 22).cyl(12.0, 2.2, 1.37, 0.205, 0.205, 0.03, "#fff4e2", "m", 22).cap(12.0, 2.2, 1.23, 0.25, "#dff2f4", 0.5, 0, "gs");
  for (let i = 0; i < 6; i++) b.sph(12.0 + Math.cos(i * 1.047) * 0.14, 2.2 + Math.sin(i * 1.047) * 0.14, 1.42, 0.028, "#d9343f", "gl", 1, 1, 1, 7);
  // The urn.
  b.cyl(12.75, 2.05, 1.06, 0.13, 0.16, 0.08, "#8a5a24", "me", 18).sph(12.75, 2.05, 1.36, 0.21, "#c9793a", "me", 1, 1, 1.12, 20).cyl(12.75, 2.05, 1.56, 0.1, 0.14, 0.07, "#e0a060", "me", 16).rod([12.75, 2.24, 1.26], [12.75, 2.36, 1.24], 0.022, BRASS, "me").sph(12.75, 2.05, 1.66, 0.04, BRASS, "me");
  teapot(b, 12.75, 2.05, 1.67, "#ffffff", 0.7);
  // The recipe book, open on its stand, at the end.
  b.mat(new T.Matrix4().compose(new T.Vector3(13.45, 1.12, 2.35), new T.Quaternion().setFromEuler(new T.Euler(0.5, 0, 0)), new T.Vector3(1, 1, 1)), () => b.box(-0.27, -0.2, 0, 0.54, 0.4, 0.03, "#c8342f", "m", 0.01).box(-0.25, -0.18, 0.03, 0.245, 0.36, 0.03, "#fffaf0", "m", 0.01).box(0.005, -0.18, 0.03, 0.245, 0.36, 0.03, "#fffaf0", "m", 0.01).box(-0.2, -0.13, 0.061, 0.15, 0.13, 0.002, "#f0a93a", "m", 0).box(0.05, -0.12, 0.061, 0.15, 0.02, 0.002, "#a08a70", "m", 0).box(0.05, -0.05, 0.061, 0.15, 0.02, 0.002, "#a08a70", "m", 0).box(0.05, 0.02, 0.061, 0.1, 0.02, 0.002, "#a08a70", "m", 0));
  // On the wall: tins, teapots of every colour, the slate of the day.
  for (const z of [1.55, 2.2]) b.box(10.3, 0, z, 2.3, 0.3, 0.06, "#a8703f", "wv", 0.01);
  const T1 = ["#2f6b58", "#c8342f", "#e8b33a", "#3f6f8a", "#8f57c9", "#c9682f", "#2f6b58"];
  T1.forEach((c, i) => b.box(10.4 + i * 0.31, 0.05, 1.61, 0.23, 0.2, 0.34, c, "gl", 0.02).box(10.44 + i * 0.31, 0.25, 1.68, 0.15, 0.006, 0.14, CREAM, "m", 0).box(10.42 + i * 0.31, 0.07, 1.95, 0.19, 0.16, 0.035, shade(c, 0.8), "gl", 0.01));
  ["#e79ab0", "#ffffff", "#7fb59a", "#f0c05a", "#8fb8d4"].forEach((c, i) => teapot(b, 10.62 + i * 0.44, 0.16, 2.26, c, 0.92));
  b.box(12.8, 0.02, 1.35, 1.05, 0.06, 1.4, "#a8703f", "wv", 0.02).box(12.87, 0.075, 1.42, 0.91, 0.015, 1.26, "#2f4a44", "m", 0);
  for (let i = 0; i < 5; i++) b.box(12.95 + (i ? 0 : 0.1), 0.09, 2.45 - i * 0.2, i ? 0.42 + ((i * 7) % 3) * 0.08 : 0.5, 0.006, i ? 0.035 : 0.07, i ? "#e8efe6" : "#ffe26a", "m", 0);
  b.cyl(13.35, 0.11, 1.5, 0.07, 0.05, 0.1, "#e8efe6", "m", 12);
}
function teaRoom(b, m, shown) {
  const { w, h } = ROOMS.the;
  shell(b, m, w, h, { wall: "#f1e4c8", panel: SAGE, trim: CREAM, floor: "#b88652", high: 3.5 });
  // Sprigs on the paper of the walls.
  for (let j = 0; j < 4; j++) {
    const z = 1.45 + j * 0.52;
    const sprig = (f) => {
      f(0, 0, "#9db98a", 0.05, 1.7);
      f(0.05, 0.05, "#c9807a", 0.035, 1);
    };
    for (let x = 3.6 + (j % 2) * 0.35; x < w; x += 0.7) sprig((u, v, c, r, k) => b.sph(x + u, 0.004, z + v, r, c, "m", 0.6, 0.06, k, 6));
    for (let y = 7.2 + (j % 2) * 0.35; y < h; y += 0.7) sprig((u, v, c, r, k) => b.sph(0.004, y + u, z + v, r, c, "m", 0.06, 0.6, k, 6));
  }
  b.at(4.75, 0, 0, 0, 1, () => sash(b, m, 1.5, 1.35, 1.65, CREAM));
  // The seat under the large window.
  onWest(b, 9, () => sash(b, m, 2.4, 1.2, 1.85, CREAM));
  b.box(0.05, 7.9, 0, 0.82, 2.2, 0.36, SAGE, "wv", 0.02).box(0.07, 7.93, 0.36, 0.8, 2.14, 0.1, "#c9807a", "pl", 0.04);
  for (const [y, c] of [[8.05, "#e8c25a"], [9.62, "#7fa6c4"]]) b.at(0.24, y + 0.2, 0.46, 0, 1, () => b.sph(0, 0, 0.17, 0.19, c, "pl", 0.55, 1.05, 1, 12));
  bookshop(b);
  display(b, shown);
  basket(b, 5.5, 1.5);
  mouseHole(b, 9.6);
  pastries(b);
  // The rug before the fire.
  b.box(4.7, 0.95, 0, 4.7, 2.3, 0.022, "#8c2f3a", "pl", 0.01).box(4.85, 1.1, 0.004, 4.4, 2, 0.024, "#e8c98a", "pl", 0.01).box(4.98, 1.23, 0.008, 4.14, 1.74, 0.026, "#a8404a", "pl", 0.01);
  const T0 = 0.61,
    [su, so, ru, fl, te] = ROOMS.the.tables.map((t) => [t.x + 0.5, t.y + 0.5]);
  for (const [x, y] of [su, so, ru, fl, te]) table(b, x, y, "#a8703f");
  // A grid half filled in, its pencil.
  b.box(su[0] - 0.19, su[1] - 0.17, T0, 0.36, 0.36, 0.008, "#fffdf6", "m", 0);
  for (let i = 0; i < 4; i++) b.box(su[0] - 0.165 + i * 0.1, su[1] - 0.145, T0 + 0.009, 0.008, 0.31, 0.002, "#4a4a40", "m", 0).box(su[0] - 0.165, su[1] - 0.145 + i * 0.1, T0 + 0.009, 0.308, 0.008, 0.002, "#4a4a40", "m", 0);
  for (const [i, j] of [[0, 0], [2, 1], [4, 2], [7, 3], [1, 5], [5, 6], [8, 7], [3, 8], [6, 4]]) b.box(su[0] - 0.15 + i * 0.033, su[1] - 0.13 + j * 0.033, T0 + 0.009, 0.014, 0.018, 0.002, "#3f6a8a", "m", 0);
  b.rod([su[0] + 0.08, su[1] + 0.24, T0 + 0.02], [su[0] + 0.28, su[1] + 0.08, T0 + 0.02], 0.014, "#f0b83a", "m", 6);
  cup(b, su[0] + 0.24, su[1] - 0.18, T0);
  // A game of patience.
  for (let i = 0; i < 6; i++) for (let j = 0; j <= i % 4; j++) b.box(so[0] - 0.3 + i * 0.1, so[1] - 0.08 + j * 0.045, T0 + j * 0.003, 0.085, 0.12, 0.004, j == i % 4 ? "#ffffff" : "#b5423f", "m", 0).box(so[0] - 0.29 + i * 0.1, so[1] - 0.065 + j * 0.045, T0 + 0.004 + j * 0.003, 0.02, 0.026, 0.002, j == i % 4 ? (i % 2 ? "#c9302f" : "#22222e") : "#e8c98a", "m", 0);
  for (let i = 0; i < 3; i++) b.box(so[0] + 0.02 + i * 0.1, so[1] - 0.26, T0, 0.085, 0.12, 0.012 + i * 0.006, i ? "#ffffff" : "#b5423f", "m", 0);
  // The cube.
  b.at(ru[0], ru[1], T0, 0.4, 1, () => {
    b.box(-0.16, -0.16, 0, 0.32, 0.32, 0.32, "#22222e", "m", 0.02);
    const C = ["#d9443f", "#e8b33a", "#4a90d9", "#4fae76", "#ffffff", "#f08a3a"];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const [u, v] = [-0.148 + i * 0.101, -0.148 + j * 0.101];
        b.box(u, v, 0.32, 0.093, 0.093, 0.006, C[(i * 2 + j) % 6], "gl", 0).box(u, 0.16, 0.012 + j * 0.101, 0.093, 0.006, 0.093, C[(i + j * 2 + 1) % 6], "gl", 0).box(0.16, u, 0.012 + j * 0.101, 0.006, 0.093, 0.093, C[(i * 3 + j + 2) % 6], "gl", 0);
      }
  });
  cup(b, ru[0] + 0.27, ru[1] + 0.12, T0, "#c4d9e8");
  // The flasks in their rack.
  b.box(fl[0] - 0.29, fl[1] - 0.07, T0, 0.58, 0.14, 0.04, "#a8703f", "wv", 0.01).box(fl[0] - 0.29, fl[1] - 0.06, T0 + 0.24, 0.58, 0.12, 0.03, "#a8703f", "wv", 0.01);
  [["#c9807a", "#c9a64a", "#c9807a"], ["#6d93ad", "#6f8c68", "#9a86b4"], ["#cf9468", "#6d93ad"], ["#c9a64a", "#9a86b4", "#6f8c68"]].forEach((l, i) => {
    const x = fl[0] - 0.21 + i * 0.14;
    l.forEach((c, j) => b.cyl(x, fl[1], T0 + 0.05 + j * 0.09, 0.043, 0.043, 0.088, c, "gl", 12));
    b.cyl(x, fl[1], T0 + 0.05, 0.05, 0.05, 0.34, "#dff2f4", "gs", 12);
  });
  // Tea for two.
  teapot(b, te[0], te[1] - 0.05, T0, "#e79ab0");
  cup(b, te[0] - 0.22, te[1] + 0.05, T0);
  cup(b, te[0] + 0.24, te[1] + 0.02, T0);
  b.cyl(te[0], te[1] + 0.23, T0, 0.09, 0.09, 0.012, "#ffffff", "gl", 14).slab([[te[0] - 0.06, te[1] + 0.27, T0 + 0.08], [te[0] + 0.07, te[1] + 0.25, T0 + 0.08], [te[0] - 0.02, te[1] + 0.16, T0 + 0.08]], 0.07, "#fff0d0", "m", "#c9443f");
  for (const t of [su, so, ru, fl, te]) lamplight(b, m, ...t);
  // Bunting for the season.
  if (m.dec) for (let i = 0; i < 26; i++) b.bulb(3.6 + i * 0.4, 0.14, 3.3 - Math.sin((i / 26) * Math.PI * 4) ** 2 * 0.22, i, 0.055);
}

// ───────── The bar ─────────

/** Tubes of light along these points. */
const neon = (b, pts, c, glow = 1.1) => {
  for (let i = 1; i < pts.length; i++) b.rod(pts[i - 1], pts[i], 0.022, c, "on", 6);
  const n = pts.length - 1;
  for (let i = 0; i <= 2; i++) b.halo(...pts[Math.round((i * n) / 2)], glow, shade(c, 0.42));
};
const ringOf = (x, y, z, r, n = 18, from = 0, to = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(from + ((to - from) * i) / n) * r, y, z + Math.sin(from + ((to - from) * i) / n) * r]);
const NAVY = "#1c2438";
const DART = [0.13, 5, 1.72];
function bar(b, m) {
  const { w, h } = ROOMS.bar;
  shell(b, m, w, h, { wall: "#8a4a3a", k: "br", panel: NAVY, trim: "#33271f", floor: "#6b4530", high: 3.7 });
  // The counter: dark wood, brass foot rail, light under its edge.
  b.box(0.3, 1.95, 0, 6.6, 0.8, 1.06, DARK_WOOD, "wv", 0.02).box(0.2, 1.85, 1.06, 6.8, 1.02, 0.09, "#8a5230", "wv", 0.03);
  for (let i = 0; i < 7; i++) b.box(0.42 + i * 0.93, 2.74, 0.2, 0.78, 0.05, 0.72, shade(DARK_WOOD, 1.25), "wv", 0.03);
  b.rod([0.4, 2.98, 0.22], [6.8, 2.98, 0.22], 0.03, BRASS, "me", 8).rod([0.3, 2.82, 1.02], [6.9, 2.82, 1.02], 0.018, "#ffb347", "on", 6);
  for (let i = 0; i < 4; i++) b.halo(1.1 + i * 1.75, 2.9, 0.95, 1.7, "#6a3a10");
  // Behind: a mirror, three lit shelves of bottles.
  b.box(0.5, 0, 1.2, 5.9, 0.08, 1.95, "#2a1c16", "wv", 0.02).box(0.62, 0.07, 1.3, 5.66, 0.02, 1.74, "#41586a", "gl", 0);
  const B = ["#c9443f", "#e8b33a", "#4fae76", "#4a90d9", "#c9682f", "#8f57c9", "#dfe8ea", "#e79ab0"];
  for (let j = 0; j < 3; j++) {
    const z = 1.3 + j * 0.6;
    b.box(0.55, 0.06, z - 0.05, 5.8, 0.34, 0.04, "#8a5230", "wv", 0.01).box(0.6, 0.38, z - 0.055, 5.7, 0.02, 0.02, "#ffcf7a", "on", 0);
    for (let i = 0; i < 24; i++) {
      const x = 0.75 + i * 0.236,
        c = B[(i * 3 + j * 5) % 8],
        t = (i * 7 + j) % 4;
      if ((i * 5 + j * 3) % 13 == 4) continue;
      b.cyl(x, 0.22, z, 0.065, 0.07, 0.2 + t * 0.03, c, "gl", 8).cyl(x, 0.22, z + 0.2 + t * 0.03, 0.024, 0.06, 0.07, c, "gl", 8).cyl(x, 0.22, z + 0.27 + t * 0.03, 0.026, 0.026, 0.06, "#f0e2c4", "m", 6);
    }
  }
  b.halo(1.8, 0.5, 2, 2.6, "#5a3a14").halo(4.9, 0.5, 2, 2.6, "#5a3a14");
  // The taps, glasses upside down, a bowl of peanuts.
  b.cyl(1.55, 2.2, 1.15, 0.05, 0.08, 0.3, BRASS, "me", 12).rod([1.2, 2.2, 1.47], [1.9, 2.2, 1.47], 0.05, BRASS, "me", 10);
  for (let i = 0; i < 3; i++) b.rod([1.28 + i * 0.27, 2.24, 1.44], [1.28 + i * 0.27, 2.36, 1.38], 0.018, BRASS, "me").cyl(1.28 + i * 0.27, 2.2, 1.5, 0.035, 0.025, 0.18, ["#c9443f", "#fff6e2", "#3f6f8a"][i], "gl", 8);
  for (let i = 0; i < 6; i++) b.cyl(4.5 + (i % 3) * 0.17, 2.1 + ((i / 3) | 0) * 0.17, 1.15, 0.05, 0.062, 0.15, "#dff2f4", "gl", 10);
  b.cyl(2.6, 2.45, 1.15, 0.13, 0.08, 0.08, "#fff6e2", "gl", 14);
  for (let i = 0; i < 8; i++) b.sph(2.6 + Math.cos(i * 0.8) * 0.07, 2.45 + Math.sin(i * 0.8) * 0.07, 1.235, 0.026, "#d9a55a", "m", 1.5, 1, 1, 6);
  // The dice, on their tray of felt at the end of the counter.
  b.cyl(6.35, 2.35, 1.15, 0.34, 0.34, 0.05, "#8a5230", "wv", 8).cyl(6.35, 2.35, 1.16, 0.3, 0.3, 0.045, "#2f7a54", "pl", 8);
  for (const [u, v, r, c, p] of [[-0.12, 0.02, 0.3, "#fff6e2", "#22222e"], [0.1, 0.1, 1.2, "#c8342f", "#ffffff"], [0.05, -0.13, 0.7, "#4a7fe0", "#ffffff"]])
    b.at(6.35 + u, 2.35 + v, 1.205, r, 1, () => {
      b.box(-0.065, -0.065, 0, 0.13, 0.13, 0.13, c, "gl", 0.02);
      for (const [s, t] of [[-0.03, -0.03], [0.03, 0.03], [0, 0]]) b.sph(s, t, 0.131, 0.014, p, "m", 1, 1, 0.3, 6).sph(s, 0.066, 0.065 + t, 0.014, p, "m", 1, 0.3, 1, 6);
    });
  // Over the machines: a die, two cards, all in light.
  const y = 0.1;
  b.box(8.05, 0.02, 2.32, 2.9, 0.06, 1.14, "#141019", "m", 0.04);
  neon(b, [[8.3, y, 2.52], [8.95, y, 2.52], [8.95, y, 3.17], [8.3, y, 3.17], [8.3, y, 2.52]], "#ff5fa8");
  for (const [u, v] of [[0.17, 0.17], [0.48, 0.48], [0.325, 0.325], [0.17, 0.48], [0.48, 0.17]]) b.sph(8.3 + u, y + 0.02, 2.52 + v, 0.042, "#ff9fcb", "on", 1, 0.4, 1, 8);
  const card = (x, t, c) => neon(b, [[-0.2, -0.31], [0.2, -0.31], [0.2, 0.31], [-0.2, 0.31], [-0.2, -0.31]].map(([u, v]) => [x + u * Math.cos(t) - v * Math.sin(t), y, 2.85 + u * Math.sin(t) + v * Math.cos(t)]), c, 0.8);
  card(9.55, 0.22, "#58e0ff");
  card(9.95, -0.14, "#ffcf5a");
  neon(b, ringOf(10.52, y, 2.84, 0.24), "#7dff9a", 0.9);
  b.rod([10.52, y, 2.6], [10.52, y, 3.08], 0.018, "#7dff9a", "on", 5).rod([10.28, y, 2.84], [10.76, y, 2.84], 0.018, "#7dff9a", "on", 5);
  // The wall of the quiz: its screen, and the desk with its two buzzers.
  b.box(12.95, 0.02, 1.45, 1.85, 0.08, 1.25, "#141019", "gl", 0.04).pane(13.03, 0.11, 1.52, 1.69, 1.11, "on", "#2b2f7a");
  neon(b, ringOf(13.87, 0.14, 2.24, 0.2, 14, -0.9, Math.PI * 0.98).concat([[13.87 + 0.02, 0.14, 1.98], [13.87 + 0.02, 0.14, 1.88]].slice(1)), "#ffe26a", 1.2);
  b.sph(13.88, 0.14, 1.71, 0.04, "#ffe26a", "on");
  b.box(12.95, 2.45, 0, 1.9, 0.75, 0.86, "#4b2a6b", "wv", 0.03).box(12.88, 2.38, 0.86, 2.0, 0.9, 0.07, "#f3ead8", "gl", 0.02);
  for (const [x, c] of [[13.4, "#e8323f"], [14.35, "#2f7fe8"]]) {
    b.cyl(x, 2.85, 0.93, 0.25, 0.28, 0.06, "#23232b", "gl", 20).cap(x, 2.85, 0.98, 0.21, c, 0.5, 0, "gl").tor(x, 2.85, 0.99, 0.235, 0.022, BRASS, Math.PI / 2, "me").halo(x, 2.85, 1.1, 0.9, shade(c, 0.4));
  }
  // The target, on its board of cork.
  onWest(b, 5.85, () => b.box(0, 0.02, 0.95, 1.7, 0.06, 1.55, "#a8743c", "sn", 0.03).box(0.05, 0.07, 1.0, 1.6, 0.02, 1.45, "#1d1a20", "m", 0));
  b.mat(new T.Matrix4().makeTranslation(DART[0] - 0.03, DART[2], DART[1]).multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2)), () => {
    [[0.6, "#15131a"], [0.5, "#e8dfc8"], [0.36, "#b52a33"], [0.32, "#15131a"], [0.2, "#e8dfc8"], [0.09, "#2f8a54"], [0.045, "#d9343f"]].forEach(([r, c], i) => b.cyl(0, 0, i * 0.006, r, r, 0.008, c, "m", 30));
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI;
    b.rod([DART[0] + 0.016, DART[1] - Math.cos(a) * 0.5, DART[2] - Math.sin(a) * 0.5], [DART[0] + 0.016, DART[1] + Math.cos(a) * 0.5, DART[2] + Math.sin(a) * 0.5], 0.005, "#c9ced8", "me", 4);
  }
  b.box(2.0, 4.6, 0.001, 0.07, 1.8, 0.006, "#f3ead8", "m", 0);
  // The slate of the scores; the board of the Killer, faces and red thread.
  onWest(b, 8.5, () => {
    b.box(0.15, 0.02, 1.2, 1.5, 0.07, 1.35, "#a8703f", "wv", 0.02).box(0.23, 0.09, 1.28, 1.34, 0.012, 1.19, "#2f4a44", "m", 0);
    b.box(0.88, 0.104, 1.34, 0.014, 0.004, 1.02, "#e8efe6", "m", 0).box(0.3, 0.104, 2.22, 1.2, 0.004, 0.014, "#e8efe6", "m", 0);
    for (const u of [0.4, 1.02]) {
      b.box(u, 0.104, 2.3, 0.34, 0.004, 0.05, "#ffe26a", "m", 0);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - ((j + (u > 1)) % 3); i++) b.box(u + i * 0.07, 0.104, 1.98 - j * 0.27, 0.014, 0.004, 0.16, "#e8efe6", "m", 0);
    }
    b.box(0.15, 0.06, 1.14, 1.5, 0.12, 0.05, "#a8703f", "wv", 0.01).box(0.4, 0.1, 1.19, 0.12, 0.03, 0.03, "#ffffff").box(0.7, 0.1, 1.19, 0.12, 0.03, 0.03, "#ff9fcb");
  });
  onWest(b, 10.95, () => {
    b.box(0.1, 0.02, 1.2, 1.6, 0.06, 1.35, "#5a3a24", "wv", 0.02).box(0.17, 0.07, 1.27, 1.46, 0.014, 1.21, "#c08a52", "sn", 0);
    const P = [[0.42, 2.2], [1.2, 2.26], [0.88, 1.8], [0.38, 1.52], [1.32, 1.56]];
    P.forEach(([u, z], i) => {
      b.box(u - 0.13, 0.085, z - 0.17, 0.26, 0.008, 0.32, "#fffaf0", "m", 0).box(u - 0.1, 0.094, z - 0.08, 0.2, 0.004, 0.2, ["#8fb8d4", "#e8c98a", "#d9a0a0", "#a8c9a0", "#c4b0dc"][i], "m", 0).sph(u, 0.1, z + 0.03, 0.05, "#3b3540", "m", 1, 0.15, 1.1, 10).box(u - 0.07, 0.098, z - 0.08, 0.14, 0.004, 0.06, "#3b3540", "m", 0).sph(u, 0.11, z + 0.15, 0.024, "#e8323f", "gl", 1, 1, 1, 8);
    });
    for (const [i, j] of [[0, 2], [1, 2], [2, 3], [2, 4], [0, 1]]) b.rod([P[i][0], 0.115, P[i][1] + 0.15], [P[j][0], 0.115, P[j][1] + 0.15], 0.008, "#e8323f", "m", 4);
  });
  for (const yy of [5, 7.65, 10.05]) onWest(b, yy, () => (b.rod([0, 0, 2.95], [0, 0.42, 3.05], 0.018, BRASS, "me").cyl(0, 0.42, 2.9, 0.16, 0.06, 0.15, "#2f6b58", "gl", 14).sph(0, 0.42, 2.9, 0.05, "#ffe2a0", "on"), b.halo(0, 0.42, 2.82, 1.1, "#8a5a1c")));
  // The arena: a ring drawn on the floor, a post at each corner, a bell.
  const [ax, ay] = [5.5, 7.5];
  b.cyl(ax, ay, -0.01, 1.95, 1.95, 0.03, BRASS, "me", 48).cyl(ax, ay, 0, 1.86, 1.86, 0.028, "#1d2a55", "pl", 48).cyl(ax, ay, 0.004, 1.5, 1.5, 0.028, "#2a3f86", "pl", 48);
  // One side each.
  const half = Array.from({ length: 21 }, (_, i) => [ax - Math.sin((i / 20) * Math.PI) * 1.48, ay - Math.cos((i / 20) * Math.PI) * 1.48, 0.037]);
  b.poly(half, "#a8303a").poly(half.slice().reverse(), "#a8303a");
  b.box(ax - 0.03, ay - 1.48, 0.03, 0.06, 2.96, 0.012, BRASS, "me", 0);
  for (let i = 0; i < 4; i++) {
    const [x, yy] = [ax + (i % 2 ? 1 : -1) * 1.5, ay + (i > 1 ? 1 : -1) * 1.5],
      c = i % 2 ? "#4a7fe0" : "#e8323f";
    b.cyl(x, yy, 0, 0.1, 0.13, 0.08, "#23232b", "m", 14).cyl(x, yy, 0.08, 0.05, 0.05, 0.62, c, "gl", 12).sph(x, yy, 0.76, 0.085, BRASS, "me");
  }
  const T0 = 0.61;
  table(b, ax, ay, "#7a3517");
  b.cyl(ax, ay, T0, 0.29, 0.29, 0.008, "#2f7a54", "pl", 22);
  for (let i = 0; i < 9; i++) b.box(ax - 0.17 + (i % 3) * 0.12, ay - 0.17 + ((i / 3) | 0) * 0.12, T0 + 0.009, 0.1, 0.1, 0.004, i % 2 ? "#e8dfc8" : "#b98a5c", "m", 0);
  for (const [i, j, k] of [[0, 0, 1], [1, 1, 1], [2, 0, 0], [0, 2, 0], [2, 2, 1]]) {
    const [x, yy] = [ax - 0.12 + i * 0.12, ay - 0.12 + j * 0.12];
    if (k) b.tor(x, yy, T0 + 0.022, 0.034, 0.011, "#4a7fe0", Math.PI / 2, "gl");
    else for (const s of [-1, 1]) b.rod([x - 0.03, yy - s * 0.03, T0 + 0.022], [x + 0.03, yy + s * 0.03, T0 + 0.022], 0.011, "#e8323f", "gl", 5);
  }
  // The great table: felt, cards dealt, counters in piles.
  const [gx, gy] = [11.5, 7];
  for (const s of [-0.75, 0.75]) b.cyl(gx + s, gy, 0, 0.2, 0.3, 0.05, DARK_WOOD, "wv", 14).cyl(gx + s, gy, 0.05, 0.1, 0.12, 0.5, DARK_WOOD, "wv", 12);
  const oval = (r, z, th, c, k) => {
    b.box(gx - 0.72, gy - r, z, 1.44, 2 * r, th, c, k, 0);
    for (const s of [-0.72, 0.72]) b.cyl(gx + s, gy, z, r, r, th, c, k, 30);
  };
  oval(0.86, 0.53, 0.07, "#7a3d22", "wv");
  oval(0.75, 0.56, 0.052, "#1f7a50", "pl");
  oval(0.5, 0.57, 0.044, "#2a8f60", "pl");
  for (const [u, v, r] of [[-0.55, -0.55, 0], [0.5, -0.55, 0], [-0.55, 0.52, 0], [0.5, 0.52, 0], [-1.25, -0.05, 1], [1.25, -0.02, 1]]) for (const s of [-1, 1]) b.at(gx + u, gy + v, T0 + 0.005 + (s > 0 ? 0.004 : 0), r + s * 0.12, 1, () => b.box(-0.05 + s * 0.045, -0.07, 0, 0.1, 0.14, 0.004, "#ffffff", "m", 0).box(-0.04 + s * 0.045, -0.058, 0.004, 0.08, 0.116, 0.002, s > 0 ? "#b52a33" : "#2a3f86", "m", 0));
  for (let i = 0; i < 5; i++) b.box(gx - 0.33 + i * 0.13, gy - 0.08, T0 + 0.006, 0.11, 0.155, 0.004, "#ffffff", "m", 0).sph(gx - 0.275 + i * 0.13, gy, T0 + 0.011, 0.028, i % 2 ? "#22222e" : "#d9343f", "m", 1, 1.2, 0.1, 8);
  for (const [u, v, n, c] of [[-0.8, 0.12, 5, "#d9343f"], [-0.68, 0.2, 3, "#4a7fe0"], [0.72, 0.18, 6, "#f0c05a"], [0.84, 0.08, 2, "#22222e"], [0.05, 0.27, 4, "#4fae76"]]) for (let i = 0; i < n; i++) b.cyl(gx + u, gy + v, T0 + i * 0.02, 0.048, 0.048, 0.018, i % 2 ? shade(c, 0.86) : c, "gl", 12);
  // The village sleeps: a candle, cards face down, two ears.
  const [lx, ly] = [11.5, 10.5];
  table(b, lx, ly, "#3b2a3a");
  b.cyl(lx, ly, T0, 0.09, 0.09, 0.015, BRASS, "me", 14).cyl(lx, ly, T0 + 0.015, 0.035, 0.04, 0.17, "#f7efdc", "m", 10).sph(lx, ly, T0 + 0.235, 0.026, "#ffd37a", "on", 0.8, 0.8, 2, 8).halo(lx, ly, T0 + 0.25, 1.3, "#a8601f");
  for (let i = 0; i < 7; i++) b.at(lx + Math.cos(i * 0.898) * 0.24, ly + Math.sin(i * 0.898) * 0.24, T0, i * 0.57, 1, () => b.box(-0.045, -0.065, 0, 0.09, 0.13, 0.006, "#2a2140", "m", 0).box(-0.022, -0.03, 0.006, 0.044, 0.06, 0.002, "#f0c05a", "m", 0));
  for (const [x, yy] of [[ax, ay], [gx - 0.6, gy], [gx + 0.6, gy]]) lamplight(b, m, x, yy);
  if (m.dec) for (let i = 0; i < 30; i++) b.bulb(0.5 + i * 0.48, 0.14, 3.52 - Math.sin((i / 30) * Math.PI * 4) ** 2 * 0.2, i, 0.055);
}

// ───────── On stage ─────────

const LOOK = {
  the: { draw: teaRoom, chair: "#2f7a5f", LT: [[6.5, 1, 0.7, "#ff8a3a"], [3.5, 6.2, 2.2, "#ffc27a"], [8.5, 5.2, 2.2, "#ffc27a"], [11.6, 3.4, 2.6, "#ffd9a0"]] },
  // Darker than outside at any hour: the lights are what one comes for.
  bar: { draw: bar, chair: "#8a2f38", mood: { sky: "#ffd9b8", low: "#5a3550", day: 0.5, sun: "#ffc890", shine: 0.55, lamp: 1.7, far: 11 }, LT: [[3.4, 3.2, 2.2, "#ffb060"], [9.6, 1.6, 2.4, "#ff6fb8"], [5.5, 7.5, 2.4, "#ffc890"], [11.5, 7, 2.4, "#ffc890"]] },
};
/** The last covers of the club, on the table of the tea room. */
let covers = [];
const maps = new Map();
export function showCovers(list) {
  covers = list.slice(0, STANDS.length);
  return roomKey() == "the";
}
function coversOn(G) {
  covers.forEach((src, i) => {
    let map = maps.get(src);
    if (!map) {
      map = new T.TextureLoader().load(src, () => (mat.map = map) && (mat.needsUpdate = true) && mat.color.set("#ffffff"));
      map.encoding = T.sRGBEncoding;
      maps.set(src, map);
    }
    const mat = bend(new T.MeshBasicMaterial({ map: map.image ? map : null, color: map.image ? "#ffffff" : "#e8dcc0", toneMapped: false })),
      p = new T.Mesh(DG, mat),
      [u, v, z] = STANDS[i],
      at = new T.Group();
    at.applyMatrix4(upright(DISPLAY[0] + u, DISPLAY[1] + v, z));
    p.scale.set(0.27, 0.4, 1);
    p.position.set(0, 0.2, 0.024);
    const back = new Batch();
    back.box(-0.135, -0.03, 0, 0.27, 0.05, 0.4, CREAM, "m", 0.004);
    at.add(back.group(), p);
    at.userData.t = "chose:recos";
    G.push(at);
  });
}

/** The one who keeps the bar. */
let keeper = null;
/** Darts in the board, or on their way: { g, from, at, t0 }. */
let darts = [];

export function roomScene(k) {
  const room = ROOMS[k],
    { w, h } = room,
    m = air(),
    G = [],
    bl = new Set(blockedIn(room)),
    soft = new Set(),
    acts = [],
    labs = [],
    b = new Batch(),
    far = new Batch();
  around(far, m, w, h);
  G.push(far.group());
  LOOK[k].draw(b, m, covers.length > 0);
  for (const c of room.chairs) if (c.x || k != "the") seat(b, c, LOOK[k].chair);
  G.push(b.group());
  const items = room.items.map((o) => (o.k == "chat" && catIsOut() ? { ...o, k: "pouf", c: 2 } : o.k == "borne" ? { ...o, g: ["dindon", "casse-briques", "serpent"][o.x - 8] } : o));
  items.forEach((o, i) => {
    const g = pieceModel(o),
      [u, v] = sizeOf(o);
    g.position.set(o.x, o.k == "chat" || o.k == "fauteuil" ? 0.025 : 0, o.y);
    G.push(g);
    cellsOf(o).forEach((c) => (stopsOne("in", o.k) ? bl : soft).add(c + ""));
    const thing = room.things.find((t) => t.k == o.k);
    g.userData.t = thing ? "chose:" + thing.k : "meuble:" + i;
    const how = o.k == "chat" ? [{ n: "Caresser le patron" }] : PIECES[o.k].use ? [] : anticsOf(o);
    const sits = /fauteuil|pouf/.test(o.k);
    if (how.length || sits) acts.push({ x: o.x + u / 2 - 0.5, y: o.y + v / 2 - 0.5, t: "meuble:" + i, n: sits ? "M'asseoir" : how[0].n, rd: 1.35 });
  });
  const chairs = room.chairs;
  /** Something to do there; and the free chairs beside it. */
  const near = (x, y, rd) => chairs.some((c) => Math.hypot(c.x - x, c.y - y) < Math.min(rd, 1.7) + 0.2);
  for (const t of room.things) {
    const tag = "chose:" + t.k,
      [x, y] = [t.x - 0.5, t.y - 0.5],
      centred = room.tables.some((q) => Math.abs(q.x + (q.w ?? 1) / 2 - t.x) < 0.1);
    const on = { t: tag, n: t.n };
    acts.push({ x: centred ? x : t.at[0], y: centred ? y : t.at[1], rd: t.rd ?? 1.4, k: -0.2, ...on, all: centred && near(x, y, t.rd ?? 1.4) ? [on, { t: "siege:" + t.k, n: "M'asseoir" }] : [on] });
    labs.push({ x: t.x, y: t.y, z: t.z, n: t.mark, t: tag, c: "use", al: t.n });
  }
  // Chairs with no game on their table: the window seat, tea for two, the stools.
  chairs.forEach((c, i) => {
    if (room.things.some((t) => Math.hypot(t.x - 0.5 - c.x, t.y - 0.5 - c.y) < 1.8 && c.seat < 0.7 && c.x)) return;
    acts.push({ x: c.x, y: c.y, rd: 1.25, k: 0.3, t: "chaise:" + i, n: "M'asseoir" });
  });
  const { counter } = room,
    ask = { t: "commande", n: counter.n };
  acts.push({ x: counter.at[0], y: counter.at[1], rd: 1.25, k: -0.1, ...ask, all: [ask, { t: "z:" + k, n: counter.card }] });
  labs.push({ x: counter.at[0] + (k == "the" ? 1.5 : 1.9), y: counter.at[1] - 1.3, z: 2.1, n: k == "the" ? "🫖" : "🍹", t: "commande", c: "use", al: counter.n });
  darts = [];
  keeper = null;
  if (k == "bar") {
    acts.push({ x: 2, y: 5, rd: 1.1, t: "flechette", n: "Lancer une fléchette" });
    labs.push({ x: 0.3, y: 5, z: 2.7, n: "🎯", t: "flechette", c: "use", al: "Lancer une fléchette" });
    keeper = turkey();
    keeper.scale.setScalar(1.35);
    keeper.position.set(3.3, 0.78, 1.35);
    keeper.userData.t = "commande";
    G.push(keeper);
  } else coversOn(G);
  G.push(wayOut(k, room.exit[0] + 0.5, h).group());
  return { w, h, G, bl, soft, acts, labs, items: [...items, ...chairs], LT: LOOK[k].LT, mood: LOOK[k].mood && { ...LOOK[k].mood, fog: m.hor }, name: room.n, exit: room.exit, ok: () => true, pass: () => true };
}

// ───────── What happens there ─────────

let on = { open: () => {} };
export const hearRooms = (f) => (on = f);
/** Busies me with something of the room: engine/life.js, given by village.js. */
let busy = () => false;
export const lendRooms = (f) => (busy = f);

const farFrom = ([x, y]) => Math.hypot(world.me.x - x, world.me.y - y);
/** Something touched, or chosen when near it; true when it is of this room. */
export function meetRoom(k, a) {
  const key = roomKey();
  if (!key) return false;
  const room = ROOMS[key],
    { items } = world.stage;
  if (k == "chose") {
    const t = room.things.find((q) => q.k == a);
    if (!t) return true;
    // From afar one goes there first.
    if (farFrom(t.at) > 2.6) walk(world.me, ...t.at, true);
    else on.open(t.open ? { kind: "corner", corner: t.open } : { kind: "link", href: t.href });
    return true;
  }
  if (k == "siege") {
    const t = room.things.find((q) => q.k == a);
    const free = room.chairs.filter((c) => Math.hypot(t.x - 0.5 - c.x, t.y - 0.5 - c.y) < 2.4).sort((p, q) => farFrom([p.x, p.y]) - farFrom([q.x, q.y]));
    if (!free.some((c) => busy(world.me, items.find((o) => o == c)))) say(world.me, "C'est pris !");
    return true;
  }
  if (k == "chaise") {
    if (!busy(world.me, room.chairs[+a])) say(world.me, "C'est pris !");
    return true;
  }
  if (k == "meuble") {
    const o = items[+a],
      how = anticsOf(o)[0];
    if (farFrom([o.x, o.y]) > 3.5 && !how) return true;
    if (!busy(world.me, o, how) && /fauteuil|pouf/.test(o.k)) say(world.me, "C'est pris !");
    return true;
  }
  if (k == "commande") {
    if (farFrom(room.counter.at) > 2.4) return void walk(world.me, ...room.counter.at, true) || true;
    serve(pick(ORDERS[key].filter((o) => o.n != world.me.glass)));
    return true;
  }
  if (k == "flechette") {
    if (farFrom([2, 5]) > 1.8) walk(world.me, 2, 5, true);
    else throwDart();
    return true;
  }
  return false;
}

/** What I was served, in my hand until I leave. */
let glass = null;
function serve(order) {
  const { me } = world,
    key = roomKey();
  putDown();
  me.glass = order.n;
  const b = new Batch();
  if (key == "the") cup(b, 0, 0, 0, "#fffaf0", order.c);
  else b.cyl(0, 0, 0, 0.05, 0.038, 0.15, order.c, "gl", 12).cyl(0, 0, 0.15, 0.052, 0.05, 0.03, "#dff2f4", "gl", 12).rod([0.01, 0, 0.1], [0.05, 0.02, 0.27], 0.009, "#ffffff", "m", 5);
  glass = b.group();
  glass.scale.setScalar(1.5);
  // Flat, whatever the arm does (carryGlass).
  me.g.userData.I.add(glass);
  playHome("cafe");
  if (keeper) keeper.userData.bow = now() + 1500;
  say(me, order.n, 5200);
}
function putDown() {
  glass?.parent?.remove(glass);
  glass = null;
}
export function leaveRoom() {
  putDown();
  if (world.me) world.me.glass = null;
  darts = [];
  keeper = null;
}

const SAID = ["Dans le mille !", "Presque !", "C'est le vent.", "Je visais celle d'à côté.", "Pas mal, non ?", "Le mur l'a bien cherché.", "On ne compte pas, hein ?"];
const HOLDS = 6;
function throwDart() {
  const { me } = world;
  if (darts.some((d) => !d.stuck)) return;
  if (darts.length >= HOLDS) {
    darts.forEach((d) => d.g.parent?.remove(d.g));
    darts = [];
  }
  const b = new Batch(),
    c = pick(["#e8323f", "#4a7fe0", "#f0c05a", "#4fae76"]);
  // Its point towards the wall, along -x.
  b.rod([0, 0, 0], [0.16, 0, 0], 0.009, "#c9ced8", "me", 6).rod([0.12, 0, 0], [0.26, 0, 0], 0.022, BRASS, "me", 8).rod([0.26, 0, 0], [0.38, 0, 0], 0.01, "#23232b", "m", 5);
  for (const s of [0, 1]) b.slab([[0.32, s ? -0.06 : 0, s ? 0 : -0.06], [0.45, s ? -0.07 : 0, s ? 0 : -0.07], [0.45, s ? 0.07 : 0, s ? 0 : 0.07], [0.32, s ? 0.06 : 0, s ? 0 : 0.06]], 0.006, c, "m", c);
  const g = b.group(),
    r = Math.sqrt(Math.random()) * 0.62,
    a = Math.random() * 6.283;
  me.a = -Math.PI / 2;
  world.stage.G[0].parent.add(g);
  world.stage.G.push(g);
  darts.push({ g, from: [me.x + 0.2, 1.35, me.y + 0.5], to: [DART[0] + 0.02, DART[2] + Math.sin(a) * r, DART[1] + Math.cos(a) * r], r, t0: now() + (still ? 0 : 160), stuck: false });
  me.throws = now() + 420;
}

/** One moment of the room; true while the shadows must be drawn again. */
export function roomLife(t) {
  if (!roomKey()) return;
  const { me } = world;
  for (const d of darts) {
    if (d.stuck) continue;
    const u = still ? 1 : Math.max(0, Math.min(1, (t - d.t0) / 330));
    d.g.position.set(d.from[0] + (d.to[0] - d.from[0]) * u, d.from[1] + (d.to[1] - d.from[1]) * u + Math.sin(u * Math.PI) * 0.22, d.from[2] + (d.to[2] - d.from[2]) * u);
    d.g.rotation.z = Math.cos(u * Math.PI) * -0.2;
    if (u < 1) continue;
    d.stuck = true;
    playHome("boing");
    say(me, d.r < 0.1 ? SAID[0] : d.r > 0.56 ? SAID[5] : pick(SAID.slice(1, 5).concat(SAID[6])), 2600);
  }
  if (me?.g) {
    const { A } = me.g.userData;
    if (me.throws > t) A[1].rotation.x = -2.5 + ((me.throws - t) / 420) * 1.6;
    if (glass) {
      A[0].rotation.x = -1.05;
      const [x, y, z] = [A[0].position.x, A[0].position.y, A[0].position.z];
      glass.position.set(x * 1.02, y - 0.24, z + 0.4);
    }
  }
  if (keeper && !still) {
    const { head, wings, bow = 0 } = keeper.userData,
      k = t * 0.001;
    keeper.rotation.y = Math.sin(k * 0.6) * 0.35;
    if (head) {
      head.rotation.x = bow > t ? 0.7 : Math.sin(k * 1.9) * 0.08;
      head.rotation.y = Math.sin(k * 0.9 + 1) * 0.4;
    }
    wings?.forEach((g, i) => (g.rotation.z = (i ? -1 : 1) * (bow > t ? 0.7 + Math.sin(t * 0.03) * 0.4 : 0.06 + Math.sin(k * 2.2) * 0.05)));
  }
}
