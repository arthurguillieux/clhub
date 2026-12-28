import * as T from "three";
import { Batch } from "./bricks";
import { fox, hedgehog } from "./creatures";
import { pine } from "./nature";

/** What one finds for the album (domain/souvenirs.ts): each as it lies on the ground, about half a cell wide; and those one only keeps a picture of. */

const GOLD = "#e8b43c";
const tilted = (b, x, y, z, rx, ry, rz, f) => b.mat(new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)), f);

/** A heart standing up, `w` wide, facing the eye; `d` thick, a little plump. */
const heart = (b, w, d, c) => {
  const pts = Array.from({ length: 26 }, (_, i) => {
    const t = (i / 26) * 6.283;
    return [(16 * Math.sin(t) ** 3 * w) / 34, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) * (w / 34)];
  });
  const ring = (k, y) => pts.map(([x, z]) => [x * k, y, z * k]);
  const rings = [ring(0.8, d / 2), ring(1, d * 0.12), ring(1, -d * 0.12), ring(0.8, -d / 2)];
  const mid = [0, d / 2, -w * 0.05];
  pts.forEach((_, i) => {
    const j = (i + 1) % pts.length;
    b.poly([rings[0][j], rings[0][i], mid], c, "gl").poly([rings[3][i], rings[3][j], [0, -d / 2, -w * 0.05]], c, "gl");
    for (let r = 0; r < 3; r++) b.poly([rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]], c, "gl");
  });
};

const THINGS = {
  gland: (b) => tilted(b, 0, 0, 0.2, 0.25, 0, 0.5, () => b.sph(0, 0, 0, 0.13, "#c98a45", "gl", 1, 1, 1.35, 12).cyl(0, 0, -0.21, 0.02, 0.01, 0.05, "#8a5a2c", "m", 6).cap(0, 0, 0.05, 0.155, "#7a5230", 0.5).cyl(0, 0, 0.19, 0.018, 0.022, 0.09, "#7a5230", "m", 6)),
  galet: (b) => tilted(b, 0, 0, 0.2, -0.45, 0.2, 0, () => heart(b, 0.42, 0.16, "#8fa3b5")),
  bateau: (b) => {
    const W = "#fdfaf2",
      S = "#dfe3ea";
    for (const s of [-1, 1]) b.poly([[-0.3, 0, 0.2], [0.3, 0, 0.2], [0.17, s * 0.12, 0.02], [-0.17, s * 0.12, 0.02]], s > 0 ? W : S).poly([[-0.3, 0, 0.2], [0.3, 0, 0.2], [0, s * 0.13, 0.16]], s > 0 ? S : W);
    b.poly([[-0.14, 0, 0.14], [0.14, 0, 0.14], [0, 0, 0.42]], W).poly([[0, 0.012, 0.14], [0.14, 0.012, 0.14], [0, 0.012, 0.42]], S);
  },
  cerfvolant: (b) =>
    tilted(b, 0, 0, 0.3, -0.7, 0.4, 0, () => {
      const p = [[0, 0, 0.32], [0.24, 0, 0.08], [0, 0, -0.36], [-0.24, 0, 0.08]],
        c = ["#ff5f6d", "#ffcc4a", "#39c98a", "#5fb0ff"];
      p.forEach((q, i) => b.poly([q, p[(i + 1) % 4], [0, 0.02, 0.08]], c[i]));
      b.box(-0.01, -0.02, -0.36, 0.02, 0.02, 0.68, "#7a5535", "m", 0).box(-0.24, -0.02, 0.07, 0.48, 0.02, 0.02, "#7a5535", "m", 0);
      for (let i = 0; i < 4; i++) b.sph(Math.sin(i * 1.6) * 0.06, 0.02, -0.45 - i * 0.09, 0.035, c[i], "m", 1.5, 0.6, 0.8, 6);
    }),
  bocal: (b) => {
    b.cyl(0, 0, 0.02, 0.15, 0.15, 0.3, "#8fc3d6", "gs", 16).tor(0, 0, 0.3, 0.148, 0.012, "#f4fbff", Math.PI / 2, "gl").tor(0, 0, 0.37, 0.112, 0.014, "#f4fbff", Math.PI / 2, "gl").cyl(0, 0, 0, 0.15, 0.15, 0.03, "#a9c8d4", "gl", 16).cyl(0, 0, 0.32, 0.11, 0.14, 0.05, "#a9c8d4", "gs", 16);
    tilted(b, 0.22, 0.05, 0.05, 1.1, 0, 0.3, () => b.cyl(0, 0, 0, 0.12, 0.12, 0.04, "#8d92a0", "me", 14));
    for (const [x, y, z] of [[-0.05, 0.02, 0.12], [0.06, -0.04, 0.2], [0, 0.06, 0.25], [0.03, 0.02, 0.45]]) b.sph(x, y, z, 0.026, "#f2ff5c", "tw", 1, 1, 1, 6).halo(x, y, z, 0.5, "#8aa020");
  },
  cle: (b) => tilted(b, 0, 0, 0.07, Math.PI / 2 - 0.2, 0, 0.6, () => b.tor(0, 0, 0.2, 0.095, 0.028, "#b5713a", 0, "me").box(-0.022, -0.022, -0.24, 0.044, 0.044, 0.36, "#b5713a", "me", 0.01).box(0.01, -0.02, -0.23, 0.12, 0.04, 0.05, "#b5713a", "me", 0.01).box(0.01, -0.02, -0.14, 0.09, 0.04, 0.045, "#b5713a", "me", 0.01)),
  jeton: (b) => tilted(b, 0, 0, 0.17, 1.15, 0, 0.3, () => b.cyl(0, 0, -0.025, 0.17, 0.17, 0.05, "#c9a03f", "me", 26).tor(0, 0, 0.028, 0.14, 0.014, "#ffe08a", Math.PI / 2, "me").box(-0.055, -0.055, 0.02, 0.11, 0.11, 0.02, "#7a3bd0", "gl", 0.01).box(-0.02, -0.1, 0.02, 0.04, 0.2, 0.012, "#7a3bd0", "gl", 0)),
  as: (b) =>
    tilted(b, 0, 0, 0.24, -0.5, 0.25, 0, () => {
      b.box(-0.17, -0.008, -0.24, 0.34, 0.016, 0.48, "#fffdf6", "gl", 0.006);
      b.at(0, 0.008, 0, 0, 1, () => heart(b, 0.19, 0.014, "#e0293a"));
      for (const [x, z] of [[-0.125, 0.185], [0.125, -0.185]]) b.sph(x, 0.012, z, 0.022, "#e0293a", "gl", 1, 0.2, 1, 6);
    }),
  moufle: (b) => tilted(b, 0, 0, 0.13, -1.05, 0.5, 0, () => b.sph(0, 0, 0.1, 0.15, "#d9343f", "sn", 0.95, 0.55, 1.35, 14).sph(0.15, 0, 0.02, 0.07, "#d9343f", "sn", 0.9, 0.7, 1.4, 9).cyl(0, 0, -0.17, 0.13, 0.13, 0.12, "#fff4e6", "sn", 14).box(-0.05, 0.075, 0.08, 0.1, 0.015, 0.03, "#fff4e6", "m", 0).box(-0.015, 0.075, 0.045, 0.03, 0.015, 0.1, "#fff4e6", "m", 0)),
  plume: (b) =>
    tilted(b, 0, 0, 0.14, -0.6, 0.5, 0.35, () => {
      for (let i = 0; i < 9; i++) {
        const z = -0.14 + i * 0.055,
          w = Math.sin(((i + 1) / 10) * Math.PI) * 0.1;
        for (const s of [-1, 1]) b.poly([[0, 0, z], [s * w, 0.012 * s, z + 0.055], [s * w * 0.8, 0.012 * s, z + 0.1], [0, 0, z + 0.06]], i % 3 == 2 ? "#7a4a28" : i > 6 ? GOLD : "#b8743a");
      }
      b.cyl(0, 0, -0.27, 0.006, 0.011, 0.64, "#f4ead8", "m", 6);
    }),
  carotte: (b) =>
    tilted(b, 0, 0, 0.1, 1.35, 0, 0.5, () => {
      b.cyl(0, 0, -0.3, 0.085, 0.012, 0.42, "#ff7a29", "m", 12).sph(0, 0, 0.12, 0.085, "#ff7a29", "m", 1, 1, 0.5, 10);
      for (const [x, y] of [[0, 0], [0.05, 0.03], [-0.05, 0.02], [0, -0.05]]) b.cyl(x, y, 0.14, 0.012, 0.02, 0.17, "#4f9a4a", "m", 5);
    }),
};
export const thing = (k) => {
  const b = new Batch();
  THINGS[k](b);
  return b.group();
};
/** On the ground, with something that shines, so that a sharp eye sees it. */
export const lyingThing = (k) => {
  const G = thing(k),
    b = new Batch();
  for (const r of [0, Math.PI / 2]) tilted(b, 0.05, 0, 0.62, 0, 0, r, () => b.slab([[-0.13, 0, 0], [0, 0, 0.025], [0.13, 0, 0], [0, 0, -0.025]], 0.004, "#fff6cf", "tw"));
  b.halo(0.05, 0, 0.62, 0.8, "#c9a03f").halo(0, 0, 0.15, 1.5, "#8a6a20");
  G.add(b.group());
  const around = new T.Mesh(new T.SphereGeometry(0.6, 8, 6), new T.MeshBasicMaterial({ visible: false }));
  around.position.y = 0.3;
  G.add(around);
  return G;
};

const bow = (b, colors, r, w) => colors.forEach((c, i) => b.tor(0, 0, 0, r - i * w, w * 0.52, c, 0, "on", Math.PI));
/** The moments, as small scenes. */
const SCENES = {
  // Without what makes them easier to touch: their picture would be of that.
  renard: () => fox().userData.I,
  herisson: () => hedgehog().userData.I,
  panorama: () => {
    const b = new Batch();
    b.sph(0, 0, 0, 1.55, "#6fa850", "m", 1, 1, 0.09, 24);
    [["#f4d7a0", "#c94f3d", -0.7, 0.4], ["#bcd6ea", "#3f5f86", 0.55, 0.75], ["#f0b9a8", "#5a8f5a", 0.2, -0.5]].forEach(([w, r, x, y]) =>
      b.at(x, y, 0.02, 0, 1, () => b.box(-0.25, -0.2, 0, 0.5, 0.4, 0.36, w, "pl", 0.02).slab([[-0.3, 0.26, 0.34], [0.3, 0.26, 0.34], [0.3, 0, 0.62], [-0.3, 0, 0.62]], 0.03, r).slab([[-0.3, -0.26, 0.34], [0.3, -0.26, 0.34], [0.3, 0, 0.62], [-0.3, 0, 0.62]], 0.03, r).pane(-0.12, 0.21, 0.08, 0.24, 0.2, "on", "#ffd98a")),
    );
    for (const [x, y, s] of [[-1.05, -0.2, 0.34], [1.15, 0, 0.38], [-0.35, -0.85, 0.36], [0.9, -0.75, 0.3]]) pine(b, x, y, s, 0, 0);
    return b.group();
  },
  voeu: () => {
    const b = new Batch();
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 + Math.PI / 2,
        p = (t, r) => [Math.cos(t) * r, 0, Math.sin(t) * r];
      for (const s of [-1, 1]) b.poly([p(a, 0.5), p(a + (s * Math.PI) / 5, 0.21), [0, 0.12, 0], [0, 0, 0]], s > 0 ? "#ffe27a" : "#ffd04a", "on");
    }
    ["#fff3bf", "#ffe08a", "#ffc95a"].forEach((c, i) => b.poly([[0.12 - i * 0.08, -0.05, 0.3 - i * 0.12], [0.2 - i * 0.08, -0.05, 0.16 - i * 0.12], [1.35 - i * 0.25, -0.05, 0.95 - i * 0.18]], c, "on"));
    return b.group();
  },
  billet: () => {
    const b = new Batch();
    // A ticket of card, punched, with a locomotive on it.
    tilted(b, 0, 0, 0.6, 0.12, -0.16, -0.2, () => {
      b.box(-0.95, -0.03, -0.5, 1.9, 0.06, 1, "#f6d98a", "m", 0.04).box(-0.86, 0.025, -0.41, 1.72, 0.012, 0.82, "#fff3cf", "m", 0.02);
      b.box(-0.86, 0.03, 0.25, 1.72, 0.014, 0.16, "#17443a", "m", 0);
      b.box(-0.5, 0.03, -0.13, 0.66, 0.04, 0.22, "#2f7d57", "m", 0.03).box(-0.62, 0.03, -0.13, 0.26, 0.05, 0.36, "#2f7d57", "m", 0.02).box(-0.68, 0.03, 0.2, 0.38, 0.055, 0.05, "#d8503f", "m", 0.01).box(0.02, 0.03, 0.06, 0.1, 0.04, 0.15, "#26262e", "m", 0.01);
      for (const x of [-0.5, -0.24, 0.04]) b.rod([x, 0.03, -0.17], [x, 0.08, -0.17], 0.09, "#26262e", "m", 14);
      for (const [x, z] of [[0.52, 0.08], [0.68, -0.12], [0.46, -0.24]]) b.rod([x, 0.02, z], [x, 0.045, z], 0.055, "#3b2f4a", "m", 14);
    });
    return b.group();
  },
  arc: () => {
    const b = new Batch();
    bow(b, ["#ff5f6d", "#ff9a4d", "#ffd94d", "#5fd08a", "#5fb0ff", "#a07af0"], 1, 0.085);
    for (const s of [-1, 1]) for (const [x, z, r] of [[0, 0, 0.24], [0.2, 0.02, 0.17], [-0.2, 0, 0.18], [0.04, 0.14, 0.17]]) b.sph(s * 0.8 + x, 0.05, z, r, "#ffffff", "sn", 1, 0.7, 0.8, 10);
    return b.group();
  },
  aurore: () => {
    const b = new Batch();
    for (let i = 0; i < 26; i++) {
      const x = -1.1 + i * 0.086,
        z = Math.sin(i * 0.5) * 0.16 + 0.55,
        h = 0.55 + Math.sin(i * 0.9) * 0.16;
      b.box(x, Math.sin(i * 0.5) * 0.2, z, 0.075, 0.02, h * 0.5, "#5ff0a8", "on", 0).box(x, Math.sin(i * 0.5) * 0.2, z + h * 0.5, 0.075, 0.02, h * 0.5, "#7a7af0", "on", 0);
    }
    b.sph(0, 0, 0, 1.2, "#e6ecfb", "sn", 1, 0.5, 0.12, 18);
    for (const [x, s] of [[-0.85, 0.24], [-0.4, 0.3], [0.45, 0.26], [0.9, 0.29]]) pine(b, x, 0.25, s, 1, 0);
    return b.group();
  },
};
export const keepsake = (k) => (SCENES[k] ? SCENES[k]() : thing(k));
export const isScene = (k) => !!SCENES[k];
