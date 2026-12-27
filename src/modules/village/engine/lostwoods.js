import * as T from "three";
import { CLEARINGS, HEART, SWORD, pathsOf } from "../domain/woods";
import { turnTo } from "./actors";
import { Batch, PUFF, bend, blank, clamp, now, rand, shade, still } from "./bricks";
import { burst, dots, gone } from "./dust";
import { playWoods } from "./sound";
import { target } from "./space";
import { world } from "./state";
import { PLANTED, rock, sword } from "./sword";
import { shout } from "./wildlife";

/** Inside the Lost Woods (domain/woods.ts): one clearing at a time, drawn from its number; and the sword one finds there. */

/** Cells of a side, the path of the middle included. */
const W = 19;
const MID = 9;
/** Out of each end, and where one arrives by it. */
const ENDS = { n: [MID, 0], e: [W - 1, MID], s: [MID, W - 1], w: [0, MID] };
const toward = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
/** The middle of a clearing. */
export const CENTRE = [9, 9];
export const arriveBy = (side) => ENDS[side].map((v, i) => v - toward[side][i] * 2);
export const stepIn = (side) => ENDS[side].map((v, i) => v - toward[side][i] * 5);
const BARK = "#54423a";
const LEAF = ["#2b6440", "#357249", "#235642", "#447a45"];

/** Square, its corners rounded; and the paths. */
const grass = (x, y) => Math.max(Math.abs(x - 9.5), Math.abs(y - 9.5)) < 6.5 && Math.hypot(x - 9.5, y - 9.5) < 7.9;
const onPath = (sides, x, y) => sides.some((s) => ((x - 9.5) * toward[s][0] + (y - 9.5) * toward[s][1] > 0) && Math.abs((x - 9.5) * toward[s][1] + (y - 9.5) * toward[s][0]) < 1.5);

/** A trunk, a root, a branch: round, knotty, thinner towards its end. */
function bough(b, pts, r0, r1, col) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, z, y))),
    n = Math.max(3, Math.round(curve.getLength() / 0.42)),
    g = new T.TubeGeometry(curve, n, 1, 7, false),
    { position: p, normal: q } = g.attributes;
  for (let i = 0; i <= n; i++) {
    const r = r0 + (r1 - r0) * (i / n);
    for (let j = 0; j <= 7; j++) {
      const k = i * 8 + j,
        // From the middle of the tube, whose radius is 1 for now, out to the bark.
        w = r * (1 + Math.sin(i * 1.9 + (j % 7) * 2.6) * 0.09) - 1;
      p.setXYZ(k, p.getX(k) + q.getX(k) * w, p.getY(k) + q.getY(k) * w, p.getZ(k) + q.getZ(k) * w);
    }
  }
  const all = g.toNonIndexed();
  all.computeVertexNormals();
  b.geo(all, new T.Matrix4(), col, "m");
  g.dispose();
  all.dispose();
}

// ───────── The ground, painted ─────────

/** What the picture covers, in cells, and how fine it is. */
const FROM = -9,
  SPAN = 37,
  DOTS = 1024;
const brushes = {};
/** A soft round touch of colour, or one whose edge is torn as moss is. */
const brush = (col, torn) =>
  (brushes[col + torn] ??= (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d"),
      [r, v, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
    if (torn) {
      g.fillStyle = col;
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4,
          d = Math.sqrt(i / 46) * 24;
        g.globalAlpha = 0.5;
        g.beginPath();
        g.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 3 + ((i * 7) % 5), 0, 6.3);
        g.fill();
      }
    } else {
      const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [s, a] of [[0, 1], [0.45, 0.62], [0.75, 0.2], [1, 0]]) q.addColorStop(s, `rgba(${r},${v},${b},${a})`);
      g.fillStyle = q;
      g.fillRect(0, 0, 64, 64);
    }
    return c;
  })());
let ground = null;
/** One picture for all the clearings, painted again at each. */
function paintGround(sides, heart) {
  if (!ground) {
    const c = document.createElement("canvas");
    c.width = c.height = DOTS;
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.anisotropy = 4;
    ground = { g: c.getContext("2d"), map, it: null };
  }
  const { g } = ground,
    k = DOTS / SPAN,
    touch = (col, x, y, r, a, torn = 0) => {
      g.globalAlpha = a;
      g.drawImage(brush(col, torn), (x - r - FROM) * k, (y - r - FROM) * k, 2 * r * k, 2 * r * k);
    };
  g.globalAlpha = 1;
  g.fillStyle = "#14332d";
  g.fillRect(0, 0, DOTS, DOTS);
  // Under the trees: moss and dead leaves. It fades before the edge of the picture.
  for (let i = 0; i < 150; i++) {
    const a = rand() * 6.28,
      r = 5 + rand() * 9;
    touch(["#1f4a38", "#0e2824", "#24533a", "#183f34"][i % 4], 9.5 + Math.cos(a) * r, 9.5 + Math.sin(a) * r, 0.8 + rand() * 1.8, 0.5, i % 3 ? 1 : 0);
  }
  // The clearing: light in its middle.
  const [low, mid, high] = heart ? ["#4a8a4c", "#6aa95c", "#93c96e"] : ["#2c6448", "#3f8056", "#5b9a62"];
  const spot = (r) => {
    const a = rand() * 6.28,
      d = Math.sqrt(rand()) * r;
    // Its corners are rounded rather than round.
    const s = 1 + 0.12 * Math.abs(Math.sin(2 * a));
    return [9.5 + Math.cos(a) * d * s, 9.5 + Math.sin(a) * d * s];
  };
  for (let i = 0; i < 90; i++) touch(low, ...spot(6.6), 1.5 + rand(), 0.75, i % 2);
  for (let i = 0; i < 80; i++) touch(mid, ...spot(5.6), 1 + rand() * 1.2, 0.6, i % 2);
  for (let i = 0; i < 46; i++) touch(high, ...spot(3.9), 0.7 + rand() * 1.1, 0.34, i % 2);
  // The paths, trodden, darker and darker as they go in under the trees.
  for (const s of sides) {
    const [u, v] = toward[s];
    for (const [cols, wide, n] of [[["#4f4a32", "#3f4430"], 1.35, 44], [["#8d8157", "#7d7048", "#9a8c62"], 0.82, 66]])
      for (let i = 0; i < n; i++) {
        const d = 3.6 + (i / n) * 10.4,
          e = (rand() - 0.5) * 0.9 + Math.sin(d * 1.1) * 0.22;
        touch(cols[i % cols.length], 9.5 + u * d + v * e, 9.5 + v * d + u * e, wide * (0.75 + rand() * 0.4) * Math.min(1, (d - 2.6) / 2.2), clamp(1.15 - (d - 5) * 0.085, 0.25, 0.85), i % 3 ? 1 : 0);
      }
    for (let i = 0; i < 9; i++) touch("#061512", 9.5 + u * (10.6 + i * 0.7) + v * (rand() - 0.5) * 2, 9.5 + v * (10.6 + i * 0.7) + u * (rand() - 0.5) * 2, 2.6, 0.32);
  }
  // Blades of grass, pebbles, leaves.
  g.lineCap = "round";
  for (let i = 0; i < 420; i++) {
    const [x, y] = spot(7),
      way = onPath(sides, x, y),
      X = (x - FROM) * k,
      Y = (y - FROM) * k;
    g.globalAlpha = 0.5;
    if (way || i % 9 == 0) {
      g.fillStyle = way ? ["#b5a67a", "#5d5539"][i % 2] : ["#d9a441", "#c97a3a", "#e6dcae"][i % 3];
      g.beginPath();
      g.ellipse(X, Y, 1.5 + (i % 3) * 0.7, 1.2 + (i % 2) * 0.5, i, 0, 6.3);
      g.fill();
    } else {
      g.strokeStyle = [high, "#8fcf86", low][i % 3];
      g.lineWidth = 1.3;
      g.beginPath();
      for (const q of [-2.4, 0, 2.4]) {
        g.moveTo(X + q * 0.5, Y + q * 0.5);
        g.lineTo(X + q - 3.5, Y - q - 3.5);
      }
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  ground.map.needsUpdate = true;
  ground.it ??= bend(new T.MeshStandardMaterial({ map: ground.map, vertexColors: true, roughness: 0.95, side: T.DoubleSide }));
  const m = new T.Mesh(blank(new T.PlaneGeometry(SPAN, SPAN)), ground.it);
  m.rotation.x = -Math.PI / 2;
  m.position.set(FROM + SPAN / 2, 0, FROM + SPAN / 2);
  m.receiveShadow = true;
  return m;
}

function bigTree(b, x, y, h, near) {
  const lean = (rand() - 0.5) * 0.9,
    r = 0.2 + h * 0.045,
    bark = shade(BARK, 0.85 + rand() * 0.3),
    leaf = LEAF[Math.floor(rand() * 4)];
  if (near) {
    bough(b, [[x, y, 0], [x + lean * 0.3, y, h * 0.3], [x + lean * 0.2, y + lean * 0.4, h * 0.66]], r, r * 0.6, bark);
    for (let i = 0; i < 3; i++) {
      const a = rand() * 6.28;
      bough(b, [[x, y, r], [x + Math.cos(a) * r * 2.1, y + Math.sin(a) * r * 2.1, 0]], r * 0.55, r * 0.2, bark);
    }
  } else b.cyl(x, y, -0.1, r * 0.6, r, h * 0.72, bark, "m", 7);
  for (const [u, v, z, q] of [[0, 0, 0.8, 0.27], [0.17, 0.1, 0.66, 0.2], [-0.18, 0.05, 0.68, 0.21], [0.03, -0.19, 0.7, 0.2], [0.02, 0.18, 0.62, 0.19]])
    b.sph(x + lean * 0.2 + u * h, y + v * h, z * h, q * h, shade(leaf, 0.82 + z * 0.35 + rand() * 0.1), "m", 1.05, 1.05, 0.72, near ? 13 : 8);
}
const fern = (b, x, y, k = 1) => {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + x,
      c = shade("#3f8a5a", 0.8 + (i % 3) * 0.14);
    b.poly([[x, y, 0.04], [x + Math.cos(a - 0.3) * 0.3 * k, y + Math.sin(a - 0.3) * 0.3 * k, 0.36 * k], [x + Math.cos(a) * 0.62 * k, y + Math.sin(a) * 0.62 * k, 0.24 * k], [x + Math.cos(a + 0.3) * 0.3 * k, y + Math.sin(a + 0.3) * 0.3 * k, 0.36 * k]], c, "m");
  }
};
const shroom = (b, x, y, k = 1, c = "#5fe0c0") => b.at(x, y, 0, 0, k, () => b.cyl(0, 0, 0, 0.045, 0.06, 0.24, "#dff5ea", "m", 6).cap(0, 0, 0.22, 0.17, c, 0.5, 0, "on"));

/** How tall may something be there without hiding who walks behind it? */
const roomAbove = (x, y, open) => {
  for (let d = 0.5; d < 10; d += 0.5) if (open(x - d * 0.707, y - d * 0.707)) return Math.max(0, d - 1.1) * 0.78;
  return 9;
};

// ───────── What one comes across ─────────

/** Each clearing has its own, so that one ends up telling them apart. */
const MARKS = [
  // Whoever came to put up the sign had left a helmet.
  (b) => {
    b.cyl(5.5, 6, 0, 0.62, 0.74, 0.55, "#6b5138", "m", 14).cyl(5.5, 6, 0.55, 0.6, 0.6, 0.015, "#c9a173", "m", 14).tor(5.5, 6, 0.57, 0.32, 0.012, "#9a7348").tor(5.5, 6, 0.57, 0.17, 0.012, "#9a7348");
    b.cap(5.6, 5.9, 0.57, 0.24, "#ffc21f", 0.5, 0, "gl").cyl(5.6, 5.9, 0.57, 0.3, 0.3, 0.025, "#ffc21f", "gl", 16).box(5.56, 5.67, 0.62, 0.08, 0.46, 0.2, "#ffd65a", "gl", 0.03);
    return [[5, 5], [5, 6]];
  },
  (b) => {
    for (let i = 0; i < 9; i++) shroom(b, 6.2 + Math.cos(i * 0.698) * 1.35, 6.2 + Math.sin(i * 0.698) * 1.35, 0.9 + (i % 3) * 0.35, i % 2 ? "#ff8fb0" : "#ffc4d6");
    b.pool(4.8, 4.8, 0.03, 2.8, 2.8, "#7a3a58");
    return [];
  },
  (b) => {
    b.cyl(6, 6.2, 0.01, 1.45, 1.55, 0.03, "#3d6a5a", "m", 26).cyl(6, 6.2, 0.02, 1.3, 1.3, 0.03, "#2f8f9a", "gl", 26).cyl(6.3, 6, 0.03, 0.7, 0.7, 0.025, "#5fc4c4", "gl", 20);
    for (const [x, y] of [[5.5, 6.7], [6.7, 5.7]]) b.cyl(x, y, 0.055, 0.2, 0.2, 0.012, "#5fae5a", "m", 12);
    b.sph(5.5, 6.7, 0.1, 0.09, "#ffd0e6", "gl", 1, 1, 0.7);
    return [[5, 5], [6, 5], [5, 6], [6, 6]];
  },
  (b) => {
    // A hollow trunk, lying there.
    for (let i = 0; i < 12; i++) b.sph(4.6 + i * 0.27, 5.6 + Math.sin(i) * 0.03, 0.42, 0.46, shade("#5f4a38", 0.9 + (i % 3) * 0.08), "m", 0.7, 1, 1, 12);
    b.cyl(0, 0, 0, 0.001, 0.001, 0.001, "#000").sph(7.8, 5.6, 0.42, 0.34, "#17110d", "m", 0.35, 1, 1, 12);
    for (const x of [5, 5.9, 6.9]) b.sph(x, 5.5, 0.86, 0.24, "#5f9a58", "m", 1.3, 1, 0.35, 8);
    shroom(b, 5.4, 6.25, 0.8);
    return [[4, 5], [5, 5], [6, 5], [7, 5]];
  },
  (b) => {
    for (const [x, y, h, a] of [[5, 6.2, 1.5, 0.1], [6.2, 5, 1.8, -0.06], [7.4, 6, 1.2, 0.12]]) b.at(x, y, 0, a * 5, 1, () => b.box(-0.3, -0.2, -0.05, 0.6, 0.4, h, "#8a93a0", "m", 0.12).tor(0, 0.215, h * 0.62, 0.13, 0.02, "#8ff0e0", 0, "on").sph(0, 0, h - 0.06, 0.3, "#5f9a58", "m", 1, 0.7, 0.35, 8));
    return [[4, 5], [5, 5], [5, 6], [6, 4], [6, 5], [7, 5], [7, 6]];
  },
  (b) => {
    bough(b, [[4, 7.4, 0], [4.8, 6.4, 1.1], [6.2, 5.4, 1.35], [7.6, 5, 0]], 0.34, 0.22, "#5a4636");
    bough(b, [[4.6, 5.2, 0], [5.6, 5.6, 0.7], [6.6, 6.6, 0]], 0.24, 0.14, "#5a4636");
    for (const [x, y] of [[4.9, 6.9], [6.4, 6.1], [7, 5.6], [5.2, 5.8]]) b.cyl(x, y, 0, 0.02, 0.02, 0.3, "#4a8a50", "m", 5).sph(x, y, 0.34, 0.09, "#b79bff", "on", 1, 1, 0.7, 8).halo(x, y, 0.34, 0.6, "#4a3a90");
    return [[4, 7], [4, 5], [7, 4]];
  },
];

/** A creature of moss, that lives here and is not lost at all. */
function mousse() {
  const b = new Batch(),
    c = "#6fb558";
  b.sph(0, 0, 0.42, 0.4, c, "m", 1, 0.95, 1.05, 14);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      z = 0.15 + (i / 16) * 0.55;
    b.sph(Math.cos(a) * 0.36 * Math.sin(z * 2.4 + 0.5), Math.sin(a) * 0.34 * Math.sin(z * 2.4 + 0.5), z, 0.1, shade(c, 0.85 + (i % 4) * 0.09), "m", 1, 1, 1, 6);
  }
  for (const s of [-1, 1]) {
    b.sph(s * 0.14, 0.35, 0.52, 0.085, "#fffdf0", "gl", 1, 0.5, 1.15, 12).sph(s * 0.13, 0.39, 0.52, 0.045, "#1b1826", "gl", 1, 0.4, 1.2, 10).sph(s * 0.25, 0.3, 0.41, 0.05, "#ff9f9f", "m", 1, 0.4, 0.7, 8);
    b.sph(s * 0.17, 0.12, 0.05, 0.11, "#5a4636", "m", 1, 1.4, 0.6, 8);
    bough(b, [[s * 0.34, 0.12, 0.36], [s * 0.24, 0.42, 0.36]], 0.05, 0.04, "#5a4636");
  }
  // The flute, and a leaf for a hat.
  b.at(0, 0.47, 0.37, 0, 1, () => b.geo(new T.CylinderGeometry(0.03, 0.03, 0.62, 8), new T.Matrix4().makeRotationZ(Math.PI / 2), "#d9a35a", "m"));
  b.poly([[-0.34, 0.05, 0.84], [0, -0.32, 0.9], [0.34, 0.05, 0.84], [0, 0.42, 0.78]], "#e88a3a").poly([[0, 0.42, 0.78], [0.34, 0.05, 0.84], [0, -0.32, 0.9], [-0.34, 0.05, 0.84]], "#c96a28").cyl(0, 0, 0.86, 0.012, 0.018, 0.2, "#8a5a35", "m", 5);
  return b.group();
}
const WAY = { n: "↗", e: "↘", s: "↙", w: "↖" };
export const route = () => CLEARINGS.map((c) => WAY[c.on]);
/** An arcade cabinet the roots have taken back. Lit, it draws the way. */
function cabinet(lit) {
  const G = new T.Group(),
    b = new Batch(),
    c = "#7a4a9a";
  b.box(-0.5, -0.45, 0, 1, 0.85, 1.05, c, "gl", 0.04).box(-0.5, -0.45, 1, 1, 0.45, 0.95, c, "gl", 0.04).box(-0.46, 0.02, 1, 0.92, 0.36, 0.08, "#2b2b3a", "m", 0.02).box(-0.5, -0.3, 1.72, 1, 0.42, 0.24, "#ff5fbd", lit ? "on" : "gl", 0.03);
  b.sph(-0.24, 0.22, 1.2, 0.055, "#ff4a4a", "gl").cyl(-0.24, 0.22, 1.06, 0.014, 0.014, 0.12, "#dddddd", "me", 6);
  for (const x of [0.08, 0.24]) b.cyl(x, 0.22, 1.07, 0.05, 0.05, 0.03, x < 0.1 ? "#ffe26a" : "#39ffb0", "on", 10);
  b.box(-0.1, 0.4, 0.5, 0.2, 0.02, 0.26, "#2b2b3a", "m", 0).box(-0.015, 0.415, 0.58, 0.03, 0.012, 0.1, "#ffb52e", "tw", 0);
  bough(b, [[-1, 0.5, 0], [-0.62, 0.3, 0.6], [-0.4, 0, 1.6], [0.1, -0.2, 2.05], [0.6, 0, 1.6]], 0.16, 0.08, "#5a4636");
  bough(b, [[0.9, 0.7, 0], [0.58, 0.45, 0.4], [0.56, 0.1, 1.1], [0.3, -0.3, 2]], 0.14, 0.07, "#5a4636");
  for (const [x, y, z] of [[-0.3, -0.1, 1.98], [0.3, -0.05, 1.96], [-0.52, 0.2, 1.05], [0.5, 0.3, 0.3]]) b.sph(x, y, z, 0.17, "#5f9a58", "m", 1.2, 1, 0.5, 8);
  G.add(b.group());
  const p = document.createElement("canvas");
  p.width = 256;
  p.height = 208;
  const g = p.getContext("2d");
  g.fillStyle = lit ? "#08231c" : "#0c0f14";
  g.fillRect(0, 0, 256, 208);
  g.textAlign = "center";
  g.fillStyle = "#39ffb0";
  if (lit) {
    g.font = "900 58px sans-serif";
    route().forEach((a, i) => g.fillText(a, 48 + (i % 3) * 80, 88 + Math.floor(i / 3) * 78));
  } else {
    g.fillStyle = "#3c4a52";
    g.font = "900 26px sans-serif";
    g.fillText("INSERT COIN", 128, 112);
  }
  const map = new T.CanvasTexture(p);
  map.encoding = T.sRGBEncoding;
  const screen = new T.Mesh(new T.PlaneGeometry(0.8, 0.6), new T.MeshBasicMaterial({ map }));
  screen.position.set(0, 1.4, 0.012);
  screen.rotation.x = -0.12;
  G.add(screen);
  return G;
}
/** An old tree, and the door of whoever sleeps in it. */
function littleDoor(open) {
  const b = new Batch();
  bough(b, [[0, 0, 0], [0.05, 0, 1.4], [-0.1, 0, 3], [0.1, 0, 4.4]], 1.05, 0.7, "#5f4a3a");
  for (const [x, y] of [[-1.7, 0.6], [1.6, 0.7], [-1.2, -1.3], [1.3, -1.2]]) bough(b, [[x * 0.4, y * 0.4, 0.5], [x, y, 0]], 0.4, 0.14, "#5f4a3a");
  for (const [x, y, z, r] of [[0, 0, 5, 1.7], [1.2, 0.3, 4.6, 1.2], [-1.3, 0.2, 4.7, 1.25], [0, -1.1, 4.8, 1.2]]) b.sph(x, y, z, r, shade(LEAF[1], 0.9 + r * 0.1), "m", 1, 1, 0.72, 11);
  b.cyl(0, 0.96, 0, 0.36, 0.36, 0.06, "#8d95a0", "m", 12);
  const arch = (r, y) => Array.from({ length: 13 }, (_, i) => [-Math.cos((i / 12) * Math.PI) * r, y, 0.42 + Math.sin((i / 12) * Math.PI) * r]);
  b.poly([[-0.36, 1.05, 0.05], ...arch(0.36, 1.05), [0.36, 1.05, 0.05]], "#8d95a0");
  b.poly([[-0.28, 1.07, 0.06], ...arch(0.28, 1.07), [0.28, 1.07, 0.06]], open ? "#ffcf7a" : "#b5483a", open ? "on" : "m");
  if (open) b.halo(0, 1.2, 0.4, 1.8, "#9a6420").pool(-0.9, 1, 0.05, 1.8, 1.6, "#c98a3a");
  else b.sph(0.16, 1.09, 0.38, 0.035, "#e8b84a", "me").box(-0.012, 1.075, 0.47, 0.024, 0.01, 0.18, "#7a2a22", "m", 0);
  // The lantern and the tiny window.
  b.cyl(-0.5, 1.05, 0.72, 0.05, 0.05, 0.12, "#ffd27a", "on", 8).halo(-0.5, 1.1, 0.78, 0.9, "#a8641c").sph(0.32, 0.98, 1.5, 0.15, "#ffd27a", "on", 1, 0.3, 1, 12);
  return b.group();
}

// ───────── The clearings ─────────

export function lostScene({ n, dead }) {
  const at = { n, dead },
    sides = pathsOf(at),
    heart = !dead && n == HEART,
    open = (x, y) => grass(x, y) || onPath(sides, x, y),
    b = new Batch(),
    bl = new Set(),
    soft = new Set(),
    acts = [],
    G = [],
    LT = [],
    tufts = [];
  world.seed = 401 + n * 97 + (dead ? 41 : 0);
  b.box(-24, -24, -0.14, 67, 67, 0.1, "#14332d", "m", 0);
  G.push(paintGround(sides, heart));
  for (const s of sides) {
    const [u, v] = toward[s];
    // To the north and the west, two old trees lean over the way; to the south and the east, low stones let one see.
    if (s == "n" || s == "w") {
      const pt = (p, z) => [9.5 + v * p + u * 9.3, 9.5 + u * p + v * 9.3, z];
      for (const k of [-1, 1]) bough(b, [pt(k * 2.2, 0), pt(k * 2, 1.5), pt(k * 1.7, 2.8), pt(k * 0.8, 3.8), pt(-k * 0.3, 4.05)], 0.46, 0.2, BARK);
      const arch = Array.from({ length: 13 }, (_, i) => pt(-Math.cos((i / 12) * Math.PI) * 1.9, Math.sin((i / 12) * Math.PI) ** 0.7 * 3.5).map((c, j) => c + (j == 0 ? u : j == 1 ? v : 0) * 0.5));
      b.poly(s == "w" ? arch.reverse() : arch, "#061512", "on");
    } else for (const k of [-1, 1]) {
      const [x, y] = [9.5 + u * 8.4 + v * k * 2, 9.5 + v * 8.4 + u * k * 2];
      b.sph(x, y, 0.2, 0.42, "#6f7a80", "m", 1, 1, 0.9, 9).sph(x, y, 0.5, 0.3, "#5f9a58", "m", 1.1, 1.1, 0.4, 8);
    }
  }
  // The trees all around: as tall as they can be without hiding anyone.
  const grown = [];
  for (let i = 0; i < 700 && grown.length < 74; i++) {
    const x = -5.5 + rand() * 29,
      y = -5.5 + rand() * 29,
      apart = 1.75;
    let edge = 9;
    for (let a = 0; a < 6.28; a += 0.52) for (const d of [0.9, 1.9, 3]) if (d < edge && open(x + Math.cos(a) * d, y + Math.sin(a) * d)) edge = d;
    if (open(x, y) || edge < 1 || (edge > 8 && x + y > 24) || grown.some((g) => Math.hypot(g[0] - x, g[1] - y) < apart)) continue;
    grown.push([x, y]);
    const h = Math.min(roomAbove(x, y, open), 5.4 + rand() * 1.8);
    if (h > 2.4) bigTree(b, x, y, h, edge < 3);
    else if (h > 1.1 && rand() < 0.4) b.sph(x, y, h * 0.35, h * 0.55, LEAF[i % 4], "m", 1.2, 1.2, 0.8, 10);
    else if (rand() < 0.75) fern(b, x, y, 0.8 + rand() * 0.6);
    else b.sph(x, y, 0.1, 0.4, "#66727a", "m", 1.1, 1, 0.7, 8);
  }
  for (let i = 0; i < 26; i++) {
    const a = rand() * 6.28,
      r = 6.4 + rand() * 1.2,
      [x, y] = [9.5 + Math.cos(a) * r, 9.5 + Math.sin(a) * r];
    if (onPath(sides, x, y)) continue;
    if (i % 3) fern(b, x, y, 0.55 + rand() * 0.4);
    else shroom(b, x, y, 0.7 + rand() * 0.6);
  }
  if (!dead && !heart) MARKS[n](b).forEach((c) => bl.add(c + ""));

  // Tall grass, for who has something to cut it with.
  for (let i = 0; i < 60 && tufts.length < (heart ? 7 : 15); i++) {
    const x = 4 + Math.floor(rand() * 11),
      y = 4 + Math.floor(rand() * 11);
    if (!grass(x + 0.5, y + 0.5) || Math.abs(x - 9) < 2 || Math.abs(y - 9) < 2 || bl.has(x + "," + y) || (dead && Math.hypot(x - 9, y - 7) < 3.4) || tufts.some((t) => t.x == x && t.y == y)) continue;
    const g = new Batch();
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        r = 0.07 + (j / 11) * 0.3,
        h = 0.42 + ((j * 7) % 5) * 0.06;
      g.poly([[Math.cos(a) * r - 0.045, Math.sin(a) * r, 0], [Math.cos(a) * r + 0.045, Math.sin(a) * r, 0], [Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6, h]], shade("#6fc070", 0.78 + (j % 4) * 0.1)).poly([[Math.cos(a) * r + 0.045, Math.sin(a) * r, 0], [Math.cos(a) * r - 0.045, Math.sin(a) * r, 0], [Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6, h]], shade("#5aa862", 0.78 + (j % 4) * 0.1));
    }
    const m = g.group();
    m.traverse((o) => (o.castShadow = false));
    m.position.set(x + 0.5, 0, y + 0.5);
    G.push(m);
    tufts.push({ g: m, x, y });
  }

  const stage = { w: W, h: W, G, bl, soft, acts, labs: n || dead ? [] : [{ x: 19.6, y: 9.5, z: 0.4, n: "Retour au village", t: "walk:18,9", c: "zn out", col: "#fff2c8", al: "Retourner au village" }], items: [], LT, tufts, name: "Les Bois perdus", ok: (x, y) => open(x + 0.5, y + 0.5), pass: () => true, flies: [] };
  const place = (g, x, y, t) => {
    g.position.set(x, 0, y);
    if (t) g.userData.t = t;
    G.push(g);
    return g;
  };
  if (dead) {
    const { find } = CLEARINGS[n];
    for (const c of [[8, 6], [9, 6], [10, 6]]) bl.add(c + "");
    if (find == "mousse") {
      bough(b, [[7.9, 6.62, 0.2], [9.4, 6.5, 0.22], [11, 6.42, 0.2]], 0.3, 0.25, "#6b5340");
      for (const [x, r] of [[7.88, 0.29], [11.02, 0.24]]) b.sph(x, x < 9 ? 6.62 : 6.42, 0.2, r, "#c9a173", "m", 0.12, 1, 1, 12);
      stage.mousse = place(mousse(), 9.5, 6.6, "aller:mousse");
      stage.mousse.userData.z = 0.36;
      LT.push([9.5, 7.6, 1.6, "#ffcf8a"]);
      acts.push({ x: 9, y: 8, rd: 2.6, t: "mousse", n: "Écouter Mousse" });
    } else if (find == "borne") {
      const has = world.found.has("jeton");
      place(cabinet(has), 9.5, 6.4, "aller:vieille");
      if (has) LT.push([9.5, 7.8, 1.6, "#39ffb0"]);
      acts.push({ x: 9, y: 8, rd: 2.6, t: "vieille", n: has ? "Mettre le jeton" : "Regarder la vieille borne" });
    } else {
      const has = world.found.has("cle");
      place(littleDoor(has), 9.5, 5.2, "aller:chut");
      LT.push([9, 7, 1.2, "#ffb45e"]);
      for (const c of [[8, 5], [9, 5], [10, 5], [8, 4], [9, 4], [10, 4]]) bl.add(c + "");
      acts.push({ x: 9, y: 7, rd: 2.6, t: "chut", n: has ? "Essayer la vieille clé" : "Frapper à la petite porte" });
    }
  }
  if (heart) {
    // The light comes down there, and only there.
    b.cyl(9.5, 8, 0, 1.75, 1.9, 0.09, "#7f8a86", "m", 28).cyl(9.5, 8, 0.05, 1.5, 1.5, 0.06, "#98a39c", "m", 28);
    b.pool(6.4, 4.9, 0.17, 6.2, 6.2, "#c9a850");
    for (let i = 0; i < 7; i++) {
      const a = 2.5 + i * 0.75;
      if (Math.sin(a) > 0.75) continue;
      b.at(9.5 + Math.cos(a) * 4.1, 8 + Math.sin(a) * 3.7, 0, -a, 1, () => b.box(-0.22, -0.32, -0.05, 0.44, 0.64, i % 3 ? 1.15 : 0.6, "#97a09f", "m", 0.1).sph(0, 0, i % 3 ? 1.1 : 0.55, 0.28, "#6fae62", "m", 1, 1.2, 0.35, 8));
    }
    for (let i = 0; i < 90; i++) {
      const a = rand() * 6.28,
        r = 2.3 + rand() * 4.6,
        [x, y] = [9.5 + Math.cos(a) * r, 9.2 + Math.sin(a) * r];
      if (!grass(x, y) || Math.abs(x - 9.5) < 0.9) continue;
      const c = ["#fff6d8", "#ffe26a", "#ffb7d0", "#b9d4ff"][i % 4];
      b.cyl(x, y, 0, 0.012, 0.014, 0.16, "#4f9a54", "m", 4).sph(x, y, 0.19, 0.065, c, "m", 1, 1, 0.55, 6);
    }
    place(rock(new Batch()).group(), 9.5, 8, "aller:epee").position.y = 0.1;
    stage.planted = sword();
    stage.planted.userData.t = "aller:epee";
    stage.planted.rotation.x = Math.PI;
    stage.planted.position.set(9.5, PLANTED + 0.1, 8);
    stage.planted.visible = !world.found.has(SWORD);
    G.push(stage.planted);
    // The ray: a cone of light, wide at the bottom.
    const ray = new T.Mesh(new T.CylinderGeometry(0.5, 2.1, 8, 28, 1, true), new T.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    ray.raycast = () => {};
    ray.position.set(9.5, 4, 8);
    G.push((stage.ray = ray));
    for (const c of [[9, 7], [8, 7], [10, 7]]) bl.add(c + "");
    LT.push([9.5, 8.6, 3, "#ffe2a0"]);
    acts.push({ x: 9, y: 9, rd: 2.4, t: SWORD, n: world.found.has(SWORD) ? "Lever l'épée" : "Prendre l'épée" });
  } else LT.push([9.5, 9.5, 3.4, "#8fe0c8"]);
  // The fireflies: a few anywhere, most of them where it goes on.
  const [u, v] = dead || heart ? [0, 0] : toward[CLEARINGS[n].on];
  stage.flies = Array.from({ length: still ? 0 : 26 }, (_, i) => (i < 17 && (u || v) ? [9.5 + u * (5.5 + (i % 6) * 0.75) + v * (((i * 5) % 7) - 3) * 0.4, 9.5 + v * (5.5 + (i % 6) * 0.75) + u * (((i * 5) % 7) - 3) * 0.4] : [4.5 + rand() * 10, 4.5 + rand() * 10]).concat(0.5 + rand() * 1.4, rand() * 6.28));
  G.unshift(b.group());
  return stage;
}

// ───────── Their life ─────────

let flies = null;
/** Put away with the clearing they flew in. */
export function clearWoods() {
  flies = gone(flies);
  taking = null;
  legend(null);
  sheathe();
}
/** The end of the path I have reached. */
export function atEnd() {
  const { me, scene } = world;
  if (scene.t != "bois" || taking) return null;
  return pathsOf(scene).find((s) => (me.x + 0.5 - 9.5) * toward[s][0] + (me.y + 0.5 - 9.5) * toward[s][1] > 8.4) ?? null;
}
export function woodsLife(t) {
  const { stage, scene } = world;
  if (scene.t != "bois") return;
  if (!flies && stage.flies.length) flies = dots(stage.flies.length, PUFF, () => [0, 0, 0, 0, "#e8ff9a"]);
  if (flies) {
    const p = flies.geometry.attributes.position,
      s = flies.geometry.attributes.s;
    stage.flies.forEach(([x, y, z, a], i) => {
      p.setXYZ(i, x + Math.sin(t * 0.0006 + a) * 0.5, z + Math.sin(t * 0.0011 + a * 2) * 0.25, y + Math.cos(t * 0.0005 + a * 3) * 0.5);
      s.setX(i, 0.2 * Math.max(0.1, Math.sin(t * 0.002 + a * 5)));
    });
    p.needsUpdate = s.needsUpdate = true;
  }
  if (stage.mousse) stage.mousse.position.y = stage.mousse.userData.z + (still ? 0 : Math.abs(Math.sin(t * 0.003)) * 0.05);
  if (stage.ray && !still) stage.ray.material.opacity = 0.12 + Math.sin(t * 0.0012) * 0.03;
  if (stage.planted?.visible && !still && Math.floor(t / 1400) != Math.floor((t - 17) / 1400)) burst(t, 9.5, 8, 1.4, { n: 4, colors: ["#fff3c0", "#ffffff"], from: 0.1, wide: 0.5, up: 0.5, fall: 0.3, life: 1.6, size: 0.1 });
  if (taking) takeIt(t);
}

const SAYS = ["Tu suis les lucioles ? Elles savent où elles vont, elles.", "Perdu, moi ? Mais non. J'habite ici.", "Deux chemins sur trois ramènent au début. Je n'ai jamais compris pourquoi."];
let told = 0;
/** What one does in a dead end; true when it was that. */
export function meetWoods(k) {
  const { stage, me } = world;
  const over = (x, y, up, text, ms) => shout({ x: x - 0.5, y: y - 0.5, up }, text, ms);
  if (k == "mousse" && stage.mousse) {
    playWoods("flute");
    over(9.5, 6.6, 0.9, "🎶 " + SAYS[told++ % SAYS.length], 5200);
  } else if (k == "vieille") {
    if (world.found.has("jeton")) {
      playWoods("jeton");
      over(9.5, 6.4, 1.7, route().join(" "), 8000);
    } else over(9.5, 6.4, 1.7, "Il lui faudrait un jeton. Elle attend depuis 1986.", 4200);
  } else if (k == "chut") {
    playWoods("toc");
    over(9.5, 6.2, 1.1, world.found.has("cle") ? "« Chut ! On dort. Et referme derrière toi. »" : "Personne. Ou quelqu'un qui n'ouvre qu'avec une clé.", 4200);
  } else if (k == SWORD && !taking) begin();
  else return false;
  me.path = null;
  return true;
}

// ───────── The sword ─────────

let taking = null;
export const takingSword = () => !!taking;
export const armed = () => world.scene.t == "bois" && world.found.has(SWORD) && !taking;
let box = null;
/** The words, as in an old game: white on black. */
function legend(text) {
  box?.remove();
  box = null;
  if (!text) return;
  box = document.createElement("p");
  box.className = "vg-legend";
  box.lang = "en";
  box.setAttribute("role", "status");
  box.textContent = text;
  world.me.e.parentElement.append(box);
}
const T_OUT = 2300,
  T_UP = 2900,
  T_END = 6200;
function begin() {
  const { me } = world;
  me.path = null;
  taking = { t0: now(), at: 0, was: { d: target.d, p: target.p } };
  sheathe();
  if (world.stage.planted) world.stage.planted.visible = true;
  Object.assign(target, { d: 11, p: 0.42, follow: true });
  legend("It's dangerous to go alone! Take this.");
}
function takeIt(t) {
  const { me, stage } = world,
    s = t - taking.t0;
  if (s > T_OUT && !taking.at) {
    taking.at = 1;
    playWoods("epee");
  }
  if (stage.planted) stage.planted.position.y = PLANTED + 0.1 + clamp((s - T_OUT) / (T_UP - T_OUT), 0, 1) ** 2 * 1.3;
  if (s > T_UP && taking.at == 1) {
    taking.at = 2;
    if (stage.planted) stage.planted.visible = false;
    draw(me);
    burst(t, me.x + 0.5, me.y + 0.5, 2.1, { n: 70, colors: ["#fff3c0", "#ffe26a", "#ffffff", "#8ff0c8"], from: 0.1, wide: 1.7, up: 2.4, fall: 2.6, life: 2.4, size: 0.17 });
    taking.found = true;
  }
  if (s > T_END) {
    Object.assign(target, taking.was);
    legend(null);
    taking = null;
  }
}
/** Mine from now on: told once. */
export const justTaken = () => {
  if (!taking?.found) return false;
  taking.found = false;
  return true;
};
function draw(q) {
  const arm = q.g?.userData.A[1];
  if (!arm || arm.userData.sword) return;
  const g = sword();
  g.position.set(0, -0.44, 0.02);
  arm.add((arm.userData.sword = g));
}
/** Back in the bag. */
function sheathe() {
  const arm = world.me?.g?.userData.A?.[1],
    g = arm?.userData.sword;
  if (!g) return;
  arm.remove(g);
  arm.rotation.z = 0.13;
  g.traverse((m) => m.geometry?.dispose());
  delete arm.userData.sword;
}
let swung = 0;
const SWING = 300;
/** A stroke in front of me: the tall grass flies. */
export function swing() {
  const t = now();
  if (!armed() || t - swung < SWING + 40) return;
  swung = t;
  playWoods("coup");
  const { me, stage } = world;
  for (const c of stage.tufts) {
    const dx = c.x - me.x,
      dy = c.y - me.y,
      d = Math.hypot(dx, dy);
    if (!c.g.visible || d > 1.75 || (d > 0.7 && dx * Math.sin(me.a) + dy * Math.cos(me.a) < d * 0.2)) continue;
    c.g.visible = false;
    burst(t, c.x + 0.5, c.y + 0.5, 0.35, { n: 16, colors: ["#6fc070", "#8fdc80", "#4f9a54"], from: 0.15, wide: 1.1, up: 2.2, fall: 5, life: 0.9, size: 0.14 });
  }
}
/** My right arm, after the rest of the body has moved. */
export function swordArm(q, walking, t, dt) {
  const arm = q.g.userData.A[1];
  if (taking) {
    turnTo(q, target.a, dt);
    if (taking.at == 2) {
      arm.rotation.x = -3.05;
      arm.userData.sword.rotation.x = Math.PI;
      q.g.userData.A[0].rotation.x = -0.35;
    } else if (taking.at == 1) arm.rotation.x = -1.3;
    return;
  }
  if (!armed()) return;
  draw(q);
  const g = arm.userData.sword,
    u = (t - swung) / SWING;
  if (u < 1) {
    // From one side to the other, the blade in line with the arm.
    arm.rotation.x = -1.5;
    arm.rotation.z = 0.13 + 1.25 - u * u * (3 - 2 * u) * 2.5;
    g.rotation.x = Math.PI;
    q.g.userData.I.rotation.y = 0.5 - u;
  } else {
    arm.rotation.z = 0.13;
    arm.rotation.x = arm.rotation.x * 0.4 - 0.35;
    g.rotation.x = 1.25;
  }
  if (walking) q.g.userData.A[0].rotation.x *= 0.8;
}
