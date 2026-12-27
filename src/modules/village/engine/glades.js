import { lots, PLOT } from "../domain/lots";
import { leafyTree, pine } from "./nature";
import { rand, shade } from "./bricks";
import { world } from "./state";

/**
 * What grows around the Agora where nobody has settled yet: a grove, rocks, a fallen trunk, a berry patch. Beyond the
 * first ring, the trees of the countryside come by themselves (scenes.js › groundOf).
 */

/** The eight places around the Agora that no plot takes, each with its rank. `ground`: the plots, [x, y]. */
export const gladesOf = (ground) =>
  lots(8)
    .map(({ x, y }, n) => ({ x, y, n }))
    .filter((g) => !ground.some(([a, c]) => a == g.x && c == g.y));

const M = PLOT / 2;
/** Where the trees stand, [x, y, height]: apart from one another, away from the roads, around what the middle holds. */
const TREES = [
  [2.6, 3.2, 0.95], [6.2, 2.3, 0.8], [11.4, 2.6, 0.9], [13.6, 5.8, 1], [2.4, 7.4, 0.85], [13.2, 10.2, 0.8], [3.4, 11.8, 1], [7.2, 13.4, 0.85], [11.6, 13.4, 0.95],
];
const treesOf = (n) => TREES.filter((_, i) => (i * 5 + n * 3) % 7 > 1);
/** Cells nobody walks on, « x,y ». */
export const gladeBlocks = ({ x, y, n }) => [...treesOf(n).map(([u, v]) => [Math.floor(u), Math.floor(v)]), ...(n % 4 == 1 ? [[7, 7], [8, 7], [7, 8], [9, 9]] : n % 4 == 2 ? [[6, 8], [7, 8], [8, 8], [9, 8]] : [])].map(([u, v]) => x + u + "," + (y + v));

const FLOWERS = ["#ff6f7d", "#ffd23f", "#ffffff", "#b98bf0", "#ff9a4d"];
export function glade(b, { x, y, n }, m) {
  world.seed = 900 + n * 31;
  const cap = (u, v, z, r) => m.snow && b.sph(u, v, z, r, "#ffffff", "sn", 1, 1, 0.42, 10);
  b.at(x, y, 0.08, 0, 1, () => {
    for (const [i, [u, v, s]] of treesOf(n).entries()) {
      const at = [u + rand() * 0.3, v + rand() * 0.3, s + rand() * 0.15];
      if (m.snow || i % 3 == 2) pine(b, ...at, m.snow, 0, ["#2c6b4a", "#357553", "#2a5f56"][i % 3]);
      else leafyTree(b, ...at, m.dec ? ["#e8863c", "#d25a3a", "#e8b23c"][i % 3] : ["#5fb757", "#7cc862", "#4fa65a"][i % 3], 0);
    }
    const kind = n % 4;
    if (kind == 1)
      // Three big stones that keep one another company.
      for (const [u, v, r] of [[M, M, 0.95], [M + 1.3, M + 1.1, 0.6], [M - 0.9, M + 0.9, 0.42]]) {
        b.sph(u, v, r * 0.35, r, shade("#9a9db0", 0.9 + rand() * 0.2), "m", 1.1, 0.9, 0.8, 7);
        cap(u, v, r * 0.86, r * 0.72);
      }
    if (kind == 2) {
      // A trunk that fell long ago: one sits down there.
      for (let i = 0; i < 7; i++) b.box(M - 1.9 + i * 0.55, M + 0.05, 0.06, 0.6, 0.6, 0.52, shade("#7a553a", 0.92 + (i % 3) * 0.06), "wh", 0.14);
      b.cyl(M + 1.2, M + 0.3, 0.4, 0.06, 0.1, 0.7, "#6d4a33", "m", 6);
      cap(M - 0.6, M + 0.35, 0.56, 0.7);
    }
    // Bushes, with their berries.
    for (let i = 0; i < (kind == 3 ? 7 : 3); i++) {
      const a = i * 2.4 + n + rand(),
        d = 1.9 + rand() * 2.6,
        [u, v] = [M + Math.cos(a) * d, M + Math.sin(a) * d];
      b.sph(u, v, 0.26, 0.36 + rand() * 0.24, m.snow ? "#4a7a5c" : ["#5aa852", "#6bb85c"][i % 2], "m", 1.15, 1, 0.8, 9);
      cap(u, v, 0.52, 0.4);
      for (let k = 0; k < 4; k++) b.sph(u + Math.cos(k * 1.6 + i) * 0.42, v + Math.sin(k * 1.6 + i) * 0.38, 0.36 + (k % 2) * 0.12, 0.055, "#e2434f", "m", 1, 1, 1, 5);
    }
    if (m.snow) for (let i = 0; i < 5; i++) b.sph(1.6 + rand() * 12.8, 1.6 + rand() * 12.8, 0, 0.7 + rand() * 0.7, "#ffffff", "sn", 1.3, 1, 0.22, 10);
    else
      for (let i = 0; i < 26; i++) {
        const [u, v] = [1.2 + rand() * 13.6, 1.2 + rand() * 13.6],
          c = m.dec ? ["#c8602f", "#e0a13a"][i % 2] : FLOWERS[(i + n) % 5];
        b.cyl(u, v, 0, 0.02, 0.02, 0.2, "#4f9a4a", "m", 4).sph(u, v, 0.23, 0.1, c, "m", 1, 1, 0.55, 6).sph(u, v, 0.27, 0.045, "#ffc93c", "m", 1, 1, 1, 5);
      }
  });
}
