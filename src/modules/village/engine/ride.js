import { ROUTES, gone } from "../domain/train";
import { Batch, clamp, linear, still } from "./bricks";
import { DARK } from "./trainset";

/**
 * Where the little train goes once in its tunnel: a cave, a viaduct, a forest at night and a great descent. The way is drawn
 * from the pace of the ride (domain/train.ts): each thing is placed by the moment one passes it. It is built by pieces while
 * one waits at the platform, and given back once home.
 */
export const RIDE_SCALE = 1.39;
const route = "frissons",
  { frights, ms } = ROUTES[route],
  END = ms / 1000;
const smooth = (k) => k * k * (3 - 2 * k);
/** Between the marks of a list [t, …numbers], smoothly. */
const between = (marks, t) => {
  let i = 1;
  while (i < marks.length - 1 && t > marks[i][0]) i++;
  const [a, b] = [marks[i - 1], marks[i]],
    k = smooth(clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
  return a.slice(1).map((v, n) => v + (b[n + 1] - v) * k);
};

// ───────── The way: to the side, and up and down ─────────

const WAY = [[-9, 0, 0], [21, 0, 0], [25, -1.5, -4.5], [29.5, 0, -0.5], [32, 0, 0], [46.5, 0, 0], [50, 2.5, 0.4], [56, -2.5, -0.3], [61, 0, 0], [67.2, 0, 7.6], [68.6, 0, 7.8], [71, 3.5, -4.5], [73, -4, -0.5], [75.6, 2, -6.5], [78, 0, -7], [92, 0, -7]];
/** How far along the ground one is at that moment. */
export const at = (t) => (t < 0 ? t * 9 : t > END ? gone(route, END) + (t - END) * 10 : gone(route, t));
const MARKS = WAY.map(([t, y, z]) => [at(t), y, z]);
export const way = (x) => between(MARKS, x);
const FROM = -36,
  TO = at(END) + 44,
  PIECE = 56;
export const PIECES = Math.ceil((TO - FROM) / PIECE);

// ───────── What stands along it ─────────

/** Always the same numbers for the same place, whichever piece is drawn first. */
const dice = (n) => {
  let a = (n * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let v = Math.imul(a ^ (a >>> 15), 1 | a);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
};
let salt = 0;
/** Every so often between two moments, within the piece being drawn. */
const each = ([a, b], [x0, x1], step, f) => {
  const s = ++salt * 7919;
  for (let i = Math.ceil(Math.max(a, x0) / step); i * step < Math.min(b, x1); i++) {
    const r = dice(i + s);
    f(i * step + (r() - 0.5) * step * 0.6, r, i);
  }
};
const CAVE = [at(3.4), at(24.6)],
  GORGE = [at(24.6), at(46)],
  WOODS = [at(46), at(61.5)],
  DROP = [at(61.5), at(76.6)],
  HOLES = [
    [FROM, at(3.4)],
    [at(76.6), TO],
  ];

function rails(b, span) {
  const [x0, x1] = [Math.max(FROM, span[0]), Math.min(TO, span[1])];
  for (let x = Math.ceil(x0 / 1.1) * 1.1; x < x1; x += 1.1) {
    const [y, z] = way(x);
    b.box(x - 0.16, y - 1.1, z + 0.02, 0.32, 2.2, 0.08, DARK, "m", 0);
  }
  for (let x = Math.ceil(x0 / 2) * 2; x < x1; x += 2)
    for (const s of [-0.78, 0.78]) {
      const [y, z] = way(x),
        [v, w] = way(x + 2);
      b.rod([x, y + s, z + 0.15], [x + 2.02, v + s, w + 0.15], 0.055, "#b9c2cc", "me", 5);
    }
}
const dirt = (b, zone, span, wide, col) => {
  const [y0, y1] = wide;
  for (let x = Math.max(zone[0], span[0]); x < Math.min(zone[1], span[1]); x += 4) {
    const u = Math.min(x + 4, zone[1], span[1]),
      [y, z] = way(x),
      [v, w] = way(u);
    b.poly([[x, y + y0, z - 0.03], [u, v + y0, w - 0.03], [u, v + y1, w - 0.03], [x, y + y1, z - 0.03]], col, "sn");
  }
};
/** The ribs of a tunnel, and a lamp on each. */
const ribs = (b, zone, span) =>
  each(zone, span, 4.2, (x, r, i) => {
    const [y, z] = way(x);
    // Only the side one faces: the other would stand between the eye and the train.
    b.box(x - 2.2, y - 4.4, z - 0.4, 4.5, 0.9, 7, i % 2 ? "#37324f" : "#3d3854", "m", 0);
    for (let k = 0; k < 7; k++) b.box(x - 0.4 + (k % 2) * 0.1, y - 3.7, z + k * 0.9, 0.8, 0.6, 0.86, k % 2 ? "#4a4463" : "#565072", "m", 0.05);
    if (i % 2) b.sph(x, y - 2.3, z + 3.3, 0.13, "#ffd68a", "on", 1, 1, 1, 7).halo(x, y - 2.3, z + 3.3, 3, "#c98238");
  });

const GEMS = ["#5fe3ff", "#b48cff", "#ff8fd8", "#7dffcf"];
function cave(b, span) {
  dirt(b, CAVE, span, [-13, 10], "#37335a");
  const wall = ["#3b3666", "#443e75", "#332f58"];
  each(CAVE, span, 3.4, (x, r, i) => {
    const [y, z] = way(x);
    b.sph(x, y - 11.5 - r() * 2, z + r() * 2, 3.2 + r() * 1.6, wall[i % 3], "m", 1, 0.8, 1.1, 8);
    b.sph(x + r(), y - 12.5 - r() * 2, z + 5.5 + r() * 2.5, 3.4 + r() * 1.4, wall[(i + 1) % 3], "m", 1, 0.8, 1.1, 8);
  });
  each(CAVE, span, 2.3, (x, r, i) => {
    const [y, z] = way(x),
      h = 1.2 + r() * 2.8,
      c = i % 2 ? "#4d477f" : "#5a5390";
    b.cyl(x, y - 4.2 - r() * 4, z, 0.05, 0.4 + r() * 0.4, h, c, "m", 7);
    // From the vault, as long as they like, but never before the eyes.
    if (i % 2) b.cyl(x + 1, y - 5 - r() * 4, z + 8.6 - h * 1.2, 0.55, 0.04, h * 1.2 + 1, c, "m", 7);
    if (i % 3 == 0) b.cyl(x, y + 4.4 + r() * 3, z, 0.04, 0.3, 0.5 + r() * 0.7, c, "m", 6);
  });
  each(CAVE, span, 5.2, (x, r, i) => {
    const [y, z] = way(x),
      v = i % 4 == 3 ? y + 4 + r() * 2 : y - 3.6 - r() * 3.6,
      c = GEMS[i % 4],
      n = 4 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.28 + r(),
        l = (i % 4 == 3 ? 0.5 : 1) * (0.8 + r() * 1.5);
      b.rod([x + Math.cos(a) * 0.15, v + Math.sin(a) * 0.15, z], [x + Math.cos(a) * l * 0.45, v + Math.sin(a) * l * 0.45, z + l], 0.13 + r() * 0.1, c, k % 3 ? "gl" : "on", 5);
    }
    b.halo(x, v, z + 1.5, 4, c);
  });
  // A lake that nobody has ever seen, but us.
  each([at(9), at(12.5)], span, 3, (x) => b.cyl(x, way(x)[0] - 6.4, way(x)[1] - 0.02, 2.6, 2.6, 0.04, "#2aa7c9", "gl", 16));
}

const ROCK = ["#b8644c", "#c97a58", "#a65643"];
function gorge(b, span) {
  // The two cliffs it goes from and to.
  for (const [x, s] of [[GORGE[0] + 6, -1], [at(32.3), -1], [GORGE[1] - 3, 1]])
    if (x >= span[0] && x < span[1])
      for (let i = 0; i < 9; i++) {
        const r = dice(i + Math.round(x));
        const h = way(x + (s < 0 ? -3 : 4))[1] - 0.5 + (i > 2 ? r() * 3.5 : 0);
        b.box(x + (s < 0 ? -7 : 0) + r() * 3 - 2, 3 - i * 3.2, h - 26, 8 + r() * 3, 3.6, 26, ROCK[i % 3], "m", 0.3);
      }
  dirt(b, [GORGE[0], at(27.5)], span, [-9, 8], "#c98e5c");
  // Great stones in the distance, in the haze of the evening.
  each(GORGE, span, 13, (x, r, i) => {
    const far = 34 + r() * 34,
      h = 14 + r() * 24;
    b.box(x, -far, -30, 7 + r() * 9, 8, h, i % 2 ? "#d98468" : "#cf7a66", "m", 0.5).box(x + 1, -far - 0.4, -30 + h, 5 + r() * 5, 6, 3 + r() * 4, "#e29a78", "m", 0.5);
  });
  // A sea of clouds under the bridge.
  each(GORGE, span, 3.6, (x, r) => {
    b.sph(x, 14 - r() * 62, -12.5 - r() * 2, 3 + r() * 3.4, r() < 0.5 ? "#ffd9c9" : "#ffe9dc", "m", 1.7, 1.1, 0.5, 9);
  });
  // The viaduct: posts, and what holds them together.
  each([at(28.6), GORGE[1]], span, 5, (x, r, i) => {
    const X = i * 5,
      [y, z] = way(X);
    for (const s of [-1, 1]) b.rod([X, y + s * 1, z - 0.05], [X, y + s * 2.6, z - 17], 0.2, "#7a5230", "m", 6);
    for (const h of [-3, -7.5, -12]) b.rod([X, y - 1.2 + h * 0.1, z + h], [X, y + 1.2 - h * 0.1, z + h], 0.13, "#8f6440", "m", 5);
    b.rod([X, y - 1.3, z - 3], [X, y + 1.9, z - 7.5], 0.09, "#8f6440", "m", 5).rod([X, y - 1.6, z - 3], [X + 5, y - 1.9, z - 7.5], 0.1, "#8f6440", "m", 5).rod([X, y + 1.6, z - 7.5], [X + 5, y + 1.3, z - 3], 0.1, "#8f6440", "m", 5);
    for (const s of [-1.15, 1.15]) b.rod([X, y + s, z - 0.12], [X + 5, way(X + 5)[0] + s, way(X + 5)[1] - 0.12], 0.13, "#7a5230", "m", 6);
  });
  // The sun going down, and a fall that never reaches the ground.
  const sun = at(41);
  if (sun >= span[0] && sun < span[1]) b.halo(sun, -76, 9, 52, "#d9683c").sph(sun, -78, 9, 7.6, "#ffdf9e", "on", 1, 0.03, 1, 32);
  const fall = at(35.5);
  if (fall >= span[0] && fall < span[1]) {
    b.box(fall - 5, -31, -30, 14, 6, 33, ROCK[0], "m", 0.6).box(fall - 0.5, -25.2, 2.4, 4, 0.8, 0.5, "#bfeaff", "gl", 0.1);
    for (let i = 0; i < 6; i++) b.box(fall - 0.3 + i * 0.62, -24.8 + (i % 2) * 0.12, -17, 0.6, 0.18, 19.6, i % 2 ? "#e9faff" : "#bfeaff", "gl", 0.05);
  }
}

const fir = (b, x, y, z, s, c) => {
  b.cyl(x, y, z, 0.16 * s, 0.22 * s, 0.8 * s, "#4b3a3a", "m", 5);
  for (const [r, h, l] of [[1.25, 0.6, 1.6], [1, 1.5, 1.5], [0.68, 2.4, 1.5]]) b.cyl(x, y, z + h * s, 0.04, r * s, l * s, c, "m", 7);
};
function woods(b, span) {
  dirt(b, WOODS, span, [-34, 14], "#243f4d");
  each(WOODS, span, 1.7, (x, r, i) => {
    const [y, z] = way(x);
    fir(b, x, y - 4.6 - r() * 5, z, 1.2 + r() * 0.9, ["#22505a", "#1d4650", "#2a5c5e"][i % 3]);
    fir(b, x + r() * 2, y - 12 - r() * 9, z, 1.7 + r() * 1.4, "#1b3d4d");
    if (i % 2) fir(b, x, y - 23 - r() * 7, z, 2.2 + r() * 1.6, "#18344a");
  });
  each(WOODS, span, 3.1, (x, r, i) => {
    const [y, z] = way(x),
      v = i % 2 ? y - 2.7 - r() * 0.8 : y + 3 + r() * 3.4,
      s = 0.35 + r() * 0.45,
      c = GEMS[(i * 3) % 4];
    b.cyl(x, v, z, s * 0.16, s * 0.24, s * 0.95, "#e8f3ee", "m", 7).cap(x, v, z + s * 0.8, s * 0.62, c, 0.5, 0, "on").halo(x, v, z + s, s * 6, c);
    for (let k = 0; k < 3; k++) b.leaf(x + 1.2 + r(), v + r() - 0.5, z + 0.1, 0.32, "#2f6a5c");
  });
  // Fireflies, and eyes between the trunks.
  each(WOODS, span, 1.3, (x, r, i) => {
    const [y, z] = way(x),
      [v, h] = [y - 3 - r() * 7, z + 0.7 + r() * 3.6];
    b.sph(x, v, h, 0.055, "#f6ff9a", i % 2 ? "tw" : "tw2", 1, 1, 1, 5).halo(x, v, h, 0.9, "#8a9a2c");
  });
  each(WOODS, span, 8.7, (x, r, i) => {
    const [y, z] = way(x);
    for (const s of [-0.16, 0.16]) b.sph(x + s, y - 4.1, z + 1.1 + (i % 3) * 0.7, 0.085, "#fff3b0", "tw2", 1, 0.5, 1.2, 7);
  });
  const moon = at(57);
  if (moon >= span[0] && moon < span[1]) b.sph(moon + 20, -90, 26, 6.5, "#fff6d8", "on", 1, 0.2, 1, 26).halo(moon + 20, -88, 26, 40, "#7f8fd0");
}

const RAINBOW = ["#ff5f6d", "#ffa24c", "#ffe26a", "#5fe39a", "#5cc3ff", "#b48cff"];
function drop(b, span) {
  dirt(b, [DROP[0], at(63)], span, [-22, 12], "#243f4d");
  // Stars all around, some of them under our feet.
  each(DROP, span, 0.9, (x, r) => b.sph(x, -20 - r() * 60, -34 + r() * 62, 0.1 + r() * 0.16, r() < 0.7 ? "#ffffff" : "#ffe9b0", "on", 1, 1, 1, 5));
  each(DROP, span, 5.5, (x, r, i) => {
    const X = i * 5.5,
      [y, z] = way(X);
    for (const s of [-1, 1]) b.rod([X, y + s, z - 0.05], [X, y + s * 3, z - 16], 0.17, "#4a4270", "m", 6);
    b.rod([X, y - 1.5, z - 4], [X, y + 1.5, z - 4], 0.12, "#5a5189", "m", 5).rod([X, y - 1.6, z - 4], [X, y + 2.2, z - 10], 0.09, "#5a5189", "m", 5);
    for (const s of [-1.15, 1.15]) b.rod([X, y + s, z - 0.12], [X + 5.5, way(X + 5.5)[0] + s, way(X + 5.5)[1] - 0.12], 0.12, "#4a4270", "m", 5);
  });
  // The arches one rushes through.
  each([at(66.8), at(76)], span, 7.6, (x, r, i) => {
    const X = i * 7.6,
      [y, z] = way(X),
      c = RAINBOW[((i % 6) + 6) % 6];
    for (let k = 0; k < 14; k++) {
      const [a, e] = [k, k + 1].map((n) => -0.3 + (n / 14) * (Math.PI + 0.6));
      b.rod([X, y + Math.cos(a) * 5.4, z + 2.3 + Math.sin(a) * 5.4], [X, y + Math.cos(e) * 5.4, z + 2.3 + Math.sin(e) * 5.4], 0.12, c, "on", 6);
    }
    b.halo(X, y, z + 7.7, 5, c).halo(X, y - 5.3, z + 2.6, 4, c).halo(X, y + 5.3, z + 2.6, 4, c);
  });
}
const mouths = (b, span) => {
  const x = at(76.6);
  if (x < span[0] || x >= span[1]) return;
  const [y, z] = way(x);
  for (const [i, [u, v, h, r]] of [[3, -5, 1, 4], [3.4, 5.4, -0.5, 3], [4, -2, 6.2, 3.2], [4, 2.5, 5.6, 2.8], [3.6, -8, -3, 5]].entries()) b.sph(x + u, y + v, z + h, r, ["#3b3666", "#443e75", "#332f58"][i % 3], "m", 1, 1, 1, 8);
};

const BLOCKS = new Map();
/** One piece of the way more; true once all of it is there. */
export function buildRide() {
  const i = BLOCKS.size;
  if (i >= PIECES) return true;
  const span = [FROM + i * PIECE, FROM + (i + 1) * PIECE],
    b = new Batch();
  salt = 0;
  rails(b, span);
  for (const zone of HOLES) {
    dirt(b, zone, span, [-4, 4], "#2b2744");
    ribs(b, zone, span);
  }
  cave(b, span);
  gorge(b, span);
  woods(b, span);
  drop(b, span);
  mouths(b, span);
  const g = b.group();
  g.traverse((o) => (o.castShadow = false));
  g.userData.kept = true;
  BLOCKS.set(i, g);
  return BLOCKS.size >= PIECES;
}

// ───────── What moves ─────────

const show = {};
const made = (name, x, y, z, draw) => {
  const b = new Batch();
  draw(b);
  const g = b.group();
  g.position.set(x, z, y);
  g.traverse((o) => (o.castShadow = false));
  g.userData.kept = true;
  show[name] = g;
};
function buildShow() {
  if (show.eyes) return;
  {
    const x = at(frights.yeux) + 9,
      [y, z] = way(x);
    made("eyes", x, y - 6.5, z + 3.4, (b) => {
      for (const s of [-1, 1]) b.sph(s * 0.95, 0, 0, 0.72, "#ffc83d", "on", 1, 0.5, 1, 18).sph(s * 0.95, 0.3, 0, 0.26, "#1a1024", "m", 0.5, 0.6, 2.2, 10).halo(s * 0.95, 0.4, 0, 5, "#b5701a");
    });
    made("lanterns", x, y - 6.5, z + 2.4, (b) => {
      b.box(-2, -0.7, -2.6, 4, 1.4, 2.4, "#4d477f", "m", 0.3);
      for (const s of [-1, 1])
        b.cyl(s * 0.95, 0, -0.2, 0.5, 0.56, 0.16, "#8d5a2c", "me", 10).cyl(s * 0.95, 0, -0.05, 0.4, 0.4, 1, "#ffd76a", "on", 10).cyl(s * 0.95, 0, 0.95, 0.12, 0.56, 0.35, "#8d5a2c", "me", 10).tor(s * 0.95, 0, 1.4, 0.2, 0.04, "#8d5a2c", 0, "me").halo(s * 0.95, 0.4, 0.4, 5, "#b5701a");
    });
  }
  for (let i = 0; i < 7; i++)
    made("bat" + i, 0, 0, 0, (b) => {
      b.sph(0, 0, 0, 0.17, "#241d3d", "m", 1.3, 1, 1, 8).poly([[0.1, 0, 0.05], [-0.2, -0.95, 0.32], [-0.35, -0.5, 0]], "#33285a").poly([[0.1, 0, 0.05], [-0.35, 0.5, 0], [-0.2, 0.95, 0.32]], "#33285a");
    });
  made("plank", 0, 0, 0, (b) => b.box(-0.2, -1.4, -0.05, 0.4, 2.8, 0.11, "#8f6440", "m", 0.02));
  {
    const x = at(frights.bouh) + 15,
      [y, z] = way(x);
    made("ghost", x, y + 2.9, z, (b) => {
b.sph(0, 0, 2.8, 1.32, "#f7f5ff", "m", 1, 0.05, 1, 24).box(-1.32, -0.06, 1.2, 2.64, 0.12, 1.6, "#f7f5ff", "m", 0);
      for (const u of [-0.88, 0, 0.88]) b.sph(u, 0, 1.2, 0.44, "#f7f5ff", "m", 1, 0.14, 1, 12);
      b.box(-0.09, -0.12, 0, 0.18, 0.1, 1.6, "#9a6236", "m", 0.01);
      for (const s of [-1, 1]) b.sph(s * 0.45, 0.08, 2.95, 0.22, "#241d3d", "m", 0.8, 0.2, 1.3, 12).sph(s * 0.8, 0.08, 2.4, 0.17, "#ffb3c8", "m", 1, 0.2, 0.6, 10);
      b.sph(0, 0.08, 2.2, 0.3, "#241d3d", "m", 0.9, 0.2, 1.15, 12);
    });
    show.ghost.rotation.order = "YXZ";
    show.ghost.rotation.y = -0.95;
  }
  {
    const x = at(frights.oreilles) + 9,
      [y, z] = way(x);
    made("bush", x, y + 4.6, z, (b) => {
      for (const [u, v, h, r] of [[0, 0, 0.6, 0.85], [-0.85, 0.1, 0.45, 0.65], [0.85, 0.1, 0.5, 0.68], [0.2, 0.4, 0.3, 0.6]]) b.sph(u, v, h, r, "#2f6a5c", "m", 1, 0.8, 0.9, 9);
      b.halo(0.4, -0.7, 1.3, 7, "#1d9a58");
    });
    made("ears", x + 0.5, y + 4, z, (b) => {
      b.sph(0, 0, 1.25, 0.55, "#1c3b2c", "m", 1.05, 0.9, 0.9, 14);
      for (const s of [-1, 1]) b.rod([s * 0.26, 0, 1.55], [s * 0.5, -0.05, 2.5], 0.15, "#1c3b2c", "m", 8).sph(s * 0.5, -0.05, 2.5, 0.15, "#1c3b2c", "m", 1, 1, 1, 8).sph(s * 0.2, 0.46, 1.4, 0.085, "#a8ffcb", "on", 1, 0.5, 1.3, 8);
    });
  }
}
/** All of the way, for the stage: what isn't built yet is, at once. */
export function rideStage() {
  while (!buildRide());
  buildShow();
  return [...BLOCKS.values(), ...Object.values(show)];
}
export const rideReady = () => BLOCKS.size > 0;
/** Home again: its memory goes back to the device. */
export function dropRide(discard) {
  for (const g of [...BLOCKS.values(), ...Object.values(show)]) discard(g);
  BLOCKS.clear();
  for (const k in show) delete show[k];
}

const back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; // a little too far, then in place
export function showLife(t) {
  if (!show.eyes) return;
  const rises = (from, last) => clamp((t - from) / last, 0, 1);
  // The eyes open slowly, blink, and turn out to be two lanterns.
  const open = smooth(rises(frights.yeux - 1.6, 1.4)) * (t > frights.yeux + 1.3 && t < frights.yeux + 1.5 ? 0.1 : 1),
    known = t > 18.2;
  show.eyes.visible = open > 0 && !known;
  show.eyes.scale.set(1, Math.max(0.02, open), 1);
  show.lanterns.visible = known;
  for (let i = 0; i < 7; i++) {
    const g = show["bat" + i],
      k = (t - 16.8 - i * 0.16) / 3.2;
    g.visible = k > 0 && k < 1;
    if (!g.visible) continue;
    const x = at(17) + 26 - k * 34;
    g.position.set(x + i * 0.9, way(x)[1] + 3.6 + Math.sin(k * 7 + i) * 0.9, way(x)[0] - 4.5 + k * 9 + (i % 3));
    g.rotation.set(Math.sin(t * 22 + i) * 0.5, Math.PI * 0.85, 0);
  }
  const f = t - frights.planche - 0.35;
  show.plank.visible = f < 3.5;
  {
    const x = at(frights.planche) + 5.4,
      [y, z] = way(x),
      k = Math.max(0, f);
    show.plank.position.set(x, z - 0.02 - 4.2 * k * k, y + 1.7 + k * 0.9);
    show.plank.rotation.set(k * 2.6, k * 0.7, k * 1.1);
  }
  const b = rises(frights.bouh - 0.45, 0.6),
    down = rises(frights.bouh + 3.2, 0.8);
  show.ghost.visible = b > 0 && down < 1;
  show.ghost.position.y = way(at(frights.bouh) + 15)[1] - 4.3 * (1 - back(b)) - 4.3 * down;
  show.ghost.rotation.x = still ? 0 : Math.sin(t * 9) * 0.05 * Math.max(0, 1 - (t - frights.bouh) / 2.5);
  const up = smooth(rises(frights.oreilles - 1.8, 0.7)) - smooth(rises(frights.oreilles + 1.4, 0.35));
  show.ears.visible = up > 0;
  show.ears.position.y = way(at(frights.oreilles) + 9)[1] - 1.7 * (1 - up);
  show.ears.rotation.y = -0.95;
}

// ───────── The light, and the eye ─────────

const C = (h) => {
  const c = linear(h);
  return [c.r, c.g, c.b];
};
/** At that moment: what is far away, the light of the sky and how strong, that of the sun and how strong, and where the haze begins and ends. */
const MOODS = [
  [0, "#0b0a16", "#a79be0", 0.5, "#ffd9b0", 0.25, 14, 46],
  [4, "#110e22", "#a79be0", 0.55, "#d8ccff", 0.3, 20, 60],
  [7, "#17132e", "#b3a8ff", 0.75, "#d8ccff", 0.45, 24, 74],
  [21, "#17132e", "#b3a8ff", 0.75, "#d8ccff", 0.45, 24, 74],
  [26, "#f2a87c", "#ffd9c8", 0.8, "#ffd3a0", 1, 60, 190],
  [42, "#ea9384", "#ffd2cc", 0.75, "#ffc79c", 0.9, 60, 180],
  [47.5, "#1b2850", "#a9c0ff", 0.7, "#c6d6ff", 0.5, 40, 120],
  [61, "#18204a", "#a9c0ff", 0.65, "#c6d6ff", 0.5, 40, 120],
  [66, "#17103a", "#c3b2ff", 0.7, "#e2d4ff", 0.55, 50, 130],
  [75.6, "#17103a", "#c3b2ff", 0.7, "#e2d4ff", 0.55, 50, 130],
  [78, "#0b0a16", "#a79be0", 0.5, "#ffd9b0", 0.25, 14, 46],
].map(([t, far, a, i, s, j, n, f]) => [t, ...C(far), ...C(a), i, ...C(s), j, n, f]);
export const moodAt = (t) => between(MOODS, t);
/** Where one looks from: how far round (-π/2: from behind), how high, from how far. */
const SHOTS = [
  [0, -1.2, 0.3, 14], [5, -1.15, 0.28, 14], [8, -0.75, 0.3, 16], [13, -1.05, 0.2, 15], [19, -0.95, 0.24, 15], [22.5, -1.25, 0.26, 14], [28, -1.2, 0.3, 16], [32, -0.35, 0.2, 25], [36, -0.1, 0.24, 25], [38, -0.55, 0.4, 17], [41, -0.6, 0.4, 17], [45, -1.15, 0.26, 16], [48, -0.8, 0.3, 16], [52, -1.1, 0.2, 15], [55, -0.75, 0.22, 15], [58, -1, 0.2, 15], [61, -1.1, 0.24, 15], [66.5, -1.3, 0.16, 15], [68.4, -1.4, 0.5, 14], [69.8, -1.46, 0.5, 13], [71.2, -1.46, 0.42, 13], [72.6, -1.46, 0.26, 13], [74.5, -1.46, 0.34, 13], [77, -1.2, 0.3, 14], [80, -1.2, 0.3, 14],
];
export const shotAt = (t, phone) => {
  const [a, p, d] = between(SHOTS, t);
  // On a phone, held upright: more from behind, and from a little further.
  return phone ? [a * 0.55 - 0.72, p + 0.06, d * 1.22] : [a, p, d];
};
/** How much one is thrown about: arms up. */
export const thrillAt = (t) => Math.max(...[[22.6, 28], [52.9, 54.6], [67.4, 75.8]].map(([a, b]) => clamp((t - a) / 0.5, 0, 1) * clamp((b - t) / 0.8, 0, 1)));
