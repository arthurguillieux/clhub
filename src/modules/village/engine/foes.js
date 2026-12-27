import * as T from "three";
import { Batch, shade } from "./bricks";
import { bough } from "./nature";
import { WEAPONS } from "../domain/tower";

/** The tower's own people, and the weapons one meets them with. */

// ───────── Those who live on its floors ─────────

const eyes = (b, y, z, apart, r, c = "#1a1020") => {
  for (const s of [-1, 1]) b.sph(s * apart, y, z, r, c, "gl", 1, 0.7, 1.1, 10).sph(s * apart + r * 0.3, y + r * 0.62, z + r * 0.4, r * 0.32, "#ffffff", "m", 1, 1, 1, 7);
};
const leaning = (b, x, y, z, rx, rz, f) => b.mat(new T.Matrix4().makeTranslation(x, z, y).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz))), f);
/** What each is made of, seen at first glance: its body, its shade, its light. */
const OF = { feu: ["#ff8f4a", "#d95f22", "#ffd39a"], eau: ["#55b4ee", "#2f7fc4", "#b5e4ff"], nat: ["#6fdc6a", "#4fb452", "#a9f29a"], neu: ["#b3a9cf", "#83789f", "#e2dcf2"] };
/** Each looks to y > 0, its feet at 0. */
export const FOES = {
  slime(b, ty) {
    const [c, dim, light] = OF[ty];
    b.sph(0, 0, 0.42, 0.72, c, "gl", 1.1, 1, 0.82, 18).cyl(0, 0, 0, 0.78, 0.86, 0.12, dim, "gl", 18).sph(0, -0.05, 0.36, 0.42, light, "gl", 1, 1, 0.8, 12);
    b.sph(-0.26, 0.42, 0.78, 0.13, shade(light, 1.15), "gl", 1.3, 0.6, 0.8, 8);
    eyes(b, 0.68, 0.46, 0.22, 0.1);
    b.tor(0, 0.735, 0.3, 0.1, 0.02, "#1a1020", 0, "m", Math.PI, Math.PI);
  },
  bat(b, ty) {
    const c = ty == "neu" ? "#8a6bd1" : shade(OF[ty][1], 0.95);
    b.sph(0, 0, 1.5, 0.4, c, "m", 1, 0.95, 1, 14).sph(0, 0.2, 1.36, 0.25, ty == "neu" ? "#c6b5ef" : OF[ty][2], "m", 1, 0.8, 0.8, 10);
    for (const s of [-1, 1]) {
      leaning(b, s * 0.22, 0, 1.82, 0, -s * 0.3, () => b.cyl(0, 0, 0, 0.01, 0.13, 0.36, c, "m", 7));
      const w = [[s * 0.3, 0, 1.6], [s * 0.85, -0.05, 2.1], [s * 1.5, -0.2, 1.95], [s * 1.28, -0.12, 1.6], [s * 1.02, -0.05, 1.32], [s * 0.72, 0, 1.45], [s * 0.45, 0, 1.2]];
      b.poly(w, shade(c, 0.78)).poly([...w].reverse(), shade(c, 0.78));
      for (const i of [2, 4]) b.rod(w[1], w[i], 0.03, shade(c, 1.1));
      b.rod(w[0], w[1], 0.045, shade(c, 1.1)).cyl(s * 0.08, 0.36, 1.2, 0.03, 0.001, 0.12, "#ffffff", "m", 5);
    }
    eyes(b, 0.35, 1.56, 0.14, 0.075, "#ffd23f");
  },
  flamme(b, ty) {
    const [warm, hot, heart, glow] = { eau: ["#5cc8f0", "#3aa2e0", "#d2f3ff", "#1a5a90"], nat: ["#7ee08a", "#4fb860", "#e2ffc8", "#2a7038"] }[ty] ?? ["#ff8a3d", "#ff7a2d", "#ffd873", "#b04a10"];
    b.sph(0, 0, 0.62, 0.52, hot, "on", 1, 1, 1.1, 14).cyl(0, 0, 0.9, 0.02, 0.45, 0.85, warm, "on", 12).cyl(-0.28, 0, 0.8, 0.01, 0.2, 0.55, hot, "on", 8).cyl(0.3, 0, 0.75, 0.01, 0.17, 0.45, hot, "on", 8);
    b.sph(0, 0.2, 0.55, 0.38, heart, "on", 1, 0.95, 1.05, 12);
    eyes(b, 0.54, 0.66, 0.15, 0.075);
    b.halo(0, 0.2, 0.8, 3.4, glow);
  },
  skel(b, ty) {
    const c = "#ece5cf",
      d = "#cfc5a6";
    for (const s of [-1, 1]) b.rod([s * 0.13, 0, 0.05], [s * 0.14, 0, 0.62], 0.05, c, "m", 7).sph(s * 0.13, 0.07, 0.05, 0.09, c, "m", 1, 1.6, 0.6, 8).rod([s * 0.3, 0, 1.2], [s * 0.46, 0.12, 0.86], 0.045, c, "m", 7).rod([s * 0.46, 0.12, 0.86], [s * 0.42, 0.42, 0.98], 0.04, c, "m", 7);
    b.sph(0, 0, 0.66, 0.18, d, "m", 1.2, 0.8, 0.6, 9).rod([0, 0, 0.66], [0, 0, 1.3], 0.05, d);
    for (const z of [0.88, 1.0, 1.12]) b.tor(0, 0.02, z, 0.2, 0.032, c, Math.PI / 2 - 0.1);
    b.rod([-0.32, 0, 1.24], [0.32, 0, 1.24], 0.05, c);
    b.sph(0, 0.02, 1.62, 0.32, c, "m", 1, 1, 0.98, 14).box(-0.17, 0.02, 1.27, 0.34, 0.28, 0.15, c, "m", 0.05);
    for (const s of [-1, 1]) b.sph(s * 0.12, 0.26, 1.63, 0.095, "#1a1020", "m", 1, 0.7, 1.1, 9).sph(s * 0.12, 0.335, 1.63, 0.045, ty == "neu" ? "#ffd23f" : OF[ty][0], "on", 1, 1, 1, 7);
    for (const x of [-0.08, 0, 0.08]) b.box(x - 0.008, 0.295, 1.29, 0.016, 0.012, 0.11, "#6a6250", "m", 0);
    // A bone, for a club.
    leaning(b, 0.42, 0.44, 0.98, -0.5, -0.25, () => b.cyl(0, 0, -0.1, 0.045, 0.045, 0.8, c, "m", 7).sph(-0.05, 0, 0.72, 0.08, c, "m", 1, 1, 1, 8).sph(0.05, 0, 0.72, 0.08, c, "m", 1, 1, 1, 8));
  },
  shroom(b, ty) {
    b.cyl(0, 0, 0, 0.3, 0.38, 0.75, "#f1e4cc", "m", 14).cap(0, 0, 0.66, 0.78, { feu: "#e0475b", eau: "#3f86d2", nat: "#46a552" }[ty] ?? "#9a86b8", 0.5).cyl(0, 0, 0.6, 0.77, 0.6, 0.1, "#c99a8a", "m", 18);
    for (const [a, p, r] of [[0.3, 0.9, 0.13], [-0.7, 0.75, 0.11], [1.2, 0.6, 0.1], [0, 0.25, 0.14], [2.6, 0.8, 0.12], [-2, 0.7, 0.12]]) b.sph(Math.sin(a) * Math.sin(p) * 0.75, Math.cos(a) * Math.sin(p) * 0.75, 0.66 + Math.cos(p) * 0.75, r, "#ffffff", "m", 1, 1, 0.7, 9);
    eyes(b, 0.34, 0.42, 0.13, 0.07);
    for (let i = 0; i < 5; i++) b.sph(Math.sin(i * 1.7) * 0.95, Math.cos(i * 1.7) * 0.6, 0.5 + i * 0.22, 0.04, "#b9f07a", "on", 1, 1, 1, 6);
  },
  golem(b, ty) {
    const c = { feu: "#a8553a", eau: "#5a8fae" }[ty] ?? "#7f9a6a",
      s0 = "#87848f";
    for (const s of [-1, 1]) b.box(s * 0.36 - 0.24, -0.25, 0, 0.48, 0.52, 0.5, s0, "pl", 0.09).box(s * 0.86 - 0.23, -0.2, 0.5, 0.46, 0.46, 0.95, shade(s0, 0.92), "pl", 0.1).box(s * 0.88 - 0.29, -0.18, 0.18, 0.58, 0.58, 0.5, s0, "pl", 0.12);
    b.box(-0.68, -0.42, 0.45, 1.36, 0.86, 1.15, shade(s0, 1.05), "pl", 0.14).box(-0.36, -0.28, 1.55, 0.72, 0.62, 0.58, s0, "pl", 0.11);
    b.box(-0.7, -0.44, 1.5, 0.42, 0.88, 0.16, c, "m", 0.06).box(0.24, -0.44, 1.48, 0.46, 0.88, 0.18, c, "m", 0.06).sph(0.05, -0.02, 2.12, 0.33, c, "m", 1.1, 1, 0.35, 9).sph(-0.85, 0, 1.45, 0.25, c, "m", 1.1, 1, 0.45, 8);
    for (const s of [-1, 1]) b.box(s * 0.16 - 0.09, 0.33, 1.82, 0.18, 0.04, 0.1, OF[ty][2], "on", 0.02).halo(s * 0.16, 0.42, 1.86, 0.5, shade(OF[ty][1], 0.6));
    b.rod([-0.3, 0.45, 1.3], [0, 0.45, 1.05], 0.02, "#2a2836").rod([0, 0.45, 1.05], [-0.1, 0.45, 0.75], 0.02, "#2a2836");
  },
  boss(b, ty) {
    const c = { feu: "#c9305a", eau: "#2f6bc4", nat: "#3f8a4c" }[ty] ?? "#c9305a";
    b.sph(0, 0, 1.35, 1.35, c, "m", 1, 0.85, 1.05, 22).cyl(0, 0, 0, 1.3, 1.5, 0.9, shade(c, 0.45), "m", 20).sph(0, 0.5, 1.0, 0.86, shade(c, 1.35), "m", 1, 0.85, 0.9, 16);
    for (const s of [-1, 1]) {
      bough(b, [[s * 0.75, 0, 2.3], [s * 1.25, 0, 2.75], [s * 1.35, 0.1, 3.35], [s * 1.05, 0.2, 3.8]], 0.27, 0.03, "#f1e4cc", 9);
      b.sph(s * 1.42, 0.35, 0.95, 0.42, shade(c, 0.88), "m", 1, 1.1, 1, 12);
      for (const k of [-1, 0, 1]) leaning(b, s * 1.42 + k * 0.2, 0.75, 0.75, 1.9, 0, () => b.cyl(0, 0, 0, 0.001, 0.08, 0.32, "#f1e4cc", "m", 6));
      b.mat(new T.Matrix4().makeTranslation(s * 0.45, 1.78, 1.02).multiply(new T.Matrix4().makeRotationZ(s * 0.3)), () => b.sph(0, 0, 0, 0.21, "#ffe08a", "on", 1.25, 0.5, 0.75, 12).sph(0, 0.09, -0.02, 0.09, "#1a1020", "m", 0.6, 0.6, 1.3, 8).box(-0.32, -0.02, 0.12, 0.64, 0.14, 0.09, shade(c, 0.6), "m", 0.03));
      b.halo(s * 0.45, 1.15, 1.8, 1.3, "#a06a20");
    }
    b.sph(0, 1.12, 1.2, 0.42, "#1a1020", "m", 1.35, 0.3, 0.5, 12);
    for (const [x, u] of [[-0.35, 1], [-0.12, 1], [0.12, 1], [0.35, 1], [-0.24, -1], [0.24, -1]]) b.cyl(x, 1.24, u > 0 ? 1.18 : 1.05, u > 0 ? 0.055 : 0.001, u > 0 ? 0.001 : 0.055, 0.2, "#ffffff", "m", 6);
    // The keys of the floor, on its belt.
    b.tor(0, 0, 0.72, 1.36, 0.07, "#c9a04a", Math.PI / 2, "me").tor(0.75, 1.1, 0.55, 0.13, 0.025, "#ffd76a", 0, "me");
  },
};
export const foe = (k, ty) => {
  const b = new Batch();
  FOES[k](b, ty);
  return b.group();
};
/** How high their heads are. */
export const TALLS = { slime: 1.25, bat: 2.15, flamme: 1.85, skel: 2, shroom: 1.6, golem: 2.5, boss: 3.9 };

/** What the four carry, held by the grip, pointing up. */
export function arm(b, w, c) {
  if (w == "epee") b.box(-0.06, -0.018, 0.12, 0.12, 0.036, 0.85, "#dfeaf6", "me", 0.012).cyl(0, 0, 0.97, 0.001, 0.06, 0.16, "#dfeaf6", "me", 4).box(-0.2, -0.045, 0.05, 0.4, 0.09, 0.08, "#e8b84a", "me", 0.025).cyl(0, 0, -0.14, 0.036, 0.036, 0.2, "#33508f", "m", 8).sph(0, 0, -0.16, 0.055, "#e8b84a", "me");
  if (w == "baton") {
    b.cyl(0, 0, -0.55, 0.035, 0.045, 1.5, "#7a4d28", "wv", 8);
    for (let i = 0; i < 3; i++) b.at(0, 0, 0.92, (i * 4) / 3, 1, () => b.rod([0, 0, 0], [0.13, 0, 0.16], 0.022, "#7a4d28").rod([0.13, 0, 0.16], [0.07, 0, 0.36], 0.018, "#7a4d28"));
    b.sph(0, 0, 1.14, 0.12, "#ff8a3d", "on", 1, 1, 1.25, 10).sph(0, 0, 1.12, 0.07, "#fff0b0", "on", 1, 1, 1.3, 8).halo(0, 0, 1.16, 1.3, "#c05a1a");
  }
  if (w == "masse") {
    b.cyl(0, 0, -0.2, 0.035, 0.04, 0.85, "#7a4d28", "wv", 8).sph(0, 0, 0.78, 0.2, "#e6b83c", "me", 1, 1, 1, 12).sph(0, 0, 0.78, 0.1, "#5cc8f0", "on", 2.1, 2.1, 0.5, 10);
    for (let i = 0; i < 6; i++) b.at(0, 0, 0.78, (i * 4) / 6, 1, () => b.box(0.16, -0.025, -0.13, 0.1, 0.05, 0.26, "#f4cf62", "me", 0.02));
    b.halo(0, 0, 0.8, 0.9, "#2a7ba8");
  }
  if (w == "arc") {
    const p = [];
    for (let i = 0; i <= 12; i++) p.push([0, 0.26 - (i / 6 - 1) ** 2 * 0.3, -0.72 + i * 0.12]);
    for (let i = 0; i < 12; i++) b.rod(p[i], p[i + 1], 0.034 - Math.abs(i - 5.5) * 0.003, i > 4 && i < 7 ? "#5a3a20" : "#a8743c", "m", 6);
    b.rod(p[0], p[12], 0.007, "#f4efe0", "m", 4).rod([0, -0.32, 0], [0, 0.5, 0], 0.012, "#e8dcc0", "m", 5).cyl(0, 0.52, -0.03, 0.001, 0.03, 0.08, c, "on", 4);
  }
  if (w == "lasso") {
    b.cyl(0, 0, -0.18, 0.05, 0.045, 0.42, "#6b4428", "wv", 8).sph(0, 0, 0.26, 0.06, "#e8b84a", "me");
    for (const [i, r] of [0.2, 0.26, 0.31].entries()) b.tor(0, 0.05 + i * 0.05, 0.52, r, 0.028, i % 2 ? "#e0b06a" : "#c98f45", 0, "m");
  }
  if (w == "hache") {
    b.cyl(0, 0, -0.45, 0.04, 0.045, 1.45, "#6b4428", "wv", 8).box(-0.1, -0.05, 0.68, 0.2, 0.1, 0.26, "#3a3648", "me", 0.02);
    for (const s of [-1, 1]) b.poly([[s * 0.08, 0, 0.92], [s * 0.44, 0, 1.08], [s * 0.52, 0, 0.8], [s * 0.44, 0, 0.52], [s * 0.08, 0, 0.7]], "#d8dfeb", "me").rod([s * 0.45, 0, 1.07], [s * 0.52, 0, 0.8], 0.026, "#ff8a3d", "on").rod([s * 0.52, 0, 0.8], [s * 0.45, 0, 0.53], 0.026, "#ff8a3d", "on");
    b.halo(0, 0, 0.8, 1.1, "#a04a12");
  }
  if (w == "dague") b.box(-0.05, -0.016, 0.08, 0.1, 0.032, 0.48, "#cfe6f4", "me", 0.012).cyl(0, 0, 0.56, 0.001, 0.05, 0.14, "#cfe6f4", "me", 4).box(-0.13, -0.04, 0.02, 0.26, 0.08, 0.07, "#8a4fd0", "me", 0.02).cyl(0, 0, -0.16, 0.034, 0.034, 0.18, "#4a2f1c", "m", 8).sph(0, 0, -0.17, 0.05, "#5cc8f0", "on").halo(0, 0, 0.3, 0.7, "#2a7ba8");
  if (w == "grimoire") {
    b.box(-0.26, -0.07, -0.1, 0.52, 0.14, 0.66, "#5a2f98", "m", 0.03).box(-0.23, -0.055, -0.08, 0.5, 0.11, 0.62, "#f1e6cc", "m", 0.01).box(-0.27, -0.075, -0.1, 0.08, 0.15, 0.66, "#3f2170", "m", 0.02);
    b.tor(0.02, 0.08, 0.24, 0.13, 0.02, "#45e0b8", 0, "on").box(-0.1, 0.07, 0.225, 0.24, 0.02, 0.03, "#45e0b8", "on", 0).halo(0, 0.1, 0.24, 1, "#1d8a66");
  }
  return b;
}
/** What it is made of shows once it has changed: the same weapon, gilded, in its own light. */
export function weapon(k) {
  const { was, ty } = WEAPONS[k],
    c = { feu: "#ff8a3d", eau: "#5cc8f0", nat: "#6fdc8a", neu: "#ffe08a" }[ty],
    b = new Batch();
  arm(b, was ?? k, c);
  if (was) b.halo(0, 0, 0.55, 2, shade(c, 0.6)).tor(0, 0, 0.06, 0.13, 0.03, "#ffd76a", Math.PI / 2, "me").sph(0, 0, 0.98, 0.06, c, "on");
  const g = b.group();
  g.traverse((o) => (o.castShadow = false));
  return g;
}
