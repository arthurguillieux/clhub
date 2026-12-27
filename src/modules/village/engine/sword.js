import { Batch, shade } from "./bricks";

/** The sword of the Lost Woods, and the rock it waits in. */

const GOLD = "#e8b84a";
/** Held by its grip, the blade along z. */
export function blade(b) {
  b.box(-0.055, -0.016, 0.12, 0.11, 0.032, 0.78, "#dfeaf6", "me", 0.012).cyl(0, 0, 0.9, 0.001, 0.056, 0.17, "#dfeaf6", "me", 4);
  b.box(-0.014, -0.022, 0.14, 0.028, 0.044, 0.62, "#9fc4e6", "me", 0.008);
  b.box(-0.2, -0.045, 0.06, 0.4, 0.09, 0.07, GOLD, "me", 0.025).sph(-0.21, 0, 0.115, 0.05, GOLD, "me").sph(0.21, 0, 0.115, 0.05, GOLD, "me");
  b.sph(0, 0.045, 0.095, 0.042, "#2fd08a", "on", 1, 0.6, 1, 10).sph(0, -0.045, 0.095, 0.042, "#2fd08a", "on", 1, 0.6, 1, 10);
  b.cyl(0, 0, -0.14, 0.034, 0.034, 0.2, "#7a2435", "m", 10);
  for (let i = 0; i < 4; i++) b.tor(0, 0, -0.11 + i * 0.045, 0.034, 0.008, GOLD);
  return b.sph(0, 0, -0.17, 0.052, GOLD, "me");
}
export const sword = () => {
  const g = blade(new Batch()).group();
  g.traverse((m) => (m.castShadow = false));
  return g;
};
/** The rock, its moss and its slit; its middle at (0, 0). */
export function rock(b, k = 1) {
  const c = "#8d95a0";
  b.sph(0, 0, 0.16, 0.62, c, "m", 1.1, 0.95, 0.72, 9).sph(-0.42, 0.22, 0.1, 0.36, shade(c, 0.88), "m", 1, 1, 0.8, 8).sph(0.42, 0.26, 0.06, 0.32, shade(c, 1.08), "m", 1.1, 1, 0.75, 8).sph(0.3, -0.36, 0.08, 0.34, shade(c, 0.8), "m", 1, 1, 0.8, 8);
  if (k) for (const [x, y, z, r] of [[-0.3, -0.05, 0.47, 0.2], [0.34, 0.14, 0.36, 0.17], [-0.5, 0.3, 0.3, 0.16], [0.08, 0.46, 0.34, 0.15]]) b.sph(x, y, z, r, "#5f9a58", "m", 1.2, 1, 0.45, 8);
  return b.box(-0.1, -0.03, 0.585, 0.2, 0.06, 0.03, "#2b3038", "m", 0);
}
/** Where the grip is, once the blade is in the rock. */
export const PLANTED = 1.15;
