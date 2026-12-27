import * as T from "three";
import { blade, rock } from "./sword";

/** What is won at the arcade and with badges (domain/prizes.ts). Each is drawn on its cells, from their corner. */
const GOLD = "#f2c14a";
const NIGHT = "#23233a";
const crownTop = (b, x, y, z, s) => {
  b.cyl(x, y, z, 0.2 * s, 0.17 * s, 0.1 * s, GOLD, "me", 14);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047;
    b.cyl(x + Math.cos(a) * 0.17 * s, y + Math.sin(a) * 0.17 * s, z + 0.08 * s, 0, 0.055 * s, 0.17 * s, GOLD, "me", 5).sph(x + Math.cos(a) * 0.17 * s, y + Math.sin(a) * 0.17 * s, z + 0.27 * s, 0.03 * s, i % 2 ? "#ff5f7a" : "#5fb0ff", "gl", 1, 1, 1, 6);
  }
};

/** The sword of the Lost Woods, back in its rock. */
const planted = (b) => {
  b.at(0.5, 0.5, 0, 0, 0.62, () => rock(b));
  // The blade goes down into it: the drawing is turned over.
  const m = b.M;
  b.M = m.clone().multiply(new T.Matrix4().makeTranslation(0.5, 0.86, 0.5)).multiply(new T.Matrix4().makeScale(0.75, 0.75, 0.75)).multiply(new T.Matrix4().makeRotationX(Math.PI));
  blade(b);
  b.M = m;
  b.halo(0.5, 0.5, 0.8, 1.3, "#7a6420");
};

export const PRIZES_INSIDE = {
  epee: planted,
  neon: (b) => {
    b.box(0.1, 0.05, 0, 0.12, 0.3, 0.06, NIGHT).box(1.78, 0.05, 0, 0.12, 0.3, 0.06, NIGHT).box(0.14, 0.16, 0, 0.04, 0.06, 0.8, "#6b7086", "me", 0.01).box(1.82, 0.16, 0, 0.04, 0.06, 0.8, "#6b7086", "me", 0.01);
    b.box(0.05, 0.12, 0.75, 1.9, 0.1, 0.85, NIGHT, "gl", 0.05);
    for (const [x, z, w, h] of [
      [0.14, 0.83, 1.72, 0.04],
      [0.14, 1.48, 1.72, 0.04],
      [0.14, 0.83, 0.04, 0.69],
      [1.82, 0.83, 0.04, 0.69],
    ])
      b.box(x, 0.21, z, w, 0.04, h, "#ff5fbd", "on", 0.01);
    // A pad: its cross, its buttons
    b.box(0.42, 0.21, 1.12, 0.36, 0.05, 0.11, "#39ffb0", "on", 0.02).box(0.545, 0.21, 0.995, 0.11, 0.05, 0.36, "#39ffb0", "on", 0.02).sph(1.2, 0.24, 1.08, 0.09, "#ffe26a", "on").sph(1.5, 0.24, 1.27, 0.09, "#5fb0ff", "on").halo(1, 0.4, 1.2, 2.6, "#7a2f8a");
  },
  juke: (b) => {
    b.box(0.12, 0.1, 0, 0.76, 0.6, 1.05, "#8a2f3c", "gl", 0.06).cyl(0.5, 0.4, 0, 0.001, 0.001, 0.01, NIGHT);
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI - (i / 10) * Math.PI;
      b.box(0.5 + Math.cos(a) * 0.32 - 0.07, 0.1, 1.02 + Math.sin(a) * 0.32 - 0.07, 0.14, 0.6, 0.14, "#8a2f3c", "gl", 0.04).sph(0.5 + Math.cos(a) * 0.32, 0.72, 1.02 + Math.sin(a) * 0.32, 0.05, ["#ffe26a", "#ff8a3a", "#ff5fbd"][i % 3], "on", 1, 1, 1, 7);
    }
    for (const x of [0.16, 0.76]) b.box(x, 0.69, 0.12, 0.08, 0.05, 0.9, x < 0.5 ? "#39ffb0" : "#5fb0ff", "on", 0.02);
    b.box(0.3, 0.69, 0.78, 0.4, 0.04, 0.36, "#fff3d0", "on", 0.02).box(0.3, 0.69, 0.16, 0.4, 0.04, 0.5, NIGHT, "m", 0.02);
    for (let i = 0; i < 4; i++) b.box(0.34, 0.72, 0.22 + i * 0.11, 0.32, 0.02, 0.03, GOLD, "me", 0);
    b.halo(0.5, 0.9, 0.9, 2.4, "#8a4a20");
  },
  facettes: (b) => {
    b.cyl(0.5, 0.5, 0, 0.24, 0.3, 0.08, NIGHT, "gl", 18).cyl(0.5, 0.5, 0.06, 0.03, 0.03, 1.15, "#6b7086", "me", 8).sph(0.5, 0.5, 1.45, 0.29, "#aeb6cc", "me", 1, 1, 1, 18);
    for (let i = 0; i < 40; i++) {
      const z = 1 - (2 * (i + 0.5)) / 40,
        q = Math.sqrt(1 - z * z),
        a = i * 2.4;
      b.box(0.5 + Math.cos(a) * q * 0.28 - 0.035, 0.5 + Math.sin(a) * q * 0.28 - 0.035, 1.45 + z * 0.28 - 0.035, 0.07, 0.07, 0.07, ["#ff5fbd", "#ffe26a", "#39ffb0", "#8ec5ff"][i % 4], i % 2 ? "tw" : "tw2", 0.01);
    }
    b.halo(0.5, 0.5, 1.45, 2.8, "#6a5aa0");
  },
  trone: (b) => {
    b.box(0.1, 0.1, 0, 0.8, 0.8, 0.12, "#a5242f", "pl", 0.03).box(0.16, 0.16, 0.12, 0.68, 0.64, 0.34, GOLD, "me", 0.04).box(0.2, 0.22, 0.44, 0.6, 0.56, 0.12, "#a5242f", "pl", 0.05);
    b.box(0.16, 0.1, 0.12, 0.68, 0.14, 1.3, GOLD, "me", 0.05).box(0.24, 0.22, 0.6, 0.52, 0.05, 0.72, "#a5242f", "pl", 0.04);
    for (const x of [0.1, 0.78]) b.box(x, 0.2, 0.62, 0.12, 0.56, 0.1, GOLD, "me", 0.04).box(x + 0.02, 0.64, 0.12, 0.08, 0.1, 0.52, GOLD, "me", 0.02).sph(x + 0.06, 0.74, 0.7, 0.075, GOLD, "me");
    crownTop(b, 0.5, 0.17, 1.42, 1.1);
    b.halo(0.5, 0.4, 1.4, 1.5, "#8a6420");
  },
  lave: (b) =>
    b
      .box(0.22, 0.22, 0, 0.56, 0.56, 0.42, "#c98f5a")
      .cyl(0.5, 0.5, 0.42, 0.09, 0.17, 0.2, "#c9ced8", "me")
      .cyl(0.5, 0.5, 0.62, 0.17, 0.1, 0.28, "#ff6a8a", "on")
      .cyl(0.5, 0.5, 0.9, 0.09, 0.17, 0.36, "#ff8aa8", "on")
      .cyl(0.5, 0.5, 1.26, 0.04, 0.09, 0.13, "#c9ced8", "me")
      .sph(0.5, 0.62, 0.84, 0.075, "#ffe26a", "on")
      .sph(0.48, 0.61, 1.08, 0.055, "#ffe26a", "on")
      .halo(0.5, 0.5, 0.95, 2.2, "#a83a5a"),
  telescope: (b) => {
    for (const a of [0.5, 2.6, 4.7]) for (let i = 0; i < 7; i++) b.sph(0.5 + Math.cos(a) * (0.34 - i * 0.05), 0.5 + Math.sin(a) * (0.34 - i * 0.05), 0.04 + i * 0.14, 0.035, "#8a5a35", "m", 1, 1, 2.2, 6);
    b.sph(0.5, 0.5, 1, 0.09, GOLD, "me");
    for (let i = 0; i < 12; i++) b.sph(0.5, 0.2 + i * 0.055, 0.86 + i * 0.045, i > 8 ? 0.135 : i > 4 ? 0.11 : 0.085, i % 5 == 4 || i == 8 ? GOLD : "#3f5fa8", i % 5 == 4 || i == 8 ? "me" : "gl", 1, 1, 1, 12);
    b.sph(0.5, 0.88, 1.41, 0.1, "#a9d8ff", "gl");
  },
};
export const PRIZES_GARDEN = {
  epee: planted,
  fontaine: (b) => {
    b.cyl(1, 1, 0, 0.92, 0.96, 0.32, "#cfc8bb", "st", 24).cyl(1, 1, 0.3, 0.8, 0.8, 0.04, "#6fc3e8", "gl", 24).cyl(1, 1, 0.2, 0.1, 0.16, 0.75, "#cfc8bb", "st", 12).cyl(1, 1, 0.9, 0.46, 0.16, 0.16, "#cfc8bb", "st", 18).cyl(1, 1, 1.05, 0.38, 0.38, 0.03, "#6fc3e8", "gl", 18).cyl(1, 1, 1.05, 0.05, 0.08, 0.3, "#cfc8bb", "st", 9).sph(1, 1, 1.42, 0.1, "#bfe9ff", "gl");
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
      const a = i * 0.785,
        q = 0.42 + j * 0.06;
      b.sph(1 + Math.cos(a) * q, 1 + Math.sin(a) * q, 1.02 - j * j * 0.075, 0.035, "#d8f2ff", "gl", 1, 1, 1.6, 6);
    }
  },
  dindonor: (b) => {
    b.box(0.14, 0.14, 0, 0.72, 0.72, 0.42, "#e9e4d8", "st", 0.04).box(0.08, 0.08, 0.4, 0.84, 0.84, 0.08, "#cfc8bb", "st", 0.02).box(0.3, 0.86, 0.14, 0.4, 0.02, 0.16, GOLD, "me", 0);
    for (let i = 0; i < 9; i++) {
      const a = 0.25 + (i / 8) * 2.64;
      b.sph(0.5 + Math.cos(a) * 0.3, 0.3, 0.82 + Math.sin(a) * 0.32, 0.12, i % 2 ? GOLD : "#d99f2e", "me", 0.8, 0.3, 1.25, 8);
    }
    b.sph(0.5, 0.5, 0.8, 0.25, GOLD, "me", 1, 1.1, 1).sph(0.5, 0.68, 1.08, 0.11, GOLD, "me").cyl(0.5, 0.64, 0.86, 0.07, 0.1, 0.2, GOLD, "me", 9).sph(0.5, 0.8, 1.06, 0.045, "#ff8a3a", "gl", 0.8, 1.4, 0.7).sph(0.52, 0.8, 0.98, 0.035, "#d9343f", "gl", 1, 1, 1.7);
    for (const x of [0.45, 0.55]) b.sph(x, 0.77, 1.12, 0.018, "#1b1826").cyl(x + (x < 0.5 ? -0.03 : 0.03), 0.5, 0.48, 0.02, 0.02, 0.14, GOLD, "me", 6);
    b.halo(0.5, 0.5, 0.95, 1.6, "#8a6420");
  },
  lampions: (b) => {
    for (const x of [0.12, 2.88]) b.cyl(x, 0.5, 0, 0.1, 0.13, 0.1, "#33334a").cyl(x, 0.5, 0, 0.04, 0.05, 2.3, "#8a5a35", "m", 8);
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      b.box(0.12 + t * 2.76 - 0.06, 0.49, 2.25 - Math.sin(t * Math.PI) * 0.35, 0.12, 0.02, 0.02, "#33334a", "m", 0);
    }
    ["#ff5f7a", "#ffcc4a", "#39c98a", "#5fb0ff", "#b98aff"].forEach((c, i) => {
      const t = (i + 0.5) / 5,
        z = 2.07 - Math.sin(t * Math.PI) * 0.35;
      b.sph(0.12 + t * 2.76, 0.5, z, 0.17, c, "on", 1, 1, 0.88, 12).cyl(0.12 + t * 2.76, 0.5, z + 0.13, 0.05, 0.05, 0.04, NIGHT, "m", 8).halo(0.12 + t * 2.76, 0.5, z, 1.1, c);
    });
  },
  fusee: (b) => {
    b.cyl(1, 1, 0, 0.8, 0.85, 0.1, "#8d92a0", "st", 24).cyl(1, 1, 0.3, 0.42, 0.34, 0.5, "#f1ece0", "gl", 18).cyl(1, 1, 0.8, 0.4, 0.42, 0.7, "#f1ece0", "gl", 18).cyl(1, 1, 1.5, 0.27, 0.4, 0.4, "#f1ece0", "gl", 18).cyl(1, 1, 1.9, 0.02, 0.27, 0.45, "#e8404d", "gl", 18).cyl(1, 1, 0.12, 0.22, 0.3, 0.2, NIGHT, "me", 14);
    b.tor(1, 1, 0.72, 0.41, 0.03, "#e8404d");
    for (const a of [0.785, 2.356, 3.927, 5.498]) for (let i = 0; i < 5; i++) b.box(1 + Math.cos(a) * (0.4 + i * 0.06) - 0.05, 1 + Math.sin(a) * (0.4 + i * 0.06) - 0.05, 0.1, 0.1, 0.1, 0.72 - i * 0.12, "#e8404d", "gl", 0.02);
    b.sph(1, 1.38, 1.25, 0.15, GOLD, "me", 1, 0.45, 1).sph(1, 1.42, 1.25, 0.11, "#7fd0ff", "on", 1, 0.45, 1).halo(1, 1.3, 1.25, 1.1, "#2f6a9a");
  },
};
