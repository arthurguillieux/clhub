import * as T from "three";
import { Batch } from "./bricks";
import { CAT_COATS, FISH } from "../domain/pets";

/** The cats and the fish of the homes: how they are made. A cat has the joints of a dog (people.js), and so its gestures too. */

const mk = (f) => {
  const b = new Batch();
  f(b);
  return b.group();
};

const SHORT = 0.74;
export function catModel(coat = 0) {
  const c = CAT_COATS[coat] ? coat : 0,
    [M, W, S, E] = CAT_COATS[c],
    points = c == 5,
    patches = c == 6,
    stripes = c == 0 || c == 4 || c == 2,
    limb = points ? S : M;
  const G = new T.Group(),
    I = new T.Group(),
    L = [];
  I.add(
    mk((b) => {
      b.sph(0, 0.2, 0.7, 0.17, M, "m", 0.85, 1.15, 1.02, 18).sph(0, -0.02, 0.71, 0.165, M, "m", 0.88, 1.6, 0.95, 18).sph(0, -0.3, 0.71, 0.18, M, "m", 0.92, 1.2, 1, 18);
      b.sph(0, 0.33, 0.7, 0.115, W, "m", 0.85, 0.6, 1.25, 12).sph(0, -0.02, 0.6, 0.12, W, "m", 0.8, 1.9, 0.6, 12);
      b.sph(0, 0.36, 0.88, 0.11, M, "m", 0.9, 1, 1.25, 14);
      if (stripes) for (const y of [0.2, 0.06, -0.08, -0.22, -0.36]) b.sph(0, y, 0.725, 0.172, S, "m", 0.9, 0.13, 0.98, 14);
      if (patches) b.sph(0.07, 0.1, 0.77, 0.13, S, "m", 0.85, 1.2, 0.9, 12).sph(-0.06, -0.22, 0.78, 0.145, W, "m", 0.9, 1.1, 0.85, 12).sph(0.07, -0.36, 0.72, 0.13, S, "m", 0.9, 0.9, 0.95, 12);
    }),
  );
  const C = mk((b) => {
    b.sph(0, 0, 0, 0.185, M, "m", 1.08, 0.92, 0.94, 20);
    for (const s of [-1, 1]) {
      b.sph(s * 0.045, 0.145, -0.055, 0.055, points ? S : W, "m", 1, 0.8, 0.8, 12);
      b.sph(s * 0.082, 0.142, 0.03, 0.044, E, "gl", 1, 0.55, 1.05, 14).sph(s * 0.084, 0.163, 0.03, 0.026, "#0c0c10", "gl", 0.6, 0.5, 1.3, 10).sph(s * 0.076, 0.176, 0.046, 0.009, "#ffffff", "on", 1, 1, 1, 6);
      const ear = points || (patches && s > 0) ? S : patches ? W : M;
      b.poly([[s * 0.035, -0.01, 0.13], [s * 0.185, -0.02, 0.07], [s * 0.14, -0.01, 0.305]], ear).poly([[s * 0.185, -0.02, 0.07], [s * 0.035, -0.01, 0.13], [s * 0.12, -0.08, 0.1]], ear).poly([[s * 0.035, -0.01, 0.13], [s * 0.14, -0.01, 0.305], [s * 0.12, -0.08, 0.1]], ear).poly([[s * 0.14, -0.01, 0.305], [s * 0.185, -0.02, 0.07], [s * 0.12, -0.08, 0.1]], ear);
      b.poly([[s * 0.065, 0, 0.14], [s * 0.16, -0.008, 0.095], [s * 0.133, 0, 0.255]], "#f0a6ac");
      // Its whiskers.
      for (const z of [-0.075, -0.045]) b.poly([[s * 0.08, 0.17, z], [s * 0.08, 0.17, z + 0.006], [s * 0.27, 0.12, z * 1.4 + 0.03]], "#ffffff").poly([[s * 0.08, 0.17, z + 0.006], [s * 0.08, 0.17, z], [s * 0.27, 0.12, z * 1.4 + 0.03]], "#ffffff");
    }
    if (points) b.sph(0, 0.11, -0.03, 0.105, S, "m", 1, 0.75, 0.85, 14);
    b.sph(0, 0.19, -0.03, 0.02, c == 1 ? "#5a4a52" : "#e8838c", "m", 1.3, 0.8, 0.8, 8);
    if (stripes) for (const x of [-0.05, 0, 0.05]) b.sph(x, 0.05, 0.14, 0.05, S, "m", 0.26, 1.4, 0.75, 8);
    if (patches) b.sph(0.09, 0.02, 0.07, 0.125, S, "m", 0.85, 1.05, 0.95, 12).sph(-0.1, 0, 0.07, 0.12, W, "m", 0.8, 1.05, 0.95, 12);
  });
  C.position.set(0, 1.1, 0.5);
  I.add(C);
  // Its tail: back, then up, curled at the end.
  const Q = mk((b) => {
    for (let i = 0; i < 15; i++) {
      const u = i / 14,
        a = u * 2.5;
      b.sph(0, -0.1 - Math.sin(a) * 0.24 - u * 0.05, -0.02 + (1 - Math.cos(a)) * 0.24, 0.05 - u * 0.012, (stripes && i % 3 == 2) || i > 11 ? (stripes || points || patches ? S : M) : points && i > 5 ? S : M, "m", 1, 1.05, 1.05, 9);
    }
  });
  Q.position.set(0, 0.74, -0.4);
  I.add(Q);
  for (const [x, z, front] of [[-0.075, 0.24, 1], [0.075, 0.24, 1], [-0.085, -0.34, 0], [0.085, -0.34, 0]]) {
    const l = mk((b) => {
      b.sph(0, 0, front ? -0.06 : -0.04, front ? 0.07 : 0.1, M, "m", 0.75, front ? 1 : 1.25, 1.5, 12).cyl(0, 0, -0.6, 0.034, 0.045, 0.5, limb, "m", 10);
      b.sph(0, 0.025, -0.62, 0.045, points ? S : W, "m", 0.95, 1.35, 0.7, 10);
    });
    l.position.set(x, 0.65, z);
    // Shorter than a dog's.
    l.scale.y = SHORT;
    L.push(l);
    I.add(l);
  }
  // The gestures move `I`: lowered from outside.
  const low = new T.Group();
  low.position.y = -0.65 * (1 - SHORT);
  low.add(I);
  G.add(low);
  // Easier to touch than it is big.
  const around = new T.Mesh(new T.SphereGeometry(0.8, 8, 6), new T.MeshBasicMaterial({ visible: false }));
  around.position.y = 0.6;
  G.add(around);
  G.userData = { I, L, A: [], C, Q };
  return G;
}

/** A fish that swims towards +x, its middle at the origin; its tail beats. */
export function fishModel(kind = 0) {
  const [B, F, S] = FISH[kind] ?? FISH[0];
  const G = new T.Group();
  G.add(
    mk((b) => {
      const tall = kind == 2 ? 1.05 : kind == 3 ? 0.7 : 0.8;
      b.sph(0, 0, 0, 0.09, B, "gl", 1.35, 0.5, tall, 14);
      for (const x of kind == 1 ? [0.055, -0.03, -0.095] : kind == 2 ? [-0.02] : []) b.sph(x, 0, 0, 0.09, S, "gl", 0.14, 0.53 - Math.abs(x) * 1.5, tall * (1 - Math.abs(x) * 2.2) * 1.03, 12);
      if (kind == 5) b.sph(-0.03, 0, 0.012, 0.075, S, "gl", 1, 0.55, 0.5, 10);
      const fin = kind == 3 ? 0.17 : 0.11;
      for (const y of [0.004, -0.004]) {
        const way = (p) => (y > 0 ? p : [p[1], p[0], p[2]]);
        b.poly(way([[-0.06, y, 0.055], [0.05, y, 0.06], [-0.05, y, fin]]), F).poly(way([[0.03, y, -0.055], [-0.05, y, -0.05], [-0.05, y, -fin * 0.9]]), F);
      }
      for (const s of [-1, 1]) b.sph(0.075, s * 0.034, 0.016, 0.016, "#ffffff", "gl", 1, 0.6, 1, 8).sph(0.08, s * 0.041, 0.016, 0.009, "#0c0c10", "gl", 1, 0.6, 1, 6);
    }),
  );
  const tail = mk((b) => {
    const l = kind == 3 ? 0.17 : 0.1,
      h = kind == 3 ? 0.13 : 0.075;
    for (const w of [1, -1]) {
      const tri = (z) => (w > 0 ? [[0, 0, 0], [-l, 0, z], [-l * 0.62, 0, 0]] : [[0, 0, 0], [-l * 0.62, 0, 0], [-l, 0, z]]);
      b.poly(tri(h), F).poly(tri(-h), F);
    }
  });
  tail.position.x = -0.1;
  G.add(tail);
  G.traverse((m) => (m.castShadow = false));
  G.userData = { tail };
  return G;
}
