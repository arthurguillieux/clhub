import * as T from "three";
import { ROOMS } from "../domain/rooms";
import { LONG, MAP, PROFESSOR, WIDE } from "../domain/south";
import { Batch, bend, blank, clamp, shade, still } from "./bricks";
import { BRASS, onWest, sash, shell } from "./roomkit";
import { blades, SHY } from "./southroad";
import { world } from "./state";

/**
 * The laboratory, behind the hall of the station: everything there is about those who live in the tall grass of the southern
 * road, that the professor has seen from the back. He hasn't caught any. He is getting there (domain/rooms.ts says what stands where).
 */
const TEAL = "#2f7d74",
  TILE = "#e6efe9",
  STEEL = "#c4ccd4",
  WOOD = "#a9764a",
  GREEN = "#8dffb0",
  HAND = '"Segoe Print","Bradley Hand","Comic Sans MS",cursive';

// ───────── What is drawn by hand ─────────

const sheets = new Map();
/** A sheet of w by h, drawn once: `draw(g, W, H)`. */
function sheet(k, w, h, draw, px = 190) {
  if (!sheets.has(k)) {
    const c = document.createElement("canvas");
    [c.width, c.height] = [Math.round(w * px), Math.round(h * px)];
    const g = c.getContext("2d");
    g.lineCap = g.lineJoin = "round";
    draw(g, c.width, c.height);
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.anisotropy = 8;
    sheets.set(k, bend(new T.MeshBasicMaterial({ map })));
  }
  return new T.Mesh(blank(new T.PlaneGeometry(w, h)), sheets.get(k));
}
const write = (g, s, x, y, size, c = "#f1f4ec", align = "center") => {
  g.fillStyle = c;
  g.font = `600 ${size}px ${HAND}`;
  g.textAlign = align;
  g.fillText(s, x, y);
};
const oval = (g, x, y, a, b, turn = 0) => (g.beginPath(), g.ellipse(x, y, a, b, turn, 0, 7));
/** The three of them, as he remembers them; `s`: how large. */
const SKETCH = [
  (g, s) => {
    oval(g, 0, 0, s, s * 0.95), g.stroke();
    for (const k of [-1, 1]) oval(g, k * s * 0.55, -s * 1.15, s * 0.2, s * 0.48, k * 0.45), g.stroke();
    oval(g, 0, s * 0.35, s * 0.6, s * 0.4), g.stroke();
  },
  (g, s) => {
    oval(g, 0, s * 0.2, s * 1.05, s * 0.75), g.stroke();
    oval(g, s * 0.5, -s * 0.4, s * 0.55, s * 0.5), g.stroke();
    g.beginPath(), g.moveTo(s * 0.4, -s * 0.9), g.quadraticCurveTo(s * 0.2, -s * 1.5, s * 0.55, -s * 1.75), g.stroke();
    g.save(), (g.strokeStyle = g.fillStyle = "#ffe08a"), oval(g, s * 0.62, -s * 1.9, s * 0.2, s * 0.2), g.fill();
    for (let i = 0; i < 8; i++) g.beginPath(), g.moveTo(s * 0.62 + Math.cos(i * 0.785) * s * 0.32, -s * 1.9 + Math.sin(i * 0.785) * s * 0.32), g.lineTo(s * 0.62 + Math.cos(i * 0.785) * s * 0.46, -s * 1.9 + Math.sin(i * 0.785) * s * 0.46), g.stroke();
    g.restore();
  },
  (g, s) => {
    g.beginPath(), g.moveTo(-s * 1.1, s * 0.7), g.lineTo(-s, -s * 0.1), g.lineTo(-s * 0.4, -s * 0.75), g.lineTo(s * 0.4, -s * 0.6), g.lineTo(s * 1.05, 0), g.lineTo(s * 1.1, s * 0.7), g.closePath(), g.stroke();
    g.beginPath(), g.moveTo(-s * 0.3, -s * 0.2), g.lineTo(0, s * 0.1), g.lineTo(-s * 0.1, s * 0.35), g.stroke();
  },
];
const eyes = (g, s) => {
  g.save();
  g.fillStyle = g.strokeStyle;
  for (const k of [-0.3, 0.3]) oval(g, k * s, -s * 0.12, s * 0.11, s * 0.15), g.fill();
  g.restore();
};
export const SPECIES = ["le Moussu", "le Lampion", "le Faux Galet"];
function blackboard(g, w, h) {
  g.fillStyle = "#234a41", g.fillRect(0, 0, w, h);
  // Yesterday's chalk, badly rubbed out.
  g.globalAlpha = 0.06, (g.fillStyle = "#fff");
  for (let i = 0; i < 14; i++) oval(g, ((i * 173) % w), ((i * 97) % h), 90, 26, i), g.fill();
  g.globalAlpha = 1;
  write(g, "CE QUI VIT DANS LES HAUTES HERBES", w / 2, h * 0.12, h * 0.085);
  g.strokeStyle = "#f1f4ec", (g.lineWidth = h * 0.009);
  g.beginPath(), g.moveTo(w * 0.13, h * 0.155), g.lineTo(w * 0.87, h * 0.15), g.stroke();
  SKETCH.forEach((f, i) => {
    g.save(), g.translate(w * (0.19 + i * 0.31), h * 0.5), f(g, h * 0.125), eyes(g, h * 0.125), g.restore();
    write(g, SPECIES[i] + " ?", w * (0.19 + i * 0.31), h * 0.74, h * 0.07, "#ffe08a");
    write(g, ["vu 2 fois, de dos", "vu la nuit, de loin", "assis dessus, 1 fois"][i], w * (0.19 + i * 0.31), h * 0.815, h * 0.05);
  });
  write(g, "Mordent-ils ? NON. (Pas encore testé.)", w * 0.5, h * 0.93, h * 0.055, "#ff9ec6");
  // How tall: against a boot.
  g.strokeStyle = "#9fd8ff";
  g.beginPath(), g.moveTo(w * 0.055, h * 0.37), g.lineTo(w * 0.055, h * 0.63), g.moveTo(w * 0.045, h * 0.37), g.lineTo(w * 0.065, h * 0.37), g.moveTo(w * 0.045, h * 0.63), g.lineTo(w * 0.065, h * 0.63), g.stroke();
  g.save(), g.translate(w * 0.04, h * 0.5), g.rotate(-Math.PI / 2), write(g, "1 botte", 0, 0, h * 0.045, "#9fd8ff"), g.restore();
}
/** The southern road as it really is, lying on its side: the village on the left, the second town on the right. */
function chart(g, w, h) {
  g.fillStyle = "#efe2bd", g.fillRect(0, 0, w, h);
  const top = h * 0.17,
    q = Math.min((w * 0.94) / LONG, (h * 0.74) / WIDE),
    [x0, y0] = [(w - q * LONG) / 2, top],
    at = (x, y) => [x0 + (LONG - 1 - y + 0.5) * q, y0 + (x + 0.5) * q];
  MAP.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const [u, v] = at(x, y);
      g.fillStyle = { "#": "#a9b98a", "=": "#d8b27a", ",": "#6fa455", w: "#8fc3d6", L: "#c9a878" }[c] ?? (/[A-Z]/.test(c) ? "#b0705a" : "#dfd9a6");
      g.fillRect(u - q / 2, v - q / 2, q + 0.7, q + 0.7);
    }),
  );
  write(g, "LA ROUTE DU SUD", w / 2, h * 0.115, h * 0.085, "#5b2f22");
  // Where he met them: one pin each, and red wool from one to the next.
  const grass = MAP.flatMap((row, y) => [...row].flatMap((c, x) => (c == "," ? [[x, y]] : []))),
    pins = [0.03, 0.2, 0.37, 0.55, 0.74, 0.96].map((k) => at(...grass[Math.floor(k * (grass.length - 1))]));
  g.strokeStyle = "#c8323c", (g.lineWidth = h * 0.008);
  g.beginPath(), pins.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))), g.stroke();
  pins.forEach(([x, y], i) => ((g.fillStyle = ["#6fae52", "#7d6bc4", "#8d939c"][i % 3]), oval(g, x, y, h * 0.026, h * 0.026), g.fill(), (g.strokeStyle = "#fff"), (g.lineWidth = h * 0.007), g.stroke()));
  write(g, "ICI !", pins[3][0], pins[3][1] - h * 0.05, h * 0.06, "#c8323c");
  write(g, "Ils se rapprochent du village.", w / 2, h * 0.965, h * 0.055, "#c8323c");
}
/** Four photographs, all missed. */
function photos(g, w, h) {
  g.fillStyle = "#c79a63", g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) (g.fillStyle = i % 2 ? "rgba(90,50,20,.14)" : "rgba(255,230,180,.16)"), g.fillRect((i * 97) % w, (i * 61) % h, 5, 3);
  [["Le Moussu (flou)", "#6fae52"], ["Le Lampion (parti)", "#7d6bc4"], ["Mon pouce", "#e8b08a"], ["Un vrai galet. Hélas.", "#8d939c"]].forEach(([s, c], i) => {
    const s0 = h * 0.4;
    g.save(), g.translate(w * (i % 2 ? 0.73 : 0.27), h * (i > 1 ? 0.75 : 0.26)), g.rotate([-0.07, 0.05, 0.04, -0.05][i]);
    (g.fillStyle = "#fffdf5"), g.fillRect(-s0 * 0.52, -s0 * 0.5, s0 * 1.04, s0 * 1.06);
    g.save(), g.beginPath(), g.rect(-s0 * 0.45, -s0 * 0.43, s0 * 0.9, s0 * 0.72), g.clip();
    (g.fillStyle = i == 1 ? "#1d2444" : "#9cc07a"), g.fillRect(-s0, -s0, s0 * 2, s0 * 2);
    // Blurred by drawing it many times, a little further each time.
    g.globalAlpha = 0.09, (g.fillStyle = c);
    for (let k = 0; k < 16; k++) oval(g, s0 * (i == 1 ? 0.28 : 0.02) + k * s0 * 0.013, s0 * 0.02, s0 * (i == 2 ? 0.3 : 0.2), s0 * (i == 2 ? 0.42 : 0.17), i == 2 ? 0.5 : 0), g.fill();
    if (i == 1) for (let k = 9; k > 0; k--) (g.fillStyle = "#ffe08a"), oval(g, s0 * 0.33, -s0 * 0.24, s0 * 0.02 * k, s0 * 0.02 * k), g.fill();
    g.restore();
    write(g, s, 0, s0 * 0.47, s0 * 0.105, "#4a3a2c"), g.restore();
    (g.fillStyle = "#c8323c"), oval(g, w * (i % 2 ? 0.73 : 0.27), h * (i > 1 ? 0.75 : 0.26) - s0 * 0.47, 7, 7), g.fill();
  });
}
const label = (k, w, h, lines, bg = "#fffdf5", fg = "#3a2c22") =>
  sheet("mot:" + k, w, h, (g, W, H) => ((g.fillStyle = bg), g.fillRect(0, 0, W, H), lines.forEach(([s, z], i) => write(g, s, W / 2, (H * (i + 0.72)) / lines.length, z * 260, fg))), 260);

// ───────── What stands there ─────────

/** A bottle with its cork; what is in it. */
const jar = (b, x, y, z, r, h, c) => b.cyl(x, y, z, r, r, h * 0.62, c, "gl", 12).cyl(x, y, z, r * 1.06, r * 1.06, h, "#dff2f4", "gs", 12).cyl(x, y, z + h, r * 0.8, r * 0.8, 0.05, WOOD, "m", 10);
/** A flask, round or pointed, and what boils in it. */
const flask = (b, x, y, z, c, s = 1) => b.cyl(x, y, z, 0.05 * s, 0.15 * s, 0.17 * s, c, "gl", 14).cyl(x, y, z, 0.05 * s, 0.17 * s, 0.24 * s, "#dff2f4", "gs", 14).cyl(x, y, z + 0.24 * s, 0.045 * s, 0.045 * s, 0.14 * s, "#eaf7f8", "gs", 10).tor(x, y, z + 0.38 * s, 0.047 * s, 0.01, "#eaf7f8", Math.PI / 2, "gl");
/** Bell of glass over what one is proud of. */
const bell = (b, x, y, z) => b.cyl(x, y, z, 0.42, 0.42, 0.07, "#5a3521", "wv", 24).cyl(x, y, z + 0.07, 0.38, 0.38, 0.62, "#dff2f4", "gs", 24).sph(x, y, z + 0.69, 0.38, "#dff2f4", "gs", 1, 1, 0.62, 20).sph(x, y, z + 0.95, 0.045, BRASS, "me");

export function laboratory(b, m) {
  const { w, h } = ROOMS.labo;
  shell(b, m, w, h, { wall: TILE, panel: TEAL, trim: "#f7fbf7", floor: "#9fb3a8", high: 3.5 });
  // Tiles on the floor, one in two.
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if ((x + y) % 2) b.box(x + 0.01, y + 0.01, 0, 0.98, 0.98, 0.012, "#c9d8cf", "m", 0);
  // Green tracks across the floor, from the door of the cupboard to the biscuits, and not back.
  for (let i = 0; i < 17; i++) {
    const u = i / 16,
      [x, y] = [0.9 + u * 8.2, 5.2 + u * 3.5 + Math.sin(u * 7) * 0.4],
      s = i % 2 ? 0.1 : -0.1;
    b.cyl(x + s * 0.4, y + s, 0.014, 0.055, 0.055, 0.004, "#6fae52", "m", 9);
    for (const k of [-0.5, 0, 0.5]) b.cyl(x + s * 0.4 + 0.09, y + s + k * 0.09, 0.014, 0.024, 0.024, 0.004, "#6fae52", "m", 7);
  }
  // The board's frame, its ledge and its chalks; the frames of the other two.
  b.box(0.75, 0.02, 1.22, 3.9, 0.07, 2.12, WOOD, "wv", 0.02).box(0.75, 0.05, 1.16, 3.9, 0.17, 0.06, WOOD, "wv", 0.01);
  for (const [i, c] of ["#ffffff", "#ffe08a", "#ff9ec6"].entries()) b.box(1.3 + i * 0.3, 0.12, 1.22, 0.16, 0.035, 0.035, c, "m", 0.01);
  b.box(4.1, 0.1, 1.22, 0.34, 0.1, 0.07, "#6b4a2a", "m", 0.02);
  onWest(b, 2.7, () => b.box(-1.55, 0.02, 1.3, 3.1, 0.06, 1.92, WOOD, "wv", 0.02));
  onWest(b, 8.7, () => b.box(-1.05, 0.02, 1.35, 2.1, 0.06, 1.72, WOOD, "wv", 0.02));
  // The door one doesn't open, and the light under it.
  onWest(b, 5.5, () => {
    b.box(-0.68, 0.02, 0, 1.36, 0.1, 2.3, "#39484f", "wv", 0.02).box(-0.56, 0.1, 0.07, 1.12, 0.06, 2.13, "#5d727c", "wv", 0.02).box(-0.56, 0.1, 0.01, 1.12, 0.09, 0.055, GREEN, "on", 0).sph(0.4, 0.2, 1.05, 0.055, BRASS, "me");
    // Three locks, for a cupboard.
    for (const z of [0.75, 1.35, 1.65]) b.box(0.28, 0.15, z, 0.24, 0.06, 0.15, STEEL, "me", 0.02).cyl(0.4, 0.22, z + 0.05, 0.02, 0.02, 0.05, "#23232b", "m", 8);
    for (const u of [-0.35, -0.25, -0.15]) b.rod([u, 0.165, 0.5], [u + 0.06, 0.165, 0.22], 0.008, "#c9d3d8");
  });
  b.pool(0.05, 4.7, 0.03, 1.5, 1.6, "#1d7a48");
  // The place that waits: a tall jar of glass, its bed of grass, its light.
  const [cx, cy] = [5.95, 0.85];
  b.cyl(cx, cy, 0, 0.62, 0.68, 0.42, "#5a6670", "me", 28).tor(cx, cy, 0.42, 0.6, 0.035, GREEN, Math.PI / 2, "on").cyl(cx, cy, 0.42, 0.53, 0.53, 0.08, "#5c7f45", "m", 24);
  b.at(cx, cy, 0.5, 0, 0.9, () => blades(b, 26, "#6fae52", 0.45));
  b.cyl(cx, cy, 0.44, 0.58, 0.58, 1.85, "#c9ffe0", "gs", 28).cyl(cx, cy, 2.29, 0.64, 0.64, 0.24, "#5a6670", "me", 28).cyl(cx, cy, 2.53, 0.2, 0.3, 0.16, "#5a6670", "me", 18).halo(cx, cy, 1.2, 2.6, "#1d7a48");
  b.rod([cx + 0.1, cy - 0.2, 2.6], [cx + 0.1, 0.05, 3.1], 0.05, STEEL, "me", 8).sph(cx, cy, 0.62, 0.17, "#e9d9b0", "pl", 1.5, 1.2, 0.5, 12);
  // Shelves of samples, all of them grass.
  for (const z of [1.25, 1.85, 2.45]) {
    b.box(7.05, 0.03, z, 2.6, 0.36, 0.05, WOOD, "wv", 0.01);
    for (let i = 0; i < 7; i++) jar(b, 7.25 + i * 0.36, 0.21, z + 0.05, 0.11, 0.3 + ((i * 3) % 4) * 0.035, ["#6fae52", "#9bc46a", "#c9b46a", "#7d6bc4", "#4f8a4a", "#ff9ec6", "#d9e8b0"][(i + Math.round(z * 10)) % 7]);
  }
  b.box(7.05, 0.05, 0, 2.6, 0.6, 0.95, TEAL, "wv", 0.02).box(7, 0.03, 0.95, 2.7, 0.68, 0.06, "#f1f5f2", "gl", 0.01);
  for (let i = 0; i < 3; i++) b.box(7.12 + i * 0.86, 0.65, 0.12, 0.76, 0.03, 0.7, shade(TEAL, 1.2), "wv", 0.02).sph(7.5 + i * 0.86, 0.7, 0.68, 0.03, BRASS, "me");
  // Casts of their feet, in plaster.
  for (let i = 0; i < 3; i++) b.at(7.45 + i * 0.86, 0.36, 1.01, 0, 1, () => { b.cyl(0, 0, 0, 0.23, 0.24, 0.05, "#fffdf5", "m", 18).cyl(0, 0.04, 0.05, 0.075, 0.075, 0.006, "#a9b0a6", "m", 12); for (const k of [-0.6, 0, 0.6]) b.cyl(k * 0.13, -0.1, 0.05, 0.03, 0.03, 0.006, "#a9b0a6", "m", 8); });
  bench(b, m);
  // The three of them, as he thinks they are, each under its bell.
  b.box(5, 5.1, 0.6, 3, 0.8, 0.09, WOOD, "wv", 0.02).box(5.1, 5.2, 0, 0.12, 0.6, 0.6, shade(WOOD, 0.75), "wv", 0.01).box(7.78, 5.2, 0, 0.12, 0.6, 0.6, shade(WOOD, 0.75), "wv", 0.01).box(5.15, 5.45, 0.2, 2.7, 0.1, 0.1, shade(WOOD, 0.75), "wv", 0.01);
  for (let i = 0; i < 3; i++) {
    b.at(5.52 + i * 0.98, 5.5, 0.76, 0, 0.62, () => SHY[i](b));
    bell(b, 5.52 + i * 0.98, 5.5, 0.69);
  }
  // A piece of the southern road, in its glass; something in it moves by itself.
  b.box(3, 8.05, 0, 2, 0.9, 0.42, TEAL, "wv", 0.02).box(3.05, 8.1, 0.42, 1.9, 0.8, 0.14, "#7a5a3a", "m", 0.01).box(3.02, 8.07, 0.42, 1.96, 0.86, 0.92, "#dff2f4", "gs", 0);
  for (const x of [3.02, 4.95]) for (const y of [8.07, 8.9]) b.box(x, y, 0.42, 0.04, 0.04, 0.95, STEEL, "me", 0);
  for (const [x, y] of [[3.35, 8.4], [3.7, 8.62], [4.05, 8.35], [4.4, 8.6], [4.7, 8.38]]) b.at(x, y, 0.55, x, 0.95, () => blades(b, 13, "#6aa84f", 0.26));
  trap(b);
  b.at(11.2, 0, 0, 0, 1, () => sash(b, m, 1.6, 1.5, 1.5, "#f7fbf7"));
  if (m.lit) for (const [x, y] of [[6.5, 6], [4, 8], [11, 8], [11.5, 2.4]]) b.pool(x - 1.7, y - 1.7, 0.02, 3.4, 3.4, "#5a7a4a");
}
/** Where he works: the microscope, what drips from one flask to the next, his notebook. */
function bench(b, m) {
  const x0 = 10.05,
    Z = 1.02;
  b.box(x0, 1.75, 0, 3.95, 0.95, 0.94, TEAL, "wv", 0.02).box(x0 - 0.06, 1.7, 0.94, 4.01, 1.06, 0.08, "#f1f5f2", "gl", 0.02);
  for (let i = 0; i < 4; i++) b.box(x0 + 0.12 + i * 0.95, 2.69, 0.14, 0.82, 0.04, 0.68, shade(TEAL, 1.2), "wv", 0.03);
  // The microscope, brass, its eye on a hair.
  b.at(10.6, 2.2, Z, -0.35, 1.25, () => {
    b.box(-0.17, -0.2, 0, 0.34, 0.4, 0.05, "#2d343a", "me", 0.02).box(-0.05, -0.18, 0.05, 0.1, 0.08, 0.42, "#2d343a", "me", 0.02).box(-0.13, -0.09, 0.2, 0.26, 0.24, 0.03, STEEL, "me", 0.01).box(-0.05, -0.02, 0.231, 0.1, 0.1, 0.006, "#c9ffe0", "on", 0);
    b.box(-0.045, -0.16, 0.42, 0.09, 0.24, 0.07, "#2d343a", "me", 0.02).rod([0, 0.03, 0.27], [0, 0.03, 0.5], 0.05, BRASS, "me", 12).rod([0, 0.03, 0.5], [0, -0.05, 0.74], 0.04, BRASS, "me", 12).rod([0, -0.05, 0.74], [0, -0.065, 0.79], 0.052, "#23232b", "m", 12).cyl(0.09, -0.14, 0.3, 0.05, 0.05, 0.03, BRASS, "me", 12);
  });
  // From the green one to the pink one, by a coil that wasn't needed.
  flask(b, 11.55, 2.05, Z + 0.24, "#7fe0a0", 1.25);
  b.tor(11.55, 2.05, Z + 0.22, 0.13, 0.015, "#2d343a", Math.PI / 2, "me").cyl(11.55, 2.05, Z, 0.05, 0.06, 0.12, "#2d343a", "me", 10).sph(11.55, 2.05, Z + 0.17, 0.045, "#7fc8ff", "on", 0.8, 0.8, 1.5, 8);
  for (let i = 0; i < 5; i++) b.tor(11.98, 2.05, Z + 0.5 + i * 0.07, 0.085, 0.017, "#bff5d6", Math.PI / 2 + 0.15, "gl");
  b.rod([11.55, 2.05, Z + 0.72], [11.95, 2.05, Z + 0.86], 0.017, "#dff2f4", "gl", 6).rod([12.0, 2.05, Z + 0.46], [12.32, 2.05, Z + 0.42], 0.017, "#dff2f4", "gl", 6);
  flask(b, 12.36, 2.05, Z, "#ff9ec6", 1.1);
  for (const [i, c] of ["#ffcf5a", "#7d6bc4", "#7fc8ff", "#7fe0a0"].entries()) b.cyl(11.2 + i * 0.13, 2.5, Z + 0.03, 0.036, 0.036, 0.2, c, "gl", 8).cyl(11.2 + i * 0.13, 2.5, Z + 0.03, 0.042, 0.042, 0.3, "#dff2f4", "gs", 8);
  b.box(11.1, 2.42, Z + 0.12, 0.6, 0.16, 0.025, WOOD, "wv", 0.005).box(11.1, 2.42, Z, 0.6, 0.16, 0.025, WOOD, "wv", 0.005);
  // His notebook, open, a pencil across it; cold coffee in a beaker.
  b.at(13.05, 2.3, Z, -0.12, 1, () => b.box(-0.3, -0.21, 0, 0.6, 0.42, 0.03, "#7a3f2c", "m", 0.01).box(-0.28, -0.19, 0.03, 0.27, 0.38, 0.025, "#fffaf0", "m", 0.008).box(0.01, -0.19, 0.03, 0.27, 0.38, 0.025, "#fffaf0", "m", 0.008).rod([-0.1, 0.12, 0.07], [0.2, -0.1, 0.07], 0.012, "#f2b632", "m", 6));
  b.cyl(13.62, 2.05, Z, 0.08, 0.08, 0.1, "#4a2c18", "gl", 12).cyl(13.62, 2.05, Z, 0.09, 0.09, 0.2, "#dff2f4", "gs", 12);
  if (m.lit) b.halo(11.6, 2.4, Z + 0.4, 2.2, "#2a7a5a");
}
/** Trial number 14: a crate held up by a stick, a string, a biscuit. Beside it, the thirteen others. */
function trap(b) {
  b.box(10, 7, 0, 2, 2, 0.05, "#d9c08a", "pl", 0.02);
  b.at(10.75, 7.75, 0.05, 0.2, 1, () => {
    b.mat(new T.Matrix4().makeTranslation(0, 0.02, -0.42).multiply(new T.Matrix4().makeRotationX(-0.55)), () => {
      for (const [x, y, w, d] of [[-0.45, -0.02, 0.9, 0.05], [-0.45, 0.8, 0.9, 0.05], [-0.45, 0, 0.05, 0.84], [0.4, 0, 0.05, 0.84]]) for (const z of [0.02, 0.2, 0.38]) b.box(x, y, z, w, d, 0.13, "#c79a63", "wv", 0.01);
      for (let i = 0; i < 5; i++) b.box(-0.45 + i * 0.18, 0, 0.5, 0.16, 0.84, 0.04, "#c79a63", "wv", 0.01);
    });
    b.rod([0, 0.42, 0], [0, 0.4, 0.44], 0.025, "#8a5a35", "m", 6);
    b.cyl(0, 0.12, 0, 0.1, 0.1, 0.03, "#e0a95a", "m", 14);
    for (const [u, v] of [[-0.03, 0.1], [0.04, 0.15], [0.02, 0.07]]) b.sph(u, v, 0.034, 0.014, "#4a2c18", "m", 1, 1, 0.6, 6);
    // The string goes under the table: somebody holds it, on other days.
    b.rod([0, 0.42, 0.1], [0.4, 0.95, 0.02], 0.008, "#f1ead6").rod([0.4, 0.95, 0.02], [0.95, 0.75, 0.02], 0.008, "#f1ead6");
  });
  // A net with a hole in it, a bell, a small lantern that isn't bad at all.
  b.rod([11.75, 8.8, 0.06], [11.6, 7.15, 0.95], 0.025, WOOD, "wv", 6).at(11.57, 7.1, 1.18, 0, 1, () => b.tor(0, 0, 0, 0.24, 0.018, STEEL, 0.3, "me"));
  for (let i = 0; i < 6; i++) b.rod([11.57 + Math.cos(i * 1.05) * 0.23, 7.1, 1.18 + Math.sin(i * 1.05) * 0.22], [11.57 + (i % 2) * 0.08, 6.78, 1.1], 0.006, "#f4f4ec");
  b.cyl(11.45, 8.35, 0.05, 0.16, 0.19, 0.05, "#5a6670", "me", 14).cyl(11.45, 8.35, 0.1, 0.12, 0.12, 0.3, "#fff0b8", "on", 14).cyl(11.45, 8.35, 0.4, 0.05, 0.17, 0.1, "#5a6670", "me", 14).tor(11.45, 8.35, 0.55, 0.07, 0.012, "#5a6670", 0, "me").halo(11.45, 8.35, 0.28, 1.3, "#a8832e");
}

// ───────── What isn't drawn with the rest ─────────

let peeps = null;
/** The sheets on the walls, the labels, and two pairs of eyes. */
export function labSheets(G) {
  const put = (s, x, y, z, a, t, tilt = 0) => {
    s.position.set(x, z, y);
    s.rotation.set(tilt, a, 0, "YXZ");
    if (t) s.userData.t = t;
    G.push(s);
  };
  put(sheet("tableau", 3.74, 1.96, blackboard), 2.7, 0.1, 2.28, 0, "chose:tableau");
  put(sheet("carte", 2.94, 1.76, chart), 0.1, 2.7, 2.26, Math.PI / 2, "chose:carte");
  put(sheet("photos", 1.94, 1.56, photos), 0.1, 8.7, 2.21, Math.PI / 2, "chose:photos");
  put(label("prive", 0.8, 0.34, [["PRIVÉ", 0.15], ["(toujours un placard)", 0.075]], "#f6ecd2", "#8a2a22"), 0.17, 5.62, 1.98, Math.PI / 2, "chose:porte");
  put(label("reserve", 0.62, 0.24, [["RÉSERVÉ", 0.13]], "#ffe08a"), 5.95, 1.56, 0.24, 0, "chose:capsule");
  SPECIES.forEach((n, i) => put(label("espece" + i, 0.74, 0.17, [[n, 0.105]]), 5.52 + i * 0.98, 5.96, 0.6, 0, "chose:modeles", -0.2));
  put(label("bac", 0.9, 0.2, [["Ne pas arroser. Ça éternue.", 0.062]]), 4, 8.965, 0.22, 0, "chose:bac");
  put(label("essai", 0.62, 0.3, [["ESSAI N° 14", 0.09], ["(le 13 m'a eu)", 0.075]]), 10.45, 9.0, 0.17, 0, "chose:piege", -0.6);
  const pair = (x, y, z, a, r) => {
    const b = new Batch();
    for (const s of [-1, 1]) b.sph(s * r * 1.25, 0, 0, r, "#fdfff0", "on", 1, 0.4, 1.15, 9).sph(s * r * 1.25, r * 0.4, 0, r * 0.5, "#1b1826", "m", 1, 0.4, 1.1, 8);
    const g = b.group();
    g.position.set(x, z, y);
    g.rotation.y = a;
    G.push(g);
    return { g, x, y, open: 0 };
  };
  peeps = [pair(4.1, 8.72, 0.86, 0, 0.05), pair(3.45, 8.7, 0.8, 0.2, 0.042)];
}
/** They look, as long as nobody comes near, and blink. */
export function labLife(t) {
  const { me } = world;
  if (!peeps || !me) return;
  peeps.forEach((p, i) => {
    const d = Math.hypot(me.x + 0.5 - p.x, me.y + 0.5 - p.y),
      wide = d > 2.4 && (t * 0.001 + i * 3.1) % 7 > 1.6 && (t * 0.001 + i * 1.7) % 3.3 > 0.14 ? 1 : 0;
    p.open += (wide - p.open) * (still ? 1 : 0.35);
    p.g.visible = p.open > 0.05;
    p.g.scale.set(1, clamp(p.open, 0.05, 1), 1);
  });
}
export const leaveLab = () => (peeps = null);
/** What is read there, one line after the other. */
const read = new Map();
export function readThere(thing) {
  const n = read.get(thing.k) ?? 0;
  read.set(thing.k, (n + 1) % thing.says.length);
  return { name: thing.who ?? PROFESSOR, text: thing.says[n], choices: [...(thing.says.length > 1 ? [{ t: "lu:encore:" + thing.k, n: thing.more ?? "Lire la suite" }] : []), { t: "lu", n: "Refermer" }] };
}
