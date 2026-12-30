import { besideOf } from "../domain/grove";
import { PLOT } from "../domain/lots";
import { Batch, rand, shade } from "./bricks";
import { world } from "./state";
import { thatOpen } from "./woods";

/** The trees of a wood beside a house, and those around it (domain/grove.ts). Many of them, seen together: each is made of little. */

const FIRS = ["#2c6b4a", "#357553", "#2a5f56"],
  ROUND = ["#5fb757", "#7cc862", "#4fa65a"],
  AUTUMN = ["#e8863c", "#d25a3a", "#e8b23c"];

function tree(b, { x, y, s, fir, c }, m) {
  b.at(x, y, 0, rand() * 4, s, () => {
    b.cyl(0, 0, -0.05, 0.11, 0.18, fir ? 0.6 : 1.1, "#7f5a40", "m", 6);
    if (fir || m.snow)
      for (const [i, [r, z, h]] of [[0.98, 0.42, 1.05], [0.76, 1.02, 0.95], [0.5, 1.58, 0.9]].entries()) {
        const k = shade(FIRS[c], 1.02 + i * 0.13);
        b.cyl(0, 0, z, r * 0.16, r, h, k, "m", 8);
        if (m.snow) b.cyl(0, 0, z + h * 0.4, r * 0.1, r * 0.68, h * 0.66, "#eef2ff", "sn", 8);
      }
    else {
      const k = (m.dec ? AUTUMN : ROUND)[c];
      for (const [i, [u, v, z, r]] of [[0, 0, 1.45, 0.8], [0.42, 0.2, 1.25, 0.5], [-0.4, -0.2, 1.3, 0.5], [0.05, 0, 2, 0.5]].entries()) b.sph(u, v, z, r, shade(k, 0.95 + i * 0.05), "m", 1, 1, 0.9, 8);
    }
  });
}
export function grove(trees, m, glade) {
  const b = new Batch();
  world.seed = 31 + trees.length;
  for (const t of trees) tree(b, t, m);
  if (!glade) return thatOpen(b.group());
  const [x, y] = glade;
  // A trunk that fell long ago, and what grows at the foot of the others.
  b.at(x, y, 0.02, 0.5, 1, () => {
    for (let i = 0; i < 5; i++) b.box(-1.3 + i * 0.52, -0.25, 0.02, 0.56, 0.5, 0.44, shade("#7a553a", 0.92 + (i % 3) * 0.06), "wh", 0.14);
    if (m.snow) b.sph(-0.5, 0, 0.44, 0.5, "#ffffff", "sn", 1.2, 0.5, 0.3, 9);
  });
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + rand() * 0.4,
      d = 2.1 + rand() * 0.4,
      [u, v] = [x + Math.cos(a) * d, y + Math.sin(a) * d];
    if (m.snow) b.sph(u, v, 0, 0.4 + rand() * 0.3, "#ffffff", "sn", 1.3, 1, 0.3, 8);
    else b.cyl(u, v, 0, 0.035, 0.05, 0.16, "#f4ead8", "m", 5).sph(u, v, 0.16, 0.11, ["#d8452f", "#c98a4a"][i % 2], "m", 1, 1, 0.65, 7);
  }
  return thatOpen(b.group());
}
/** Am I among them, or close enough for them to hide me? */
export function byAGrove(x, y) {
  return world.homes.some((h, i) => {
    if (!h.wood) return false;
    const [ox, oy] = world.lots[i],
      w = besideOf({ x: ox, y: oy }, h.wood),
      off = (p, a, b) => Math.max(Math.min(a, b) - p, p - Math.max(a, b) - PLOT, 0);
    return Math.max(off(x, ox, w.x), off(y, oy, w.y)) < 9;
  });
}
