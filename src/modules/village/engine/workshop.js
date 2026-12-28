import * as T from "three";
import { ROOMS } from "../domain/rooms";
import { shade } from "./bricks";
import { gnome } from "./gnome";
import { BRASS, CREAM, cup, lamplight, onWest, sash, shell } from "./roomkit";

/** L'Atelier, on the square: what the club lends on its shelves, the hut of what is given away, a bench to make things (domain/rooms.ts says what stands where). */

const STEEL = "#c9ced8",
  DARK = "#4a4f5c",
  WOOD = "#b98a58",
  BLUE = "#3f6f8a",
  YELLOW = "#f2b632",
  RED = "#d9543f";

// ───────── Tools, standing on (0, 0) ─────────

const TOOLS = {
  marteau: (b, c) => b.cyl(0, 0, 0, 0.02, 0.026, 0.3, "#c08a4e", "wv", 8).box(-0.1, -0.035, 0.27, 0.17, 0.07, 0.07, c, "me", 0.012).slab([[0.07, -0.03, 0.31], [0.15, 0, 0.27], [0.07, 0.03, 0.31]], 0.02, c, "me"),
  cle: (b, c) => b.box(-0.022, -0.012, 0.05, 0.044, 0.024, 0.22, c, "me", 0.008).tor(0, 0, 0.32, 0.05, 0.02, c, 0, "me", 4.4).tor(0, 0, 0.03, 0.03, 0.016, c, 0, "me"),
  tournevis: (b, c) => b.cyl(0, 0, 0, 0.034, 0.028, 0.14, c, "gl", 8).cyl(0, 0, 0.14, 0.009, 0.012, 0.19, STEEL, "me", 6),
  pinceau: (b, c) => b.cyl(0, 0, 0, 0.014, 0.02, 0.2, "#c08a4e", "wv", 8).box(-0.045, -0.016, 0.19, 0.09, 0.032, 0.05, BRASS, "me", 0.006).box(-0.042, -0.014, 0.24, 0.084, 0.028, 0.09, c, "m", 0.01),
  lampe: (b, c) => b.cyl(0, 0, 0, 0.032, 0.032, 0.2, c, "gl", 12).cyl(0, 0, 0.2, 0.058, 0.034, 0.07, c, "gl", 14).cyl(0, 0, 0.268, 0.05, 0.05, 0.008, "#fff0b0", "on", 14),
  metre: (b, c) => b.box(-0.07, -0.035, 0.02, 0.14, 0.07, 0.14, c, "gl", 0.03).box(0.06, -0.012, 0.03, 0.24, 0.024, 0.006, "#ffe26a", "m", 0).box(0.29, -0.014, 0.005, 0.008, 0.028, 0.04, STEEL, "me", 0),
};
/** One of them, for a hand or a wall. */
export const handTool = (b, k, c) => TOOLS[k](b, c);

/** A saw flat against a wall, its teeth down. */
function saw(b, x, y, z) {
  b.slab([[x, y, z + 0.16], [x + 0.62, y, z + 0.1], [x + 0.62, y, z + 0.02], [x, y, z]], 0.014, STEEL, "me");
  b.box(x - 0.17, y - 0.02, z - 0.02, 0.19, 0.04, 0.2, "#a8613a", "wv", 0.03).box(x - 0.12, y + 0.021, z + 0.04, 0.09, 0.004, 0.08, "#e9d9b8", "m", 0.01);
}

// ───────── What is lent ─────────

/** What fills a shelf: a crate and its label, a tool case, a tent in its bag, a pan, a suitcase, a ball. */
const LENT = [
  (b, c) => b.box(-0.24, -0.2, 0, 0.48, 0.42, 0.3, "#c79a63", "wv", 0.015).box(-0.1, 0.221, 0.1, 0.2, 0.006, 0.11, CREAM, "m", 0).box(-0.07, 0.228, 0.16, 0.14, 0.003, 0.02, c, "m", 0).box(-0.17, -0.12, 0.3, 0.14, 0.24, 0.07, c, "m", 0.02).box(0.02, -0.1, 0.3, 0.12, 0.2, 0.11, shade(c, 0.75), "m", 0.02),
  (b, c) => b.box(-0.23, -0.16, 0, 0.46, 0.34, 0.27, c, "gl", 0.03).box(-0.23, 0.18, 0.13, 0.46, 0.008, 0.02, DARK, "m", 0).tor(0, 0.01, 0.27, 0.09, 0.02, DARK, 0, "m", Math.PI).box(-0.13, 0.186, 0.1, 0.05, 0.02, 0.07, STEEL, "me", 0.005).box(0.08, 0.186, 0.1, 0.05, 0.02, 0.07, STEEL, "me", 0.005),
  (b, c) => {
    b.rod([-0.25, 0, 0.13], [0.25, 0, 0.13], 0.125, c, "pl", 14);
    for (const u of [-0.14, 0.14]) b.rod([u - 0.02, 0, 0.13], [u + 0.02, 0, 0.13], 0.131, shade(c, 0.6), "pl", 14);
  },
  (b, c) => b.cyl(0, 0, 0, 0.2, 0.17, 0.2, c, "gl", 20).tor(0, 0, 0.2, 0.2, 0.016, shade(c, 1.2), Math.PI / 2, "gl").cyl(0, 0, 0.2, 0.02, 0.2, 0.06, shade(c, 1.1), "gl", 20).sph(0, 0, 0.28, 0.03, DARK, "gl").rod([-0.25, 0, 0.15], [-0.19, 0, 0.15], 0.025, DARK, "m").rod([0.19, 0, 0.15], [0.25, 0, 0.15], 0.025, DARK, "m"),
  (b, c) => {
    b.box(-0.25, -0.1, 0, 0.5, 0.22, 0.34, c, "pl", 0.03).tor(0, 0.01, 0.34, 0.06, 0.016, "#6a4326", 0, "m", Math.PI);
    for (const u of [-0.16, 0.13]) b.box(u, -0.105, 0, 0.035, 0.232, 0.345, "#6a4326", "m", 0.006);
  },
  (b, c) => b.sph(0, 0, 0.17, 0.17, c, "gl", 1, 1, 1, 16).tor(0, 0, 0.17, 0.171, 0.01, "#ffffff", 0.5, "m").tor(0, 0, 0.17, 0.171, 0.01, "#ffffff", 2.1, "m"),
];
const TONES = ["#4a90d9", "#e8b33a", "#d9543f", "#4fae76", "#8f7fc9", "#ff8a5a", "#3f8f8a"];
/** The shelves of the Prêtothèque: steel, four levels high, everything in its place. */
function racks(b) {
  const l = 4.75,
    H = 2.55,
    n = 3;
  for (let i = 0; i <= n; i++) for (const y of [0.06, 0.56]) b.box((i * (l - 0.07)) / n, y, 0, 0.07, 0.06, H, BLUE, "me", 0.008);
  for (let j = 0; j < 4; j++) {
    const z = 0.18 + j * 0.62;
    b.box(0, 0.06, z - 0.05, l, 0.58, 0.05, WOOD, "wv", 0.01).box(0, 0.625, z - 0.065, l, 0.02, 0.07, shade(BLUE, 1.15), "me", 0);
    for (let i = 0; i < 8; i++) {
      const k = i * 5 + j * 3;
      if (k % 11 == 6) continue;
      b.at(0.4 + i * 0.565, 0.34, z, 0, 0.98, () => LENT[(i * 2 + j * 5 + ((i * j) % 3)) % LENT.length](b, TONES[k % TONES.length]));
      b.box(0.3 + i * 0.565, 0.646, z - 0.055, 0.17, 0.004, 0.05, CREAM, "m", 0);
    }
  }
  // On top, what never fits anywhere: skis, a rolled rug, a cool box.
  b.box(-0.02, 0.04, H, l + 0.04, 0.62, 0.05, WOOD, "wv", 0.01).rod([0.25, 0.25, H + 0.13], [2, 0.25, H + 0.13], 0.085, "#a8404a", "pl", 14).rod([0.23, 0.25, H + 0.13], [2.02, 0.25, H + 0.13], 0.03, "#e8c98a", "m", 8);
  for (const [y, c] of [[0.44, RED], [0.54, YELLOW]]) b.box(0.4, y, H + 0.05, 1.7, 0.07, 0.025, c, "gl", 0.01);
  b.box(2.45, 0.12, H + 0.05, 0.62, 0.42, 0.34, "#4a90d9", "gl", 0.03).box(2.43, 0.1, H + 0.36, 0.66, 0.46, 0.09, "#ffffff", "gl", 0.03);
  b.at(3.9, 0.36, H + 0.05, 0.3, 1, () => b.sph(0, 0, 0.16, 0.2, YELLOW, "gl", 1, 1.15, 0.8, 16).cyl(0, 0, 0.02, 0.24, 0.24, 0.02, YELLOW, "gl", 20));
}
/** The ladder that everyone is looking for. */
function ladder(b, x) {
  for (const s of [0, 0.42]) b.rod([x + s, 0.72, 0], [x + s, 0.16, 2.75], 0.032, "#d9a55c", "wv", 6);
  for (let i = 1; i < 10; i++) b.rod([x, 0.72 - i * 0.056, i * 0.275], [x + 0.42, 0.72 - i * 0.056, i * 0.275], 0.022, "#d9a55c", "wv", 6);
}

// ───────── What is given ─────────

/** The hut of the gifts, as one builds it in a garden: planks, a crooked roof, three shelves, and a heart. Drawn as if against the back wall. */
function hut(b, m) {
  const w = 3.6,
    d = 1.45,
    e = 1.85,
    top = 2.75,
    plank = "#8fbfa2";
  b.box(0, 0, 0, w, d, 0.14, shade(WOOD, 0.8), "wv", 0.02).box(0.05, 0.08, 0.14, w - 0.1, 0.06, e, shade(plank, 0.72), "wv", 0);
  for (const u of [0.05, w - 0.13]) b.box(u, 0.1, 0.14, 0.08, d - 0.16, e, plank, "wv", 0.01);
  for (const u of [0.02, w - 0.14]) b.box(u, d - 0.14, 0.14, 0.12, 0.12, e - 0.2, CREAM, "wv", 0.02);
  // The gable, and a heart cut in it.
  b.slab([[0.02, d - 0.03, e + 0.12], [w - 0.02, d - 0.03, e + 0.12], [w / 2, d - 0.03, top]], 0.06, plank, "wv", plank);
  b.box(0.2, d - 0.12, e + 0.02, w - 0.4, 0.14, 0.13, CREAM, "wv", 0.02);
  for (const s of [-1, 1]) b.sph(w / 2 + s * 0.075, d + 0.03, e + 0.52, 0.1, "#ff7a7a", "gl", 1, 0.3, 1, 12);
  b.slab([[w / 2 - 0.165, d + 0.02, e + 0.49], [w / 2 + 0.165, d + 0.02, e + 0.49], [w / 2, d + 0.02, e + 0.28]], 0.05, "#ff7a7a", "gl");
  for (const s of [-1, 1]) {
    const u = s < 0 ? -0.2 : w + 0.2;
    b.slab([[u, 0, e + 0.03], [u, d + 0.22, e + 0.03], [w / 2, d + 0.22, top + 0.08], [w / 2, 0, top + 0.08]], 0.09, "#c9694a", "to", "#e9d9b8");
  }
  // Its shelves, and what waits there for somebody.
  for (const [z, depth] of [[0.5, 1.1], [0.98, 0.78], [1.44, 0.5]]) b.box(0.13, 0.12, z, w - 0.26, depth, 0.05, WOOD, "wv", 0.01);
  const G = (u, v, z, f) => b.at(u, v, z, 0, 1, f);
  // A bear, sitting.
  G(0.55, 0.95, 0.55, () => {
    b.sph(0, 0, 0.14, 0.14, "#b9824e", "pl", 1, 0.9, 1.1, 12).sph(0, 0.02, 0.36, 0.115, "#c08a55", "pl", 1, 1, 1, 12).sph(0, 0.115, 0.335, 0.05, "#ecd3a8", "pl", 1, 0.7, 0.8, 8).sph(0, 0.155, 0.35, 0.018, "#2a2028", "gl");
    for (const s of [-1, 1]) b.sph(s * 0.09, 0.01, 0.45, 0.045, "#b9824e", "pl", 1, 0.6, 1, 8).sph(s * 0.045, 0.115, 0.39, 0.013, "#2a2028", "gl").sph(s * 0.1, 0.14, 0.06, 0.055, "#c08a55", "pl", 1, 1.3, 1, 8).sph(s * 0.15, 0.05, 0.19, 0.045, "#b9824e", "pl", 1, 1, 1.5, 8);
  });
  // Books, a lamp, a pot, skates, a jumper folded, a box tied with a ribbon.
  G(1.15, 0.9, 0.55, () => ["#4a90d9", "#e8b33a", "#d9543f", "#8f57c9", "#4fae76"].forEach((c, i) => b.box(i * 0.085, -0.12, 0, 0.075, 0.24, 0.29 + ((i * 7) % 4) * 0.025, c, "m", 0.008)));
  G(2.05, 0.92, 0.55, () => b.box(-0.21, -0.19, 0, 0.42, 0.38, 0.28, "#ff9a7a", "m", 0.015).box(-0.22, -0.03, 0, 0.44, 0.06, 0.29, "#fffaf0", "m", 0.004).box(-0.03, -0.2, 0, 0.06, 0.4, 0.29, "#fffaf0", "m", 0.004).tor(-0.07, 0, 0.33, 0.055, 0.018, "#fffaf0", 0.4, "m").tor(0.07, 0, 0.33, 0.055, 0.018, "#fffaf0", -0.4, "m"));
  G(2.95, 0.9, 0.55, () => ["#e79ab0", "#7fa6c4", "#f3e2b0"].forEach((c, i) => b.box(-0.23 + i * 0.012, -0.17, i * 0.085, 0.44, 0.34, 0.085, c, "pl", 0.035)));
  G(0.5, 0.62, 1.03, () => b.cyl(0, 0, 0, 0.1, 0.13, 0.03, DARK, "me", 14).rod([0, 0, 0.03], [0, 0, 0.22], 0.012, BRASS, "me").cyl(0, 0, 0.19, 0.06, 0.13, 0.14, "#ffe2a0", m.lit ? "on" : "pl", 16));
  G(1.2, 0.62, 1.03, () => b.cyl(0, 0, 0, 0.11, 0.08, 0.14, "#d98a5a", "m", 14).sph(0, 0, 0.23, 0.13, "#6fae6a", "m", 1, 1, 0.9, 9).sph(0.07, 0.05, 0.3, 0.045, "#ff8fb0", "m").sph(-0.07, 0.04, 0.28, 0.045, "#ff8fb0", "m"));
  G(1.95, 0.6, 1.03, () => b.box(-0.2, -0.12, 0, 0.4, 0.24, 0.24, "#5a4a7a", "gl", 0.02).box(-0.17, 0.121, 0.04, 0.2, 0.008, 0.16, "#8fd0e0", "gl", 0).cyl(0.11, 0.13, 0.15, 0.02, 0.02, 0.02, CREAM, "m", 8).rod([0.1, 0, 0.24], [0.24, 0, 0.42], 0.007, STEEL, "me", 4));
  G(2.85, 0.6, 1.03, () => [0, 1, 2].forEach((i) => b.cyl(i * 0.02 - 0.02, 0, i * 0.06, 0.15 - i * 0.012, 0.09, 0.055, ["#ffffff", "#bcd8e8", "#ffffff"][i], "gl", 18)));
  G(0.9, 0.38, 1.49, () => b.rod([-0.3, 0, 0.1], [0.34, 0, 0.1], 0.035, "#c9844a", "gl", 8).sph(-0.36, 0, 0.12, 0.15, "#c9844a", "gl", 1.15, 0.35, 1, 14).cyl(-0.34, 0.056, 0.12, 0.001, 0.001, 0.001, DARK));
  G(2.4, 0.38, 1.49, () => b.box(-0.24, -0.12, 0, 0.48, 0.24, 0.07, RED, "gl", 0.02).box(-0.2, -0.1, 0.07, 0.4, 0.2, 0.06, "#4a90d9", "gl", 0.02).box(-0.17, -0.1, 0.13, 0.36, 0.2, 0.05, YELLOW, "gl", 0.02));
  if (m.lit) b.halo(w / 2, d, 1.3, 2.4, "#7a4a1c");
  b.pool(0.2, d - 0.1, 0.03, w - 0.4, 1.8, m.lit ? "#8a5a24" : "#4a3a20");
}

// ───────── The bench, the counter, the rest ─────────

function bench(b) {
  // Thick wood, its vice, a plane in its shavings, a jar of brushes; drawers beneath.
  b.box(7.05, 0.1, 0.78, 2.9, 0.78, 0.11, "#c9955c", "wv", 0.015);
  for (const u of [7.12, 9.72]) for (const v of [0.14, 0.7]) b.box(u, v, 0, 0.13, 0.13, 0.78, shade(WOOD, 0.75), "wv", 0.01);
  b.box(7.3, 0.14, 0.2, 2.4, 0.62, 0.05, shade(WOOD, 0.8), "wv", 0.01).box(8.75, 0.16, 0.32, 0.92, 0.66, 0.44, BLUE, "wv", 0.015);
  for (const z of [0.36, 0.57]) b.box(8.8, 0.815, z, 0.82, 0.015, 0.17, shade(BLUE, 1.25), "wv", 0.01).sph(9.21, 0.84, z + 0.085, 0.026, BRASS, "me");
  for (const [u, c] of [[7.45, RED], [7.85, "#4fae76"], [8.22, CREAM]]) b.cyl(u, 0.42, 0.25, 0.14, 0.14, 0.24, STEEL, "me", 16).cyl(u, 0.42, 0.49, 0.125, 0.125, 0.012, c, "gl", 16);
  b.box(7.12, 0.8, 0.72, 0.34, 0.12, 0.2, DARK, "me", 0.02).box(7.12, 1.0, 0.72, 0.34, 0.07, 0.2, DARK, "me", 0.02).rod([7.29, 0.84, 0.76], [7.29, 1.18, 0.76], 0.02, STEEL, "me").rod([7.18, 1.17, 0.76], [7.4, 1.17, 0.76], 0.012, STEEL, "me");
  b.box(8.05, 0.42, 0.89, 1.15, 0.2, 0.05, "#e3bd84", "wv", 0.004).box(8.4, 0.44, 0.94, 0.34, 0.15, 0.09, "#8a4a2c", "wv", 0.02).box(8.52, 0.47, 1.03, 0.03, 0.09, 0.08, STEEL, "me", 0).sph(8.68, 0.515, 1.06, 0.035, "#8a4a2c", "m");
  for (let i = 0; i < 11; i++) b.tor(8.0 + ((i * 5) % 11) * 0.13, 0.66 + ((i * 3) % 4) * 0.05, 0.915, 0.032, 0.01, "#f0d3a0", 0.5 + i, "m", 4.6, i);
  b.cyl(9.6, 0.32, 0.89, 0.09, 0.08, 0.16, "#dff2f4", "gl", 14);
  for (const [i, c] of ["#ff8a5a", "#4a90d9", "#fffaf0"].entries()) b.at(9.55 + i * 0.05, 0.3 + (i % 2) * 0.05, 0.95, 0, 0.8, () => handTool(b, "pinceau", c));
  // Shavings and sawdust under it, a broom that has seen them.
  for (let i = 0; i < 16; i++) b.tor(7.3 + ((i * 7) % 16) * 0.16, 1.0 + ((i * 5) % 7) * 0.07, 0.012, 0.03, 0.009, "#e8c48c", 1.2 + i, "m", 4.4, i);
}
function counter(b) {
  // Where one asks for a tool, and the wall where each has its outline.
  const x0 = 10.05,
    w = 3.95;
  b.box(x0, 1.75, 0, w, 0.95, 0.96, BLUE, "wv", 0.02).box(x0 - 0.06, 1.7, 0.96, w + 0.06, 1.08, 0.1, "#c9955c", "wv", 0.02);
  for (let i = 0; i < 4; i++) b.box(x0 + 0.12 + i * 0.95, 2.69, 0.14, 0.82, 0.04, 0.68, shade(BLUE, 1.18), "wv", 0.03);
  b.box(x0 + 0.04, 2.77, 0.985, w - 0.06, 0.012, 0.05, YELLOW, "m", 0);
  const Z = 1.06;
  // The book of loans and its pencil, a bell, screws sorted in their box, mugs of pencils.
  b.at(10.75, 2.28, Z, 0.12, 1, () => b.box(-0.27, -0.19, 0, 0.54, 0.38, 0.025, "#7a4326", "m", 0.01).box(-0.25, -0.17, 0.025, 0.245, 0.34, 0.025, "#fffaf0", "m", 0.008).box(0.005, -0.17, 0.025, 0.245, 0.34, 0.025, "#fffaf0", "m", 0.008).rod([0.05, 0.13, 0.062], [0.24, -0.02, 0.062], 0.012, YELLOW, "m", 6));
  for (let i = 0; i < 4; i++) for (const s of [-0.21, 0.05]) b.box(10.75 + s, 2.17 + i * 0.06, Z + 0.052, 0.15 - ((i * 5) % 3) * 0.03, 0.012, 0.002, "#8a94a8", "m", 0);
  b.cyl(11.5, 2.4, Z, 0.1, 0.11, 0.025, DARK, "m", 18).cap(11.5, 2.4, Z + 0.025, 0.09, BRASS, 0.5, 0, "me").sph(11.5, 2.4, Z + 0.125, 0.016, BRASS, "me");
  b.box(12.1, 2.02, Z, 0.72, 0.46, 0.09, WOOD, "wv", 0.01);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.box(12.13 + i * 0.17, 2.05 + j * 0.21, Z + 0.03, 0.15, 0.19, 0.065, [BRASS, STEEL, DARK, "#c9793a"][(i + j * 3) % 4], "me", 0.012);
  b.cyl(13.3, 2.25, Z, 0.08, 0.075, 0.17, RED, "gl", 14);
  for (let i = 0; i < 4; i++) b.rod([13.3 + Math.cos(i * 1.6) * 0.03, 2.25 + Math.sin(i * 1.6) * 0.03, Z + 0.05], [13.3 + Math.cos(i * 1.6) * 0.09, 2.25 + Math.sin(i * 1.6) * 0.09, Z + 0.33], 0.012, [YELLOW, "#4a90d9", "#4fae76", CREAM][i], "m", 6);
  // The board.
  b.box(10.2, 0.02, 1.3, 3.65, 0.06, 1.75, "#e3bd84", "wv", 0.02);
  for (const z of [1.27, 3.04]) b.box(10.15, 0, z, 3.75, 0.1, 0.06, shade(WOOD, 0.75), "wv", 0.01);
  const hang = (x, z, k, c, s = 1.7) => {
    b.at(x + 0.02, 0.09, z - 0.01, 0, s * 1.06, () => b.box(-0.03, -0.004, 0, 0.06, 0.004, 0.3, "#c79a63", "m", 0));
    b.at(x, 0.14, z, 0, s, () => handTool(b, k, c));
  };
  ["marteau", "cle", "tournevis", "tournevis", "pinceau", "cle", "marteau", "lampe"].forEach((k, i) => hang(10.5 + i * 0.43, 2.32, k, [STEEL, STEEL, RED, YELLOW, "#4a90d9", "#aab2c0", DARK, YELLOW][i]));
  saw(b, 10.6, 0.13, 1.98);
  saw(b, 12.0, 0.13, 1.92);
  // A level, a coil of rope, a set of spanners from the largest to the smallest.
  b.box(10.4, 0.09, 1.52, 1.1, 0.06, 0.14, YELLOW, "gl", 0.015).box(10.86, 0.152, 1.56, 0.18, 0.004, 0.06, "#bdf07a", "gl", 0);
  for (let i = 0; i < 6; i++) hang(11.85 + i * 0.17, 1.42 + i * 0.012, "cle", STEEL, 1.2 - i * 0.12);
  for (const r of [0.13, 0.17, 0.21]) b.tor(13.3, 0.14, 1.72, r, 0.022, "#e8d3a4", 0, "m");
}
/** Four doors, a padlock on each but one: what I lend, what I have borrowed. */
function lockers(b) {
  [RED, YELLOW].forEach((c, i) => {
    const u = i * 0.92;
    b.box(u, 0.02, 0, 0.9, 0.62, 1.95, shade(c, 0.8), "gl", 0.02);
    b.box(u + 0.05, 0.64, 0.08, 0.8, 0.025, 1.8, c, "gl", 0.02);
    for (let j = 0; j < 4; j++) b.box(u + 0.25, 0.668, 1.5 + j * 0.08, 0.4, 0.004, 0.025, shade(c, 0.55), "m", 0);
    b.box(u + 0.3, 0.668, 1.18, 0.3, 0.006, 0.17, CREAM, "m", 0).box(u + 0.35, 0.675, 1.25, 0.2, 0.003, 0.025, DARK, "m", 0);
    b.tor(u + 0.74, 0.69, 0.98, 0.04, 0.012, STEEL, 0, "me").box(u + 0.69, 0.67, 0.86, 0.1, 0.05, 0.1, BRASS, "me", 0.012);
  });
  // Boots, a cap, a crate on top.
  b.at(0.42, 0.32, 1.95, 0, 1, () => b.box(-0.28, -0.2, 0, 0.56, 0.4, 0.26, "#c79a63", "wv", 0.015).box(-0.2, 0.201, 0.06, 0.4, 0.004, 0.12, CREAM, "m", 0));
  b.at(1.35, 0.32, 1.95, 0, 1, () => b.sph(0, 0, 0.02, 0.17, "#4a90d9", "pl", 1, 1, 0.8, 14).slab([[-0.14, 0.12, 0.03], [0.14, 0.12, 0.03], [0.1, 0.3, 0.02], [-0.1, 0.3, 0.02]], 0.02, "#3a78b9", "pl"));
}
/** A hand cart just back from somebody's garage: one empties it here. */
function cart(b, x, y) {
  b.at(x, y, 0, -0.16, 1, () => {
    b.box(-0.9, -0.62, 0.34, 1.8, 1.24, 0.07, WOOD, "wv", 0.01);
    for (const v of [-0.62, 0.57]) b.box(-0.9, v, 0.41, 1.8, 0.05, 0.2, BLUE, "wv", 0.01);
    b.box(-0.9, -0.62, 0.41, 0.05, 1.24, 0.2, BLUE, "wv", 0.01);
    for (const v of [-0.72, 0.72]) {
      b.tor(-0.1, v, 0.3, 0.27, 0.035, "#2a2d3a", 0, "m").cyl(-0.1, v, 0.3, 0.001, 0.001, 0.001, DARK).sph(-0.1, v, 0.3, 0.05, STEEL, "me");
      for (let i = 0; i < 4; i++) b.rod([-0.1 - Math.cos(i * 0.785) * 0.25, v, 0.3 - Math.sin(i * 0.785) * 0.25], [-0.1 + Math.cos(i * 0.785) * 0.25, v, 0.3 + Math.sin(i * 0.785) * 0.25], 0.01, STEEL, "me", 4);
    }
    for (const v of [-0.4, 0.4]) b.rod([0.88, v, 0.4], [1.42, v * 0.8, 0.1], 0.028, shade(WOOD, 0.8), "wv", 6);
    b.rod([1.42, -0.32, 0.1], [1.42, 0.32, 0.1], 0.028, shade(WOOD, 0.8), "wv", 6);
    // Boxes, a lamp nobody remembers buying, a gnome.
    const box = (u, v, z, w, d, h, r, c) => b.at(u, v, z, r, 1, () => b.box(-w / 2, -d / 2, 0, w, d, h, c, "m", 0.01).box(-w / 2 - 0.002, -0.04, 0, w + 0.004, 0.08, h + 0.003, "#e9d3a0", "m", 0));
    box(-0.5, -0.24, 0.41, 0.6, 0.56, 0.42, 0.04, "#c08f58");
    box(-0.46, 0.33, 0.41, 0.55, 0.42, 0.32, -0.06, "#b5834c");
    box(-0.48, -0.2, 0.83, 0.44, 0.4, 0.28, 0.2, "#cb9a62");
    box(0.18, -0.28, 0.41, 0.5, 0.46, 0.5, -0.05, "#bd8b54");
    b.cyl(0.16, 0.3, 0.41, 0.13, 0.16, 0.04, BRASS, "me", 16).rod([0.16, 0.3, 0.44], [0.16, 0.3, 0.86], 0.018, BRASS, "me").cyl(0.16, 0.3, 0.82, 0.1, 0.22, 0.24, "#e79ab0", "pl", 18);
    b.at(0.62, 0.05, 0.41, 0.3, 0.62, () => gnome(b, "0000001280001"));
  });
}
/** What people are looking for, pinned one over the other. */
function wanted(b) {
  b.box(5.35, 0.02, 1.35, 1.4, 0.06, 1.15, shade(WOOD, 0.8), "wv", 0.02).box(5.42, 0.07, 1.42, 1.26, 0.014, 1.01, "#c99a62", "sn", 0);
  [[5.52, 2.02, "#fffaf0"], [5.92, 2.08, "#ffe98a"], [6.32, 1.98, "#bfe3c8"], [5.62, 1.54, "#ffcfc4"], [6.08, 1.5, "#fffaf0"]].forEach(([u, z, c], i) => {
    b.box(u, 0.086, z, 0.3, 0.006, 0.32, c, "m", 0).sph(u + 0.15, 0.1, z + 0.28, 0.02, [RED, "#4a90d9", YELLOW][i % 3], "gl");
    b.box(u + 0.04, 0.093, z + 0.18, 0.2, 0.002, 0.02, "#6a6458", "m", 0).box(u + 0.04, 0.093, z + 0.12, 0.14, 0.002, 0.02, "#6a6458", "m", 0);
  });
}
/** The great table, where things are taken apart by several people: a chair being glued, a radio open. */
function great(b, m) {
  const [x, y] = [6.5, 6];
  b.box(x - 1.42, y - 0.92, 0.52, 2.84, 1.84, 0.1, "#c9955c", "wv", 0.03);
  for (const [u, v] of [[-1.25, -0.75], [1.12, -0.75], [-1.25, 0.62], [1.12, 0.62]]) b.box(x + u, y + v, 0, 0.13, 0.13, 0.52, shade(WOOD, 0.75), "wv", 0.01);
  const Z = 0.62;
  // The chair, upside down, its fourth leg beside it.
  b.at(x - 0.75, y - 0.2, Z, 0.35, 1, () => {
    b.box(-0.24, -0.22, 0, 0.48, 0.44, 0.06, "#d98a5a", "wv", 0.015);
    for (const [u, v] of [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17]]) b.rod([u, v, 0.05], [u * 1.12, v * 1.12, 0.46], 0.026, "#d98a5a", "wv", 8);
  });
  b.rod([x - 0.35, y + 0.34, Z + 0.03], [x + 0.06, y + 0.44, Z + 0.03], 0.026, "#d98a5a", "wv", 8);
  b.cyl(x - 0.5, y + 0.5, Z, 0.06, 0.07, 0.15, "#fffaf0", "gl", 12).cyl(x - 0.5, y + 0.5, Z + 0.15, 0.012, 0.04, 0.07, RED, "gl", 10);
  // The radio, its back off, and its screws in a saucer.
  b.box(x + 0.35, y - 0.55, Z, 0.62, 0.26, 0.38, "#8a4a2c", "wv", 0.03).box(x + 0.4, y - 0.29, Z + 0.05, 0.52, 0.01, 0.28, "#2a2430", "m", 0);
  for (const [u, z, c] of [[0.48, 0.12, BRASS], [0.6, 0.12, RED], [0.72, 0.18, "#4fae76"], [0.83, 0.1, BRASS]]) b.cyl(x + u, y - 0.265, Z + z, 0.025, 0.025, 0.09, c, "gl", 8);
  b.cyl(x + 0.98, y + 0.18, Z, 0.12, 0.09, 0.02, "#ffffff", "gl", 18);
  for (let i = 0; i < 5; i++) b.sph(x + 0.98 + Math.cos(i * 1.3) * 0.05, y + 0.18 + Math.sin(i * 1.3) * 0.05, Z + 0.03, 0.014, STEEL, "me");
  b.mat(new T.Matrix4().compose(new T.Vector3(x + 0.4, Z + 0.03, y + 0.05), new T.Quaternion().setFromEuler(new T.Euler(0, 0.7, -Math.PI / 2)), new T.Vector3(1, 1, 1)), () => handTool(b, "tournevis", YELLOW));
  cup(b, x + 0.55, y + 0.6, Z, RED);
  cup(b, x - 1.12, y + 0.55, Z, "#4a90d9");
  lamplight(b, m, x, y);
}
/** Where garden gnomes are made: one on the turntable, half painted, the next ones still clay, and the kiln that is never cold. */
function gnomery(b, m) {
  const [x, y] = [10, 5],
    CLAY = "#e6e1d6",
    Z = 0.6;
  b.box(x + 0.02, y + 0.06, Z - 0.09, 2.06, 0.88, 0.09, "#c9955c", "wv", 0.02);
  for (const u of [0.08, 1.88]) for (const v of [0.1, 0.78]) b.box(x + u, y + v, 0, 0.12, 0.12, Z - 0.09, shade(WOOD, 0.75), "wv", 0.01);
  b.box(x + 0.12, y + 0.14, 0.18, 1.84, 0.7, 0.05, shade(WOOD, 0.8), "wv", 0.01);
  // Bags of clay beneath.
  for (const [u, c] of [[0.5, "#e8dcc0"], [1.05, "#d8c9a8"], [1.55, "#e8dcc0"]]) b.sph(x + u, y + 0.5, 0.33, 0.2, c, "pl", 1.15, 1.2, 0.62, 10);
  b.cyl(x + 1.05, y + 0.5, Z, 0.17, 0.2, 0.05, STEEL, "me", 20).cyl(x + 1.05, y + 0.5, Z + 0.05, 0.25, 0.25, 0.025, DARK, "me", 24);
  b.at(x + 1.05, y + 0.5, Z + 0.075, -0.25, 0.86, () => gnome(b, "0000001280001"));
  b.at(x + 0.36, y + 0.34, Z, 0.35, 0.74, () => gnome(b, "7010000000301", CLAY));
  b.at(x + 1.72, y + 0.3, Z, -0.3, 0.74, () => gnome(b, "3000000002001", CLAY));
  // Paint: pots open, two brushes, and what fell beside.
  for (const [i, c] of [RED, "#3f7fe0", YELLOW, "#2f9e6b"].entries()) b.cyl(x + 0.3 + i * 0.17 + (i > 1 ? 0.62 : 0), y + 0.8 - (i % 2) * 0.05, Z, 0.06, 0.055, 0.09, CREAM, "gl", 12).cyl(x + 0.3 + i * 0.17 + (i > 1 ? 0.62 : 0), y + 0.8 - (i % 2) * 0.05, Z + 0.086, 0.05, 0.05, 0.008, c, "gl", 12);
  b.rod([x + 0.62, y + 0.84, Z + 0.015], [x + 0.86, y + 0.9, Z + 0.015], 0.011, "#c08a4e", "wv", 6).cyl(x + 0.6, y + 0.83, Z + 0.001, 0.05, 0.05, 0.004, RED, "gl", 12);
  // The kiln: bricks, an iron door with its window, a pipe that leans.
  b.box(x + 2.14, y + 0.06, 0, 0.84, 0.86, 1.02, "#b8583e", "br", 0.03).box(x + 2.1, y + 0.02, 1.02, 0.92, 0.94, 0.08, "#8a3f2c", "br", 0.02);
  b.cyl(x + 2.56, y + 0.36, 1.1, 0.09, 0.11, 0.62, DARK, "me", 14).cyl(x + 2.56, y + 0.36, 1.72, 0.15, 0.13, 0.05, DARK, "me", 14);
  b.box(x + 2.28, y + 0.92, 0.2, 0.56, 0.045, 0.62, DARK, "me", 0.02).box(x + 2.38, y + 0.962, 0.4, 0.36, 0.012, 0.26, "#ff9a3a", "on", 0.02).rod([x + 2.32, y + 1.0, 0.3], [x + 2.32, y + 1.0, 0.72], 0.016, BRASS, "me");
  for (const u of [2.47, 2.56, 2.65]) b.box(x + u - 0.01, y + 0.972, 0.4, 0.02, 0.012, 0.26, DARK, "me", 0);
  b.halo(x + 2.56, y + 1.05, 0.52, 1.1, "#a8541a").pool(x + 2, y + 0.95, 0.02, 1.15, 0.9, m.lit ? "#a85a20" : "#6a4420");
}
export function workshop(b, m) {
  const { w, h } = ROOMS.atelier;
  shell(b, m, w, h, { wall: "#e6e2d2", k: "br", panel: BLUE, trim: "#fffaf0", floor: "#c0a079", high: 3.5 });
  b.at(8.5, 0, 0, 0, 1, () => sash(b, m, 1.9, 1.3, 1.6, "#fffaf0"));
  b.at(0.15, 0, 0, 0, 1, () => racks(b));
  ladder(b, 4.98);
  wanted(b);
  bench(b);
  counter(b);
  onWest(b, 7.85, () => hut(b, m));
  onWest(b, 9.95, () => lockers(b));
  great(b, m);
  gnomery(b, m);
  cart(b, 12, 8);
  // On the floor: a yellow line one doesn't cross, and paint that ended up there.
  b.box(6.95, 1.32, 0.001, 3, 0.07, 0.006, YELLOW, "m", 0);
  for (const [x, y, r, c] of [[9.3, 4.4, 0.16, "#4a90d9"], [9.55, 4.55, 0.07, "#4a90d9"], [4.1, 8.6, 0.13, "#ff8a5a"], [9.9, 9.6, 0.1, "#4fae76"], [3.9, 8.85, 0.05, "#ff8a5a"]]) b.cyl(x, y, 0, r, r, 0.006, c, "gl", 14);
  if (m.dec) for (let i = 0; i < 34; i++) b.bulb(0.3 + i * 0.4, 0.14, 3.32 - Math.sin((i / 34) * Math.PI * 4) ** 2 * 0.2, i, 0.055);
}
