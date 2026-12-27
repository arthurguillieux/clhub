import { lionFace } from "./face";
import * as T from "three";
import { Batch, DG, bend, rand, shade } from "./bricks";
import { glyph } from "./glyphs";
import { lioness } from "./sekhmet";
import { world } from "./state";

/** Behind the red door: the temple of Sekhmet. A nave towards her throne; the fire on the left, the spring on the right, the ring in the middle. */
export const TEMPLE = { w: 22, h: 24 };
const HIGH = 7.2;
const GOLD = "#e2aa38",
  RED = "#8f1022",
  INK = "#1a141c",
  STONE = "#362b35";
export const PLACES_IN = { fire: [3.2, 12], spring: [18.8, 12], ring: [11, 15.4], throne: [11, 2.6] };

export const canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};
export const painted = (c, o = {}) => {
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 8;
  return bend(new T.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0.05, side: T.DoubleSide, ...o }));
};
export const glow = (g, x, y, r, rgb, a) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [t, k] of [[0, 1], [0.35, 0.5], [0.7, 0.14], [1, 0]]) q.addColorStop(t, `rgba(${rgb},${a * k})`);
  g.fillStyle = q;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
};

/** A wall `L` long, painted from the floor to the cornice. `fires`: where a flame lights it. */
function fresco(L, seed, fires, middle) {
  const k = 78,
    [c, g] = canvas(Math.round(L * k), Math.round(HIGH * k)),
    H = HIGH;
  world.seed = seed;
  // From here on in cells, from the bottom.
  g.setTransform(k, 0, 0, k, 0, H * k);
  const row = (y, h, col) => ((g.fillStyle = col), g.fillRect(0, -y - h, L, h));
  row(0, H, "#7a1520");
  for (let j = 0; j < 9; j++) {
    let x = -rand();
    while (x < L) {
      const w = 1.2 + rand();
      g.fillStyle = `rgba(${rand() < 0.5 ? "20,0,8" : "255,150,90"},${0.03 + rand() * 0.07})`;
      g.fillRect(x + 0.015, -(j + 1) * 0.8 + 0.015, w - 0.03, 0.77);
      x += w;
    }
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${rand() < 0.6 ? "30,4,10" : "255,190,120"},${rand() * 0.12})`;
    g.beginPath();
    g.ellipse(rand() * L, -rand() * H, 0.02 + rand() * 0.2, 0.01 + rand() * 0.07, rand() * 3, 0, 7);
    g.fill();
  }
  row(0, 1.15, INK);
  for (const [y, h, col] of [[1.15, 0.07, GOLD], [1.27, 0.12, "#c8452f"], [1.44, 0.05, GOLD], [4.85, 0.05, GOLD], [4.95, 0.12, INK], [5.12, 0.05, GOLD], [6.2, 0.06, GOLD], [6.3, 0.9, INK]]) row(y, h, col);
  for (let i = 0; i < L / 0.62; i++) glyph(g, "lotus", 0.31 + i * 0.62, -0.14, 0.78, i % 2 ? GOLD : "#b23a2c");
  for (let i = 0; i < L / 0.55; i++) glyph(g, "cobra", 0.28 + i * 0.55, -5.24, 0.86, i % 2 ? GOLD : "#f0c868");
  for (let i = 0; i < L / 0.24; i++) {
    g.fillStyle = i % 3 == 0 ? GOLD : i % 3 == 1 ? "#a3182a" : "#4a2028";
    g.fillRect(i * 0.24, -7.05, 0.17, 0.6);
  }
  // The great figures, and between them the columns of small signs.
  const figures = ["lioness", "ankh", "eye", "lioness", "sun", "lotus"],
    small = ["ankh", "eye", "water", "flame", "sun", "cobra", "lotus"],
    n = Math.round(L / 2.75);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * L) / n;
    if (middle && Math.abs(x - L / 2) < (middle == "way" ? 2.3 : 3.4)) continue;
    const name = figures[(i + seed) % figures.length];
    glyph(g, name, x + 0.03, -1.77, name == "lioness" ? 2.7 : 2.35, "rgba(20,4,8,.75)");
    glyph(g, name, x, -1.8, name == "lioness" ? 2.7 : 2.35, name == "lioness" ? "#1b1218" : GOLD);
    if (name == "lioness") {
      glyph(g, name, x, -1.8, 2.7, "rgba(226,170,56,.92)");
    }
    const u = ((i + 1) * L) / n;
    if (u < L - 0.6 && !(middle && Math.abs(u - L / 2) < (middle == "way" ? 2.6 : 3.2))) {
      g.fillStyle = "rgba(20,6,12,.62)";
      g.fillRect(u - 0.24, -4.68, 0.48, 3.1);
      g.strokeStyle = GOLD;
      g.lineWidth = 0.025;
      g.strokeRect(u - 0.24, -4.68, 0.48, 3.1);
      for (let j = 0; j < 7; j++) glyph(g, small[(rand() * small.length) | 0], u, -1.68 - j * 0.43, 0.33, "#f0cd7a");
    }
  }
  // The night above, the fire below.
  let q = g.createLinearGradient(0, -H, 0, -2.4);
  q.addColorStop(0, "rgba(12,4,20,.72)");
  q.addColorStop(1, "rgba(12,4,20,0)");
  g.fillStyle = q;
  g.fillRect(0, -H, L, H);
  q = g.createLinearGradient(0, 0, 0, -1);
  q.addColorStop(0, "rgba(8,2,8,.6)");
  q.addColorStop(1, "rgba(8,2,8,0)");
  g.fillStyle = q;
  g.fillRect(0, -1, L, 1);
  g.globalCompositeOperation = "lighter";
  for (const x of fires) glow(g, x, -2.3, 3.6, "255,96,24", 0.42);
  return painted(c);
}
/** The ground: black marble, gold, a road of red. */
function ground() {
  const { w, h } = TEMPLE,
    k = 80,
    [c, g] = canvas(w * k, h * k);
  world.seed = 12;
  g.scale(k, k);
  for (let x = 0; x < w; x += 2)
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = shade((x + y) % 4 ? "#3a2c33" : "#281e26", 0.9 + rand() * 0.25);
      g.fillRect(x, y, 2, 2);
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = `rgba(${rand() < 0.4 ? "226,170,56" : "255,220,200"},${0.05 + rand() * 0.14})`;
        g.lineWidth = 0.01 + rand() * 0.02;
        g.beginPath();
        let [a, b] = [x + rand() * 2, y + rand() * 2];
        g.moveTo(a, b);
        for (let z = 0; z < 4; z++) g.lineTo((a = Math.min(x + 2, Math.max(x, a + (rand() - 0.4) * 0.8))), (b = Math.min(y + 2, Math.max(y, b + (rand() - 0.5) * 0.9))));
        g.stroke();
      }
      g.strokeStyle = "#8a6426";
      g.lineWidth = 0.035;
      g.strokeRect(x, y, 2, 2);
    }
  // The road to the throne.
  for (const [q, col] of [[1.75, GOLD], [1.66, INK], [1.42, GOLD], [1.36, "#a3182a"], [1.0, "#8f1022"]]) {
    g.fillStyle = col;
    g.fillRect(11 - q, 4.4, 2 * q, h - 4.4);
  }
  for (let y = 5; y < h; y += 0.5) for (const s of [-1, 1]) glyph(g, "flame", 11 + s * 1.54, y + 0.1, 0.24, GOLD);
  // The ring, and its two marks.
  const [cx, cy] = PLACES_IN.ring;
  const ring = (r, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.fill();
  };
  for (const [r, col] of [[3.9, GOLD], [3.8, INK], [3.25, GOLD], [3.17, "#d9a45a"], [3.1, "#c98d44"]]) ring(r, col);
  for (let i = 0; i < 24; i++) {
    g.save();
    g.translate(cx, cy);
    g.rotate((i / 24) * 6.2832);
    glyph(g, i % 2 ? "flame" : "cobra", 0, -3.3, 0.42, i % 2 ? "#d8452a" : GOLD);
    g.restore();
  }
  for (let i = 0; i < 700; i++) {
    const [a, r] = [rand() * 7, Math.sqrt(rand()) * 3.05];
    g.fillStyle = `rgba(${rand() < 0.5 ? "90,50,16" : "255,226,170"},${rand() * 0.26})`;
    g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.02 + rand() * 0.09, 0.02 + rand() * 0.03);
  }
  g.save();
  g.translate(cx, cy + 0.85);
  glyph(g, "sun", 0, 0.7, 2.1, "rgba(143,16,34,.55)");
  g.restore();
  for (const s of [-1, 1]) {
    g.fillStyle = s < 0 ? "#8f1022" : INK;
    g.fillRect(cx + s * 1.9 - 0.1, cy - 0.7, 0.2, 1.4);
  }
  // Under the columns and along the walls, the dark; where there is fire, its light.
  for (const x of [6, 16]) for (const y of COLUMNS) glow(g, x, y, 1.5, "4,0,6", 0.75);
  const q = g.createRadialGradient(11, 12, 6, 11, 12, 17);
  q.addColorStop(0, "rgba(6,0,10,0)");
  q.addColorStop(1, "rgba(6,0,10,.72)");
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "lighter";
  glow(g, 1, 12, 5.6, "255,90,20", 0.7);
  glow(g, 21, 12, 4.6, "255,190,150", 0.42);
  glow(g, 11, 4.6, 5, "255,130,40", 0.34);
  for (const [x, y] of BRAZIERS) glow(g, x, y, 2.6, "255,100,30", 0.42);
  return painted(c, { roughness: 0.56, metalness: 0.1 });
}
const COLUMNS = [5.4, 9.9, 14.4, 18.9];
const BRAZIERS = [[7.7, 5.6], [14.3, 5.6], [7.4, 21.2], [14.6, 21.2]];

function column(b, x, y) {
  b.cyl(x, y, 0, 0.82, 0.88, 0.22, "#3a2c30", "m", 24).cyl(x, y, 0.22, 0.7, 0.76, 0.14, GOLD, "me", 24);
  b.cyl(x, y, 0.36, 0.5, 0.6, 4.3, RED, "m", 24);
  for (const [z, h, c] of [[0.5, 0.5, INK], [1.0, 0.07, GOLD], [2.1, 0.07, GOLD], [2.17, 0.42, INK], [2.59, 0.07, GOLD], [3.75, 0.07, GOLD], [3.82, 0.3, "#c8452f"], [4.12, 0.07, GOLD], [4.3, 0.3, INK]]) {
    const r = (u) => 0.6 - ((u - 0.36) / 4.3) * 0.1 + 0.018;
    b.cyl(x, y, z, r(z + h), r(z), h, c, c == GOLD ? "me" : "m", 24);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832;
    b.leaf(x + Math.cos(a) * 0.55, y + Math.sin(a) * 0.55, 2.38, 0.1, GOLD, 1, 1, 1.5);
    b.rod([x + Math.cos(a) * 0.6, y + Math.sin(a) * 0.6, 1.1], [x + Math.cos(a) * 0.575, y + Math.sin(a) * 0.575, 2.06], 0.03, i % 2 ? "#a3182a" : "#6b0d1a", "m", 5);
  }
  // A lotus that opens.
  b.cyl(x, y, 4.62, 0.98, 0.5, 0.95, RED, "m", 24).cyl(x, y, 5.52, 1.02, 0.99, 0.1, GOLD, "me", 24);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.2832,
      [u, v] = [Math.cos(a), Math.sin(a)],
      c = i % 2 ? GOLD : INK;
    b.poly([[x + u * 0.53, y + v * 0.53, 4.62], [x + Math.cos(a - 0.17) * 0.83, y + Math.sin(a - 0.17) * 0.83, 5.1], [x + u * 1.04, y + v * 1.04, 5.54], [x + Math.cos(a + 0.17) * 0.83, y + Math.sin(a + 0.17) * 0.83, 5.1]], c, i % 2 ? "me" : "m");
  }
  b.box(x - 0.72, y - 0.72, 5.62, 1.44, 1.44, 0.3, "#3a2c30", "m", 0.04);
}
/** One tongue of fire, painted: red at its edge, white at its heart. */
const tongues = new Map();
function tongue(n) {
  if (tongues.has(n)) return tongues.get(n);
  const [c, g] = canvas(128, 192);
  world.seed = 31 + n * 7;
  const lick = (x, w, h0, col) => {
    const h = h0 * 0.86;
    const lean = (rand() - 0.5) * 30;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x + lean, 160 - h);
    g.bezierCurveTo(x + w * 0.2, 160 - h * 0.7, x + w, 160 - h * 0.5, x + w * 0.8, 160 - h * 0.2);
    g.bezierCurveTo(x + w * 0.6, 172, x - w * 0.6, 172, x - w * 0.8, 160 - h * 0.2);
    g.bezierCurveTo(x - w, 160 - h * 0.45, x - w * 0.1, 160 - h * 0.6, x + lean, 160 - h);
    g.fill();
  };
  for (const [blur, col, k, m] of [[9, "rgba(190,24,6,.75)", 1, 5], [6, "rgba(255,84,14,.9)", 0.82, 5], [5, "rgba(255,168,40,.95)", 0.6, 4], [5, "rgba(255,240,170,1)", 0.36, 3]]) {
    g.filter = `blur(${blur}px)`;
    for (let i = 0; i < m; i++) lick(64 + (i - (m - 1) / 2) * 13 * k + (rand() - 0.5) * 8, (20 + rand() * 9) * (0.5 + k * 0.5), (105 + rand() * 65 - Math.abs(i - (m - 1) / 2) * 24) * k, col);
  }
  g.filter = "none";
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  const m = new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false });
  tongues.set(n, m);
  return m;
}
/** Fire: tongues that face who looks (`lick`: the page makes them dance). */
export function blaze(s = 1) {
  const g = new T.Group();
  for (const [n, x, z, w, h] of [[0, 0, -0.05, 1.05, 1.5], [1, -0.22, 0.12, 0.72, 1.05], [2, 0.22, 0.14, 0.72, 1.12]]) {
    const q = new T.Sprite(tongue(n));
    q.center.set(0.5, 0.09);
    q.scale.set(w, h, 1);
    q.position.set(x, 0.06, z);
    q.raycast = () => {};
    q.userData.lick = [w, h, n * 2.1 + s];
    g.add(q);
  }
  const b = new Batch();
  b.halo(0, 0, 0.55, 5, "#7a2609");
  g.add(b.group());
  g.scale.setScalar(s);
  return g;
}
export const brazier = (b, x, y) => {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5;
    b.rod([x + Math.cos(a) * 0.42, y + Math.sin(a) * 0.42, 0], [x + Math.cos(a) * 0.16, y + Math.sin(a) * 0.16, 0.95], 0.045, INK, "gl", 8).sph(x + Math.cos(a) * 0.42, y + Math.sin(a) * 0.42, 0.05, 0.08, GOLD, "me");
  }
  b.cyl(x, y, 0.92, 0.5, 0.2, 0.34, INK, "gl", 24).tor(x, y, 1.27, 0.5, 0.05, GOLD, Math.PI / 2, "me").tor(x, y, 0.96, 0.24, 0.035, GOLD, Math.PI / 2, "me");
};
/** Seated, in black granite, as those of Karnak. */
export function statue(turn, far = false) {
  const b = new Batch();
  b.dye = (c) => (["#e8b23c", "#b9822a", "#ffbf2b", "#ff3b2a", "#e0341f", "#ff6a35", "#7a2410", "#ffb22e", "#d8a040", "#0f0a11"].includes(c) ? c : c == "#ffffff" ? c : STONE);
  b.box(-0.36, -0.42, 0, 0.72, 0.9, 0.12, "#e8b23c", "me", 0.02).box(-0.34, -0.4, 0.12, 0.68, 0.52, 0.52, STONE, "gl", 0.03).box(-0.34, -0.42, 0.6, 0.68, 0.12, 0.36, STONE, "gl", 0.03);
  b.box(-0.2, -0.2, 0.62, 0.4, 0.56, 0.17, STONE, "gl", 0.07);
  for (const s of [-1, 1]) {
    b.box(s * 0.105 - 0.075, 0.2, 0.12, 0.15, 0.16, 0.62, STONE, "gl", 0.06).box(s * 0.105 - 0.075, 0.2, 0.12, 0.15, 0.27, 0.08, STONE, "gl", 0.03);
    b.rod([s * 0.21, -0.1, 1.2], [s * 0.225, -0.04, 0.9], 0.055, STONE, "gl", 10).rod([s * 0.225, -0.04, 0.9], [s * 0.13, 0.26, 0.81], 0.045, STONE, "gl", 10).sph(s * 0.21, -0.1, 1.2, 0.07, STONE, "gl").sph(s * 0.13, 0.28, 0.81, 0.055, STONE, "gl");
    b.tor(s * 0.215, -0.08, 1.06, 0.056, 0.012, "#e8b23c", Math.PI / 2, "me");
  }
  b.cyl(0, -0.1, 0.72, 0.13, 0.16, 0.3, STONE, "gl", 18).cyl(0, -0.1, 0.98, 0.18, 0.13, 0.26, STONE, "gl", 18).sph(0, -0.1, 1.22, 0.17, STONE, "gl", 1.15, 0.8, 0.5, 16).cyl(0, -0.1, 1.22, 0.07, 0.08, 0.16, STONE, "gl", 12);
  for (const [r, z] of [[0.12, 1.29], [0.17, 1.25], [0.21, 1.2]]) b.tor(0, -0.09, z, r, 0.02, "#e8b23c", Math.PI / 2 + 0.15, "me");
  b.box(-0.06, 0.31, 0.2, 0.12, 0.06, 0.56, "#e8b23c", "me", 0.01);
  b.at(0, -0.1, 0.02, 0, 1.06, () => lioness(b, { stone: { body: STONE, deep: "#0f0a11", line: "#d8a040", eye: "#ffb22e", far } }));
  const g = b.group();
  g.scale.setScalar(2.05);
  g.rotation.y = turn;
  return g;
}
/** A way out on a side wall, tall, whose light one sees from afar; `side`: 1 on the left wall, -1 on the right one. */
export function way(b, x, y, side, light, stone, W = 1.7, H = 4.3) {
  const at = (u, z, out) => [x + side * out, y + u, z],
    arch = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (i / 14);
    arch.push([Math.cos(a) * W, H - W + Math.sin(a) * W * 1.15]);
  }
  const hole = [[W, 0], ...arch, [-W, 0]];
  b.poly(hole.map(([u, z]) => at(u, z, 0.06)), light, "on");
  for (const [k, c] of [[0.84, 1.22], [0.6, 1.4]]) b.poly(hole.map(([u, z]) => at(u * k, z * (0.5 + k / 2), 0.07 + (1 - k) * 0.05)), shade(light, c), "on");
  for (let i = 0; i + 1 < hole.length; i++) {
    const [p, q] = [hole[i], hole[i + 1]];
    b.rod(at(p[0] * 1.09, p[1] * 1.03, 0.12), at(q[0] * 1.09, q[1] * 1.03, 0.12), 0.24, stone, "gl", 10).rod(at(p[0], p[1], 0.2), at(q[0], q[1], 0.2), 0.07, GOLD, "me", 8).rod(at(p[0] * 1.2, p[1] * 1.075, 0.12), at(q[0] * 1.2, q[1] * 1.075, 0.12), 0.05, GOLD, "me", 8);
  }
  b.halo(x + side * 0.8, y, 2, 11, side > 0 ? "#8a2a0a" : "#6a4a34").pool(side > 0 ? x : x - 4.4, y - 2.4, 0.05, 4.4, 4.8, light);
}
/** A light curtain, drawn aside. */
export function gauze(b, x, y, dir, c, H = 4.4) {
  for (let i = 0; i < 7; i++) {
    const f = (t, k) => [x - Math.sin(k * 1.9) * 0.07, y + dir * (k * 0.17 * (1 - Math.sin(Math.min(1, t * 1.25) * 1.57) * 0.62)), H * (1 - t) + 0.05];
    for (let j = 0; j < 6; j++) b.poly([f(j / 6, i), f(j / 6, i + 1), f((j + 1) / 6, i + 1), f((j + 1) / 6, i)], shade(c, i % 2 ? 1 : 0.9));
  }
}
/** The sun with its wings, on the wall. */
function wingedSun(b, y, z, s = 1) {
  b.sph(0, y, z, 0.86 * s, "#d8301a", "gl", 1, 0.3, 1, 32).tor(0, y + 0.06, z, 0.88 * s, 0.1 * s, GOLD, 0, "me").sph(0, y + 0.2 * s, z, 0.5 * s, "#ff6a30", "on", 1, 0.12, 1, 24).halo(0, y + 0.4, z, 6 * s, "#7a200a");
  for (const q of [-1, 1])
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 12 - r * 2; i++) {
        const l = (0.95 - r * 0.2 - i * 0.012) * s,
          x = q * (0.98 + i * 0.27) * s,
          at = z + (0.18 + Math.sin(i * 0.2) * 0.38 - 0.0) * s;
        b.poly([[x - q * 0.13 * s, y + 0.04 + r * 0.035, at], [x + q * 0.12 * s, y + 0.04 + r * 0.035, at], [x + q * (0.2 + i * 0.012) * s, y + 0.04 + r * 0.035, at - l], [x + q * (0.02 + i * 0.012) * s, y + 0.04 + r * 0.035, at - l - 0.07 * s]], r == 1 ? "#a3182a" : r ? INK : shade(GOLD, i % 2 ? 1 : 0.82), r == 1 || r == 2 ? "m" : "me");
        if (!r) b.sph(x, y + 0.13, at, 0.13 * s, GOLD, "me", 1.1, 0.7, 0.7, 8);
      }
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) b.sph(q * (0.95 + Math.sin(i) * 0.05) * s, y + 0.2, z - (0.62 + i * 0.1) * s + 0.1, 0.075 * s, GOLD, "me", i > 3 ? 1.6 : 1, 0.7, 1, 8);
}

export function templeScene() {
  const { w, h } = TEMPLE,
    b = new Batch(),
    G = [],
    bl = new Set(),
    walls = [];
  const shut = (x0, y0, x1, y1) => {
    for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) bl.add(x + "," + y);
  };
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.5, "#0c0710", "m", 48);
  const floor = new T.Mesh(new T.PlaneGeometry(w, h), ground());
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(w / 2, 0, h / 2);
  floor.receiveShadow = true;
  G.push(floor);
  // Three walls; one comes in from the south.
  for (const [x, y, a, L, seed, fires, mid] of [[w / 2, 0, 0, w, 3, [7.7, 14.3], true], [0, h / 2, Math.PI / 2, h, 4, [12, 2.8, 21.2], "way"], [w, h / 2, -Math.PI / 2, h, 7, [2.8, 21.2], "way"]]) {
    const g = new T.Group(),
      m = new T.Mesh(new T.PlaneGeometry(L, HIGH), fresco(L, seed, fires, mid)),
      q = new Batch();
    m.position.y = HIGH / 2;
    m.receiveShadow = true;
    q.box(-L / 2 - 0.3, -0.4, -0.3, L + 0.6, 0.36, HIGH + 0.3, "#1a1016", "m", 0.01).box(-L / 2, -0.4, HIGH, L, 0.75, 0.32, GOLD, "me", 0.05).box(-L / 2, -0.4, HIGH + 0.3, L, 0.9, 0.22, INK, "m", 0.05);
    g.add(m, q.group());
    g.position.set(x, 0, y);
    g.rotation.y = a;
    g.traverse((o) => (o.castShadow = false));
    G.push(g);
    walls.push({ x, y, n: [Math.sin(a), Math.cos(a)], parts: [g] });
  }
  for (const x of [6, 16])
    for (const y of COLUMNS) {
      column(b, x, y);
      shut(x - 0.5, y - 0.5, x + 0.5, y + 0.5);
    }
  // Her throne, up three steps.
  for (const [i, c] of [[0, "#3a2c30"], [1, "#2a2129"], [2, "#8f1022"]]) {
    const q = 3.3 - i * 0.55;
    b.box(11 - q, 0, i * 0.2, 2 * q, 4.3 - i * 0.6, 0.2, c, "gl", 0.02).box(11 - q, 4.3 - i * 0.6 - 0.05, i * 0.2 + 0.13, 2 * q, 0.07, 0.07, GOLD, "me", 0.01);
  }
  // The seat is short: the legs come down in front of it, onto the footstool.
  b.box(10.45, 1.86, 0.6, 1.1, 0.78, 0.21, "#8f1022", "pl", 0.05).box(10.42, 1.84, 0.78, 1.16, 0.82, 0.04, GOLD, "me", 0.01).box(10.15, 0.9, 0.6, 1.7, 0.92, 0.7, INK, "gl", 0.04).box(10.05, 0.75, 0.6, 1.9, 0.3, 2.9, INK, "gl", 0.05).box(10.2, 1.04, 0.75, 1.6, 0.05, 2.6, RED, "pl", 0.02).box(10.22, 1.05, 1.27, 1.56, 0.78, 0.13, "#a3182a", "pl", 0.06).box(10.2, 1.8, 0.66, 1.6, 0.035, 0.07, GOLD, "me", 0.01).box(10.2, 1.8, 1.17, 1.6, 0.035, 0.07, GOLD, "me", 0.01);
  for (const s of [-1, 1]) {
    b.box(11 + s * 0.85 - 0.13, 0.95, 0.6, 0.26, 1.35, 1.15, GOLD, "me", 0.05);
    b.at(11 + s * 0.85, 2.12, 1.9, 0, 0.98, () => lionFace(b, 0, { stone: { body: "#f0b848", deep: "#9a661c", line: "#3a1a0c", eye: "#ff5a2a" } }));
    b.cyl(11 + s * 0.96, 0.9, 0.6, 0.07, 0.07, 3.1, GOLD, "me", 10).sph(11 + s * 0.96, 0.9, 3.76, 0.13, "#d8301a", "gl");
  }
  b.sph(11, 0.9, 3.72, 0.24, "#d8301a", "gl", 1, 0.4, 1, 20).tor(11, 0.98, 3.72, 0.25, 0.04, GOLD, 0, "me");
  b.at(11, 0.05, 0, 0, 1, () => wingedSun(b, 0.05, 5.3));
  shut(7.6, 0, 14.4, 4);
  for (const s of [-1, 1]) {
    const g = statue(s * -0.22);
    g.position.set(11 + s * 5.0, 0, 2.1);
    G.push(g);
    shut(11 + s * 5 - 1, 0.6, 11 + s * 5 + 1, 3.6);
  }
  const fires = [];
  for (const [x, y] of BRAZIERS) {
    brazier(b, x, y);
    fires.push([x, y, 1.18, 0.62]);
    shut(x - 0.4, y - 0.4, x + 0.4, y + 0.4);
  }
  way(b, 0.05, 12, 1, "#ff5a1a", INK);
  way(b, w - 0.05, 12, -1, "#ffd9b8", "#f3dcc6");
  for (const [x, y] of [[1.2, 8.9], [1.2, 15.1]]) {
    brazier(b, x, y);
    fires.push([x, y, 1.18, 0.9]);
    shut(x - 0.4, y - 0.4, x + 0.4, y + 0.4);
  }
  // On the side of the spring: gauze, flowers, small lamps.
  for (const s of [-1, 1]) {
    gauze(b, w - 0.35, 12 + s * 1.55, -s, "#fbe6da");
    for (let i = 0; i < 5; i++) {
      const [u, v] = [w - 1.3 + (i % 2) * 0.45, 12 + s * (2.75 + i * 0.22)];
      b.cyl(u, v, 0, 0.1, 0.08, 0.1, GOLD, "me", 10).sph(u, v, 0.17, 0.045, "#ffe2a0", "on", 0.8, 0.8, 1.7).halo(u, v, 0.18, 1.4, "#6a4a22");
    }
  }
  // The ring: two standards face to face, the blades waiting on their rack.
  {
    const [x, y] = PLACES_IN.ring;
    for (const s of [-1, 1]) {
      const u = x + s * 3.55,
        c = s < 0 ? "#a3182a" : INK;
      b.cyl(u, y, 0, 0.3, 0.36, 0.2, GOLD, "me", 16).cyl(u, y, 0.2, 0.05, 0.05, 3.5, "#3a2018", "m", 10).sph(u, y, 3.8, 0.2, "#d8301a", "gl").tor(u, y, 3.8, 0.21, 0.04, GOLD, 0, "me").box(u - 0.6, y - 0.03, 3.36, 1.2, 0.07, 0.07, GOLD, "me", 0.02);
      for (let i = 0; i < 6; i++) {
        const [z0, z1] = [3.36 - i * 0.3, 3.36 - (i + 1) * 0.3],
          f = (z) => y + 0.05 + Math.sin(z * 3.1) * 0.05;
        b.poly([[u - 0.5, f(z0), z0], [u + 0.5, f(z0), z0], [u + 0.5, f(z1), z1], [u - 0.5, f(z1), z1]], shade(c, i % 2 ? 1.1 : 0.95));
      }
      b.poly([[u - 0.5, y + 0.05, 1.56], [u + 0.5, y + 0.05, 1.56], [u, y + 0.08, 1.2]], c).sph(u, y + 0.14, 2.6, 0.26, GOLD, "me", 1, 0.12, 1, 18).sph(u, y + 0.17, 2.6, 0.16, s < 0 ? INK : "#a3182a", "gl", 1, 0.1, 1, 16);
      shut(u - 0.3, y - 0.3, u + 0.3, y + 0.3);
    }
  }
  G.push(b.group());
  for (const [x, y, z, s] of fires) {
    const f = blaze(s);
    f.position.set(x, z, y);
    G.push(f);
  }
  return {
    w, h, G, bl, walls, acts: [], labs: [
      { x: 1, y: 12, z: 5.2, n: "La Fureur", c: "zn", col: "#ff9a5a" },
      { x: 21, y: 12, z: 5.2, n: "La Source", c: "zn", col: "#ffd9c0" },
      { x: 11, y: 15.4, z: 4.4, n: "Le Cercle", c: "zn", col: "#ffd27a" },
    ], items: [],
    LT: [
      [2.6, 12, 3.2, "#ff7a30"],
      [11, 5.4, 2.7, "#ffd2a4", 1.0],
      [19.4, 12, 2.8, "#ffd0a8"],
      [11, 16.5, 4.4, "#ffa050"],
    ],
    name: "Le temple de Sekhmet", exit: [-9, -9], ok: () => true, pass: () => true,
  };
}
void DG;
