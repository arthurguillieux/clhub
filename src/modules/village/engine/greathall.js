import * as T from "three";
import { bas, Batch, DG, blank, shade, rand } from "./bricks";
import { glass, paintFloor, shaftMaterial, stoneWall } from "./fresco";
import { CUT, HALL, MID } from "../domain/hall";
import { guardian, portal, wings } from "./portals";
import { AGORA_SILL, outside, wayOut } from "./exit";
import { airKey, windowSky } from "./sun";
import { glimpse } from "./wing";
import { emptyRoom } from "./worksite";
import { world } from "./state";
import { sculpt } from "./face";
import { weldAround } from "./weld";

/** The great hall of the Agora: under the glass dome one sees from outside, eight walls of pale stone, tall stained windows, ribs that spring to a crown of gold, and green everywhere. */
const STONE = "#e2d2b4";
const DARK = "#cbbb9d";
export const HALL_HIGH = 10.6;
const LONG = HALL - 2 * CUT;
const half = CUT / 2;
/** The middle of each wall and the way it looks, towards the centre. */
export const WALLS = {
  n: { x: MID, y: 0, a: 0 },
  nw: { x: half, y: half, a: Math.PI / 4 },
  w: { x: 0, y: MID, a: Math.PI / 2 },
  sw: { x: half, y: HALL - half, a: (3 * Math.PI) / 4 },
  s: { x: MID, y: HALL, a: Math.PI },
  se: { x: HALL - half, y: HALL - half, a: (-3 * Math.PI) / 4 },
  e: { x: HALL, y: MID, a: -Math.PI / 2 },
  ne: { x: HALL - half, y: half, a: -Math.PI / 4 },
};
/** A flat strip from one point to another, on the wall. */
export const strip = (b, [x0, z0], [x1, z1], t, y, c, k = "m") => {
  const l = Math.hypot(x1 - x0, z1 - z0) || 1,
    [u, v] = [(-(z1 - z0) / l) * t, ((x1 - x0) / l) * t];
  b.poly([[x0 + u, y, z0 + v], [x1 + u, y, z1 + v], [x1 - u, y, z1 - v], [x0 - u, y, z0 - v]], c, k);
  b.poly([[x0 - u, y, z0 - v], [x1 - u, y, z1 - v], [x1 + u, y, z1 + v], [x0 + u, y, z0 + v]], c, k);
};
/** The outline of a pointed arch: `w` wide, its feet at 0, its springing at `s`, its tip at `t`. */
export const ogive = (w, s, t, n = 9) => {
  const out = [[-w / 2, 0], [-w / 2, s]],
    H = t - s;
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * Math.PI * 0.5;
    out.push([(-w / 2) * Math.cos(a) ** 0.85, s + H * Math.sin(a) ** 0.92]);
  }
  for (let i = n - 1; i >= 1; i--) {
    const a = (i / n) * Math.PI * 0.5;
    out.push([(w / 2) * Math.cos(a) ** 0.85, s + H * Math.sin(a) ** 0.92]);
  }
  out.push([w / 2, s], [w / 2, 0]);
  return out;
};
const leaf = ["#3f7f4c", "#5a9d5a", "#7bb665", "#2f6a45"];
/** Ivy that runs along these points, thicker here and there. */
const ivy = (b, pts, thick = 0.2) => {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]],
      n = Math.max(2, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / 0.1));
    for (let j = 0; j < n; j++) {
      const t = j / n,
        r = thick * (0.35 + rand() * 0.45),
        o = () => (rand() - 0.5) * thick * 2.1;
      b.leaf(p[0] + (q[0] - p[0]) * t + o(), p[1] + (q[1] - p[1]) * t + Math.abs(o()), p[2] + (q[2] - p[2]) * t + o(), r * 1.25, leaf[(rand() * 4) | 0]);
    }
  }
};
/** A basket of ferns on its chain. */
const basket = (b, x, y, z, s = 1) => {
  b.cyl(x, y, z, 0.012, 0.012, 3, "#8a6a34", "me", 5).sph(x, y, z - 0.1, 0.27 * s, "#8a5a34", "m", 1, 1, 0.62, 12);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      r = (0.16 + (i % 4) * 0.1) * s;
    b.leaf(x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.12 - r * 0.7 - (i % 3) * 0.1, 0.19 * s, leaf[i % 4], 1, 1, 1.35);
  }
};
/** A stone planter, its shrubs and its flowers. */
const planter = (b, x, y, w, d, tall = 1, flower = "#f7d9e6") => {
  b.box(x, y, 0, w, d, 0.42, DARK, "pl", 0.04).box(x - 0.05, y - 0.05, 0.4, w + 0.1, d + 0.1, 0.09, "#f7efdf", "m", 0.03).box(x + 0.08, y + 0.08, 0.44, w - 0.16, d - 0.16, 0.06, "#5a3f2a", "m", 0);
  const n = Math.round((w + d) * 5);
  for (let i = 0; i < n; i++) {
    const u = x + 0.15 + rand() * (w - 0.3),
      v = y + 0.15 + rand() * (d - 0.3);
    b.sph(u, v, 0.62 + rand() * 0.55 * tall, 0.17 + rand() * 0.13, leaf[(rand() * 4) | 0], "m", 1, 1, 1.25, 5);
    if (i % 3 == 0) b.sph(u, v + 0.12, 0.95 + rand() * 0.45 * tall, 0.06, flower, "m", 1, 1, 0.8, 6);
  }
};

const GLASS = ["#ffcf6a", "#7fc6d8", "#e88a5a", "#9fd6a4", "#f3e2b0", "#6d8fd0", "#d9607a"];
const PANE = { wide: 1.6, foot: 1.95, s: 4.9, t: 6.95 };
/** The outline of the window, for one 1 wide. */
const OUTLINE = ogive(1, PANE.s / PANE.wide, PANE.t / PANE.wide, 12);
const TALL = PANE.t / PANE.wide;
const paneOf = (s, lit) => glass(s < 0 ? 0 : 1, TALL, OUTLINE, lit);
/** The stone around a tall window, and its sill. */
function lancet(b, x) {
  const { wide, foot, s, t } = PANE;
  for (const [q, g, c, y1] of [[1.3, 0.1, "#cdbb98", 0.12], [1.16, 0.13, "#f6ecd9", 0.24], [1.02, 0.05, "#b98f45", 0.16]]) {
    const o = ogive(wide * q, s, t + (q - 1) * 1.6);
    for (let i = 0; i + 1 < o.length; i++) strip(b, [x + o[i][0], foot + o[i][1]], [x + o[i + 1][0], foot + o[i + 1][1]], g, y1, c, c == "#b98f45" ? "me" : "m");
  }
  b.box(x - wide / 2 - 0.34, 0, foot - 0.18, wide + 0.68, 0.46, 0.18, "#f6ecd9", "m", 0.04).box(x - wide / 2 - 0.2, 0, foot - 0.4, wide + 0.4, 0.3, 0.22, "#dccaa6", "m", 0.05);
  // Two lions' paws under the sill, a keystone above.
  for (const k of [-1, 1]) b.sph(x + k * 0.78, 0.2, foot - 0.42, 0.13, "#e9dcc2", "m", 0.9, 0.9, 1.2, 8);
  b.box(x - 0.16, 0, foot + t + 0.08, 0.32, 0.34, 0.42, "#f6ecd9", "m", 0.05).sph(x, 0.36, foot + t + 0.29, 0.1, "#d9b25a", "me", 1, 0.6, 1, 8);
}
/** The glass itself, and the light that falls from it. */
function panes(lit) {
  const g = new T.Group(),
    { wide, foot, t } = PANE,
    rays = [[], []];
  for (const s of [-1, 1]) {
    const f = new T.ShapeGeometry(new T.Shape(OUTLINE.map(([x, z]) => new T.Vector2(x, z)))),
      p = f.attributes.position,
      uv = f.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i) / TALL);
    const m = new T.Mesh(blank(f), paneOf(s, lit));
    m.scale.setScalar(wide);
    m.position.set(s * 3.55, foot, 0.06);
    g.add(m);
    // From the top of the window to its colours on the floor.
    const [x0, x1] = [s * 3.55, s * 3.55 + s * 0.6],
      at = [[x0 - 1, 0.35, foot + t - 1.2], [x0 + 1, 0.35, foot + t - 1.2], [x1 + 1.6, 6.4, 0.12], [x1 - 1.6, 6.4, 0.12]].map(([x, y, z]) => [x, z, y]);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      rays[0].push(...at[i]);
      rays[1].push(...[[0, 1], [1, 1], [1, 0], [0, 0]][i]);
    }
  }
  const q = new T.BufferGeometry();
  q.setAttribute("position", new T.Float32BufferAttribute(rays[0], 3));
  q.setAttribute("uv", new T.Float32BufferAttribute(rays[1], 2));
  const beam = new T.Mesh(q, shaftMaterial(lit));
  beam.renderOrder = 3;
  beam.raycast = () => {};
  g.add(beam);
  return g;
}
/** The great rose over the door of the museum. */
function rose(b, z, R, lit) {
  const k = lit ? 0.72 : 1,
    disc = (r, y, c, kind, n = 28, u = 0, z1 = z) => {
      const o = Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * 6.2832) * r, y, z1 + Math.sin((i / n) * 6.2832) * r]);
      b.poly(o, c, kind).poly([...o].reverse(), c, kind);
    },
    ring = (r, w, y, c, kind = "m", n = 32) => {
      for (let i = 0; i < n; i++) {
        const [p, q] = [i, i + 1].map((j) => (j / n) * 6.2832);
        strip(b, [Math.cos(p) * r, z + Math.sin(p) * r], [Math.cos(q) * r, z + Math.sin(q) * r], w, y, c, kind);
      }
    };
  disc(R, 0.04, lit ? shade(windowSky(), 1.1) : "#fff0c8", "on");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832;
    disc(R * 0.19, 0.06, shade(GLASS[i % 7], k), "on", 12, Math.cos(a) * R * 0.76, z + Math.sin(a) * R * 0.76);
    disc(R * 0.12, 0.06, shade(GLASS[(i + 3) % 7], k), "on", 10, Math.cos(a + 0.26) * R * 0.46, z + Math.sin(a + 0.26) * R * 0.46);
    strip(b, [Math.cos(a + 0.26) * R * 0.24, z + Math.sin(a + 0.26) * R * 0.24], [Math.cos(a + 0.26) * R, z + Math.sin(a + 0.26) * R], 0.04, 0.12, "#efe3cc");
  }
  disc(R * 0.2, 0.07, shade("#ffcf6a", k), "on", 16);
  ring(R * 0.24, 0.05, 0.13, "#efe3cc");
  ring(R * 0.6, 0.035, 0.12, "#efe3cc");
  ring(R * 1.0, 0.09, 0.16, "#d9b25a", "me");
  ring(R * 1.13, 0.14, 0.2, "#f6ecd9");
}
/** One of the eight walls, seen from inside: stone, two windows, a clustered pillar at each end, and its share of the dome. */
function wall(lit) {
  const b = new Batch(),
    H = HALL_HIGH,
    L = LONG,
    l = L / 2;
  world.seed = 77;
  // Its back; its face is painted (fresco.js).
  b.box(-l - 0.2, -0.4, -0.35, L + 0.4, 0.36, H + 0.35, STONE, "m", 0.01);
  for (const [z, t, d] of [[0, 0.6, 0.18], [0.6, 0.1, 0.24], [1.3, 0.12, 0.14], [9.35, 0.16, 0.24], [9.24, 0.11, 0.15], [H - 0.3, 0.34, 0.42]]) b.box(-l, 0, z, L, d, t, z ? "#f6ecd9" : DARK, "m", 0.02);
  // Its panels at the bottom, a row of beads under the cornice.
  for (let i = 0; i < 5; i++) b.box(-l + 0.75 + i * ((L - 1.5) / 5) + 0.1, 0, 0.74, (L - 1.5) / 5 - 0.2, 0.06, 0.44, "#e9dcc2", "m", 0.03);
  for (let i = 0; i < 30; i++) b.sph(-l + 0.75 + i * ((L - 1.5) / 29), 0.17, 9.2, 0.055, "#d9b25a", "me", 1, 0.8, 1, 6);
  // A row of small arches right at the top.
  for (let i = 0; i < 12; i++) {
    const x = -l + 0.9 + i * ((L - 1.8) / 11);
    b.box(x - 0.07, 0, 9.5, 0.14, 0.16, 0.6, "#f1e6d0", "m", 0.01).sph(x, 0.1, 10.12, 0.09, "#d9b25a", "me", 1, 0.8, 1, 6);
  }
  for (const s of [-1, 1]) lancet(b, s * 3.55);
  for (const s of [-1, 1]) {
    const x = s * l;
    b.box(x - 0.5, 0, 0, 1, 0.62, 0.7, DARK, "m", 0.04);
    for (const [a, c, q] of [[0, 0.34, 0.22], [-s * 0.32, 0.2, 0.13], [-s * 0.55, 0.12, 0.09]]) b.cyl(x + a, c, 0.65, q, q, 8, "#f1e6d0", "m", 12);
    b.box(x - 0.52, 0, 8.6, 1.04, 0.7, 0.14, "#f6ecd9", "m", 0.03).box(x - 0.6, 0, 8.74, 1.2, 0.8, 0.14, "#f6ecd9", "m", 0.03);
    for (let i = 0; i < 9; i++) b.sph(x - 0.4 + i * 0.1, 0.6, 8.5 + (i % 2) * 0.08, 0.08, "#d9b25a", "me", 1, 0.7, 1.3, 6);
    // One torch per corner: each wall brings that of its right.
    if (s > 0) {
      b.box(x - 0.5, 0.5, 3.5, 0.1, 0.5, 0.1, "#b98f45", "me", 0.02).cyl(x - 0.45, 1, 3.45, 0.16, 0.07, 0.34, "#b98f45", "me", 10).tor(x - 0.45, 1, 3.79, 0.16, 0.03, "#e6c56c", 0, "me");
      if (lit) b.sph(x - 0.45, 1, 3.96, 0.13, "#ffb347", "on", 0.8, 0.8, 1.7, 8).sph(x - 0.45, 1, 3.9, 0.07, "#fff2c0", "on", 0.9, 0.9, 1.7, 8).halo(x - 0.45, 1, 4, 3.4, "#a8551a");
    }
    ivy(b, [[x - s * 0.2, 0.5, 0.5], [x - s * 0.5, 0.55, 1.9], [x - s * 0.1, 0.62, 3.4], [x - s * 0.5, 0.55, 4.9], [x - s * 0.15, 0.62, 6.3]], 0.17);
  }
  // The dome: a strong rib from each corner, a finer one from the middle, three rings between them.
  const up = (u) => [Math.cos(u * 1.35), Math.sin(u * 1.35) / Math.sin(1.35)],
    top = 6.4,
    dome = (x, u) => {
      const [k, z] = up(u);
      return [x * k, 0.35 + (MID - 0.35) * (1 - k), 8.85 + (H - 8.85) * Math.min(1, u * 6) + z * top];
    };
  for (const [x, th, c] of [[-l, 0.15, "#f1e6d0"], [l, 0.15, "#f1e6d0"], [0, 0.075, "#e2c78a"]])
    for (let i = 0; i < 12; i++) b.rod(dome(x, i / 12), dome(x, (i + 1) / 12), th, c, "m", 7);
  for (const u of [0.3, 0.6, 1]) b.rod(dome(-l, u), dome(l, u), u == 1 ? 0.16 : 0.07, u == 1 ? "#d9b25a" : "#e2c78a", u == 1 ? "me" : "m", 6);
  // Garlands from pillar to pillar.
  ivy(b, [[-l + 0.3, 0.45, 9.1], [-l * 0.7, 0.35, 8.75], [-l * 0.36, 0.35, 9.2]], 0.16);
  ivy(b, [[l - 0.3, 0.45, 9.1], [l * 0.7, 0.35, 8.75], [l * 0.36, 0.35, 9.2]], 0.16);
  const G = b.group(),
    face = new T.Mesh(blank(new T.PlaneGeometry(L, H)), stoneWall(L, H, lit));
  face.position.set(0, H / 2, 0);
  G.add(face, panes(lit));
  G.traverse((o) => (o.castShadow = false));
  face.receiveShadow = true;
  return G;
}
/** Lights along the top of a wall, in swags. */
function swags({ x, y, a }, m) {
  const cs = world.season == "hall" ? ["#ff8a2a", "#a85be0"] : m.ny ? ["#ffe27a", "#ffffff"] : 0,
    q = new Batch();
  for (let i = 0; i < 26; i++) q.bulb(-5 + (i * 10) / 25, 0.5, 9.25 - Math.sin((i / 25) * Math.PI * 3) ** 2 * 0.6, i, 0.1, cs && cs[i % 2]);
  const g = q.group();
  g.position.set(x, 0, y);
  g.rotation.y = a;
  return g;
}
/** The eight walls with their doors, one step after the other. */
function* raise(m, walls) {
  const { lit } = m,
    all = wings();
  paneOf(-1, lit);
  yield;
  paneOf(1, lit);
  yield;
  stoneWall(LONG, HALL_HIGH, lit);
  yield;
  const shell = wall(lit);
  yield;
  if (all.some((o) => o.hers)) {
    sculpt(true);
    yield;
    guardian();
  }
  yield;
  for (const k in WALLS) {
    const { x, y, a } = WALLS[k],
      g = shell.clone();
    g.position.set(x, 0, y);
    g.rotation.y = a;
    const more = new Batch();
    let beyond = null;
    if (k == "n" || k == "s") rose(more, k == "n" ? 7.95 : 7.35, k == "n" ? 1.3 : 1.6, lit);
    if (k == "s") {
      // The way out: two high leaves, wide open.
      const o = ogive(2.6, 2.5, 4.5);
      beyond = emptyRoom(o, { look: "OUTSIDE", out: outside(), w: 200, h: 90, d: 60 });
      beyond.position.z = 0.25;
      for (let i = 0; i + 1 < o.length; i++) more.rod([o[i][0] * 1.1, 0.14, o[i][1] * 1.04], [o[i + 1][0] * 1.1, 0.14, o[i + 1][1] * 1.04], 0.15, "#f1e6d0");
    }
    const parts = [g];
    if (k == "n" || k == "s") {
      const h = more.group();
      if (beyond) h.add(beyond);
      h.position.copy(g.position);
      h.rotation.y = a;
      h.traverse((o) => (o.castShadow = false));
      parts.push(h);
      yield;
    }
    const door = all.find((o) => o.side == k);
    if (door) {
      parts.push(portal(door));
      yield;
    }
    if (m.dec && "nwe".includes(k[0])) parts.push(swags(WALLS[k], m));
    walls.push({ x, y, n: [Math.sin(a), Math.cos(a)], parts });
    yield;
  }
  walls.round = yield* weldAround(walls.map((w) => w.parts));
  for (const p of [walls.round, ...walls.flatMap((w) => w.parts)]) p.userData.kept = true;
}
/** The walls as they stand, from one visit to the next: { key, walls, steps }. */
let up = null;
export const drop = (g) =>
  g.traverse((o) => {
    if (o.geometry && o.geometry != DG) o.geometry.dispose();
    if (o.isMesh && (o.geometry == DG || o.userData.cloth)) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
function begin(m) {
  const key = JSON.stringify([airKey(), wings()]);
  if (up?.key == key) return;
  for (const w of up?.walls ?? []) w.parts.forEach(drop);
  if (up?.walls.round) drop(up.walls.round);
  const walls = [];
  up = { key, walls, steps: raise(m, walls) };
}
/** One more step while nobody moves, so that the door opens on a hall that is ready. The walls once they all stand. */
export function prepareHall(m) {
  begin(m);
  return up.steps.next().done ? up.walls : null;
}
/** Everything that doesn't move in there. `walls`: those one looks through from behind go away (village.js). */
export function greatHall(m, G) {
  begin(m);
  while (!up.steps.next().done);
  const { walls } = up;
  // Those who changed since.
  glimpse();
  G.push(walls.round);
  for (const w of walls)
    for (const p of w.parts) {
      p.visible = true;
      G.push(p);
    }
  return walls;
}
const FAR = bas({ fog: false });
/** What passes over the glass of the dome: clouds in the colour of the hour, the moon at night. */
function aloft(m) {
  const b = new Batch(),
    [light, shade_] = m.night ? ["#34407f", "#29336c"] : m.lit ? ["#a9a5de", "#8488cb"] : ["#ffffff", "#dcebf6"];
  // Beyond the walls, all around, higher than any view of the hall.
  for (const [a, r, z, s] of [[0.35, 50, 26, 1.1], [1.25, 58, 36, 1.5], [2.3, 47, 23, 0.9], [2.95, 60, 40, 1.4], [3.95, 49, 27, 1.2], [4.6, 57, 37, 1.3], [5.55, 48, 24, 1]]) {
    const [x, y] = [MID + Math.cos(a) * r, MID + Math.sin(a) * r];
    for (const [u, w, k] of [[-5.2, 0, 1.7], [-2.6, 0.7, 2.7], [0.4, 1.2, 3.3], [3.3, 0.5, 2.5], [5.6, 0, 1.6]])
      for (const [dz, c, f] of [[0, light, 1], [-0.45, shade_, 0.97]]) b.sph(x - Math.sin(a) * u * s, y + Math.cos(a) * u * s, z + (w + dz) * s, k * s * f, c, "on", 1, 1, 0.62, 14);
  }
  if (m.night) b.sph(MID - 34, MID - 36, 38, 3.4, "#fff3d0", "on", 1, 1, 1, 24).halo(MID - 34, MID - 36, 38, 17, "#4a4a86");
  const g = b.group();
  g.traverse((o) => o.isMesh && ((o.material = FAR), (o.castShadow = o.receiveShadow = false), (o.raycast = () => {})));
  return g;
}
/** Green, the way out, and what hangs in the air: with the furniture, whatever the wall one looks through. */
export function greens(b, m) {
  const { lit } = m;
  wayOut("agora", ...AGORA_SILL, b);
  // Green at the foot of the walls, baskets from the vault.
  for (const [x, y, w, d, f] of [[6.7, 1.6, 0.8, 0.8, "#ffd27a"], [18.5, 1.6, 0.8, 0.8, "#ffd27a"], [1.6, 6.8, 0.8, 0.8], [23.6, 6.8, 0.8, 0.8], [1.6, 18.2, 0.8, 0.8], [23.6, 18.2, 0.8, 0.8], [8.6, 24.4, 2.4, 0.6], [15, 24.4, 2.4, 0.6, "#ffd27a"]]) planter(b, x, y, w, d, 1.1, f);
  for (const [x, y, z, s] of [[8.2, 2.2, 6.9, 1.2], [17.8, 2.2, 6.9, 1.2], [2.4, 7.9, 6.5, 1.2], [23.6, 7.9, 6.5, 1.2]]) basket(b, x, y, z, s);
  // Candles that float, as they please; and through the glass of the vault, the night.
  const air = new Batch();
  for (let i = 0; i < 22; i++) {
    const q = i * 0.571,
      r = 4.6 + (i % 3) * 0.9,
      [x, y, z] = [MID + Math.cos(q) * r, MID + Math.sin(q) * r, 6.6 + ((i * 5) % 7) * 0.22];
    air.cyl(x, y, z, 0.06, 0.06, 0.4, "#fbf3df", "m", 7).leaf(x, y, z + 0.51, 0.08, "#ffd37a", 0.8, 0.8, 1.9).halo(x, y, z + 0.48, 1.2, lit ? "#c0702a" : "#6a4418");
  }
  if (m.lit)
    for (let i = 0; i < (m.night ? 120 : 34); i++) {
      const q = i * 2.39996,
        r = 16 + ((i * 37) % 60) * 0.62;
      air.halo(MID + Math.cos(q) * r, MID + Math.sin(q) * r, 34 - r * 0.35 + ((i * 13) % 11), 0.7 + ((i * 7) % 5) * 0.22, i % 5 ? "#8f9be0" : "#e6d3a0");
    }
  const candles = air.group();
  // Nobody would know whose shadow that is.
  candles.traverse((o) => (o.castShadow = false));
  candles.add(aloft(m));
  return candles;
}
/** The floor, once one knows what stands on it. */
export const hallFloor = (lit, o) =>
  paintFloor({
    lit,
    ...o,
    windows: ["n", "nw", "ne", "w", "e", "sw", "se"].flatMap((k) => [-1, 1].map((s) => ({ ...WALLS[k], s, sheet: paneOf(s, lit).userData.sheet }))),
  });
/** The tree of the Agora, in its round basin, when no feast takes its place. */
export function agoraTree(b, bl) {
  const [x, y] = [0, 0];
  for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) if (Math.hypot(i + 0.5, j + 0.5) < 2.7) bl.add(MID + i + "," + (MID + j));
  b.cyl(x, y, 0, 1.75, 1.85, 0.5, DARK, "pl", 40).cyl(x, y, 0.48, 1.85, 1.85, 0.1, "#f7efdf", "m", 40).cyl(x, y, 0.5, 1.6, 1.6, 0.1, "#6d8f4e", "m", 40);
  const P = [[x, y, 0.5, 0.4], [x + 0.08, y, 1.2, 0.31], [x - 0.06, y + 0.05, 2, 0.27], [x + 0.1, y, 2.7, 0.22]];
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < 6; j++) { const t = j / 6, [p, q] = [P[i], P[i + 1]]; b.sph(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, p[3] + (q[3] - p[3]) * t, j % 2 ? "#7a5638" : "#83603f", "m", 1, 1, 1.1, 9); }
  for (const a of [0, 1.6, 2.9, 4.4]) for (let j = 0; j < 7; j++) b.sph(x + Math.cos(a) * j * 0.17, y + Math.sin(a) * j * 0.17, 2.3 + j * 0.16, 0.16 - j * 0.012, "#7a5638", "m", 1, 1, 1, 7);
  for (let i = 0; i < 64; i++) {
    const v = 1 - (2 * (i + 0.5)) / 64, q = Math.sqrt(1 - v * v), a = i * 2.4;
    b.sph(x + Math.cos(a) * q * 1.65, y + Math.sin(a) * q * 1.65, 3.75 + v * 0.95, 0.46 + (i % 3) * 0.07, shade(leaf[i % 4], 0.92 + v * 0.22), "m", 1, 1, 0.85, 8);
  }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 1.3 + (i % 3) * 0.12; b.sph(x + Math.cos(a) * q, y + Math.sin(a) * q, 0.64, 0.1 + (i % 2) * 0.04, i % 3 ? leaf[i % 4] : "#f7d9e6", "m", 1, 1, 0.9, 6); }
}
