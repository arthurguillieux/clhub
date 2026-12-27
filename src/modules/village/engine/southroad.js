import * as T from "three";
import { FROM_VILLAGE, LONG, MAP, PLATES, WIDE, hop, inGrass, signOf, steps, walkable } from "../domain/south";
import { Batch, clamp, now, pick, rand, shade, still } from "./bricks";
import { leafyTree, pine } from "./nature";
import { air } from "./sun";
import { world } from "./state";

/** The road to the south and the town at its end (domain/south.ts draws their plan), and what lives in its tall grass. */

export const SOUTH_ENTRY = FROM_VILLAGE;
const cells = (letters) => MAP.flatMap((row, y) => [...row].flatMap((c, x) => (letters.includes(c) ? [[x, y]] : [])));

/** Blades of grass, from both sides. */
function blades(b, n, green, r0 = 0.36) {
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
const SHY = [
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
  b.box(9.9, -9, -0.02, 2.2, 9.6, 0.04, dirt, "m", 0);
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
  b.at(14, 21, 0, 0, 1, () => b.mat(new T.Matrix4().makeScale(1, 1, 0.68), () => b.cyl(0, 0, -0.06, 3.3, 3.4, 0.09, shade(m.g, 1.06), "m", 36).cyl(0, 0, -0.02, 2.95, 2.95, 0.07, m.snow ? "#b8dcf0" : "#4f9fc4", "gl", 36)));
  laboratory(b, 4, 36, m);
  station(b, 14, 36, m);
  hotel(b, 13, 44, m);
  // The trees: whole ones where they hide nothing, bushes right below a path.
  const open = (x, y) => walkable(x, y) || /[A-C~w]/.test(signOf(x, y));
  const grown = [];
  for (let i = 0; i < 1500 && grown.length < 300; i++) {
    const x = -7 + rand() * (WIDE + 14),
      y = -6 + rand() * (LONG + 11),
      [cx, cy] = [Math.floor(x), Math.floor(y)];
    if (signOf(cx, cy) != "#" || (y < 1 && Math.abs(x - 11) < 2) || grown.some((g) => Math.hypot(g[0] - x, g[1] - y) < 1.25)) continue;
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
  for (const [k, x, y, z] of [["labo", 6, 39, 4.3], ["gare", 16.5, 39, 4.6], ["hotel", 16, 47, 5.3]]) labs.push({ x, y, z, n: PLATES[k].n, t: "aller:lire:" + k, c: "zn", col: "#fff2c8" });
  return {
    w: WIDE, h: LONG, G, bl: new Set(), soft: new Set(), acts, labs, items: [], shy, rustle,
    LT: m.lit ? [[16, 48, 2.4, "#ffcf8a"], [11, 41, 2.6, "#ffcf8a"]] : [],
    snow: m.snow ? 1 : 0,
    name: "La route du sud",
    exit: [10.5, 0], side: "n",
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
