import * as T from "three";
import { Batch, DG, shade, still } from "./bricks";
import { archway } from "./museum";
import { closeSitting, paint } from "./oil";
import { world } from "./state";

/** The founders' wing: the corridor of an old manor, by which one enters the museum. Their portraits are painted from their villagers as they are today, as their totem (oil.js). */

export const WING = { w: 18, h: 8 };
/** Where one stands coming from the Agora, and from the rooms. */
export const WING_ENTRY = [8, 6];
export const WING_DOOR = [0, 4.6];
const HIGH = 5.6;
const GOLD = "#d9a441";
const WOOD = "#4a2c1b";
const PORTRAIT = [2.25, 3];
/** The middle of each portrait: they share the wall, however many they are. */
const placeOf = (j, n) => (WING.w / (n + 1)) * (j + 1);

/** The paintings, once dry; and those still to be done, one at a time so that nothing stutters. */
const dry = new Map();
const keyOf = (look, j, shut) => JSON.stringify([look, j, shut]);
/** Their portrait, painted if it isn't yet. `shut`: with the eyes closed. */
export function painting(look, j, shut = false) {
  const k = keyOf(look, j, shut);
  if (!dry.has(k)) {
    if (dry.size > 24) dry.delete(dry.keys().next().value);
    dry.set(k, look ? paint(shut ? { ...look, asleep: 1 } : look, j) : veiled(j));
  }
  return dry.get(k);
}

/** A portrait that waits for its founder: a dark ground, a shape one guesses, a question mark. */
function veiled(j) {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 640;
  const g = c.getContext("2d"),
    q = g.createRadialGradient(240, 270, 30, 240, 300, 430);
  const deep = ["#23406f", "#1f4d3a", "#6b4a14", "#5f1f2c"][j % 4];
  q.addColorStop(0, deep);
  q.addColorStop(1, "#0d0a0f");
  g.fillStyle = q;
  g.fillRect(0, 0, 480, 640);
  for (let i = 0; i < 1500; i++) {
    g.strokeStyle = `rgba(${i % 2 ? "255,235,200" : "0,0,0"},${Math.random() * 0.05})`;
    g.lineWidth = 1 + Math.random() * 5;
    const [x, y, a] = [Math.random() * 480, Math.random() * 640, Math.random() * 7];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
    g.stroke();
  }
  g.fillStyle = "rgba(8,6,10,.78)";
  g.beginPath();
  g.ellipse(240, 268, 108, 122, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(240, 640, 218, 250, 0, 0, 7);
  g.fill();
  g.fillStyle = "#e6b84a";
  g.font = "800 190px " + (getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage") || "Georgia") + ", Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("?", 240, 282);
  return c;
}
let hung = [];
let next = 0;
let blink = null;
let rested = false;
/** Every moment, in the wing: the next portrait gets painted; and once they all are… */
export function wingLife(t) {
  if (world.scene.t != "musee" || world.scene.i >= 0 || t < next) return;
  const todo = hung.find((h) => !h.map) ?? (still ? null : hung.find((h) => h.look && !h.shut));
  if (todo) {
    rested = false;
    const map = new T.CanvasTexture(painting(todo.look, todo.j, !!todo.map));
    map.encoding = T.sRGBEncoding;
    map.anisotropy = 4;
    if (todo.map) todo.shut = map;
    else {
      todo.map = map;
      Object.assign(todo.m, { map, needsUpdate: true }).color.set("#ffffff");
    }
    next = t + 260;
    return;
  }
  if (!rested) {
    // The easel is put away: a second renderer isn't kept for nothing.
    closeSitting();
    rested = true;
  }
  if (still) return void (next = t + 60_000);
  if (blink) {
    blink.m.map = blink.map;
    blink = null;
    next = t + 5000 + Math.random() * 9000;
    return;
  }
  const awake = hung.filter((h) => h.shut);
  if (!awake.length) return void (next = t + 60_000);
  blink = awake[(Math.random() * awake.length) | 0];
  blink.m.map = blink.shut;
  next = t + 170;
}

/** A copy of the portrait of that founder, for the panel. */
export function portraitOf(id) {
  const j = world.founders.findIndex((f) => f.id == id);
  if (j < 0) return null;
  const from = painting(world.founders[j].look, world.founders[j].seat),
    to = document.createElement("canvas");
  to.width = from.width;
  to.height = from.height;
  to.getContext("2d").drawImage(from, 0, 0);
  rested = false;
  return to;
}

/** The frame of a grand portrait: three mouldings, its shells at the corners, its crest. */
function grandFrame(f, j) {
  const b = new Batch(),
    [w, t] = PORTRAIT,
    z0 = 1.35;
  for (const [e, d, c, k] of [
    [0.3, 0.1, shade(GOLD, 0.78), "me"],
    [0.21, 0.17, GOLD, "me"],
    [0.07, 0.12, "#5a3517", "m"],
  ])
    b.box(-w / 2 - e, 0.01, z0 - e, w + 2 * e, d, e, c, k, 0.03)
      .box(-w / 2 - e, 0.01, z0 + t, w + 2 * e, d, e, c, k, 0.03)
      .box(-w / 2 - e, 0.01, z0, e, d, t, c, k, 0.03)
      .box(w / 2, 0.01, z0, e, d, t, c, k, 0.03);
  for (const x of [-1, 1])
    for (const z of [z0 - 0.15, z0 + t + 0.15]) {
      b.sph(x * (w / 2 + 0.15), 0.15, z, 0.19, GOLD, "me", 1, 0.55, 1, 12);
      for (let i = 0; i < 5; i++) b.sph(x * (w / 2 + 0.15) - x * Math.cos(i * 0.39) * 0.3, 0.14, z + (z > 2 ? -1 : 1) * Math.sin(i * 0.39) * 0.3, 0.075, shade(GOLD, 1.1), "me", 1, 0.6, 1, 8);
    }
  for (let i = -3; i <= 3; i++) b.sph(i * 0.13, 0.17, z0 + t + 0.36 - Math.abs(i) * 0.055, 0.12 - Math.abs(i) * 0.012, shade(GOLD, 1.08), "me", 0.8, 0.55, 1.3, 10);
  b.sph(0, 0.23, z0 + t + 0.3, 0.085, ["#c22b3f", "#2f7fe0", "#2f9e6b", "#8f57c9"][j % 4], "gl", 1, 0.6, 1);
  // Its lamp, and the plate.
  b.box(-0.5, 0.12, z0 + t + 0.68, 1, 0.34, 0.09, GOLD, "me", 0.03).box(-0.44, 0.2, z0 + t + 0.655, 0.88, 0.22, 0.03, "#fff0c4", "on", 0).box(-0.03, 0.02, z0 + t + 0.55, 0.06, 0.12, 0.16, GOLD, "me", 0.01);
  b.box(-0.55, 0.02, z0 - 0.62, 1.1, 0.05, 0.24, "#e6c56c", "me", 0.02);
  const g = b.group(),
    m = new T.Mesh(DG, new T.MeshBasicMaterial({ color: "#2b1c12", toneMapped: false }));
  m.scale.set(w, t, 1);
  m.position.set(0, z0 + t / 2, 0.135);
  g.add(m);
  g.userData.t = "founder:" + f.id;
  hung.push({ look: f.look, j, m: m.material });
  return g;
}
const armour = (b, x, y) => {
  const c = "#8e99ab",
    d = shade(c, 0.72);
  b.box(x - 0.42, y - 0.36, 0, 0.84, 0.72, 0.16, WOOD, "wv", 0.03);
  for (const s of [-1, 1])
    b.cyl(x + s * 0.15, y, 0.24, 0.1, 0.12, 0.62, c, "me", 12)
      .sph(x + s * 0.15, y + 0.06, 0.24, 0.13, d, "me", 0.9, 1.5, 0.6, 10)
      .sph(x + s * 0.15, y + 0.03, 0.6, 0.12, d, "me")
      .sph(x + s * 0.34, y, 1.36, 0.16, c, "me")
      .cyl(x + s * 0.38, y + 0.02, 0.86, 0.085, 0.075, 0.46, d, "me", 10)
      .sph(x + s * 0.38, y + 0.1, 0.84, 0.095, c, "me");
  b.cyl(x, y, 0.82, 0.3, 0.2, 0.36, c, "me", 18)
    .sph(x, y, 1.24, 0.31, c, "me", 1, 0.82, 0.85, 18)
    .cyl(x, y, 0.78, 0.2, 0.29, 0.14, d, "me", 18)
    .sph(x, y, 1.72, 0.22, c, "me", 0.95, 1, 1.12, 18)
    .box(x - 0.15, y + 0.17, 1.71, 0.3, 0.06, 0.035, "#15131c", "m", 0)
    .tor(x, y, 1.53, 0.17, 0.035, d, Math.PI / 2, "me");
  for (let i = 0; i < 6; i++) b.sph(x, y - 0.02 - i * 0.07, 2 + Math.sin(i * 0.55) * 0.13, 0.085, i % 2 ? "#c22b3f" : "#a11f31", "m", 0.7, 1, 1, 8);
  // The halberd.
  b.cyl(x + 0.52, y + 0.14, 0.1, 0.025, 0.025, 2.35, WOOD, "m", 8)
    .cyl(x + 0.52, y + 0.14, 2.42, 0, 0.05, 0.34, c, "me", 6)
    .box(x + 0.52, y + 0.12, 2.12, 0.26, 0.03, 0.26, c, "me", 0.02);
};
const candles = (b, x) => {
  b.box(x - 0.1, 0.02, 2.25, 0.2, 0.05, 0.62, GOLD, "me", 0.04).sph(x, 0.1, 2.25, 0.09, GOLD, "me");
  for (const s of [-1, 0, 1]) {
    const z = 2.62 + (s ? 0 : 0.18),
      y = s ? 0.3 : 0.4;
    b.box(x + Math.min(0, s * 0.3) - (s ? 0 : 0.02), 0.1, 2.42, s ? 0.3 : 0.04, y - 0.06, 0.04, GOLD, "me", 0.01)
      .cyl(x + s * 0.3, y, 2.4, 0.03, 0.03, z - 2.4, GOLD, "me", 8)
      .cyl(x + s * 0.3, y, z, 0.085, 0.05, 0.06, GOLD, "me", 12)
      .cyl(x + s * 0.3, y, z + 0.05, 0.036, 0.036, 0.24, "#f7efdc", "m", 10)
      .sph(x + s * 0.3, y, z + 0.36, 0.035, "#ffd37a", "on", 0.8, 0.8, 2, 8)
      .halo(x + s * 0.3, y, z + 0.36, 0.5, "#a8601f");
  }
};
/** The arms of the club: a die, a cup, a turkey's fan and a heart, quartered. */
const arms = (b, y) => {
  const c = ["#8c1f33", "#1f3f63"];
  b.at(0, y, 0, -Math.PI / 2, 1, () => {
    const at = (x, z, w, h, k) => b.box(x, 0.03, z, w, 0.06, h, k, "gl", 0.02);
    b.sph(0, 0.02, 3.35, 0.86, GOLD, "me", 0.92, 0.07, 1.12, 24);
    at(-0.6, 3.4, 0.6, 0.62, c[0]);
    at(0, 3.4, 0.6, 0.62, c[1]);
    at(-0.52, 2.86, 0.52, 0.54, c[1]);
    at(0, 2.86, 0.52, 0.54, c[0]);
    b.box(-0.46, 0.09, 3.54, 0.3, 0.05, 0.3, "#fbf6ea", "m", 0.05);
    for (const [x, z] of [[-0.39, 3.61], [-0.31, 3.69], [-0.23, 3.77]]) b.sph(x, 0.145, z, 0.03, "#1d1a22", "m", 1, 0.4, 1, 8);
    b.cyl(0.3, 0.12, 3.68, 0.13, 0.07, 0.17, GOLD, "me", 14).cyl(0.3, 0.12, 3.53, 0.03, 0.03, 0.15, GOLD, "me", 8).cyl(0.3, 0.12, 3.5, 0.1, 0.11, 0.04, GOLD, "me", 12);
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4;
      b.sph(-0.26 + Math.sin(a) * 0.15, 0.1, 3.06 + Math.cos(a) * 0.15, 0.055, i % 2 ? "#e0802e" : GOLD, "m", 1, 0.5, 1, 8);
    }
    b.sph(-0.26, 0.13, 3.06, 0.08, "#8a5230", "m", 1, 0.7, 1);
    for (const s of [-1, 1]) b.sph(0.26 + s * 0.06, 0.1, 3.15, 0.085, "#ff8fa8", "gl", 1, 0.5, 1);
    b.cyl(0.26, 0.1, 2.97, 0.13, 0.01, 0.16, "#ff8fa8", "gl", 14);
  });
};

export function wingScene() {
  const { w, h } = WING,
    those = world.founders,
    b = new Batch(),
    G = [],
    bl = new Set(),
    acts = [],
    labs = [],
    LT = [];
  for (const o of hung) for (const m of [o.map, o.shut]) m?.dispose();
  hung = [];
  blink = null;
  next = 0;
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.5, "#120e19", "m", 48);
  b.box(0, 0, -0.35, w, h, 0.35, "#6d452b", "pq", 0);
  // Green damask above, dark panelling below.
  const damask = "#1f4336";
  b.box(-0.25, -0.25, -0.35, w + 0.25, 0.25, HIGH + 0.35, damask, "pl", 0.01).box(-0.25, 0, -0.35, 0.25, h, HIGH + 0.35, shade(damask, 0.9), "pl", 0.01);
  const lozenge = shade(damask, 1.32);
  for (let r = 0; r < 6; r++) {
    for (let x = 0.6 + (r % 2) * 0.55; x < w; x += 1.1) b.sph(x, 0.005, 1.75 + r * 0.62, 0.13, lozenge, "m", 0.62, 0.08, 1.25, 6);
    for (let y = 0.6 + (r % 2) * 0.55; y < h; y += 1.1) b.sph(0.005, y, 1.75 + r * 0.62, 0.13, lozenge, "m", 0.08, 0.62, 1.25, 6);
  }
  const panel = shade(WOOD, 1.28);
  b.box(0, 0, 0, w, 0.08, 1.25, WOOD, "wv").box(0, 0, 0, 0.08, h, 1.25, WOOD, "wv").box(0, 0, 1.22, w, 0.15, 0.08, panel, "wv").box(0, 0, 1.22, 0.15, h, 0.08, panel, "wv");
  for (let x = 0.25; x < w - 1; x += 1.5) b.box(x, 0.06, 0.2, 1.2, 0.05, 0.84, panel, "wv", 0.03);
  for (let y = 0.25; y < h - 1; y += 1.5) if (Math.abs(y + 0.6 - WING_DOOR[1]) > 1.6) b.box(0.06, y, 0.2, 0.05, 1.2, 0.84, panel, "wv", 0.03);
  for (const [z, d] of [
    [HIGH - 0.3, 0.16],
    [HIGH - 0.12, 0.3],
  ])
    b.box(-0.25, -0.25, z, w + 0.25, 0.25 + d, 0.2, panel, "wv", 0.03).box(-0.25, 0, z, 0.25 + d, h, 0.2, panel, "wv", 0.03);
  // The runner, all along.
  b.box(0.4, 2.7, 0, w - 0.8, 3, 0.03, GOLD, "pl", 0.01).box(0.4, 2.85, 0.005, w - 0.8, 2.7, 0.03, "#6d1424", "pl", 0.01).box(0.4, 3.15, 0.01, w - 0.8, 2.1, 0.03, "#8c1f33", "pl", 0.01);

  those.forEach((f, j) => {
    const x = placeOf(j, those.length),
      g = grandFrame(f, f.seat);
    g.position.set(x, 0, 0.02);
    G.push(g);
    labs.push({ x, y: 0.1, z: 0.62, n: f.n, t: "founder:" + f.id, c: "plate", al: `Regarder le portrait : ${f.n}` });
    acts.push({ x: x - 0.5, y: 0.8, t: "founder:" + f.id, n: `Regarder le portrait : ${f.n}`, rd: 1.6 });
    b.pool(x - 1.4, 0.2, 0.05, 2.8, 2.6, "#ffcf8a");
    LT.push([x, 2.2, 4.2, "#ffcf92"]);
  });
  for (let j = 0; j <= those.length; j++) {
    const x = j == 0 ? placeOf(0, those.length) / 2 - 0.35 : j == those.length ? w - placeOf(0, those.length) / 2 + 0.35 : (placeOf(j - 1, those.length) + placeOf(j, those.length)) / 2;
    candles(b, x);
    if (j == 0 || j == those.length) {
      armour(b, x, 0.75);
    }
  }
  const way = new Batch();
  archway(way);
  const rooms = way.group();
  rooms.position.set(0, 0, WING_DOOR[1]);
  rooms.rotation.y = Math.PI / 2;
  rooms.userData.t = "salle:" + world.entrance;
  G.push(rooms);
  arms(b, 1.7);
  labs.push({ x: 0.1, y: WING_DOOR[1], z: 3.5, n: "Les salles", t: "salle:" + world.entrance, c: "zn", col: "#ffe2a0" });
  acts.push({ x: 0.5, y: WING_DOOR[1] - 0.5, t: "vers:" + world.entrance, n: "Entrer dans les salles", rd: 1.1, k: -0.4 });
  labs.push({ x: w / 2, y: 0.1, z: HIGH + 0.5, n: "L'aile des fondateurs", c: "big" });
  G.push(b.group());
  return { w, h, G, bl, acts, labs, items: [], LT: LT.slice(0, 4), name: "Le musée", exit: [8, 7], ok: () => true, pass: () => true };
}
