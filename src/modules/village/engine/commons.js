import * as T from "three";
import { Batch, clamp, now, pick, rand, shade, still } from "./bricks";
import { follow, reached, say, turnTo, walk } from "./actors";
import { burst } from "./dust";
import { beside } from "./friends";
import { goatModel } from "./goat";
import { space } from "./space";
import { nameOf, world } from "./state";
import { air, airKey } from "./sun";
import { waterThere } from "./watering";
import { shout } from "./wildlife";
import { hourNow } from "../domain/bedtime";
import { BEDS, BUTT, GARDEN, KINDS, nameOfSoup, POT, SCARECROW, SOUP } from "../domain/garden";
import { GATE, HAY, inMeadow, MEADOW, outing, PERCHES, SIGN } from "../domain/goats";
import { rise } from "../domain/wild";

/**
 * What everybody looks after together, north of the village: the goats in their meadow and the vegetable garden; and on
 * the square, the pot for what is picked there. The goats live by themselves, and badly behaved.
 */

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

let ground = null;
let herd = [];
let made = "";
let on = {};
export const hearCommons = (f) => (on = f);
const goatOf = (id) => herd.find((z) => z.id == id);

// ───────── What is drawn ─────────

const WOOD = "#8a5a35";
/** A few blades around a point. */
function tuft(b, x, y, z, h, n, col, wide = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rand(),
      [u, v] = [Math.cos(a), Math.sin(a)],
      w = h * 0.13;
    b.poly([[x - v * w, y + u * w, z], [x + v * w, y - u * w, z], [x + u * h * wide, y + v * h * wide, z + h]], col);
  }
}
/** Each plant, from 0 (just sown) to 3 (ready). */
const PLANTS = {
  radis: (b, x, y, z, g) => {
    tuft(b, x, y, z, 0.1 + g * 0.05, 5, "#4fa84a", 0.7);
    if (g > 2) b.sph(x, y, z + 0.02, 0.07, "#e0386a", "m", 1, 1, 1, 9);
  },
  carotte: (b, x, y, z, g) => {
    tuft(b, x, y, z + (g > 2 ? 0.06 : 0), 0.12 + g * 0.09, 6, "#58b04a", 0.35);
    if (g > 2) b.cyl(x, y, z - 0.04, 0.03, 0.065, 0.12, "#f0862e", "m", 9);
  },
  pois: (b, x, y, z, g) => {
    b.cyl(x, y, z, 0.014, 0.018, 0.62, "#b98a59", "m", 5);
    for (let i = 0; i < 1 + g * 3; i++) b.sph(x + Math.cos(i * 2.4) * 0.06, y + Math.sin(i * 2.4) * 0.06, z + 0.06 + i * 0.055, 0.055, i % 2 ? "#5cb351" : "#46973f", "m", 1, 1, 0.7, 6);
    if (g > 2) for (let i = 0; i < 4; i++) b.sph(x + Math.cos(i * 1.7) * 0.1, y + Math.sin(i * 1.7) * 0.1, z + 0.18 + i * 0.1, 0.028, "#a6e069", "m", 1, 1, 2.2, 6);
  },
  poireau: (b, x, y, z, g) => {
    const h = 0.06 + g * 0.08;
    b.cyl(x, y, z, 0.035, 0.04, h, "#f3f7e4", "m", 8);
    tuft(b, x, y, z + h, 0.12 + g * 0.07, 5, "#3f8f5a", 0.45);
  },
  chou: (b, x, y, z, g) => {
    const r = 0.06 + g * 0.035;
    for (let i = 0; i < 5; i++) b.sph(x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, z + r * 0.45, r * 0.85, "#6fae72", "m", 1, 1, 0.45, 7);
    b.sph(x, y, z + r * 0.7, r, g > 2 ? "#a9dc8f" : "#8cc981", "m", 1, 1, 0.9, 9);
  },
  patate: (b, x, y, z, g) => {
    for (let i = 0; i < 2 + g; i++) b.sph(x + Math.cos(i * 2.1) * 0.06 * g, y + Math.sin(i * 2.1) * 0.05 * g, z + 0.05 + g * 0.03, 0.05 + g * 0.018, i % 2 ? "#4d8f45" : "#5fa552", "m", 1, 1, 0.8, 7);
    if (g > 1) b.sph(x, y, z + 0.2 + g * 0.02, 0.03, "#fff6ff", "m", 1, 1, 0.6, 6);
    if (g > 2) b.sph(x + 0.13, y + 0.1, z + 0.02, 0.055, "#d9b06a", "m", 1.3, 1, 0.8, 8).sph(x - 0.11, y + 0.13, z + 0.02, 0.045, "#cfa45e", "m", 1, 1.2, 0.8, 8);
  },
  tomate: (b, x, y, z, g) => {
    b.cyl(x, y, z, 0.014, 0.018, 0.66, "#b98a59", "m", 5);
    for (let i = 0; i < 1 + g * 2; i++) b.sph(x + Math.cos(i * 2.2) * 0.07, y + Math.sin(i * 2.2) * 0.07, z + 0.08 + i * 0.075, 0.075, i % 2 ? "#4d9a45" : "#3f8740", "m", 1, 1, 0.75, 7);
    if (g > 1) for (let i = 0; i < 5; i++) b.sph(x + Math.cos(i * 1.4 + 0.5) * 0.12, y + Math.sin(i * 1.4 + 0.5) * 0.12, z + 0.16 + i * 0.075, 0.045, g > 2 ? "#e5372f" : "#8fc35a", "m", 1, 1, 0.9, 8);
  },
  citrouille: (b, x, y, z, g) => {
    for (let i = 0; i < 2 + g * 2; i++) b.sph(x + Math.cos(i * 1.1) * 0.05 * (g + 1), y + Math.sin(i * 1.1) * 0.05 * (g + 1), z + 0.04, 0.055 + g * 0.01, "#4c9147", "m", 1.2, 1.2, 0.4, 7);
    if (g > 1) {
      const r = g > 2 ? 0.17 : 0.09;
      for (let i = 0; i < 6; i++) b.sph(x + Math.cos(i * 1.047) * r * 0.5, y + Math.sin(i * 1.047) * r * 0.5, z + r * 0.75, r * 0.72, g > 2 ? "#f08a24" : "#a9b04a", "m", 1, 1, 1, 8);
      b.cyl(x, y, z + r * 1.35, 0.018, 0.028, 0.09, "#5f7a3a", "m", 6);
    }
  },
};
const FEW = { chou: 1, citrouille: 1 };
const FACE = { radis: "#e0386a", carotte: "#f0862e", pois: "#a6e069", poireau: "#3f8f5a", chou: "#a9dc8f", patate: "#d9b06a", tomate: "#e5372f", citrouille: "#f08a24" };

function garden(b, m, beds) {
  const { x0, y0, x1, y1 } = GARDEN;
  // Between the beds, planks laid on the grass.
  for (let x = x0 - 0.3; x < x1; x += 0.52) b.box(x, y0 + 2.28, -0.02, 0.46, 0.9, 0.06, m.snow ? "#d8d3d6" : "#c9a271", "wv", 0.01).box(x, y1 - 0.98, -0.02, 0.46, 0.8, 0.06, m.snow ? "#d8d3d6" : "#c0986a", "wv", 0.01);
  BEDS.forEach(([x, y], i) => {
    const crop = beds.find((c) => c.bed == i),
      soil = !crop ? "#7a5438" : crop.dry ? "#6d4a33" : "#46301f";
    b.box(x + 0.04, y + 0.04, 0, 1.92, 0.92, 0.27, WOOD, "wv", 0.02).box(x + 0.12, y + 0.12, 0.2, 1.76, 0.76, 0.1, soil, "m", 0.02);
    if (m.snow) b.box(x + 0.02, y + 0.02, 0.27, 1.96, 0.1, 0.035, "#ffffff", "sn", 0.01).box(x + 0.02, y + 0.88, 0.27, 1.96, 0.1, 0.035, "#ffffff", "sn", 0.01);
    // Rows drawn in the earth.
    for (const v of [0.33, 0.67]) b.box(x + 0.18, y + v - 0.03, 0.295, 1.64, 0.06, 0.02, "#38251a", "m", 0.01);
    if (!crop) return;
    const few = FEW[crop.kind];
    for (let n = 0; n < (few ? 3 : 8); n++) {
      const [u, v] = few ? [0.4 + n * 0.6, 0.5] : [0.28 + (n % 4) * 0.48, n < 4 ? 0.31 : 0.69];
      if (crop.stage) PLANTS[crop.kind](b, x + u, y + v, 0.3, crop.stage);
      else b.sph(x + u, y + v, 0.3, 0.05, "#8a6242", "m", 1, 1, 0.5, 7);
    }
    // Its little board, in the colour of what is coming.
    b.cyl(x + 1.86, y + 0.93, 0.1, 0.015, 0.02, 0.5, "#e8dcc4", "m", 5).box(x + 1.72, y + 0.93, 0.5, 0.28, 0.025, 0.17, "#fff8ea", "m", 0.01).sph(x + 1.86, y + 0.96, 0.585, 0.05, FACE[crop.kind], "m", 1, 0.3, 1, 8);
  });
  // The water butt, its tap, the can beside it.
  b.at(BUTT[0] + 0.5, BUTT[1] + 0.5, 0, 0, 1, () => {
    b.cyl(0, 0, 0, 0.34, 0.34, 0.86, "#7a4f33", "wv", 16);
    for (const z of [0.14, 0.66]) b.cyl(0, 0, z, 0.352, 0.352, 0.06, "#4a4f58", "me", 16);
    b.cyl(0, 0, 0.86, 0.29, 0.29, 0.015, m.snow ? "#dcefff" : "#5fb4d8", "gl", 16).cyl(0, 0.36, 0.22, 0.03, 0.03, 0.06, "#c9962f", "me", 6);
  });
  // The scarecrow, in the colours of the club; the crow isn't afraid of it.
  b.at(SCARECROW[0] + 0.5, SCARECROW[1] + 0.5, 0, 0, 1, () => {
    b.cyl(0, 0, 0, 0.035, 0.045, 1.5, WOOD, "wv", 7).rod([-0.52, 0, 1.02], [0.52, 0, 1.02], 0.032, WOOD, "m");
    b.box(-0.2, -0.11, 0.62, 0.4, 0.22, 0.5, "#1f8a63", "m", 0.05).box(-0.21, -0.12, 0.78, 0.42, 0.24, 0.07, "#fff3d6", "m", 0.01).box(-0.46, -0.08, 0.94, 0.92, 0.16, 0.16, "#1f8a63", "m", 0.04);
    for (const s of [-1, 1]) tuft(b, s * 0.5, 0, 1.0, -0.16, 5, "#e8c65a", 0.6);
    b.sph(0, 0, 1.32, 0.19, "#efd7a0", "m", 1, 1, 1.05, 12).sph(-0.07, 0.17, 1.36, 0.022, "#2a1c18", "m", 1, 1, 1, 6).sph(0.07, 0.17, 1.36, 0.022, "#2a1c18", "m", 1, 1, 1, 6);
    b.rod([-0.08, 0.175, 1.25], [0.08, 0.175, 1.25], 0.01, "#8a3a30", "m").sph(0, 0.2, 1.3, 0.03, "#f0862e", "m", 0.7, 2, 0.7, 6);
    b.cyl(0, 0, 1.44, 0.3, 0.32, 0.035, m.snow ? "#ffffff" : "#d9b45a", "m", 14).cyl(0, 0, 1.47, 0.13, 0.19, 0.17, m.snow ? "#ffffff" : "#d9b45a", "m", 12);
    b.sph(0.42, 0, 1.13, 0.075, "#23222c", "m", 1.3, 0.9, 0.9, 8).sph(0.5, 0, 1.21, 0.045, "#23222c", "m", 1, 1, 1, 7).sph(0.56, 0, 1.205, 0.018, "#e8b33a", "m", 1.8, 0.7, 0.7, 5);
  });
}

const rail = (b, x, y, u, v, m) => {
  for (const z of [0.34, 0.68]) b.rod([x, y, z], [u, v, z], 0.034, "#a87a4c", "m", 5);
  b.cyl(x, y, 0, 0.055, 0.065, 0.92, WOOD, "m", 6);
  if (m.snow) b.sph(x, y, 0.93, 0.075, "#ffffff", "m", 1, 1, 0.6, 6);
};
function meadow(b, m) {
  const { x0, y0, x1, y1 } = MEADOW,
    [a, c] = [y0 + 0.5, y1 - 0.5],
    [l, r] = [x0 + 0.5, x1 - 0.5];
  b.box(l, a, 0, r - l, c - a, 0.075, m.snow ? "#eef3fb" : shade(m.g, 0.9), m.snow ? "sn" : "gr", 0);
  for (let x = l; x < r - 0.1; x++) for (const y of [a, c]) rail(b, x, y, x + 1, y, m);
  for (let y = a; y < c - 0.1; y++) {
    rail(b, r, y, r, y + 1, m);
    if (!GATE.some((g) => g[1] == Math.floor(y))) rail(b, l, y, l, y + 1, m);
  }
  // The gate, wide open: it has never kept anyone in.
  const g0 = GATE[0][1] + 0.5;
  b.cyl(l, g0, 0, 0.09, 0.1, 1.25, WOOD, "m", 8).cyl(l, g0 + 2, 0, 0.09, 0.1, 1.25, WOOD, "m", 8).cyl(r, c, 0, 0.055, 0.065, 0.92, WOOD, "m", 6);
  for (const z of [0.3, 0.55, 0.8]) b.rod([l, g0, z], [l - 1.25, g0 - 0.75, z], 0.035, "#b98a59", "m", 5);
  b.rod([l - 1.25, g0 - 0.75, 0.22], [l - 1.25, g0 - 0.75, 0.88], 0.04, "#b98a59", "m", 5).rod([l, g0, 0.25], [l - 1.25, g0 - 0.75, 0.82], 0.028, "#b98a59", "m", 5);
  // Rocks to climb on, a stump, and the shed whose roof is the best place of all.
  PERCHES.forEach((p, i) => {
    if (i == 3) return;
    const [x, y] = [p.x + 0.5, p.y + 0.5];
    if (i == 4) return void b.cyl(x, y, 0, 0.42, 0.5, p.up, "#8a6242", "wv", 14).cyl(x, y, p.up - 0.02, 0.37, 0.37, 0.025, m.snow ? "#ffffff" : "#e0bd8a", "m", 14);
    b.cyl(x, y, 0, 0.6, 0.78, p.up, i % 2 ? "#a3a7b0" : "#90959f", "m", 7);
    if (m.snow) b.cyl(x, y, p.up - 0.02, 0.56, 0.6, 0.035, "#ffffff", "m", 7);
  });
  const s = PERCHES[3];
  b.box(s.x + 0.08, s.y + 0.1, 0, 1.84, 0.82, s.up - 0.16, "#b4553c", "wv", 0.02).box(s.x + 0.45, s.y + 0.9, 0, 0.8, 0.04, 0.82, "#2e1d17", "m", 0.01);
  for (const u of [0.4, 1.25]) b.box(s.x + u, s.y + 0.92, 0, 0.07, 0.04, 0.88, "#fff3e0", "m", 0.01);
  b.box(s.x + 0.4, s.y + 0.92, 0.82, 0.92, 0.04, 0.07, "#fff3e0", "m", 0.01).box(s.x - 0.08, s.y - 0.06, s.up - 0.16, 2.16, 1.14, 0.12, m.snow ? "#ffffff" : "#5a4a44", m.snow ? "sn" : "wv", 0.02);
  // The rack, full of hay.
  const [h, k] = HAY;
  for (const u of [0.15, 1.85]) b.rod([h + u, k + 0.15, 0], [h + u, k + 0.85, 0.75], 0.035, WOOD, "m").rod([h + u, k + 0.85, 0], [h + u, k + 0.15, 0.75], 0.035, WOOD, "m");
  b.sph(h + 1, k + 0.5, 0.6, 0.42, "#e8c65a", "m", 2, 0.75, 0.6, 14);
  for (let i = 0; i < 9; i++) tuft(b, h + 0.3 + (i % 5) * 0.35, k + 0.35 + (i % 3) * 0.15, 0.62, 0.3, 4, i % 2 ? "#f0d47a" : "#d9b04a", 0.8);
  if (m.snow) b.sph(h + 1, k + 0.5, 0.78, 0.34, "#ffffff", "m", 1.7, 0.7, 0.35, 12);
  // The sign: a goat, of course.
  const [u, v] = [SIGN[0] + 0.5, SIGN[1] + 0.5];
  b.cyl(u, v, 0, 0.05, 0.065, 1.15, WOOD, "m", 7).box(u - 0.5, v + 0.02, 0.72, 1, 0.07, 0.62, "#c99a5f", "wv", 0.03);
  b.sph(u - 0.05, v + 0.1, 1.0, 0.13, "#3b2413", "m", 1.4, 0.25, 0.85, 10).sph(u + 0.2, v + 0.1, 1.13, 0.07, "#3b2413", "m", 1.2, 0.35, 1, 8).rod([u + 0.2, v + 0.1, 1.18], [u + 0.1, v + 0.1, 1.27], 0.014, "#3b2413", "m");
  for (const e of [-0.17, -0.09, 0.03, 0.11]) b.rod([u + e, v + 0.1, 0.78], [u + e, v + 0.1, 0.95], 0.018, "#3b2413", "m");
}

function pot(b, m, soup) {
  b.at(POT.x + 0.5, POT.y + 0.5, 0.07, 0, 1, () => {
    // On its fire, that only burns for a soup.
    for (let i = 0; i < 9; i++) b.sph(Math.cos(i * 0.698) * 0.5, Math.sin(i * 0.698) * 0.5, 0.05, 0.1, i % 2 ? "#8b8f98" : "#a3a7b0", "m", 1, 1, 0.8, 7);
    for (let i = 0; i < 3; i++) b.rod([Math.cos(i * 2.1) * 0.36, Math.sin(i * 2.1) * 0.36, 0.05], [Math.cos(i * 2.1 + 3.1) * 0.3, Math.sin(i * 2.1 + 3.1) * 0.3, 0.12], 0.055, "#6b4530", "m");
    if (soup.ready) for (let i = 0; i < 5; i++) b.sph(Math.cos(i * 1.3) * 0.2, Math.sin(i * 1.3) * 0.2, 0.17, 0.09, i % 2 ? "#ffb52e" : "#ff6a2a", "on", 0.8, 0.8, 1.5, 7);
    for (let i = 0; i < 3; i++) b.rod([Math.cos(i * 2.094 + 0.5) * 0.62, Math.sin(i * 2.094 + 0.5) * 0.62, 0], [Math.cos(i * 2.094 + 0.5) * 0.04, Math.sin(i * 2.094 + 0.5) * 0.04, 1.62], 0.032, WOOD, "m");
    b.rod([0, 0, 0.98], [0, 0, 1.6], 0.012, "#3a3d46", "m");
    b.sph(0, 0, 0.52, 0.4, "#33353e", "gl", 1, 1, 0.78, 18).cyl(0, 0, 0.62, 0.39, 0.4, 0.2, "#33353e", "gl", 20).tor(0, 0, 0.82, 0.39, 0.035, "#4a4d58", Math.PI / 2, "gl").tor(0, 0, 0.8, 0.37, 0.015, "#6b6f7a", 0, "me", Math.PI);
    b.cyl(0, 0, 0.72, 0.36, 0.36, 0.05, soup.ready ? "#e8892e" : "#7fb4cc", "gl", 18);
    // What was brought so far floats in it; the soup keeps a bit of each.
    const floats = soup.ready ? soup.ready.kinds : soup.inside;
    floats.forEach((k, i) => b.sph(Math.cos(i * 1.1) * 0.21, Math.sin(i * 1.1) * 0.21, 0.78, 0.07, FACE[k], "m", 1, 1, 0.7, 8));
    b.rod([0.12, 0.1, 0.76], [0.46, 0.3, 1.2], 0.022, "#b98a59", "m");
  });
  if (soup.ready && m.lit) b.halo(POT.x + 0.5, POT.y + 0.5, 0.35, 2.4, "#ff9a3a");
}

const boxAt = (x, y, w, d, h, t) => {
  const g = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ visible: false }));
  g.position.set(x, h / 2, y);
  g.userData.t = t;
  return g;
};
const throwAway = (g) => {
  space.remove(g);
  g.traverse((o) => o.geometry?.dispose());
};
export const commonsGroups = () => (ground ? [ground, ...ground.userData.boxes, ...herd.map((z) => z.g)] : []);
export function dismissCommons() {
  made = "";
  if (ground) {
    throwAway(ground);
    ground.userData.boxes.forEach(throwAway);
  }
  ground = null;
  herd.forEach((z) => throwAway(z.g));
  herd = [];
}
/** Draws what has changed; true if something has. The goats keep doing what they did. */
export function callCommons() {
  const { commons } = world;
  if (!commons || world.scene.t != "village" || world.edit) {
    const was = !!ground;
    dismissCommons();
    return was;
  }
  const key = JSON.stringify([airKey(), commons]);
  if (key == made) return false;
  made = key;
  if (ground) {
    throwAway(ground);
    ground.userData.boxes.forEach(throwAway);
  }
  const b = new Batch(),
    m = air();
  world.seed = 23;
  garden(b, m, commons.beds);
  meadow(b, m);
  pot(b, m, commons.soup);
  ground = b.group();
  ground.userData.boxes = [
    ...BEDS.map(([x, y], i) => boxAt(x + 1, y + 0.5, 2, 1, 0.8, "bed:" + i)),
    boxAt(POT.x + 0.5, POT.y + 0.5, 1.1, 1.1, 1.5, "pot"),
    boxAt(SIGN[0] + 0.5, SIGN[1] + 0.5, 1.1, 0.5, 1.4, "meadow"),
    boxAt(HAY[0] + 1, HAY[1] + 0.5, 2, 1, 1, "hay"),
  ];
  space.add(ground, ...ground.userData.boxes);
  const out = outing(commons.goats, today());
  const before = new Map(herd.map((z) => [z.id, z]));
  herd = commons.goats.map((g, i) => {
    const old = before.get(g.id),
      look = JSON.stringify(g.look),
      away = out?.id == g.id ? out.at : null;
    before.delete(g.id);
    if (old && old.look == look && old.away == away) return Object.assign(old, { n: g.name, by: g.by });
    if (old) throwAway(old.g);
    const model = goatModel(g.look);
    model.userData.t = "goat:" + g.id;
    space.add(model);
    const spot = away ?? { x: 37 + ((i * 5) % 9), y: -14 + ((i * 3) % 5), up: 0 };
    return { x: spot.x, y: spot.y, up: spot.up, a: away ? 0.9 : i * 1.7, mode: "graze", till: now() + 1500 + i * 700, pace: 0.0016, i, ...(old && !away && !old.away ? { x: old.x, y: old.y, up: old.up, a: old.a } : {}), id: g.id, n: g.name, by: g.by, g: model, look, away };
  });
  before.forEach((z) => throwAway(z.g));
  return true;
}

// ───────── How the goats live ─────────

const NEAR = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const spotNear = (x, y, r) => {
  for (let i = 0; i < 20; i++) {
    const c = [Math.round(x + (Math.random() * 2 - 1) * r), Math.round(y + (Math.random() * 2 - 1) * r)];
    if (inMeadow(...c) && reached(c)) return c;
  }
  return null;
};
const taken = (p, z) => herd.some((q) => q != z && Math.abs((q.hop?.x ?? q.x) - p.x) < 0.6 && Math.abs((q.hop?.y ?? q.y) - p.y) < 0.6);
const hop = (z, x, y, up, t) => {
  z.path = null;
  z.hop = { fx: z.x, fy: z.y, fu: z.up, x, y, up, t, ms: still ? 1 : 460 };
  z.a = Math.atan2(x - z.x, y - z.y);
};
/** One leap: to a perch beside it, or down from the one it is on. */
function leap(z, t) {
  const steps = PERCHES.filter((p) => Math.hypot(p.x - z.x, p.y - z.y) < 1.6 && Math.hypot(p.x - z.x, p.y - z.y) > 0.4 && p.up - z.up < 1.5 && !taken(p, z));
  const down = NEAR.map(([i, j]) => [Math.round(z.x) + i, Math.round(z.y) + j]).filter((c) => inMeadow(...c) && reached(c));
  if (steps.length && (z.up == 0 || Math.random() < 0.5)) {
    const p = pick(steps);
    hop(z, p.x, p.y, p.up, t);
    z.mode = "perch";
    z.till = t + 5000 + Math.random() * 9000;
  } else if (z.up && down.length) {
    hop(z, ...pick(down), 0, t);
    z.mode = "";
    z.till = t + 900;
  }
}
const asleep = () => {
  const h = hourNow();
  return h >= 22 || h < 7;
};
const CRIES = ["Bêêê", "Mêêê ?", "Bêh.", "Mêêêêê !", "Bêêê bêêê"];

function live(z, t) {
  if (z.hop || t < z.till) return;
  const { me } = world,
    d = Math.hypot(z.x - me.x, z.y - me.y);
  if (z.away) {
    z.mode = Math.random() < 0.6 ? "graze" : "look";
    z.till = t + 3000 + Math.random() * 4000;
    return;
  }
  // At night they lie down where they are; who comes by is watched with one eye.
  if (asleep() && !z.up && z.woken !== true) {
    z.path = null;
    z.mode = "sleep";
    z.till = t + 4000;
    if (d < 6 && Math.random() < 0.3) shout(z, "💤", 1800);
    return;
  }
  if (z.path) return;
  const r = Math.random();
  // A scarf hangs within reach: too good to be missed.
  if (d < 1.5 && t > (z.nibble ?? 0) && !me.path && r < 0.5) {
    z.nibble = t + 45_000;
    z.mode = "graze";
    z.till = t + 2600;
    z.a = Math.atan2(me.x - z.x, me.y - z.y);
    shout(z, "Scrountch", 1500);
    return void setTimeout(() => world.scene.t == "village" && Math.hypot(z.x - me.x, z.y - me.y) < 2.4 && say(me, pick(["Hé ! Mon écharpe !", "Mais… ma manche !", "Non, ça ne se mange pas !"]), 2400), 1300);
  }
  if (z.up || (r < 0.55 && PERCHES.some((p) => Math.hypot(p.x - z.x, p.y - z.y) < 1.6))) return leap(z, t);
  if (r < 0.16) {
    // Head to head with a neighbour.
    const q = herd.find((o) => o != z && !o.away && !o.up && !o.path && !o.hop && o.mode != "butt" && Math.hypot(o.x - z.x, o.y - z.y) < 2.2 && Math.hypot(o.x - z.x, o.y - z.y) > 0.7);
    if (q) {
      for (const [a, b] of [[z, q], [q, z]]) Object.assign(a, { mode: "butt", from: t, till: t + 3100, a: Math.atan2(b.x - a.x, b.y - a.y), foe: b });
      return;
    }
  }
  if (r < 0.45) {
    z.mode = "graze";
    z.till = t + 3000 + Math.random() * 5000;
    return;
  }
  if (r < 0.55) {
    z.mode = "look";
    z.till = t + 2200;
    if (d < 9) shout(z, pick(CRIES), 1600);
    return;
  }
  // Off for a walk, often towards something to climb.
  const p = pick(PERCHES),
    c = r < 0.78 ? NEAR.map(([i, j]) => [p.x + i, p.y + j]).filter((n) => inMeadow(...n) && reached(n))[0] : spotNear(z.x, z.y, 5);
  z.mode = "";
  z.till = t + 500;
  if (c) walk(z, ...c);
}

function move(z, walking, t, dt) {
  const { I, head, legs } = z.g.userData,
    k = still ? 0 : 1,
    e = Math.min(1, dt * 0.009),
    to = (o, p, v) => {
      o[p] += (v - o[p]) * e;
    };
  let jump = 0;
  if (z.hop) {
    const s = clamp((t - z.hop.t) / z.hop.ms, 0, 1);
    z.x = z.hop.fx + (z.hop.x - z.hop.fx) * s;
    z.y = z.hop.fy + (z.hop.y - z.hop.fy) * s;
    z.up = z.hop.fu + (z.hop.up - z.hop.fu) * s;
    jump = Math.sin(s * Math.PI) * 0.38;
    if (s >= 1) z.hop = null;
  }
  const s = Math.sin(t * 0.013) * k,
    lies = z.mode == "sleep",
    joy = z.mode == "glad";
  legs.forEach((l, i) => {
    if (walking) l.rotation.x = (i % 3 ? s : -s) * 0.6;
    else to(l.rotation, "x", z.hop ? (i < 2 ? -0.9 : 0.9) : lies ? (i < 2 ? -1.45 : 1.45) : 0);
  });
  to(I.position, "y", lies ? -0.27 : walking ? Math.abs(s) * 0.035 : joy ? Math.abs(Math.sin(t * 0.012)) * 0.12 * k : 0);
  let nod = z.mode == "graze" && !walking ? 1.35 + Math.sin(t * 0.009 + z.i) * 0.07 * k : lies ? 0.5 : walking ? 0.12 + s * 0.05 : Math.sin(t * 0.0016 + z.i) * 0.06 * k,
    rear = 0;
  if (z.mode == "butt") {
    // Up on the hind legs, twice, then the horns meet.
    const u = ((t - z.from) / 1550) % 1;
    rear = u < 0.55 ? -Math.sin((u / 0.55) * Math.PI) * 0.55 : 0;
    nod = u > 0.5 ? 0.75 : 0.1;
    const push = u > 0.5 && u < 0.75 ? 0.22 : 0;
    to(I.position, "z", push);
    if (u > 0.55 && z.knock !== Math.floor((t - z.from) / 1550)) {
      z.knock = Math.floor((t - z.from) / 1550);
      if (z.i < z.foe.i && Math.hypot(z.x - world.me.x, z.y - world.me.y) < 10) {
        burst(t, (z.x + z.foe.x) / 2 + 0.5, (z.y + z.foe.y) / 2 + 0.5, 0.95, { n: 8, colors: ["#fff3a8", "#ffffff"], from: 0.05, wide: 0.5, up: 0.4, fall: 1, life: 0.6, size: 0.09 });
        shout(z, "Toc !", 700);
      }
    }
    if (t > z.till) z.knock = undefined;
  } else to(I.position, "z", 0);
  to(I.rotation, "x", rear);
  to(head.rotation, "x", nod);
  head.rotation.z = joy ? Math.sin(t * 0.006) * 0.28 * k : z.mode == "graze" ? 0 : Math.sin(t * 0.0009 + z.i * 2) * 0.07 * k;
  z.g.position.set(z.x + 0.5, (inMeadow(Math.round(z.x), Math.round(z.y)) ? 0.075 : 0.05) + (z.up || rise(z.x + 0.5, z.y + 0.5)) + jump, z.y + 0.5);
  z.g.rotation.y = z.a;
}

let steam = 0;
export function commonsLife(t, dt) {
  if (!ground) return;
  const { me } = world;
  for (const z of herd) {
    // Nobody to see them: they wait for someone to misbehave in front of.
    if (Math.hypot(z.x - me.x, z.y - me.y) > 34) continue;
    const walking = !z.hop && follow(z, dt);
    live(z, t);
    if (!walking && !z.hop && /look|glad/.test(z.mode)) turnTo(z, Math.atan2(me.x - z.x, me.y - z.y), dt * 0.4);
    move(z, walking, t, dt);
  }
  if (world.commons.soup.ready && t > steam && Math.hypot(POT.x - me.x, POT.y - me.y) < 16) {
    steam = t + 520;
    burst(t, POT.x + 0.5, POT.y + 0.5, 0.95, { n: 3, colors: ["#ffffff", "#f3ece4"], from: 0.16, wide: 0.12, up: 0.75, fall: -0.1, life: 1.9, size: 0.22 });
  }
}

// ───────── What one does there ─────────

const cropAt = (i) => world.commons?.beds.find((c) => c.bed == i);
const middle = (i) => ({ x: BEDS[i][0] + 0.5, y: BEDS[i][1] });
/** What can be done with the nearest of it all: { t, n, d, all }, or null. */
export function commonsNear() {
  if (!ground) return null;
  const { me, commons } = world;
  let best = null;
  const see = (d, reach, all) => {
    if (d < reach && (!best || d < best.d)) best = { t: all[0].t, n: all[0].n, all, d };
  };
  for (const z of herd) see(Math.hypot(z.x - me.x, z.y - me.y), 1.9, [{ t: "goat:" + z.id, n: "Caresser " + z.n }, { t: "chevre:" + z.id, n: z.by == me.id ? "Ma chèvre" : "Qui est-ce ?" }]);
  BEDS.forEach(([x, y], i) => {
    const crop = cropAt(i),
      look = { t: "bed:" + i, n: "Regarder" };
    const d = Math.hypot(me.x - clamp(me.x, x, x + 1), me.y - y);
    see(d, 1.5, !crop ? [{ t: "bed:" + i, n: "Semer ici" }] : crop.ripe >= 1 ? [{ t: "cueillir:" + i, n: "Cueillir " + KINDS[crop.kind].the }, look] : crop.dry ? [{ t: "arroser:" + i, n: "Arroser " + KINDS[crop.kind].the }, look] : [{ t: "bed:" + i, n: "Regarder pousser " + KINDS[crop.kind].the }]);
  });
  see(Math.hypot(me.x - clamp(me.x, HAY[0], HAY[0] + 1), me.y - HAY[1]), 1.6, [{ t: "hay", n: "Donner du foin" }]);
  see(Math.hypot(SIGN[0] - me.x, SIGN[1] - me.y), 1.9, [{ t: "meadow", n: commons.goats.some((g) => g.by == me.id) ? "Voir toutes les chèvres" : "Parrainer une chèvre" }]);
  see(Math.hypot(POT.x - me.x, POT.y - me.y), 1.7, commons.soup.ready ? [{ t: "bol", n: "Prendre un bol de soupe" }, { t: "pot", n: "Regarder dans la marmite" }] : [{ t: "pot", n: "Regarder dans la marmite" }]);
  return best;
}
/** Touched, or chosen. False when it is none of this. */
export function doCommons(k, a) {
  if (!ground) return false;
  const { me } = world;
  if (k == "chevre") on.open({ kind: "goat", goat: a });
  else if (k == "meadow") on.open({ kind: "meadow" });
  else if (k == "pot") on.open({ kind: "pot" });
  else if (k == "bed") on.open({ kind: "bed", bed: +a });
  else if (k == "goat") {
    const z = goatOf(a);
    if (!z) return true;
    z.path = null;
    z.mode = "look";
    z.till = now() + 7000;
    beside(z, () => {
      me.a = Math.atan2(z.x - me.x, z.y - me.y);
      me.pat = now() + 2400;
      z.mode = "glad";
      z.till = now() + 3000;
      const whose = z.by == me.id ? "ma chèvre" : z.by ? `la chèvre de ${nameOf(z.by)}` : null;
      shout(z, "❤️", 2400);
      say(me, z.away ? `${z.n} ! Mais qu'est-ce que tu fais là ?` : whose ? `${z.n}, ${whose} !` : `Bonjour, ${z.n} !`, 2800);
    });
  } else if (k == "hay") {
    beside({ x: HAY[0] + (me.x > HAY[0] + 0.5 ? 1 : 0), y: HAY[1] }, () => {
      const t = now();
      me.pat = t + 1600;
      say(me, "À table !", 2200);
      burst(t, HAY[0] + 1, HAY[1] + 0.5, 0.9, { n: 22, colors: ["#e8c65a", "#f0d47a", "#d9b04a"], from: 0.5, wide: 0.7, up: 0.9, fall: 2.4, life: 1.2, size: 0.1 });
      // They were asleep, or on a roof: hay is hay.
      const seats = [...Array(4).keys()].flatMap((i) => [[HAY[0] - 1 + i, HAY[1] - 1], [HAY[0] - 1 + i, HAY[1] + 1]]).filter((c) => reached(c));
      herd.filter((z) => !z.away).forEach((z, i) => {
        const [x, y] = seats[i % seats.length];
        z.hop = null;
        if (z.up) {
          const [u, v] = NEAR.map(([i, j]) => [Math.round(z.x) + i, Math.round(z.y) + j]).find((c) => inMeadow(...c) && reached(c)) ?? [x, y];
          Object.assign(z, { x: u, y: v, up: 0 });
        }
        z.pace = 0.0042;
        walk(z, x, y);
        z.mode = "";
        z.till = t + 2600 + Math.random() * 500;
        setTimeout(() => {
          z.pace = 0.0016;
          if (!herd.includes(z)) return;
          z.a = Math.atan2(HAY[0] + 0.5 - z.x, HAY[1] - z.y);
          z.mode = "graze";
          z.till = now() + 7000;
        }, 2600);
      });
      if (herd.length) shout(herd.find((z) => !z.away) ?? herd[0], "Mêêêêê !", 1600);
    });
  } else if (k == "arroser") waterThere(middle(+a), 0.95, () => {
      shout({ ...middle(+a), up: 0.2 }, pick(["🌱 Merci !", "💚", "🌿 Ahhh…"]), 2200);
      on.garden(+a, "arroser");
    });
  else if (k == "cueillir")
    beside(middle(+a), () => {
      const { x, y } = middle(+a),
        crop = cropAt(+a);
      if (!crop) return;
      me.pat = now() + 1500;
      burst(now(), x + 0.5, y + 0.5, 0.5, { n: 26, colors: [FACE[crop.kind], "#6fc46a", "#fff3a8"], from: 0.4, wide: 0.8, up: 1.2, fall: 3, life: 1.3, size: 0.13 });
      const left = SOUP - 1 - world.commons.soup.inside.length;
      say(me, left > 0 ? `Et hop, dans la marmite ! Encore ${left} ${left > 1 ? "paniers" : "panier"} pour la soupe.` : "La soupe est prête !", 3600);
      on.garden(+a, "cueillir");
    });
  else if (k == "bol")
    beside(POT, () => {
      const { ready } = world.commons.soup;
      if (!ready) return;
      me.a = Math.atan2(POT.x - me.x, POT.y - me.y);
      me.pat = now() + 2000;
      say(me, `${nameOfSoup(ready.kinds)}… ${pick(["Un délice !", "Ça réchauffe !", "Mmmh !"])}`, 4200);
    });
  else return false;
  return true;
}
