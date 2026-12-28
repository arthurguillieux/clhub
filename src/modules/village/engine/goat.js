import * as T from "three";
import { Batch } from "./bricks";
import { COATS, COLLARS } from "../domain/goats";

/** A goat. It looks towards +y, its feet on the ground; `userData` holds what moves. A single stuff everywhere: a whole herd must stay light. */
const part = (draw, x = 0, y = 0, z = 0) => {
  const b = new Batch();
  draw(b);
  const g = b.group();
  g.position.set(x, z, y);
  g.traverse((m) => (m.castShadow = false));
  return g;
};

const HORN = "#cbb48c";
/** From the top of the head, on side `s`: a line of beads that gets thinner. */
const HORNS = {
  aucune: () => {},
  petites: (b, s) => {
    for (let i = 0; i < 4; i++) b.sph(s * (0.05 + i * 0.008), 0.02 - i * 0.028, 0.11 + i * 0.045, 0.032 - i * 0.006, HORN, "m", 1, 1, 1.2, 6);
  },
  courbees: (b, s) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.24;
      b.sph(s * (0.05 + i * 0.012), -0.2 + Math.cos(a) * 0.2, 0.1 + Math.sin(a) * 0.24, 0.038 - i * 0.0031, i % 2 ? HORN : "#b39a70", "m", 1, 1, 1, 6);
    }
  },
  enroulees: (b, s) => {
    for (let i = 0; i < 13; i++) {
      const a = 1.35 + i * 0.42,
        r = 0.115 - i * 0.004;
      b.sph(s * (0.1 + i * 0.007), -0.06 + Math.cos(a) * r, 0.03 + Math.sin(a) * r, 0.044 - i * 0.0021, i % 2 ? HORN : "#b39a70", "m", 1, 1, 1, 6);
    }
  },
};

export function goatModel({ coat, horns, collar }) {
  const { c, d } = COATS[coat],
    wrap = COLLARS[collar].c,
    pale = coat == "noire" || coat == "brune" || coat == "grise" ? "#d9cdbd" : "#fffaf0";
  const body = part((b) => {
    b.sph(0, 0, 0.52, 0.225, c, "m", 0.92, 1.55, 0.95, 14).sph(0, -0.02, 0.44, 0.19, coat == "tachetee" ? c : pale, "m", 0.85, 1.4, 0.8, 10);
    // The hair of its back, and its tail, always up.
    for (let i = 0; i < 6; i++) b.sph(0, 0.25 - i * 0.1, 0.715 - Math.abs(i - 2.5) * 0.012, 0.05, d, "m", 0.7, 1.3, 0.6, 6);
    b.sph(0, -0.36, 0.66, 0.05, d, "m", 0.8, 0.8, 1.7, 7);
    if (coat == "tachetee") for (const [x, y, z, r] of [[0.15, 0.12, 0.58, 0.11], [0.17, -0.18, 0.5, 0.09], [-0.16, -0.05, 0.6, 0.12], [-0.17, 0.2, 0.5, 0.08], [0.05, -0.24, 0.68, 0.1]]) b.sph(x, y, z, r, d, "m", 0.6, 1, 0.8, 8);
  });
  const head = part(
    (b) => {
      // The neck first, which goes with it.
      b.sph(0, -0.02, -0.03, 0.115, c, "m", 0.8, 1, 1.55, 9);
      b.sph(0, 0.1, 0.17, 0.115, c, "m", 0.88, 1.25, 0.95, 12).sph(0, 0.225, 0.125, 0.075, pale, "m", 0.95, 1, 0.85, 9);
      b.sph(0, 0.155, 0.225, 0.045, d, "m", 0.9, 1.5, 0.5, 7);
      for (const s of [-1, 1]) {
        b.sph(s * 0.15, 0.03, 0.18, 0.06, d, "m", 1.5, 0.55, 0.6, 7).sph(s * 0.03, 0.29, 0.14, 0.012, "#4a2a2a", "m", 1, 1, 1, 5);
        // The eye of a goat: gold, its pupil lying down.
        b.sph(s * 0.083, 0.15, 0.205, 0.031, "#ffd257", "m", 0.7, 1, 1, 8).sph(s * 0.1, 0.153, 0.205, 0.02, "#17141c", "m", 0.5, 1.15, 0.6, 6).sph(s * 0.107, 0.163, 0.214, 0.006, "#ffffff", "m", 1, 1, 1, 4);
        b.at(0, 0.05, 0.16, 0, 1, () => HORNS[horns](b, s));
      }
      b.sph(0, 0.2, 0.02, 0.035, pale, "m", 0.8, 0.8, 2.1, 7).sph(0, 0.29, 0.105, 0.022, "#8a4a48", "m", 1.6, 0.6, 0.5, 6);
      if (collar == "cloche") b.sph(0, 0.0, -0.045, 0.118, "#7a4a2c", "m", 0.86, 1.02, 0.28, 10).cyl(0, 0.12, -0.15, 0.028, 0.062, 0.085, wrap, "m", 9).sph(0, 0.12, -0.155, 0.02, "#6b4a12", "m", 1, 1, 1, 5);
      else if (collar == "fleurs") for (let i = 0; i < 9; i++) b.sph(Math.cos(i * 0.7) * 0.105, Math.sin(i * 0.7) * 0.125, -0.05, 0.04, [wrap, "#ffffff", "#ffd23f"][i % 3], "m", 1, 1, 1, 6);
      else if (wrap) b.sph(0, 0.0, -0.045, 0.122, wrap, "m", 0.88, 1.04, 0.42, 10).poly([[-0.07, 0.115, -0.05], [0.07, 0.115, -0.05], [0, 0.145, -0.19]], wrap);
    },
    0,
    0.31,
    0.72,
  );
  const legs = [[-0.11, 0.21], [0.11, 0.21], [-0.11, -0.22], [0.11, -0.22]].map(([x, y]) => part((b) => b.cyl(0, 0, -0.33, 0.036, 0.05, 0.35, c, "m", 7).cyl(0, 0, -0.4, 0.045, 0.036, 0.08, "#2b2420", "m", 7), x, y, 0.4));
  const G = new T.Group(),
    I = new T.Group();
  I.add(body, head, ...legs);
  G.add(I);
  // Easier to touch than it is big.
  const around = new T.Mesh(new T.SphereGeometry(0.62, 8, 6), new T.MeshBasicMaterial({ visible: false }));
  around.position.y = 0.5;
  G.add(around);
  G.userData = { I, head, legs };
  return G;
}
