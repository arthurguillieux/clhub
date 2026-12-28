import { DENS, GLADE, HILL, JETTY, POND, TREES, WALKS, rise } from "../domain/wild";
import { Batch, rand, shade } from "./bricks";
import { string } from "./festive";
import { world } from "./state";

/** The nature north of the village (domain/wild.ts): what doesn't move. It is drawn with the ground, once for a season and an hour. */

/** The trees of the forest are many: each is drawn with little. */
const fir = (b, { x, y, s, i }, snow) =>
  b.at(x, y, 0, i, s, () => {
    const c = ["#2c6b4a", "#357553", "#2a5f56"][i % 3];
    b.cyl(0, 0, 0, 0.13, 0.18, 0.5, "#8a6244", "m", 6);
    [
      [0.98, 0.34, 1.05],
      [0.78, 0.95, 0.95],
      [0.55, 1.5, 0.95],
    ].forEach(([r, z, h], n) => {
      b.cyl(0, 0, z, 0.04, r, h, shade(c, 1.05 + n * 0.13), "m", 8);
      if (snow) b.cyl(0, 0, z + h * 0.34, 0.03, r * 0.7, h * 0.68, "#eef2ff", "sn", 8);
    });
  });
const round = (b, { x, y, s, i }, m) =>
  b.at(x, y, 0, i, s * 1.05, () => {
    const c = (m.dec ? ["#e8863c", "#d25a3a", "#e8b23c"] : ["#5fb757", "#7cc862", "#4fa65a"])[i % 3];
    b.cyl(0, 0, 0, 0.14, 0.21, 1, "#8a6244", "m", 6);
    b.sph(0, 0, 1.45, 0.75, c, "m", 1, 1, 0.9, 8).sph(0.42, 0.2, 1.2, 0.46, shade(c, 0.94), "m", 1, 1, 0.9, 7).sph(-0.4, -0.2, 1.75, 0.5, shade(c, 1.1), "m", 1, 1, 0.9, 7);
  });

/** The earth of a path, following the ground. */
function trail(b, points, col) {
  const side = points.map(([x, y], i) => {
    const [a, c] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
      w = 0.62 + Math.sin(i * 1.7) * 0.07 + Math.sin(i * 0.6) * 0.06;
    return [[1, 1], [-1, -1]].map(([k]) => {
      const u = x + (-(c[1] - a[1]) / l) * w * k,
        v = y + ((c[0] - a[0]) / l) * w * k;
      return [u, v, rise(u, v) + 0.045 + (i % 2) * 0.002];
    });
  });
  side.slice(1).forEach((q, i) => b.poly([side[i][0], q[0], q[1], side[i][1]], col, "sn"));
}

/** The hill: the ground itself, lifted. */
function hill(b, col) {
  const P = [],
    N = [],
    U = [],
    { x: cx, y: cy, r } = HILL;
  const z = (x, y) => rise(x, y) - 0.03;
  const at = (x, y) => {
    P.push(x, z(x, y), y);
    const dx = (rise(x + 0.05, y) - rise(x - 0.05, y)) * 10,
      dy = (rise(x, y + 0.05) - rise(x, y - 0.05)) * 10,
      l = Math.hypot(dx, 1, dy);
    N.push(-dx / l, 1 / l, -dy / l);
    U.push(x, y);
  };
  for (let x = cx - r; x < cx + r; x++)
    for (let y = cy - r; y < cy + r; y++) {
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > r) continue;
      for (const [i, j] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) at(x + i, y + j);
    }
  b.raw(P, N, U, col, "gr");
}

function pond(b, m) {
  const { x, y, rx, ry } = POND,
    at = (a, k) => [x + Math.cos(a) * (rx + k), y + Math.sin(a) * (ry + k)];
  // In rings, none of them wide: far away the ground bends (bricks.js), and a large flat piece would sink under the lawn.
  const disc = (k, z, col, mat, from = 0) => {
    const P = [],
      N = [],
      U = [];
    for (let r = from; r < 6; r++)
      for (let i = 0; i < 56; i++)
        for (const [u, v] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
          const a = ((i + v) / 56) * Math.PI * 2,
            s = (r + u) / 6,
            [px, py] = [x + Math.cos(a) * (rx + k) * s, y + Math.sin(a) * (ry + k) * s];
          P.push(px, z, py);
          N.push(0, 1, 0);
          U.push(px, py);
        }
    b.raw(P, N, U, col, mat);
  };
  disc(0.5, 0.03, m.snow ? "#dfe6f4" : "#c9b184", "sn", 5);
  disc(0, 0.05, m.snow ? "#b8dcf0" : "#4f9fc4", "gl");
  if (m.snow) {
    // Someone has been skating.
    for (let i = 0; i < 5; i++) b.tor(x - 4 + i * 2.1, y + (i % 2) * 2 - 0.9, 0.06, 0.8 + i * 0.22, 0.012, "#ffffff", Math.PI / 2, "m", 3.6, i);
    // A rink: lights around the far side, where they hide nobody.
    const posts = Array.from({ length: 8 }, (_, i) => at(2.35 + i * 0.45, 1));
    posts.forEach(([u, v]) => b.cyl(u, v, 0, 0.05, 0.06, 2, "#7a5535", "m", 6).sph(u, v, 2.02, 0.08, "#ffffff", "sn", 1, 1, 0.7, 7));
    posts.slice(1).forEach((q, i) => string(b, [...posts[i], 1.92], [...q, 1.92], 0.4, 9));
  } else {
    disc(-1.6, 0.055, "#3f8db4", "gl");
    for (let i = 0; i < 9; i++) {
      const [u, v] = at(2.4 + i * 0.31, -1 - (i % 3) * 0.55);
      b.cyl(u, v, 0.055, 0.26, 0.26, 0.015, i % 2 ? "#4f9a4a" : "#62ad55", "m", 10);
      if (i % 3 == 0) b.sph(u, v, 0.12, 0.1, "#ffd0e4", "m", 1, 1, 0.7, 7).sph(u, v, 0.17, 0.045, "#ffe26a", "m", 1, 1, 1, 6);
    }
  }
  for (let i = 0; i < 58; i++) {
    const a = 2.7 + rand() * 3.6,
      [u, v] = at(a, 0.15 + rand() * 0.5),
      h = 0.6 + rand() * 0.7;
    b.cyl(u, v, 0, 0.012, 0.022, h, m.snow || m.dec ? "#b89f63" : "#5f9348", "m", 4);
    if (i % 3 == 0) b.cyl(u, v, h, 0.045, 0.045, 0.22, "#7a4a2c", "m", 6);
  }
  for (let i = 0; i < 18; i++) {
    const [u, v] = at(i * 0.349 + 0.2, 0.45);
    if (Math.abs(u - JETTY[0][0] - 0.5) < 1.2 && v > y) continue;
    b.sph(u, v, 0.05, 0.16 + rand() * 0.16, ["#a9a59a", "#8f8c86", "#bcb7aa"][i % 3], "st", 1.2, 1, 0.7, 7);
  }
  // The jetty, and a boat tied to it.
  JETTY.forEach(([u, v]) => {
    for (let k = 0; k < 3; k++) b.box(u + 0.06, v + k * 0.333 + 0.02, 0.16, 0.88, 0.29, 0.06, k % 2 ? "#a9794c" : "#b98a59", "wh", 0.01);
    for (const s of [0.1, 0.9]) b.cyl(u + s, v + 0.5, 0, 0.05, 0.05, 0.3, "#7a5535", "m", 6);
  });
  b.at(19.3, -22.2, 0.05, 0.2, 1, () => {
    b.slab([[-0.42, -0.9, 0.3], [0, -1.25, 0.34], [0.42, -0.9, 0.3], [0.42, 0.9, 0.3], [-0.42, 0.9, 0.3]], 0.26, "#c94f3d", "gl", "#d9604c");
    b.box(-0.34, -0.8, 0.29, 0.68, 1.6, 0.03, "#7a4a2c", "wv", 0.01).box(-0.42, -0.15, 0.33, 0.84, 0.24, 0.05, "#d7ab75", "wh", 0.01);
  });
}

/** Where one sits around the fire. */
const LOGS = [
  [-4.6, -27.4, 0],
  [-1.6, -30.6, 1],
  [0.8, -28.6, 0.3],
];
function glade(b, m) {
  const { x, y } = GLADE;
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698;
    b.sph(x + Math.cos(a) * 0.72, y + Math.sin(a) * 0.72, 0.1, 0.18, i % 2 ? "#8d8a84" : "#a6a29a", "st", 1, 1, 0.8, 7);
  }
  b.cyl(x, y, 0, 0.6, 0.64, 0.07, "#4a4038", "m", 14);
  for (let i = 0; i < 5; i++) b.at(x, y, 0.06, i * 0.8, 1, () => b.slab([[-0.06, 0, 0.42], [0.06, 0, 0.42], [0.09, 0.45, 0.1], [-0.09, 0.45, 0.1]], 0.1, "#6d4a30"));
  if (m.lit)
    for (const [u, v, r, h, c, mat] of [[0, 0, 0.3, 1.05, "#ff8a2a", "tw"], [0.16, 0.1, 0.2, 0.75, "#ffb52e", "tw2"], [-0.17, 0.06, 0.18, 0.66, "#ff7a1f", "tw2"], [0.02, 0.18, 0.15, 0.55, "#ffe27a", "tw"]])
      b.cyl(x + u, y + v, 0.12, 0, r, h, c, mat, 7).sph(x + u, y + v, 0.16, r, c, mat, 1, 1, 0.6, 7);
  if (m.lit) b.pool(x - 3.2, y - 3.2, 0.07, 6.4, 6.4, "#c96a28").halo(x, y, 0.5, 4.2, "#c96420");
  for (const [u, v, r] of LOGS) b.at(u, v, 0, r, 1, () => b.box(-0.2, -0.8, 0.02, 0.42, 1.6, 0.32, "#8a6244", "wv", 0.14).box(-0.16, -0.76, 0.33, 0.34, 1.52, 0.03, m.snow ? "#ffffff" : "#a77d56", "sn", 0.01));
  // The old oak, and the branch of the owl.
  const [ox, oy] = DENS.owl;
  b.at(ox, oy, 0, 0, 1, () => {
    b.cyl(0, 0, 0, 0.34, 0.6, 2.5, "#7a5a40", "m", 10).sph(0.1, 0.4, 1.3, 0.2, "#2b2018", "m", 1, 0.5, 1.3, 9);
    b.slab([[0.2, 0.1, 2.05], [1.7, 0.6, 2.35], [1.7, 0.75, 2.3], [0.2, 0.4, 2]], 0.14, "#7a5a40");
    const c = m.dec == "hall" ? "#c8743a" : "#6d8f4e";
    if (m.snow) for (const [u, v, z, r] of [[0, 0, 2.6, 0.5], [-0.8, 0.1, 2.9, 0.24], [0.5, -0.5, 3.1, 0.24]]) b.cyl(u * 0.6, v * 0.6, z - 0.4, 0.06, 0.16, 1, "#7a5a40", "m", 6).sph(u, v, z + 0.45, r, "#eef2ff", "sn", 1.2, 1.2, 0.6, 9);
    else for (const [u, v, z, r] of [[0, 0, 3.3, 1.15], [-0.95, 0.1, 2.9, 0.75], [0.8, -0.7, 3, 0.8], [0, -0.9, 3.9, 0.7]]) b.sph(u, v, z, r, shade(c, 0.9 + z * 0.05), "m", 1, 1, 0.85, 10);
  });
  // A heap of leaves, where the hedgehog sleeps.
  const [hx, hy] = DENS.hedgehog;
  for (let i = 0; i < 16; i++) b.sph(hx + (rand() - 0.5) * 1, hy - 0.55 + (rand() - 0.5) * 0.6, 0.06 + rand() * 0.16, 0.2, ["#b4642d", "#d98a35", "#96532b", "#c9a03f"][i % 4], "m", 1.2, 1, 0.45, 6);
  if (!m.snow)
    for (let i = 0; i < 22; i++) {
      const t = TREES[(i * 7) % TREES.length],
        u = t.x + 0.5,
        v = t.y + 0.55,
        s = 0.7 + rand() * 0.6;
      b.at(u, v, 0, 0, s, () => b.cyl(0, 0, 0, 0.05, 0.06, 0.16, "#f4ead8", "m", 6).cap(0, 0, 0.14, 0.14, i % 3 ? "#d9432f" : "#c99a63", 0.5));
    }
}

function top(b, m) {
  const { x, y } = HILL,
    z = HILL.top;
  b.at(x - 1.6, y - 0.6, z, 0, 1, () => {
    for (const s of [0, 1.3]) b.box(s, 0, 0, 0.1, 0.5, 0.42, "#6d4a30", "m", 0.02);
    b.box(-0.1, 0, 0.42, 1.6, 0.5, 0.07, m.snow ? "#eef2ff" : "#b98a59", "wh", 0.02).box(-0.1, -0.05, 0.62, 1.6, 0.07, 0.34, "#b98a59", "wh", 0.02);
  });
  // The spyglass, turned to the village.
  b.at(x + 0.9, y + 0.8, z, 0, 1, () => {
    for (const a of [0.5, 2.6, 4.7]) b.slab([[Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.05], [Math.cos(a) * 0.3, Math.sin(a) * 0.3 + 0.05, 0.05], [0.03, 0.03, 0.95], [-0.03, 0, 0.95]], 0.05, "#6d4a30");
    b.sph(0, 0, 0.98, 0.09, "#d9a93a", "me", 1, 1, 1, 8);
    for (let i = 0; i < 7; i++) b.sph(-0.05 - i * 0.02, -0.3 + i * 0.13, 1.12 - i * 0.012, 0.075 + i * 0.008, i % 3 ? "#8a5a35" : "#d9a93a", "me", 1, 1, 1, 9);
  });
  b.cyl(x - 2.3, y + 1.3, z - 0.1, 0.04, 0.05, 2.3, "#e8e2d6", "m", 7).poly([[x - 2.3, y + 1.3, z + 2.15], [x - 1.3, y + 1.45, z + 1.9], [x - 2.3, y + 1.3, z + 1.6]], "#39ffb0");
}

/** A signpost where a path leaves the road. */
const sign = (b, x, y, m) => {
  b.cyl(x, y, 0, 0.05, 0.07, 1.25, "#7a5535", "m", 7);
  b.slab([[x - 0.55, y + 0.09, 1.12], [x + 0.4, y + 0.09, 1.12], [x + 0.62, y + 0.09, 0.96], [x + 0.4, y + 0.09, 0.8], [x - 0.55, y + 0.09, 0.8]], 0.01, "#b98a59").box(x - 0.55, y, 0.8, 0.95, 0.08, 0.32, "#b98a59", "wh", 0.01);
  if (m.snow) b.box(x - 0.55, y - 0.02, 1.12, 0.95, 0.14, 0.05, "#ffffff", "sn", 0.02);
};

export function wildGround(m) {
  const b = new Batch();
  world.seed = 57;
  hill(b, m.g);
  const earth = m.snow ? "#b3bedd" : m.rd;
  WALKS.forEach((w) => trail(b, w, earth));
  TREES.forEach((t) => (m.snow || t.i % 5 < 2 ? fir(b, t, m.snow) : round(b, t, m)));
  pond(b, m);
  glade(b, m);
  top(b, m);
  sign(b, 13.6, -8.6, m);
  sign(b, 31.9, -8.6, m);
  // Beyond where one walks, the forest goes on.
  for (let i = 0; i < 34; i++) fir(b, { x: -22 + i * 2.5 + rand(), y: -48 - rand() * 7, s: 1.3 + rand() * 0.6, i }, m.snow);
  if (!m.snow)
    for (let i = 0; i < 90; i++) {
      const x = 12 + rand() * 38,
        y = -42 + rand() * 32;
      if (Math.hypot((x - POND.x) / (POND.rx + 1), (y - POND.y) / (POND.ry + 1)) < 1) continue;
      const z = rise(x, y);
      b.cyl(x, y, z, 0.015, 0.02, 0.22, "#4f9a4a", "m", 4).sph(x, y, z + 0.24, 0.09, ["#ff6f7d", "#ffd23f", "#ffffff", "#b98bf0"][i % 4], "m", 1, 1, 0.6, 5);
    }
  return b.group();
}
