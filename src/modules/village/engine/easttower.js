import * as T from "three";
import { Batch, clamp, rand, shade, still } from "./bricks";
import { bough, pine } from "./nature";
import { lens, target } from "./space";
import { air } from "./sun";
import { world } from "./state";
import { arm } from "./foes";
import { AT_GATE, BENDS, FOOT, FROM_VILLAGE, LONG, STATUES, WIDE, walkable } from "../domain/east";
import { HEROES } from "../domain/tower";

/** East of the village: a wood where the path winds, and at its end a tower, tall, dark, and older than everything else. */

const TAU = Math.PI * 2;
const STONE = "#5b5870",
  DEEP = "#3b384f",
  MOSS = "#4d6b56",
  GLOW = "#a06bff",
  EMBER = "#ffb060";
const R = 3.7,
  TALL = 27;

/** The path, as a smooth line through its bends. */
const path = (() => {
  const c = new T.CatmullRomCurve3(BENDS.map(([x, y]) => new T.Vector3(x, 0, y)), false, "centripetal");
  return c.getSpacedPoints(160).map((p) => [p.x, p.z]);
})();
const offPath = (x, y) => Math.min(...path.map(([a, b]) => Math.hypot(a - x, b - y)));

/** How far along the path I am: 0 where one comes in, 1 in front of the tower. */
function along({ x, y }) {
  let best = 0,
    least = Infinity;
  path.forEach(([a, b], i) => {
    const d = Math.hypot(a - x - 0.5, b - y - 0.5);
    if (d < least) [best, least] = [i, d];
  });
  const from = path.findIndex((p) => p[1] <= FROM_VILLAGE[1]),
    to = path.findIndex((p) => p[1] <= AT_GATE[1] + 1);
  return clamp((best - from) / (to - from), 0, 1);
}
/** At first one only sees the trees; then the view draws back and rises, step by step, until the whole tower is there. */
const ALONG = [
  { d: 21, p: 0.52, u: 0, fov: 28 },
  { d: 47, p: 0.16, u: 11.4, fov: 41 },
];
const eye = (k = along(world.me)) => Object.fromEntries(Object.entries(ALONG[0]).map(([n, v]) => [n, v + (ALONG[1][n] - v) * k]));
let shown = null;
/** As I walk on; whatever I have chosen meanwhile, nearer or higher, stays. */
export function revealLife(dt) {
  if (world.scene.t != "est") return void (shown = null);
  // Just in: the view is already the right one (`eye`).
  if (shown?.stage != world.stage) shown = null;
  const now = eye();
  if (shown) for (const n of ["d", "p", "u"]) target[n] += now[n] - shown[n];
  lens.fov += (now.fov - lens.fov) * (shown && !still ? 1 - Math.exp(-dt * 0.0065) : 1);
  shown = { ...now, stage: world.stage };
}

const turned = (b, x, y, z, a, f) => b.mat(new T.Matrix4().makeTranslation(x, z, y).multiply(new T.Matrix4().makeRotationY(a)), f);

/** A dead tree: a trunk, and arms that beckon. */
function gnarled(b, x, y, h, lean) {
  const c = ["#2f2a3a", "#372f3c", "#2a2836"][(rand() * 3) | 0],
    top = [x + lean[0] * h * 0.3, y + lean[1] * h * 0.3, h];
  bough(b, [[x, y, 0], [x + lean[0] * 0.2, y + lean[1] * 0.2, h * 0.35], [x - lean[0] * 0.15, y - lean[1] * 0.1, h * 0.65], top], 0.3, 0.09, c, 7);
  for (let i = 0; i < 5; i++) {
    const a = rand() * TAU,
      z = h * (0.42 + i * 0.11),
      l = 0.9 + rand() * 1.1,
      e = [x + Math.cos(a) * l, y + Math.sin(a) * l, z + 0.35 + rand() * 0.6];
    bough(b, [[x, y, z], [x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, z + 0.12], e], 0.1, 0.03, c, 5);
    bough(b, [e, [e[0] + Math.cos(a + 0.8) * 0.45, e[1] + Math.sin(a + 0.8) * 0.45, e[2] + 0.4]], 0.035, 0.012, c, 4);
  }
}

/** The tower itself, course after course, with what time has taken from it. */
function tower(b, snow) {
  const [cx, cy] = FOOT;
  world.seed = 1313;
  // Its foot, three steps wide, and what fell from above.
  for (const [r, z] of [[6.1, 0], [5.4, 0.28], [4.75, 0.56]]) b.cyl(cx, cy, z, r, r + 0.12, 0.3, shade(DEEP, 0.95 + z * 0.3), "st", 30);
  b.cyl(cx, cy, 0.8, R - 1.12, R - 0.5, TALL - 6.4, "#120e1d", "on", 24);
  const lost = (i, n, k) => {
    // The breach: open to the south-east, from two thirds up, wider and wider.
    const a = (i / n) * TAU,
      d = Math.abs(Math.atan2(Math.sin(a - 0.95), Math.cos(a - 0.95)));
    return k > 0.7 && d < (k - 0.7) * 5.2 + rand() * 0.25;
  };
  const rows = 30;
  for (let j = 0; j < rows; j++) {
    const k = j / rows,
      z = 0.8 + j * ((TALL - 5) / rows),
      h = (TALL - 5) / rows,
      r = R - k * 0.55 + (j < 3 ? (3 - j) * 0.13 : 0),
      n = 20;
    for (let i = 0; i < n; i++) {
      if (lost(i, n, k) || (j > 4 && rand() < 0.018)) continue;
      const a = ((i + (j % 2) / 2) / n) * TAU,
        out = (rand() - 0.4) * 0.12;
      // The gate goes through the first courses.
      if (z < 3.9 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.42) continue;
      turned(b, cx + Math.sin(a) * (r - 0.2 + out), cy + Math.cos(a) * (r - 0.2 + out), z, a, () => {
        const w = (TAU * r) / n;
        b.box(-w / 2 + 0.012, -0.24, 0.012, w - 0.024, 0.48, h - 0.024, rand() < 0.1 ? MOSS : shade(STONE, 0.74 + rand() * 0.42), "pl", 0.05);
      });
    }
  }
  // Four buttresses, that give up halfway.
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * TAU) / 4,
      tall = [9.5, 7.5, 11, 8.6][i];
    for (let z = 0.6, s = 1; z < tall; z += 0.72) {
      const u = z / tall;
      s = 1.5 - u * 1.05;
      turned(b, cx + Math.sin(a) * (R + 0.05 + s / 2 - 0.25), cy + Math.cos(a) * (R + 0.05 + s / 2 - 0.25), z, a, () => b.box(-0.45, -s / 2, 0, 0.9, s, 0.7, shade(DEEP, 0.9 + rand() * 0.3), "pl", 0.05));
    }
    if (snow) turned(b, cx + Math.sin(a) * (R + 0.35), cy + Math.cos(a) * (R + 0.35), tall, a, () => b.sph(0, 0, 0.12, 0.42, "#dfe4ff", "sn", 1.1, 0.8, 0.45, 8));
  }
  // The stair that climbs all around it. Some of its steps are gone.
  const steps = 92;
  for (let i = 0; i < steps; i++) {
    const u = i / steps,
      a = 0.62 + u * TAU * 2.6,
      z = 1.1 + u * (TALL - 9),
      r = R - (z / TALL) * 0.55;
    if ((i > 27 && i < 31) || i == 47 || (i > 64 && i < 69) || (i > 80 && rand() < 0.35)) continue;
    turned(b, cx + Math.sin(a) * (r + 0.5), cy + Math.cos(a) * (r + 0.5), z, a, () => {
      b.box(-0.24, -0.62, 0, 0.5, 1.15, 0.2, shade("#76718c", 0.85 + rand() * 0.3), "pl", 0.04).box(-0.1, -0.5, -0.32, 0.2, 0.7, 0.34, DEEP, "m", 0.03);
      if (snow && i % 3) b.box(-0.23, -0.4, 0.19, 0.48, 0.9, 0.06, "#dfe4ff", "sn", 0.03);
    });
  }
  // Its windows follow the stair: someone is home on some floors.
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.6) / 10,
      a = 0.62 + u * TAU * 2.6 + 0.25,
      z = 3.1 + u * (TALL - 9),
      r = R - (z / TALL) * 0.55 + 0.1,
      lit = i % 3 != 1,
      c = i == 6 ? "#ff5a6e" : i % 2 ? GLOW : EMBER;
    turned(b, cx + Math.sin(a) * r, cy + Math.cos(a) * r, z, a, () => {
      b.box(-0.42, -0.2, -0.12, 0.84, 0.34, 1.5, shade(DEEP, 0.8), "pl", 0.05).box(-0.25, 0.1, 0, 0.5, 0.06, 1.15, lit ? c : "#0d0a16", lit ? "on" : "m", 0.02).box(-0.03, 0.14, 0, 0.06, 0.05, 1.15, "#1a1626", "m", 0).box(-0.25, 0.14, 0.52, 0.5, 0.05, 0.06, "#1a1626", "m", 0);
      if (lit) b.halo(0, 0.35, 0.6, 2.4, shade(c, 0.55));
    });
  }
  // The crown: a ring that overhangs, its teeth, and the half of a roof that holds by habit.
  const zc = TALL - 6.6;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    if (lost(i, 26, 0.8)) continue;
    turned(b, cx + Math.sin(a) * (R + 0.02), cy + Math.cos(a) * (R + 0.02), zc, a, () => {
      b.box(-0.2, -0.3, -0.7, 0.4, 0.7, 0.75, shade(DEEP, 1.05), "pl", 0.05).box(-0.46, -0.45, 0, 0.92, 1, 0.5, shade(STONE, 0.8 + rand() * 0.25), "pl", 0.05);
      if (i % 2 && rand() > 0.12) b.box(-0.34, 0.1, 0.5, 0.68, 0.42, 0.55 + rand() * 0.55, shade(STONE, 0.75 + rand() * 0.3), "pl", 0.06);
      if (snow) b.box(-0.44, -0.4, 0.48, 0.88, 0.94, 0.08, "#dfe4ff", "sn", 0.04);
    });
  }
  // The keep above it, narrower, and its spire broken on one side.
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 14; i++) {
      const a = ((i + (j % 2) / 2) / 14) * TAU,
        d = Math.abs(Math.atan2(Math.sin(a - 0.95), Math.cos(a - 0.95)));
      if (j > 1 && d < 0.35 + (j - 2) * 0.17) continue;
      turned(b, cx + Math.sin(a) * 2.15, cy + Math.cos(a) * 2.15, zc + 0.4 + j * 0.66, a, () => b.box(-0.49, -0.2, 0.01, 0.98, 0.42, 0.64, shade(STONE, 0.7 + rand() * 0.35), "pl", 0.05));
    }
  b.cyl(cx, cy, zc + 0.4, 1.85, 1.85, 3.6, "#1a1328", "on", 16);
  const zr = zc + 5;
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        d = Math.abs(Math.atan2(Math.sin(a - 0.95), Math.cos(a - 0.95))),
        r = 2.75 * (1 - j / 9.6);
      if (d < 1.1 - j * 0.07 || rand() < 0.05) continue;
      turned(b, cx + Math.sin(a) * r, cy + Math.cos(a) * r, zr + j * 0.62, a, () =>
        b.mat(new T.Matrix4().makeRotationX(-0.44), () => b.box((-0.58 * r) / 2.9, -0.05, 0, (1.16 * r) / 2.9 + 0.05, 0.14, 0.78, snow && rand() < 0.45 ? "#cfd6f4" : shade("#3d3560", 0.8 + rand() * 0.5), "m", 0.03)),
      );
    }
  b.cyl(cx - 0.1, cy, zr + 5, 0.02, 0.2, 2.3, "#2a243c", "me", 8).tor(cx - 0.1, cy, zr + 6.1, 0.34, 0.05, "#c9a04a", 0, "me");
  // What burns up there, seen through the breach.
  b.sph(cx + 0.5, cy + 0.35, zc + 3.2, 0.95, "#c79bff", "on", 1, 1, 1.2, 14).halo(cx + 1.4, cy + 1, zc + 3.3, 10, "#6b3fc0").halo(cx + 1.4, cy + 1, zc + 3.3, 4.5, "#a57bea");
  // Its stones that never finished falling.
  for (let i = 0; i < 17; i++) {
    const a = 0.95 + (rand() - 0.5) * 1.9,
      r = R + 0.6 + rand() * 2.5,
      s = 0.22 + rand() * 0.42;
    b.mat(new T.Matrix4().makeTranslation(cx + Math.sin(a) * r, TALL - 11 + rand() * 9, cy + Math.cos(a) * r).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rand() * 3, rand() * 3, rand() * 3))), () => b.box(-s, -s * 0.6, -s * 0.5, s * 2, s * 1.2, s, shade(STONE, 0.8 + rand() * 0.4), "pl", 0.06));
  }
  // The gate, and above it the rose that looks at whoever comes.
  turned(b, cx, cy + R + 0.12, 0.86, 0, () => {
    b.box(-1.55, -0.5, 0, 0.55, 0.95, 3, shade(DEEP, 1.1), "st", 0.06).box(1, -0.5, 0, 0.55, 0.95, 3, shade(DEEP, 1.1), "st", 0.06);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      b.mat(new T.Matrix4().makeTranslation(Math.cos(a) * 1.27, 2.95 + Math.sin(a) * 1.27, 0).multiply(new T.Matrix4().makeRotationZ(a - Math.PI / 2)), () => b.box(-0.27, -0.5, -0.27, 0.54, 0.98, 0.54, shade(DEEP, 1.05 + (i % 2) * 0.15), "pl", 0.06));
    }
    b.box(-1, -0.12, 0, 2, 0.12, 3.05, "#2b1d1c", "wv", 0.02).cap(0, -0.1, 3, 0.99, "#2b1d1c", 0.5, 0, "wv");
    for (const z of [0.6, 1.7, 2.7]) b.box(-1, 0.01, z, 2, 0.06, 0.13, "#15131c", "me", 0.02);
    b.box(-0.03, 0.02, 0, 0.06, 0.05, 3.7, "#0d0a12", "m", 0);
    for (const s of [-1, 1]) b.tor(s * 0.28, 0.12, 1.5, 0.14, 0.035, "#c9a04a", 0, "me");
  });
  turned(b, cx, cy + R - 0.02, 6.7, 0, () => {
    b.tor(0, 0.12, 0, 1.02, 0.17, shade(DEEP, 1.25), 0, "pl").mat(new T.Matrix4().makeRotationX(Math.PI / 2), () => b.cyl(0, 0, 0, 0.98, 0.98, 0.14, "#7a4bd0", "on", 26));
    b.mat(new T.Matrix4().makeTranslation(0, 0, 0.17), () => {
      for (let i = 0; i < 4; i++) b.mat(new T.Matrix4().makeRotationZ((i * Math.PI) / 4), () => b.box(-0.98, -0.02, -0.035, 1.96, 0.06, 0.07, "#1a1626", "m", 0));
      b.tor(0, 0, 0, 0.5, 0.045, "#1a1626", 0).sph(0, 0.02, 0, 0.23, "#ffd9a0", "on", 1, 0.4, 1, 12);
    });
    b.halo(0, 0.6, 0, 5.4, "#5a35a8");
  });
  // Two fires by the gate.
  for (const s of [-1, 1]) fire(b, cx + s * 2.35, cy + R + 0.95, 0.55, 1.25);
}
function fire(b, x, y, z, h, c = "#ff9a3c") {
  b.cyl(x, y, z, 0.07, 0.13, h, "#1f1b2a", "me", 8).cyl(x, y, z + h, 0.32, 0.16, 0.26, "#2b2638", "me", 10);
  b.sph(x, y, z + h + 0.34, 0.2, c, "on", 1, 1, 1.5, 8).sph(x, y, z + h + 0.32, 0.12, "#fff0b8", "on", 1, 1, 1.5, 7).halo(x, y, z + h + 0.42, 2.8, shade(c, 0.7));
}

/** The four who climbed before: in stone, but for what they carry. */
const CARRY = [["epee", "#8fb6ff"], ["baton", "#ff8a3d"], ["masse", "#5cc8f0"], ["arc", "#6fdc8a"]];
function statue(b, x, y, a, k) {
  const s = "#8b88a2",
    d = "#6c6985",
    [w, c] = CARRY[k];
  turned(b, x, y, 0, a, () => {
    b.box(-0.75, -0.75, 0, 1.5, 1.5, 0.35, DEEP, "st", 0.05).box(-0.6, -0.6, 0.35, 1.2, 1.2, 0.95, shade(DEEP, 1.25), "st", 0.05).box(-0.68, -0.68, 1.3, 1.36, 1.36, 0.16, d, "pl", 0.05);
    b.cyl(0, 0, 1.46, 0.3, k == 0 ? 0.42 : 0.56, 1.25, s, "pl", 10).sph(0, 0, 2.65, 0.4, s, "pl", 1.1, 0.85, 0.75, 10).sph(0, 0.03, 3.12, 0.29, shade(s, 1.12), "pl", 1, 1, 1.06, 12);
    for (const q of [-1, 1]) b.rod([q * 0.38, 0, 2.7], [q * 0.44, 0.34, 2.2], 0.11, s, "pl", 7);
    if (k == 0) b.cap(0, 0.01, 3.13, 0.33, d, 0.55, -0.1, "pl").box(-0.03, -0.3, 3.4, 0.06, 0.55, 0.22, d, "pl", 0.02);
    if (k == 1) b.cyl(0, 0, 3.24, 0.62, 0.62, 0.05, d, "pl", 14).cyl(0.03, -0.05, 3.28, 0.02, 0.33, 0.85, d, "pl", 10);
    if (k == 2) b.cap(0, -0.04, 3.1, 0.36, d, 0.62, -0.5, "pl").tor(0, -0.05, 3.62, 0.27, 0.035, "#c9a04a", 1.35, "me");
    if (k == 3) b.cap(0, -0.05, 3.1, 0.35, d, 0.6, -0.45, "pl").cyl(0.02, -0.28, 3.15, 0.02, 0.18, 0.5, d, "pl", 7);
    b.mat(new T.Matrix4().makeTranslation(0.45, 2.15, 0.4), () => arm(b, w, c));
    b.halo(0.45, 0.5, 2.7, 1.7, shade(c, 0.4));
  });
}

export function forest() {
  const snow = !!air().snow,
    b = new Batch(),
    G = [];
  world.seed = 77;
  b.box(-110, -130, -0.2, 256, 260, 0.2, snow ? "#8e96c4" : "#2d3f3a", snow ? "sn" : "gr", 0);
  path.forEach(([x, y], i) => {
    b.cyl(x, y, -0.03, 1.15 + rand() * 0.16, 1.3, 0.055, shade(snow ? "#6d668a" : "#54495a", 0.95 + rand() * 0.1), "m", 14);
    if (i % 2) b.at(x + (rand() - 0.5) * 1.5, y + (rand() - 0.5) * 1.3, 0.01, rand() * 4, 1, () => b.box(-0.3, -0.22, 0, 0.45 + rand() * 0.25, 0.4, 0.07, shade("#7d7894", 0.85 + rand() * 0.3), "m", 0.05));
  });
  b.cyl(...FOOT, -0.02, 7.6, 7.9, 0.05, shade(snow ? "#6d668a" : "#54495a", 0.93), "m", 40);
  tower(b, snow);
  // The heroes line the last steps.
  for (const [i, [x, y]] of STATUES.entries()) statue(b, x, y, Math.atan2(18 - x, 20 - y), i);
  // What fell, around.
  for (let i = 0; i < 26; i++) {
    const a = rand() * TAU,
      r = 6.2 + rand() * 3.6,
      s = 0.16 + rand() * 0.4,
      [x, y] = [FOOT[0] + Math.sin(a) * r, FOOT[1] + Math.cos(a) * r];
    if (offPath(x, y) < 1.6) continue;
    b.at(x, y, 0, rand() * 4, 1, () => b.box(-s, -s * 0.7, -0.05, s * 2, s * 1.4, s * 1.1, shade(STONE, 0.75 + rand() * 0.4), "pl", 0.07));
    if (snow && s > 0.3) b.sph(x, y, s * 1.05, s, "#dfe4ff", "sn", 1.05, 0.8, 0.25, 8);
  }
  const grown = [];
  for (let i = 0; i < 4200 && grown.length < 370; i++) {
    const x = -9 + rand() * (WIDE + 18),
      y = -20 + rand() * (LONG + 30),
      o = offPath(x, y),
      far = Math.hypot(x - FOOT[0], y - FOOT[1]);
    if (o < 2 || far < 10.4 || (Math.abs(x - 18) < 4.5 && y > 11 && y < 25) || grown.some((g) => Math.hypot(g[0] - x, g[1] - y) < 1.6)) continue;
    // Right in front of a path, nothing that would hide who walks there.
    // The lower the view comes down, the further a tree hides.
    const hides = (y < 46 ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4]).some((k) => offPath(x, y - k) < 1.1);
    if (hides && rand() < 0.75) continue;
    grown.push([x, y]);
    const dark = clamp(1 - (far - 9) / 17, 0, 1);
    if (hides) b.sph(x, y, 0.18, 0.4 + rand() * 0.2, snow ? "#c3cbee" : "#2e4a42", snow ? "sn" : "m", 1.2, 1, 0.75, 8);
    else if (rand() < dark * 0.85) gnarled(b, x, y, 2.8 + rand() * 2.2, [rand() - 0.5, rand() - 0.5]);
    else pine(b, x, y, 1.05 + rand() * 0.75, snow, 0, ["#22484a", "#1f3f45", "#2a4f58"][i % 3], 0.92);
  }
  // Beyond, on all sides, the dark tops of the others: they are only seen from afar.
  for (let i = 0; i < 230; i++) {
    const x = -52 + rand() * 140,
      y = -34 + rand() * 78,
      s = 2.2 + rand() * 1.7;
    if (x > -10 && x < WIDE + 10 && y > -21) continue;
    const c = shade("#22484a", 0.8 + rand() * 0.35);
    b.cyl(x, y, 0.2, 0, s * 0.45, s * 0.85, c, "m", 6).cyl(x, y, 0.4 + s * 0.42, 0, s * 0.32, s * 0.66, shade(c, 1.15), "m", 6);
    if (snow) b.cyl(x, y, 0.45 + s * 0.72, 0, s * 0.19, s * 0.4, "#b9c1e6", "m", 6);
  }
  // Lanterns along the way, fewer and fewer.
  for (const i of [24, 46, 68, 96]) {
    const [x, y] = path[i],
      [u, v] = path[i + 1],
      l = Math.hypot(u - x, v - y),
      [px, py] = [x + ((v - y) / l) * 1.75, y - ((u - x) / l) * 1.75];
    b.cyl(px, py, 0, 0.06, 0.09, 1.7, "#2b2638", "m", 7).rod([px, py, 1.65], [px + 0.4, py, 1.75], 0.035, "#2b2638").box(px + 0.28, py - 0.11, 1.32, 0.22, 0.22, 0.3, "#ffce7a", "on", 0.03).halo(px + 0.39, py, 1.47, 2.4, "#8a5a20");
  }
  // The moon, right behind it.
  b.sph(FOOT[0] - 9, -34, 27, 7.5, "#e9e2ff", "on", 1, 0.2, 1, 40).halo(FOOT[0] - 9, -33, 27, 46, "#2f2a66");
  // Mist, low, between the trees.
  for (let i = 0; i < 34; i++) b.halo(rand() * WIDE, 4 + rand() * 60, 0.5 + rand() * 0.6, 6 + rand() * 6, "#14122c");
  const acts = [
    { x: 17.5, y: 15.8, rd: 2.3, t: "tour", n: "Pousser la porte de la tour" },
    ...Object.entries(HEROES).map(([k, { name }], i) => ({ x: STATUES[i][0] - 0.5, y: STATUES[i][1] + 0.6, rd: 1.9, k: 0.3, t: "heros:" + k, n: `Regarder la statue de ${name}` })),
  ];
  if (world.east?.plaque) {
    const [x, y] = [20.6, 18.9];
    b.at(x, y, 0, 0, 1, () => b.box(-0.16, -0.14, 0, 0.32, 0.28, 0.85, DEEP, "st", 0.05).mat(new T.Matrix4().makeTranslation(0, 0.95, 0).multiply(new T.Matrix4().makeRotationX(0.6)), () => {
      b.box(-0.62, -0.42, -0.06, 1.24, 0.84, 0.12, shade(STONE, 1.1), "pl", 0.04).box(-0.52, -0.32, 0.055, 1.04, 0.64, 0.02, "#c9a04a", "me", 0.02);
      for (const l of [-0.17, 0, 0.17]) b.box(-0.38, l - 0.025, 0.075, 0.76, 0.05, 0.01, "#4a3510", "m", 0);
    }));
    acts.push({ x: x - 0.5, y: y - 0.2, rd: 1.7, t: "plaque", n: "Lire la plaque" });
  }
  G.push(b.group());
  // Its whole height leads to its gate.
  const touch = new T.Mesh(new T.CylinderGeometry(3.4, 4.4, TALL, 12), new T.MeshBasicMaterial({ visible: false }));
  touch.position.set(FOOT[0], TALL / 2, FOOT[1]);
  touch.userData.t = "aller:tour";
  G.push(touch);
  return stageOf(G, {
    labs: [{ x: FOOT[0], y: FOOT[1] + 4.6, z: 4.4, n: "La tour", t: "aller:tour", c: "zn", col: "#d9c6ff" }],
    acts,
    ok: walkable,
    // Up its three steps.
    lift: (x, y) => {
      const far = Math.hypot(x + 0.5 - FOOT[0], y + 0.5 - FOOT[1]);
      return far < 4.8 ? 0.84 : far < 5.5 ? 0.56 : far < 6.2 ? 0.28 : 0;
    },
    exit: [17.5, 68],
    LT: [[15.7, 15.7, 2.6, "#ff9a3c"], [20.3, 15.7, 2.6, "#ff9a3c"], [18.6, 16.5, 7, "#8a5cff"], [path[68][0], path[68][1], 2, "#ffce7a"]],
    mood: { sky: "#9a94dc", low: "#2a2347", day: 0.5, sun: "#b8b0ff", shine: 0.8, fog: "#241f4a", lamp: 2.4, far: 15 },
    dark: "#241f4a",
    name: "La forêt de l'est",
    eye: () => {
      const { d, p, u } = eye();
      return { a: 0, d, p, u };
    },
    snow: snow ? 1 : 0,
  });
}
const stageOf = (G, more) => ({ w: WIDE, h: LONG, G, bl: new Set(), soft: new Set(), acts: [], labs: [], items: [], shy: [], rustle: new T.Group(), ok: () => false, pass: () => true, lift: () => 0, ...more });

/** At the end of the village's road, for those who may see it: two dead trees lean over it, and a lantern burns violet. */
export function threshold(x, y) {
  const b = new Batch();
  world.seed = 31;
  gnarled(b, x, y - 1.1, 3.4, [-0.2, 0.7]);
  gnarled(b, x + 0.5, y + 3.2, 2.7, [-0.3, -0.7]);
  b.cyl(x - 0.7, y - 0.6, 0, 0.06, 0.09, 1.5, "#2b2638", "m", 7).box(x - 0.82, y - 0.72, 1.45, 0.24, 0.24, 0.32, "#b98bff", "on", 0.03).halo(x - 0.7, y - 0.6, 1.62, 2.2, "#5a35a8");
  return b.group();
}
// ───────── A floor ─────────

const ROOM = 7.2;
/** The middle of the room, and how far to each side its three doors are. */
export const CENTRE = [18, 20];
export const DOORWAYS = [-0.62, 0, 0.62];
export const doorAt = (d, r = ROOM - 0.05) => [CENTRE[0] - Math.sin(d) * r, CENTRE[1] - Math.cos(d) * r];
/** One round room a floor: its flagstones, its fires, and the doors one chooses from. The near side of its wall is left out. */
export function floor({ kind = "fight", hue = "#6b5cff" } = {}) {
  const b = new Batch(),
    [cx, cy] = CENTRE;
  world.seed = 99;
  b.cyl(cx, cy, -0.9, ROOM + 0.4, ROOM - 0.5, 0.9, shade(DEEP, 0.7), "st", 40);
  for (let j = 0; j < 7; j++) {
    const n = j ? j * 7 : 1,
      r = j * 1.02;
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) / 2) / n) * TAU,
        c = shade("#6d6884", 0.72 + rand() * 0.34);
      if (!j) b.cyl(cx, cy, 0, 0.5, 0.5, 0.06, c, "m", 14);
      else turned(b, cx + Math.sin(a) * r, cy + Math.cos(a) * r, 0, a, () => b.box((-0.94 * r * TAU) / n / 2, -0.48, 0, (0.94 * r * TAU) / n, 0.96, 0.06 + (rand() < 0.05 ? 0.05 : 0), c, "pl", 0.03));
    }
  }
  // The circle one fights in.
  b.tor(cx, cy, 0.07, 4.6, 0.035, hue, Math.PI / 2, "on");
  const doors = DOORWAYS,
    wall = 4.6;
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 44; i++) {
      const a = Math.PI + (((i + (j % 2) / 2) / 44) * 2 - 1) * 1.92,
        z = j * (wall / 8),
        off = Math.PI - a;
      if (doors.some((d) => Math.abs(off - d) < 0.15 && z < 2.4) || (j > 5 && rand() < 0.28 * (j - 5))) continue;
      if (Math.abs(off) > 1.55 && j > 7 - (Math.abs(off) - 1.55) * 16) continue;
      turned(b, cx + Math.sin(a) * ROOM, cy + Math.cos(a) * ROOM, z, a, () => b.box(-0.33, -0.2, 0.01, 0.65, 0.46, wall / 8 - 0.02, rand() < 0.07 ? MOSS : shade(STONE, 0.66 + rand() * 0.36), "pl", 0.04));
    }
  for (const d of doors)
    turned(b, ...doorAt(d), 0, d, () => {
      b.box(-1.18, -0.3, 0, 0.3, 0.75, 2.2, shade(DEEP, 1.35), "pl", 0.05).box(0.88, -0.3, 0, 0.3, 0.75, 2.2, shade(DEEP, 1.35), "pl", 0.05);
      for (let k = 0; k < 7; k++) {
        const a = (k / 6) * Math.PI;
        b.mat(new T.Matrix4().makeTranslation(Math.cos(a) * 1.02, 2.15 + Math.sin(a) * 1.02, 0.08).multiply(new T.Matrix4().makeRotationZ(a - Math.PI / 2)), () => b.box(-0.27, -0.36, -0.16, 0.54, 0.74, 0.34, shade(DEEP, 1.3 + (k % 2) * 0.15), "pl", 0.04));
      }
      b.box(-0.88, -0.2, 0, 1.76, 0.12, 2.15, "#33231f", "wv", 0.02).cap(0, -0.14, 2.13, 0.87, "#33231f", 0.5, 0, "wv").box(-0.02, -0.06, 0, 0.04, 0.03, 2.9, "#120d0c", "m", 0);
      for (const z of [0.45, 1.6]) b.box(-0.88, -0.08, z, 1.76, 0.05, 0.12, "#1c1924", "me", 0.02);
      // Its lamp is lit when it can be chosen (fight.js).
      b.sph(0, 0.35, 3.5, 0.13, "#2a2640", "m", 1, 1, 1, 10);
    });
  for (const d of [-1.05, -0.31, 0.31, 1.05]) {
    const [x, y] = [cx - Math.sin(d) * (ROOM - 0.55), cy - Math.cos(d) * (ROOM - 0.55)];
    fire(b, x, y, 1.5, 0.35);
  }
  // Behind the wall, the night, and the stair that goes on.
  b.cyl(cx, cy, -14, ROOM - 0.6, ROOM + 1.4, 13.1, "#191530", "m", 24);
  if (kind == "rest") {
    for (let i = 0; i < 7; i++) b.at(cx, cy - 1.4, 0.06, (i * 4) / 7, 1, () => b.sph(0.5, 0, 0.08, 0.15, "#8b88a2", "m", 1, 1, 0.8, 7));
    b.rod([cx - 0.4, cy - 1.5, 0.12], [cx + 0.4, cy - 1.2, 0.26], 0.08, "#6b4428").rod([cx + 0.4, cy - 1.6, 0.12], [cx - 0.35, cy - 1.15, 0.26], 0.08, "#6b4428");
    b.sph(cx, cy - 1.4, 0.55, 0.27, "#ff8a3d", "on", 1, 1, 1.7, 9).sph(cx, cy - 1.35, 0.48, 0.16, "#ffe9a0", "on", 1, 1, 1.7, 8).halo(cx, cy - 1.3, 0.7, 4.5, "#b05a18");
  }
  return stageOf([b.group()], {
    LT: [[cx - 4.6, cy - 4, 2.6, "#ff9a4c"], [cx + 4.6, cy - 4, 2.6, "#ff9a4c"], [cx, cy + 1.5, 4.5, "#a99aff"], [cx, cy - 5.4, 2.8, "#ff9a4c"]],
    mood: { sky: "#b3a9ee", low: "#3a2c4a", day: 0.62, sun: "#ffd9b8", shine: 0.75, fog: "#120f24", lamp: 2, far: 13 },
    dark: "#120f24",
    name: "La tour",
        snow: 0,
  });
}
