import * as T from "three";
import { GARDEN } from "../domain/catalog";
import { yardSizeOf } from "../domain/house";
import { Batch } from "./bricks";
import { FESTIVE_GARDEN } from "./festive";
import { PRIZES_GARDEN } from "./prizes";
import { WD, dyeOf, pieceColor } from "./furniture";
import { GIFTS_GARDEN } from "./gifts";
import { gnome } from "./gnome";
import { lampPost, leafyTree, pine, pumpkin, snowman } from "./nature";

/* jardin */
export const GARDEN_PIECES = {
  sapin: { x3: (b, i, m, h) => pine(b, 0.5, 0.5, 0.95, m.snow, h.lights && m.dec == "noel", undefined, 0.78) },
  arbre: { x3: (b, i, m) => (m.snow ? pine(b, 0.5, 0.5, 1.15, 1, 0, "#3f7a55", 0.64) : leafyTree(b, 0.5, 0.5, 1, m.leaf, undefined, 0.74)) },
  buisson: {
    x3: (b, i, m) => {
      for (const [x, y, q] of [
        [0.35, 0.45, 0.3],
        [0.65, 0.5, 0.33],
        [0.5, 0.7, 0.27],
      ])
        b.sph(x, y, q * 0.8, q, m.snow ? "#e9f0fa" : m.leaf, "m", 1, 1, 0.9, 9);
    },
  },
  banc: {
    x3: (b) => {
      for (const x of [0.15, 1.7]) b.box(x, 0.3, 0, 0.12, 0.45, 0.4, "#33334a", "me");
      for (let i = 0; i < 3; i++) b.box(0.05, 0.28 + i * 0.17, 0.4, 1.9, 0.14, 0.07, WD);
      b.box(0.05, 0.22, 0.6, 1.9, 0.06, 0.13, WD).box(0.05, 0.2, 0.8, 1.9, 0.06, 0.13, WD);
    },
  },
  terrasse: { x3: (b) => b.box(0, 0, 0, 3, 2, 0.13, "#9a6a42", "wh", 0.01) },
  salonext: {
    x3: (b, i) => {
      const q = pieceColor(i.c);
      b.box(0.1, 0.05, 0.12, 1.8, 0.6, 0.25, "#3a3836")
        .box(0.14, 0.1, 0.36, 1.7, 0.5, 0.14, q, "m", 0.06)
        .box(0.1, 0.02, 0.36, 1.8, 0.16, 0.4, q, "m", 0.07)
        .cyl(1, 1.4, 0.12, 0.36, 0.36, 0.3, "#3a3836", "m", 18)
        .cyl(1, 1.4, 0.42, 0.42, 0.42, 0.05, "#d9b48a", "m", 18)
        .halo(1, 1.4, 0.7, 1.3, "#a8702a")
        .cyl(1, 1.4, 0.47, 0.05, 0.05, 0.12, "#ffe3a0", "on", 8);
    },
  },
  bassin: {
    x3: (b, i, m) => {
      b.box(0, 0, 0, 4, 2, 0.16, "#e6ded0", "pv")
        .box(0.25, 0.25, 0.1, 3.5, 1.5, 0.09, m.snow ? "#a9dcec" : "#3fb4d8", "gl", 0.02)
        .halo(2, 1, 0.3, 4, "#0f4a60");
    },
  },
  potager: {
    x3: (b, i, m) => {
      b.box(0.05, 0.05, 0, 1.9, 1.9, 0.24, "#7a5230", "wh").box(0.15, 0.15, 0.2, 1.7, 1.7, 0.08, m.snow ? "#eef3fb" : "#4a3222", "m");
      for (let x = 0; x < 3; x++)
        for (let y = 0; y < 3; y++)
          if (m.dec == "hall" && (x + y) % 2) pumpkin(b, 0.45 + x * 0.55, 0.45 + y * 0.55, 0.55);
          else b.at(0.45 + x * 0.55, 0.45 + y * 0.55, 0.28, 0, 1, () =>
                b.sph(0, 0, 0.06, 0.13, (x + y) % 2 ? "#6fae55" : "#4f9a5f", "m", 1, 1, 0.9, 8),
              );
    },
  },
  lanterne: { x3: (b, i, m) => b.at(0.5, 0.5, 0, 0, 0.62, () => lampPost(b, 0, 0, m.lit)) },
  barbecue: {
    x3: (b) => {
      for (const a of [0, 2.1, 4.2]) b.cyl(0.5 + Math.cos(a) * 0.18, 0.5 + Math.sin(a) * 0.18, 0, 0.02, 0.02, 0.55, "#33334a", "me", 6);
      b.sph(0.5, 0.5, 0.68, 0.3, "#26242b", "gl", 1, 1, 0.75)
        .cyl(0.5, 0.5, 0.7, 0.29, 0.29, 0.03, "#ff7a29", "on")
        .halo(0.5, 0.5, 0.8, 1.2, "#a8401a");
    },
  },
  balancoire: {
    x3: (b) => {
      for (const x of [0.1, 1.8]) b.box(x, 0.2, 0, 0.1, 0.1, 1.5, WD).box(x, 0.7, 0, 0.1, 0.1, 1.5, WD);
      b.box(0, 0.44, 1.45, 2, 0.1, 0.1, WD);
      for (const x of [0.65, 1.3]) b.cyl(x, 0.49, 0.45, 0.012, 0.012, 1, "#d8d2c4", "m", 5);
      b.box(0.6, 0.35, 0.42, 0.76, 0.28, 0.06, "#d9343f");
    },
  },
  voiture: {
    x3: (b, i) => {
      const q = pieceColor(i.c);
      b.box(0.35, 0.2, 0.2, 1.3, 2.6, 0.42, q, "gl", 0.12)
        .box(0.45, 0.85, 0.6, 1.1, 1.4, 0.42, "#26303f", "gl", 0.14)
        .box(0.5, 0.95, 0.98, 1, 1.15, 0.08, q, "gl", 0.04);
      for (const x of [0.42, 1.58])
        for (const y of [0.7, 2.3])
          b.mat(
            new T.Matrix4().compose(
              new T.Vector3(x, 0.22, y),
              new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI / 2)),
              new T.Vector3(1, 1, 1),
            ),
            () => b.cyl(0, 0, -0.09, 0.22, 0.22, 0.18, "#1b1826", "m", 14),
          );
      for (const x of [0.5, 1.3]) b.box(x, 2.77, 0.38, 0.2, 0.05, 0.12, "#fff3c4", "on", 0).halo(x + 0.1, 2.85, 0.44, 0.9, "#8a7a40");
    },
  },
  niche: {
    x3: (b, i, m) => {
      b.box(0.15, 0.2, 0, 0.7, 0.6, 0.5, "#c98f5a", "wh");
      b.slab(
        [
          [0.05, 0.9, 0.45],
          [0.95, 0.9, 0.45],
          [0.95, 0.5, 0.85],
          [0.05, 0.5, 0.85],
        ],
        0.06,
        "#b5402e",
      )
        .slab(
          [
            [0.05, 0.1, 0.45],
            [0.95, 0.1, 0.45],
            [0.95, 0.5, 0.85],
            [0.05, 0.5, 0.85],
          ],
          0.06,
          "#b5402e",
        )
        .sph(0.5, 0.8, 0.22, 0.16, "#1b1826", "m", 1, 0.1, 1.2);
      // The snow leaves the edge of the roof to be seen.
      if (m.snow) for (const e of [0.78, 0.22]) b.slab([[0.1, e, 0.6], [0.9, e, 0.6], [0.9, 0.5, 0.9], [0.1, 0.5, 0.9]], 0.05, "#ffffff");
    },
  },
  bonh: { x3: (b) => b.at(0.5, 0.5, 0, 0, 1.1, () => snowman(b)) },
  nain: { x3: (b, i) => b.at(0.5, 0.5, 0, 0, 1, () => gnome(b, i.n)) },
};

const MORE = { ...FESTIVE_GARDEN, ...PRIZES_GARDEN, ...GIFTS_GARDEN };
for (const k in MORE) GARDEN_PIECES[k] = { x3: MORE[k] };
for (const k in GARDEN_PIECES) Object.assign(GARDEN_PIECES[k], GARDEN[k]);

export const buildGardenPiece = (b, i, m, h) => {
  const f = GARDEN_PIECES[i.k],
    [w, d] = yardSizeOf(i);
  b.dye = dyeOf(f, i);
  b.at(w / 2, d / 2, 0, i.r || 0, 1, () => b.at(-f.w / 2, -f.d / 2, 0, 0, 1, () => f.x3(b, i, m, h)));
  b.dye = null;
};

export const gardenModel = (i, m) => {
  const b = new Batch();
  buildGardenPiece(b, i, m, { lights: 1 });
  return b.group();
};
