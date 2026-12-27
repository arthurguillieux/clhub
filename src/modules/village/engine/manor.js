import { Batch, shade } from "./bricks";
import { emptyRoom } from "./worksite";

/** What the founders' wing and the museum are made of: an old manor, damask above, dark panelling below, gold wherever it catches the light. */

export const HIGH = 5.6;
/** All around it. */
export const DARK = "#120e19";
export const GOLD = "#d9a441";
export const WOOD = "#4a2c1b";
/** Along the west wall, the middle of the door of a corridor. */
export const SILL = 4.6;

/**
 * The floor, the two walls that stand and their cornice; `runner`: the red carpet all along. `north` and `west`: where a
 * door is, from … to …, so that nothing sticks out in front of it.
 */
export function manor(b, w, h, { tone = "#1f4336", north = [], west = [], runner = true } = {}) {
  const free = (gaps, from, to) => gaps.every(([a, z]) => to < a || from > z),
    panel = shade(WOOD, 1.28),
    lozenge = shade(tone, 1.32);
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.5, DARK, "m", 48);
  b.box(0, 0, -0.35, w, h, 0.35, "#6d452b", "pq", 0);
  b.box(-0.25, -0.25, -0.35, w + 0.25, 0.25, HIGH + 0.35, tone, "pl", 0.01).box(-0.25, 0, -0.35, 0.25, h, HIGH + 0.35, shade(tone, 0.9), "pl", 0.01);
  for (let r = 0; r < 6; r++) {
    for (let x = 0.6 + (r % 2) * 0.55; x < w; x += 1.1) if (free(north, x, x)) b.sph(x, 0.005, 1.75 + r * 0.62, 0.13, lozenge, "m", 0.62, 0.08, 1.25, 6);
    for (let y = 0.6 + (r % 2) * 0.55; y < h; y += 1.1) if (free(west, y, y)) b.sph(0.005, y, 1.75 + r * 0.62, 0.13, lozenge, "m", 0.08, 0.62, 1.25, 6);
  }
  b.box(0, 0, 0, w, 0.08, 1.25, WOOD, "wv").box(0, 0, 0, 0.08, h, 1.25, WOOD, "wv").box(0, 0, 1.22, w, 0.15, 0.08, panel, "wv").box(0, 0, 1.22, 0.15, h, 0.08, panel, "wv");
  for (let x = 0.25; x < w - 1; x += 1.5) if (free(north, x, x + 1.2)) b.box(x, 0.06, 0.2, 1.2, 0.05, 0.84, panel, "wv", 0.03);
  for (let y = 0.25; y < h - 1; y += 1.5) if (free(west, y, y + 1.2)) b.box(0.06, y, 0.2, 0.05, 1.2, 0.84, panel, "wv", 0.03);
  for (const [z, d] of [[HIGH - 0.3, 0.16], [HIGH - 0.12, 0.3]]) b.box(-0.25, -0.25, z, w + 0.25, 0.25 + d, 0.2, panel, "wv", 0.03).box(-0.25, 0, z, 0.25 + d, h, 0.2, panel, "wv", 0.03);
  if (runner) b.box(0.4, 2.7, 0, w - 0.8, 3, 0.03, GOLD, "pl", 0.01).box(0.4, 2.85, 0.005, w - 0.8, 2.7, 0.03, "#6d1424", "pl", 0.01).box(0.4, 3.15, 0.01, w - 0.8, 2.1, 0.03, "#8c1f33", "pl", 0.01);
}

/** A door in the wall, through which one sees where it leads. `look`: how it is drawn (worksite.js). */
export function doorway(x, y, left, look, t, more = {}, w = 1.8, high = 3) {
  const b = new Batch(),
    // In front of whatever runs along the foot of the wall.
    o = 0.13;
  b.box(-w / 2 - 0.2, 0, 0, 0.24, o + 0.16, high + 0.1, WOOD, "wv", 0.03)
    .box(w / 2 - 0.04, 0, 0, 0.24, o + 0.16, high + 0.1, WOOD, "wv", 0.03)
    .box(-w / 2 - 0.32, 0, high + 0.05, w + 0.64, o + 0.22, 0.26, GOLD, "me", 0.03)
    .box(-w / 2, 0, 0, w, o + 0.12, 0.035, shade(WOOD, 0.8), "wv", 0.01);
  const g = b.group(),
    room = emptyRoom([[-w / 2, 0.03], [w / 2, 0.03], [w / 2, high + 0.08], [-w / 2, high + 0.08]], { look, w: 6, h: 4.4, d: 5, ...more });
  room.position.z = o;
  g.add(room);
  g.userData.t = t;
  return (g.position.set(left ? 0 : x, 0, left ? y : 0), (g.rotation.y = left ? Math.PI / 2 : 0), g);
}

export const armour = (b, x, y) => {
  const c = "#8e99ab",
    d = shade(c, 0.72);
  b.box(x - 0.42, y - 0.36, 0, 0.84, 0.72, 0.16, WOOD, "wv", 0.03);
  for (const s of [-1, 1])
    b.cyl(x + s * 0.15, y, 0.24, 0.1, 0.12, 0.62, c, "me", 12)
      .sph(x + s * 0.15, y + 0.06, 0.24, 0.13, d, "me", 0.9, 1.5, 0.6, 10)
      .sph(x + s * 0.15, y + 0.03, 0.6, 0.12, d, "me")
      .sph(x + s * 0.34, y, 1.36, 0.16, c, "me")
      .cyl(x + s * 0.38, y + 0.02, 0.86, 0.085, 0.075, 0.46, d, "me", 10)
      .sph(x + s * 0.38, y + 0.1, 0.84, 0.095, c, "me");
  b.cyl(x, y, 0.82, 0.3, 0.2, 0.36, c, "me", 18)
    .sph(x, y, 1.24, 0.31, c, "me", 1, 0.82, 0.85, 18)
    .cyl(x, y, 0.78, 0.2, 0.29, 0.14, d, "me", 18)
    .sph(x, y, 1.72, 0.22, c, "me", 0.95, 1, 1.12, 18)
    .box(x - 0.15, y + 0.17, 1.71, 0.3, 0.06, 0.035, "#15131c", "m", 0)
    .tor(x, y, 1.53, 0.17, 0.035, d, Math.PI / 2, "me");
  for (let i = 0; i < 6; i++) b.sph(x, y - 0.02 - i * 0.07, 2 + Math.sin(i * 0.55) * 0.13, 0.085, i % 2 ? "#c22b3f" : "#a11f31", "m", 0.7, 1, 1, 8);
  // The halberd.
  b.cyl(x + 0.52, y + 0.14, 0.1, 0.025, 0.025, 2.35, WOOD, "m", 8)
    .cyl(x + 0.52, y + 0.14, 2.42, 0, 0.05, 0.34, c, "me", 6)
    .box(x + 0.52, y + 0.12, 2.12, 0.26, 0.03, 0.26, c, "me", 0.02);
};
export const candles = (b, x) => {
  b.box(x - 0.1, 0.02, 2.25, 0.2, 0.05, 0.62, GOLD, "me", 0.04).sph(x, 0.1, 2.25, 0.09, GOLD, "me");
  for (const s of [-1, 0, 1]) {
    const z = 2.62 + (s ? 0 : 0.18),
      y = s ? 0.3 : 0.4;
    b.box(x + Math.min(0, s * 0.3) - (s ? 0 : 0.02), 0.1, 2.42, s ? 0.3 : 0.04, y - 0.06, 0.04, GOLD, "me", 0.01)
      .cyl(x + s * 0.3, y, 2.4, 0.03, 0.03, z - 2.4, GOLD, "me", 8)
      .cyl(x + s * 0.3, y, z, 0.085, 0.05, 0.06, GOLD, "me", 12)
      .cyl(x + s * 0.3, y, z + 0.05, 0.036, 0.036, 0.24, "#f7efdc", "m", 10)
      .sph(x + s * 0.3, y, z + 0.36, 0.035, "#ffd37a", "on", 0.8, 0.8, 2, 8)
      .halo(x + s * 0.3, y, z + 0.36, 0.5, "#a8601f");
  }
};
