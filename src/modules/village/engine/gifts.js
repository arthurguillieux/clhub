import * as T from "three";
import { Batch } from "./bricks";

/** What the chests bring (domain/chests.ts), and the chest itself. Each piece is drawn on its cells, from their corner. */
const WOOD = "#a8703f";
const PALE = "#d09a63";
const GOLD = "#f2c14a";

/** A small bird, looking south; `c` its back, `v` its belly. */
const bird = (b, x, y, z, s, c, v = "#fff3e0", turn = 0) =>
  b.at(x, y, z, turn, s, () =>
    b
      .sph(0, 0, 0.11, 0.1, c, "m", 1, 1.35, 1, 10)
      .sph(0, 0.05, 0.09, 0.085, v, "m", 0.95, 1.1, 0.9, 10)
      .sph(0, 0.1, 0.23, 0.075, c, "m", 1, 1, 1, 10)
      .cyl(0, 0.18, 0.2, 0.002, 0.022, 0.05, "#f0a93a", "m", 5)
      .sph(-0.04, 0.165, 0.25, 0.013, "#1b1826", "gl", 1, 1, 1, 6)
      .sph(0.04, 0.165, 0.25, 0.013, "#1b1826", "gl", 1, 1, 1, 6)
      .box(-0.035, -0.26, 0.11, 0.07, 0.16, 0.025, c, "m", 0.008)
      .cyl(-0.03, 0.02, 0, 0.008, 0.008, 0.04, "#d98a3a", "m", 4)
      .cyl(0.03, 0.02, 0, 0.008, 0.008, 0.04, "#d98a3a", "m", 4),
  );
const roofed = (b, x, y, z, w, d, h, col) =>
  b
    .slab([[x - w / 2, y + d / 2, z], [x + w / 2, y + d / 2, z], [x + w / 2, y, z + h], [x - w / 2, y, z + h]], 0.045, col)
    .slab([[x - w / 2, y - d / 2, z], [x + w / 2, y - d / 2, z], [x + w / 2, y, z + h], [x - w / 2, y, z + h]], 0.045, col);

export const GIFTS_INSIDE = {
  maquette: (b) => {
    for (const x of [0.1, 1.76]) for (const y of [0.12, 0.76]) b.box(x, y, 0, 0.12, 0.12, 0.62, WOOD);
    b.box(0.03, 0.05, 0.6, 1.94, 0.9, 0.09, PALE).box(0.1, 0.12, 0.68, 1.8, 0.76, 0.04, "#7fc08a", "m", 0.01).box(0.1, 0.46, 0.7, 1.8, 0.09, 0.03, "#e6d9bd", "m", 0.005).box(0.62, 0.12, 0.7, 0.08, 0.76, 0.03, "#e6d9bd", "m", 0.005).box(1.32, 0.12, 0.7, 0.08, 0.76, 0.03, "#e6d9bd", "m", 0.005);
    b.cyl(1.01, 0.5, 0.72, 0.2, 0.21, 0.1, "#fbf7ee", "m", 18).cap(1.01, 0.5, 0.81, 0.19, "#8fd8e8", 0.5, 0, "gl").sph(1.01, 0.5, 1.02, 0.022, GOLD, "me");
    for (const [x, y, c, r] of [[0.2, 0.18, "#f1ece0", "#b5402e"], [0.4, 0.66, "#ea98a6", "#3f6b8f"], [0.2, 0.66, "#322f30", "#262426"], [1.5, 0.18, "#7fb0dd", "#6d4a8a"], [1.72, 0.2, "#ecd27a", "#5f7f4a"], [1.55, 0.66, "#c76b4a", "#3a3a46"]]) {
      b.box(x, y, 0.72, 0.15, 0.13, 0.1, c, "m", 0.008);
      roofed(b, x + 0.075, y + 0.065, 0.81, 0.19, 0.18, 0.07, r);
      b.box(x + 0.05, y + 0.128, 0.74, 0.04, 0.006, 0.05, "#ffe3a0", "on", 0);
    }
    for (const [x, y] of [[0.5, 0.2], [0.14, 0.42], [1.24, 0.2], [1.26, 0.8], [0.76, 0.8], [1.84, 0.76]]) b.cyl(x, y, 0.72, 0, 0.045, 0.14, "#2c6b4a", "m", 7);
    b.halo(1.01, 0.5, 0.9, 1, "#2f7a6a");
  },
  cage: (b) => {
    const c = "#e2b04a";
    b.cyl(0.5, 0.5, 0, 0.2, 0.25, 0.06, c, "me", 18).cyl(0.5, 0.5, 0.05, 0.025, 0.025, 0.72, c, "me", 8).cyl(0.5, 0.5, 0.76, 0.31, 0.29, 0.07, c, "me", 20);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283;
      b.cyl(0.5 + Math.cos(a) * 0.29, 0.5 + Math.sin(a) * 0.29, 0.82, 0.008, 0.008, 0.52, c, "me", 4);
      for (let j = 0; j < 4; j++) {
        const u = ((j + 0.5) / 4) * 1.5708;
        b.sph(0.5 + Math.cos(a) * 0.29 * Math.cos(u), 0.5 + Math.sin(a) * 0.29 * Math.cos(u), 1.34 + Math.sin(u) * 0.27, 0.013, c, "me", 1, 1, 2.4, 5);
      }
    }
    b.tor(0.5, 0.5, 1.08, 0.29, 0.01, c, Math.PI / 2, "me").tor(0.5, 0.5, 1.34, 0.29, 0.013, c, Math.PI / 2, "me").tor(0.5, 0.5, 1.68, 0.05, 0.012, c, 0, "me");
    b.box(0.24, 0.49, 1.02, 0.52, 0.02, 0.02, "#8a5a36", "m", 0.005);
    bird(b, 0.42, 0.5, 1.04, 0.95, "#ffd23f", "#fff0b0");
    bird(b, 0.6, 0.5, 1.04, 0.85, "#5fb0ff", "#ffffff");
  },
};

export const GIFTS_GARDEN = {
  drapeau: (b) => {
    const c = "#39ffb0";
    b.cyl(0.5, 0.5, 0, 0.17, 0.2, 0.1, "#d9d4ca", "m", 14).cyl(0.5, 0.5, 0.08, 0.028, 0.035, 2.5, "#f1ece0", "me", 8).sph(0.5, 0.5, 2.62, 0.06, GOLD, "me");
    // The flag, in the wind; a house on it.
    for (let i = 0; i < 10; i++) b.box(0.53 + i * 0.09, 0.48 + Math.sin(i * 0.75) * 0.055, 1.86 - i * 0.008, 0.1, 0.03, 0.62, c, "m", 0.004);
    for (const [x, z, w, h] of [[0.86, 1.98, 0.3, 0.2], [0.84, 2.18, 0.34, 0.05], [0.9, 2.23, 0.22, 0.05], [0.96, 2.28, 0.1, 0.05]]) for (const y of [0.4, 0.565]) b.box(x, y, z, w, 0.02, h, "#0c0c14", "m", 0);
  },
  paillasson: (b) => {
    b.box(0.04, 0.16, 0.02, 0.92, 0.68, 0.05, "#a9713f", "pl", 0.015).box(0.11, 0.23, 0.035, 0.78, 0.54, 0.045, "#e6d2ad", "pl", 0.01).box(0.15, 0.27, 0.04, 0.7, 0.46, 0.048, "#a9713f", "pl", 0.01);
    // A little house, in the middle of the mat.
    b.box(0.4, 0.5, 0.05, 0.2, 0.15, 0.045, "#e6d2ad", "pl", 0);
    for (let i = 0; i < 4; i++) b.box(0.35 + i * 0.035, 0.46 - i * 0.035, 0.05, 0.3 - i * 0.07, 0.04, 0.045, "#e6d2ad", "pl", 0);
  },
  nichoir: (b, i, m) => {
    b.cyl(0.5, 0.5, 0, 0.045, 0.06, 1.15, WOOD, "m", 8).box(0.29, 0.31, 1.12, 0.42, 0.38, 0.46, "#4a90d9", "m", 0.02).cyl(0.5, 0.5, 1.12, 0.001, 0.001, 0.01, WOOD);
    roofed(b, 0.5, 0.5, 1.55, 0.58, 0.58, 0.24, PALE);
    if (m.snow) roofed(b, 0.5, 0.5, 1.61, 0.5, 0.4, 0.2, "#ffffff");
    b.sph(0.5, 0.69, 1.4, 0.085, "#1b1826", "m", 1, 0.12, 1, 14).box(0.48, 0.69, 1.23, 0.035, 0.14, 0.03, WOOD, "m", 0.005);
    bird(b, 0.5, 0.8, 1.255, 0.8, "#e8604d", "#ffe2c0");
  },
  mangeoire: (b, i, m) => {
    b.cyl(0.5, 0.5, 0, 0.045, 0.06, 0.95, WOOD, "m", 8).box(0.12, 0.16, 0.93, 0.76, 0.68, 0.05, PALE).box(0.12, 0.16, 0.97, 0.76, 0.04, 0.05, WOOD, "m", 0.008).box(0.12, 0.8, 0.97, 0.76, 0.04, 0.05, WOOD, "m", 0.008);
    for (const x of [0.16, 0.8]) for (const y of [0.2, 0.76]) b.box(x, y, 0.97, 0.04, 0.04, 0.5, WOOD, "m", 0.005);
    roofed(b, 0.5, 0.5, 1.45, 0.94, 0.94, 0.27, "#8a5a35");
    if (m.snow) roofed(b, 0.5, 0.5, 1.53, 0.84, 0.64, 0.2, "#ffffff");
    for (let n = 0; n < 12; n++) b.sph(0.34 + (n % 4) * 0.1, 0.42 + ((n / 4) | 0) * 0.08, 0.995, 0.022, n % 2 ? "#e8b33a" : "#8a6a3a", "m", 1, 1, 0.7, 5);
    bird(b, 0.3, 0.64, 0.98, 0.85, "#4a90d9", "#fff3e0", 0.3);
    bird(b, 0.69, 0.62, 0.98, 0.8, "#6fae55", "#ffe9a0", -0.5);
  },
  bainoiseaux: (b, i, m) => {
    const c = "#d9d4ca";
    b.cyl(0.5, 0.5, 0, 0.24, 0.29, 0.1, c, "m", 18).cyl(0.5, 0.5, 0.1, 0.085, 0.13, 0.5, c, "m", 14).cyl(0.5, 0.5, 0.58, 0.41, 0.15, 0.16, c, "m", 22).tor(0.5, 0.5, 0.74, 0.4, 0.035, c);
    b.cyl(0.5, 0.5, 0.7, 0.385, 0.385, 0.03, m.snow ? "#cfe9f5" : "#5fc4e4", "gl", 22);
    bird(b, 0.76, 0.3, 0.76, 0.85, "#e8604d", "#ffe2c0", -0.6);
    bird(b, 0.42, 0.56, 0.69, 0.75, "#8f57c9", "#f1e6ff", 0.7);
  },
};

const BODY = "#9a5b2c";
const DARK = "#6f3d1c";
const TRIM = "#ffcc4a";

/** The chest at one's door: its box, and its lid that turns around its hinges. South is its front. */
export function chestModel() {
  const box = new Batch();
  box.box(-0.62, -0.42, 0.03, 1.24, 0.84, 0.5, BODY, "wh", 0.05).box(-0.55, -0.35, 0.5, 1.1, 0.7, 0.035, "#2a1608", "m", 0.01);
  for (const x of [-0.66, -0.07, 0.52]) box.box(x, -0.45, 0, 0.14, 0.9, 0.55, x === -0.07 ? DARK : TRIM, x === -0.07 ? "m" : "me", 0.03);
  box.box(-0.66, -0.45, 0, 1.32, 0.9, 0.08, TRIM, "me", 0.03);
  const lid = new Batch();
  // Rounded, in slats; its hinge is at its own origin.
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI;
    lid.box(-0.62, 0.42 - Math.cos(a) * 0.37 - 0.085, Math.sin(a) * 0.27 - 0.01, 1.24, 0.17, 0.08, BODY, "wh", 0.03);
    for (const x of [-0.66, 0.52]) lid.box(x, 0.42 - Math.cos(a) * 0.38 - 0.09, Math.sin(a) * 0.29, 0.14, 0.18, 0.09, TRIM, "me", 0.03);
  }
  lid.box(-0.62, 0.02, -0.01, 1.24, 0.8, 0.1, BODY, "wh", 0.03).box(-0.1, 0.8, -0.13, 0.2, 0.09, 0.26, TRIM, "me", 0.03).sph(0, 0.9, 0, 0.035, "#2a1608");
  const G = new T.Group();
  const top = lid.group();
  top.position.set(0, 0.54, -0.42);
  const glow = new Batch().halo(0, 0, 0.75, 2.2, "#b8862c").group();
  G.add(box.group(), top, glow);
  G.userData = { lid: top, glow };
  return G;
}
