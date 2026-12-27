import * as T from "three";
import { Batch } from "./bricks";
import { sword } from "./sword";

/** What one carries (domain/bag.ts), as it looks in the bag. */

/** For one foot; it hangs from the leg. */
export function skate() {
  const b = new Batch();
  b.box(-0.112, -0.122, -0.53, 0.224, 0.312, 0.27, "#fbfbff", "m", 0.05).box(-0.114, -0.124, -0.3, 0.228, 0.24, 0.045, "#e2566a", "m", 0.02);
  b.box(-0.016, -0.15, -0.61, 0.032, 0.4, 0.035, "#dfe8f2", "me").box(-0.014, -0.07, -0.58, 0.028, 0.03, 0.06, "#b9c6d4", "me").box(-0.014, 0.12, -0.58, 0.028, 0.03, 0.06, "#b9c6d4", "me");
  const g = b.group();
  g.traverse((m) => (m.castShadow = false));
  return g;
}
/** A bone of a biscuit. */
export function biscuitModel() {
  const b = new Batch();
  b.cyl(0, 0, -0.07, 0.035, 0.035, 0.14, "#e2a95c", "m", 10);
  for (const z of [-0.08, 0.08]) for (const x of [-0.035, 0.035]) b.sph(x, 0, z, 0.045, "#eab871", "m", 1, 1, 1, 10);
  return b.group();
}
/** Held by its middle, the spout along x. */
export const canModel = () => {
  const b = new Batch(),
    c = "#5fb7a8";
  b.cyl(0, 0, -0.14, 0.13, 0.15, 0.24, c, "gl", 18)
    .cyl(0, 0, 0.09, 0.1, 0.12, 0.025, "#4a9c8e", "gl", 18)
    .tor(-0.13, 0, 0.0, 0.1, 0.017, "#4a9c8e", 0, "gl");
  for (let i = 0; i < 6; i++) b.sph(0.14 + i * 0.042, 0, -0.06 + i * 0.036, 0.026 - i * 0.0015, c, "gl", 1.1, 1, 1.1, 8);
  b.sph(0.385, 0, 0.15, 0.048, "#4a9c8e", "gl", 0.7, 1, 1, 10);
  return b.group();
};

const put = (g, x, y, z, rx = 0, ry = 0, s = 1) => {
  g.position.set(x, z, y);
  g.rotation.set(rx, ry, 0);
  g.scale.setScalar(s);
  return g;
};
const together = (...all) => {
  const G = new T.Group();
  G.add(...all);
  return G;
};
const THINGS = {
  patins: () => together(put(skate(), -0.16, 0, 0.61, 0, 0.9), put(skate(), 0.16, 0.06, 0.61, 0, 0.75)),
  arrosoir: () => put(canModel(), 0, 0, 0, 0, 0.35),
  biscuits: () => together(put(biscuitModel(), -0.03, 0, 0.12, 0, 0.9, 1.5), put(biscuitModel(), 0.02, 0.1, 0.12, 0, -0.7, 1.5)),
  epee: () => {
    const g = put(sword(), 0, 0, 0.3);
    g.rotation.z = -0.7;
    return together(g);
  },
  // The cover of the album, a photograph stuck on it.
  album: () => {
    const b = new Batch();
    b.box(-0.42, -0.08, 0, 0.84, 0.14, 0.62, "#6d5274", "gl", 0.03).box(-0.38, -0.06, 0.02, 0.8, 0.1, 0.58, "#fff6ea", "m", 0.01).box(-0.42, 0.05, 0, 0.84, 0.03, 0.62, "#8a6a92", "gl", 0.015);
    b.box(-0.42, -0.085, 0, 0.09, 0.17, 0.62, "#55405b", "gl", 0.03).box(-0.17, 0.08, 0.13, 0.4, 0.012, 0.38, "#fffdf6", "m", 0).box(-0.13, 0.09, 0.2, 0.32, 0.008, 0.27, "#93b6d2", "m", 0);
    b.poly([[-0.13, 0.1, 0.2], [0.19, 0.1, 0.2], [0.19, 0.1, 0.28], [0.07, 0.1, 0.36], [-0.03, 0.1, 0.29], [-0.13, 0.1, 0.33]], "#5fa66a").sph(0.11, 0.1, 0.41, 0.035, "#ffd86a", "on", 1, 0.3, 1, 10);
    return b.group();
  },
};
export const carried = (k) => THINGS[k]();
