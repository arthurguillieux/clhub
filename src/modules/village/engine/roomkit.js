import { rand, shade } from "./bricks";
import { leafyTree, pine } from "./nature";
import { world } from "./state";
import { nightOf, windowSky } from "./sun";

/** What the rooms behind the doors of the square are made of (rooms.js, workshop.js). */

export const BRASS = "#d3a13f",
  CREAM = "#fbf3e2",
  DARK_WOOD = "#5a3521";

/** The floor, the two walls that stand, panelled up to the waist, and the low edges on the side one looks from. */
export function shell(b, m, w, h, { wall, k = "pl", panel, trim, floor, high }) {
  b.box(-0.2, -0.2, -0.32, w + 0.3, h + 0.3, 0.3, shade(floor, 0.6), "m", 0).box(0, 0, -0.02, w, h, 0.02, floor, "pq", 0);
  b.box(-0.2, -0.2, -0.3, w + 0.2, 0.2, high + 0.3, wall, k, 0).box(-0.2, 0, -0.3, 0.2, h, high + 0.3, shade(wall, 0.93), k, 0);
  b.box(0, 0, 0, w, 0.07, 1.05, panel, "wv", 0).box(0, 0, 0, 0.07, h, 1.05, shade(panel, 0.94), "wv", 0);
  b.box(0, 0, 1.03, w, 0.12, 0.07, trim, "m", 0.01).box(0, 0, 1.03, 0.12, h, 0.07, trim, "m", 0.01);
  b.box(0, 0, 0, w, 0.1, 0.14, trim, "m", 0.01).box(0, 0, 0, 0.1, h, 0.14, trim, "m", 0.01);
  b.box(-0.24, -0.24, high, w + 0.24, 0.4, 0.12, trim, "m", 0.02).box(-0.24, -0.24, high, 0.4, h + 0.24, 0.12, trim, "m", 0.02);
  b.box(w - 0.08, 0, 0, 0.12, h, 0.2, panel, "m", 0.01);
}
/** The square and its trees, seen beyond the walls. */
export function around(b, m, w, h) {
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.56, m.lit ? nightOf(m) : shade(m.g, 0.86), "m", 48);
  world.seed = 31;
  for (let i = 0; i < 34; i++) {
    const side = rand() < 0.5,
      x = side ? -4 - rand() * 13 : -6 + rand() * (w + 12),
      y = side ? -9 + rand() * (h + 6) : -4 - rand() * 12;
    if (m.snow || rand() < 0.4) pine(b, x, y, 1.2 + rand() * 0.8, m.snow, 0);
    else leafyTree(b, x, y, 1.3 + rand() * 0.6, m.leaf);
  }
}
/** A tall window with small panes, drawn as if in the back wall; its middle is at 0. */
export function sash(b, m, w, z, h, trim) {
  b.box(-w / 2 - 0.1, -0.02, z - 0.1, w + 0.2, 0.09, h + 0.2, trim, "m", 0.02);
  const n = Math.max(2, Math.round(w / 0.55)),
    u = w / n,
    rows = 3;
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) b.pane(-w / 2 + i * u + 0.035, 0.075, z + (j * h) / rows + 0.035, u - 0.07, h / rows - 0.07, "on", windowSky());
  b.box(-w / 2 - 0.2, 0.02, z - 0.17, w + 0.4, 0.24, 0.08, trim, "m", 0.02);
  if (!m.lit) b.pool(-w / 2 - 0.3, 0.3, 0.02, w + 0.6, 3.2, "#a8925f");
}
export const onWest = (b, y, f) => b.at(0, y, 0, 3, 1, f);
/** The light on a table and around it, when it is dark: its lamp would hang from a ceiling nobody sees. */
export const lamplight = (b, m, x, y) => m.lit && b.pool(x - 1.5, y - 1.5, 0.045, 3, 3, "#8a5a24");
export const IRON = "#2a2d3a";
/** A chair of the house, or a stool when it is high. */
export function seat(b, { x, y, to, seat: high }, c) {
  b.at(x + 0.5, y + 0.5, 0, -to, 1, () => {
    const z = high > 0.6 ? 0.66 : 0.38;
    if (high > 0.6) {
      b.cyl(0, 0, 0, 0.2, 0.23, 0.04, IRON, "me", 16).cyl(0, 0, 0.04, 0.035, 0.035, z - 0.04, IRON, "me", 10).tor(0, 0, 0.24, 0.16, 0.014, BRASS, Math.PI / 2, "me").cyl(0, 0, z, 0.21, 0.19, 0.09, c, "pl", 20).tor(0, 0, z + 0.02, 0.205, 0.014, BRASS, Math.PI / 2, "me");
      return;
    }
    b.box(-0.22, -0.2, z - 0.05, 0.44, 0.42, 0.05, "#8a5a35", "wv", 0.015).box(-0.2, -0.18, z, 0.4, 0.38, 0.05, c, "pl", 0.02);
    for (const [u, v] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.18], [0.18, 0.18]]) b.rod([u, v, 0], [u, v, z - 0.04], 0.022, "#8a5a35", "m", 6);
    for (const u of [-0.18, 0.18]) b.rod([u, -0.17, z], [u, -0.23, z + 0.48], 0.022, "#8a5a35", "m", 6);
    b.box(-0.2, -0.25, z + 0.3, 0.4, 0.04, 0.2, c, "pl", 0.02);
  });
}
/** A small round table on its brass foot. */
export const table = (b, x, y, c) => b.cyl(x, y, 0, 0.24, 0.27, 0.035, IRON, "me", 18).cyl(x, y, 0.03, 0.04, 0.04, 0.54, IRON, "me", 10).cyl(x, y, 0.565, 0.44, 0.44, 0.045, c, "wv", 28).tor(x, y, 0.587, 0.44, 0.02, BRASS, Math.PI / 2, "me");
export const cup = (b, x, y, z, c = "#fffaf0", tea = "#8a4a1c") => b.cyl(x, y, z, 0.09, 0.09, 0.012, c, "gl", 14).cyl(x, y, z + 0.012, 0.058, 0.04, 0.075, c, "gl", 12).cyl(x, y, z + 0.08, 0.048, 0.048, 0.008, tea, "m", 12).tor(x + 0.068, y, z + 0.05, 0.024, 0.009, c, 0, "gl");
