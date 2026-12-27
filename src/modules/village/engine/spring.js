import * as T from "three";
import { Batch, DG, bend, rand, shade } from "./bricks";
import { world } from "./state";
import { blaze, canvas, glow, painted } from "./temple";

/** The Spring: warm stone, steam, cushions; one comes in tired and stays. */
export const SPRING = { w: 26, h: 22 };
export const POOL = [13, 9.6, 4.7];
export const NEST = [20.6, 13.6];
const { sin, cos, PI, hypot, abs } = Math,
  CREAM = "#f6e6d2",
  ROSE = "#e9b9a6",
  GOLD = "#dcae5a";
void DG;

function ground() {
  const { w, h } = SPRING,
    k = 64,
    [c, g] = canvas(w * k, h * k);
  world.seed = 31;
  g.scale(k, k);
  // Slabs of travertine, none alike.
  for (let y = 0; y < h; y += 1.1) {
    let x = -rand() * 1.4;
    while (x < w) {
      const l = 1.1 + rand() * 1.3;
      g.fillStyle = shade(rand() < 0.3 ? "#edd3bd" : "#f3dfcb", 0.93 + rand() * 0.1);
      g.fillRect(x, y, l, 1.1);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = `rgba(${rand() < 0.5 ? "176,124,92" : "255,250,240"},${rand() * 0.16})`;
        g.fillRect(x + rand() * l * 0.6, y + rand(), l * 0.4, 0.02 + rand() * 0.05);
      }
      g.strokeStyle = "rgba(160,110,84,.34)";
      g.lineWidth = 0.03;
      g.strokeRect(x, y, l, 1.1);
      x += l;
    }
  }
  const rug = (x, y, a, b, r, cols) => {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    cols.forEach((col, i) => {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(0, 0, a - i * 0.2, b - i * 0.2, 0, 0, 7);
      g.fill();
    });
    g.strokeStyle = "rgba(255,246,232,.75)";
    g.lineWidth = 0.045;
    for (let i = 0; i < 14; i++) {
      const u = (i / 14) * PI * 2;
      g.beginPath();
      g.ellipse(cos(u) * (a - 1), sin(u) * (b - 1), 0.26, 0.11, u, 0, 7);
      g.stroke();
    }
    g.restore();
  };
  rug(20.6, 13.9, 4, 3.1, 0.15, ["#c9826c", "#f3dcc4", "#d99a80", "#e6b49a"]);
  rug(5.2, 14.2, 3.7, 2.9, -0.15, ["#9caf8e", "#f3ead4", "#b4c4a4", "#cdd8bb"]);
  // The pool lends its light.
  g.globalCompositeOperation = "lighter";
  glow(g, POOL[0], POOL[1], 9, "120,220,210", 0.2);
  glow(g, 13, 2, 8, "255,190,130", 0.22);
  g.globalCompositeOperation = "multiply";
  const v = g.createRadialGradient(13, 10, 8, 13, 10, 18);
  v.addColorStop(0, "#fff");
  v.addColorStop(1, "#c69a86");
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  return painted(c, { roughness: 0.7 });
}
function water() {
  const [c, g] = canvas(1024, 1024);
  world.seed = 8;
  const q = g.createRadialGradient(512, 512, 30, 512, 512, 512);
  q.addColorStop(0, "#5fd0cc");
  q.addColorStop(0.7, "#8fe4da");
  q.addColorStop(1, "#d2f6ea");
  g.fillStyle = q;
  g.fillRect(0, 0, 1024, 1024);
  g.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const [x, y, r] = [rand() * 1024, rand() * 1024, 14 + rand() * 46];
    g.strokeStyle = `rgba(255,255,255,${0.08 + rand() * 0.28})`;
    g.lineWidth = 1.5 + rand() * 4;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.4 + rand() * 0.5), rand() * 3, rand() * 3, 3 + rand() * 3);
    g.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  const m = new T.Mesh(new T.CircleGeometry(POOL[2] - 0.35, 56), bend(new T.MeshStandardMaterial({ map: t, transparent: true, opacity: 0.86, roughness: 0.12, metalness: 0.05, emissive: "#5fd0c8", emissiveIntensity: 0.16 })));
  m.rotation.x = -PI / 2;
  m.position.set(POOL[0], 0.62, POOL[1]);
  m.userData.ripple = true;
  m.receiveShadow = true;
  return m;
}
/** The sky behind the arches: the end of a fine day, hills, the sea. */
function horizon(L, H) {
  const k = 40,
    [c, g] = canvas(L * k, H * k),
    [W, Y] = [L * k, H * k],
    q = g.createLinearGradient(0, 0, 0, Y);
  for (const [t, col] of [[0, "#9ec3e6"], [0.34, "#f6cfc4"], [0.6, "#ffdca6"], [0.72, "#fff0c4"], [0.73, "#8fc6cc"], [1, "#5fa8b0"]]) q.addColorStop(t, col);
  g.fillStyle = q;
  g.fillRect(0, 0, W, Y);
  glow(g, W * 0.5, Y * 0.66, Y * 0.62, "255,246,206", 0.95);
  world.seed = 3;
  for (const [y, col, a] of [[0.7, "#c9a6b4", 0.07], [0.745, "#8f9fa0", 0.05]]) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, Y);
    for (let x = 0; x <= W; x += 14) if (abs(x / W - 0.5) > 0.1) g.lineTo(x, Y * (y - a * abs(sin(x * 0.006 + y * 30)) * Math.min(1, (abs(x / W - 0.5) - 0.1) * 6)));
    else g.lineTo(x, Y * 0.76);
    g.lineTo(W, Y);
    g.fill();
  }
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  return new T.Mesh(new T.PlaneGeometry(L, H), bend(new T.MeshBasicMaterial({ map: t, fog: false, toneMapped: false })));
}
const lamp = (b, x, y, z, s = 1) => b.cyl(x, y, z, 0.1 * s, 0.07 * s, 0.08 * s, GOLD, "me", 10).sph(x, y, z + 0.13 * s, 0.045 * s, "#ffd890", "on", 0.8, 0.8, 1.7, 8).halo(x, y, z + 0.14 * s, 1.5 * s, "#7a5426");
const cushion = (b, x, y, z, r, c, tilt = 0, a = 0) =>
  b.mat(new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromEuler(new T.Euler(tilt, a, 0, "YXZ")), new T.Vector3(1, 1, 1)), () => {
    b.sph(0, 0, 0, r, c, "pl", 1.12, 0.92, 0.36, 18).sph(0, 0, r * 0.35, 0.03, GOLD, "me", 1, 1, 0.6, 8);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.sph(s * r * 0.86, t * r * 0.7, 0, r * 0.12, shade(c, 0.85), "m", 1, 1, 1, 7);
  });
/** A plant in its jar: long leaves that fall back. */
const palm = (b, x, y, s, pot = "#d39a80") => {
  b.cyl(x, y, 0, 0.42 * s, 0.28 * s, 0.6 * s, pot, "pl", 20).tor(x, y, 0.6 * s, 0.42 * s, 0.05 * s, shade(pot, 1.12), PI / 2, "pl");
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      l = (0.9 + (i % 4) * 0.22) * s,
      up = (1.5 + ((i * 5) % 7) * 0.16) * s;
    let p = [x, y, 0.55 * s];
    for (let j = 1; j <= 6; j++) {
      const t = j / 6,
        q = [x + cos(a) * l * t, y + sin(a) * l * t, 0.55 * s + up * sin(t * 2.1) * 0.92],
        n = [-sin(a) * 0.17 * s * sin(t * 2.7 + 0.25), cos(a) * 0.17 * s * sin(t * 2.7 + 0.25)];
      b.poly([[p[0] - n[0], p[1] - n[1], p[2]], [p[0] + n[0], p[1] + n[1], p[2]], [q[0] + n[0] * 0.85, q[1] + n[1] * 0.85, q[2]], [q[0] - n[0] * 0.85, q[1] - n[1] * 0.85, q[2]]], shade(["#5f9a5a", "#7ab06a", "#4a8450"][i % 3], 0.92 + t * 0.2));
      p = q;
    }
  }
};
/** Steam (`mist`: the page makes it breathe). */
function mist(x, y, z, s, n) {
  const [c, g] = canvas(128, 128);
  glow(g, 64, 64, 64, "255,250,244", 0.75);
  const m = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.2, fog: false }));
  m.position.set(x, z, y);
  m.scale.set(s, s * 0.55, 1);
  m.raycast = () => {};
  m.userData.mist = [x, z, n];
  return m;
}
export const lotusLamp = () => {
  const b = new Batch();
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + r * 0.39;
    b.leaf(cos(a) * (0.2 - r * 0.07), sin(a) * (0.2 - r * 0.07), 0.05 + r * 0.05, 0.1, r ? "#fff4ee" : "#f7b8c4", 0.8, 0.8, 1.2);
  }
  b.sph(0, 0, 0.16, 0.055, "#ffe08a", "on", 0.9, 0.9, 1.6, 9).halo(0, 0, 0.2, 2.6, "#a8742a");
  return b.group();
};
export function springScene(guests = []) {
  const { w, h } = SPRING,
    b = new Batch(),
    G = [],
    bl = new Set(),
    [px, py, pr] = POOL,
    shut = (x, y, r) => {
      for (let u = Math.floor(x - r); u <= x + r; u++) for (let v = Math.floor(y - r); v <= y + r; v++) if (hypot(u + 0.5 - x, v + 0.5 - y) < r) bl.add(u + "," + v);
    };
  world.seed = 12;
  b.cyl(w / 2, h / 2, -0.9, 95, 95, 0.5, "#d8ab96", "m", 40);
  const floor = new T.Mesh(new T.PlaneGeometry(w, h), ground());
  floor.rotation.x = -PI / 2;
  floor.position.set(w / 2, 0, h / 2);
  floor.receiveShadow = true;
  G.push(floor);
  // Behind, five arches open on the evening.
  const sky = horizon(60, 17);
  sky.position.set(w / 2, 4.4, -7);
  sky.raycast = () => {};
  G.push(sky);
  b.box(-0.6, -0.9, -0.3, w + 1.2, 0.95, 0.62, CREAM, "pl", 0.05);
  for (let i = 0; i <= 5; i++) {
    const x = (i * w) / 5;
    b.box(x - 0.5, -0.85, 0.3, 1, 0.85, 0.4, ROSE, "pl", 0.08).cyl(x, -0.42, 0.68, 0.3, 0.34, 3.1, CREAM, "pl", 20).tor(x, -0.42, 0.76, 0.34, 0.06, GOLD, PI / 2, "me").tor(x, -0.42, 3.72, 0.33, 0.06, GOLD, PI / 2, "me").box(x - 0.52, -0.85, 3.78, 1.04, 0.86, 0.3, ROSE, "pl", 0.07);
    if (i == 5) break;
    const r = w / 10 - 0.5,
      m = x + w / 10,
      n = 14;
    for (let j = 0; j < n; j++) {
      const p = (k, q, y) => {
          const a = PI * (k / n);
          return [m - cos(a) * r * q, y, 4.08 + sin(a) * r * 0.92 * q];
        },
        t = (k, y) => {
          const a = p(k, 1, y);
          return [a[0] + (a[0] - m) * 0.0, y, 7.1];
        };
      b.poly([p(j, 1, 0), p(j + 1, 1, 0), t(j + 1, 0), t(j, 0)], CREAM, "pl").poly([p(j, 1, 0), p(j + 1, 1, 0), p(j + 1, 1, -0.85), p(j, 1, -0.85)], shade(CREAM, 0.9), "pl");
      b.rod(p(j, 1.0, 0.04), p(j + 1, 1.0, 0.04), 0.055, GOLD, "me", 7);
    }
    b.box(x - 0.5, -0.02, 4.06, 1.0, 0.04, 3.04, CREAM, "pl", 0).box(x + w / 5 - 0.5, -0.02, 4.06, 0.55, 0.04, 3.04, CREAM, "pl", 0);
    // Gauze, held back on both sides.
    for (const s of [-1, 1]) for (let q = 0; q < 6; q++) {
      const f = (v, k) => [m + s * (r - k * 0.17 * (1 - sin(Math.min(1, v * 1.2) * 1.57) * 0.55)), 0.12 + sin(k * 2.1) * 0.06, 5.6 * (1 - v) + 0.35];
      for (let j = 0; j < 7; j++) b.poly([f(j / 7, q), f(j / 7, q + 1), f((j + 1) / 7, q + 1), f((j + 1) / 7, q)], shade(i % 2 ? "#fbe3d8" : "#fff6ea", q % 2 ? 1 : 0.92));
    }
  }
  b.box(-0.6, -0.9, 7.0, w + 1.2, 1.0, 0.35, CREAM, "pl", 0.06).box(-0.6, -0.95, 7.3, w + 1.2, 1.15, 0.14, GOLD, "me", 0.03);
  // Low walls on the sides, green all over.
  for (const s of [0, 1]) {
    const x = s ? w : -0.5;
    b.box(x, -0.5, 0, 0.5, h + 0.5, 1.1, CREAM, "pl", 0.06).box(x - 0.08, -0.5, 1.08, 0.66, h + 0.5, 0.12, ROSE, "pl", 0.04);
    for (let i = 0; i < 62; i++) {
      const y = rand() * h,
        z = 1.25 - rand() * 0.95;
      b.leaf(s ? w - 0.05 - rand() * 0.2 : 0.05 + rand() * 0.2, y, z, 0.13 + rand() * 0.12, ["#7ab06a", "#5f9a5a", "#94c07e"][i % 3]);
      if (i % 4 == 0) b.leaf(s ? w - 0.25 : 0.25, y + 0.1, z + 0.08, 0.11, ["#f08aa8", "#fbd0dc", "#f6a9bd"][i % 3]);
    }
  }
  for (let i = 0; i < 90; i++) {
    // Bougainvillea along the cornice, falling between the arches.
    const k = Math.floor(rand() * 6),
      f = rand();
    b.leaf((k * w) / 5 + (rand() - 0.5) * (2.6 - f * 1.8), 0.22 + rand() * 0.2, 7.2 - f * 2.6, 0.14 + rand() * 0.11, i % 3 ? ["#ee7fa2", "#f6a9bd", "#e0608c"][i % 3] : "#7ab06a");
  }
  // The pool: two steps, a soft rim.
  b.cyl(px, py, 0, pr + 0.75, pr + 0.8, 0.2, CREAM, "pl", 56).cyl(px, py, 0.2, pr + 0.35, pr + 0.38, 0.2, "#f2d6c4", "pl", 56);
  {
    const rim = new T.TorusGeometry(pr - 0.08, 0.3, 14, 72).toNonIndexed();
    b.geo(rim, new T.Matrix4().compose(new T.Vector3(px, 0.62, py), new T.Quaternion().setFromEuler(new T.Euler(PI / 2, 0, 0)), new T.Vector3(1, 1, 0.8)), CREAM, "pl");
    b.tor(px, py, 0.86, pr - 0.08, 0.035, GOLD, PI / 2, "me").cyl(px, py, 0.36, pr - 0.3, pr - 0.3, 0.06, "#bfeee2", "m", 56);
  }
  G.push(water());
  for (let u = 0; u < w; u++) for (let v = 0; v < h; v++) if (hypot(u + 0.5 - px, v + 0.5 - py) < pr + 0.4) bl.add(u + "," + v);
  // The water comes from an ankh of white stone, in the middle of the back.
  {
    const y = py - pr - 0.2;
    b.box(px - 1.5, y - 0.75, 0, 3, 1.1, 0.95, CREAM, "pl", 0.12).box(px - 1.62, y - 0.82, 0.92, 3.24, 1.24, 0.12, GOLD, "me", 0.03);
    b.tor(px, y - 0.2, 3.05, 0.55, 0.17, "#fffaf2", 0, "gl").box(px - 0.17, y - 0.36, 1.0, 0.34, 0.32, 1.6, "#fffaf2", "gl", 0.07).box(px - 0.82, y - 0.36, 2.16, 1.64, 0.32, 0.32, "#fffaf2", "gl", 0.07).tor(px, y - 0.02, 3.05, 0.55, 0.035, GOLD, 0, "me").halo(px, y, 3.05, 5, "#6a5236");
    for (const s of [-0.42, -0.14, 0.14, 0.42]) for (let i = 0; i < 6; i++) {
      const f = (t) => [px + s * (1 + t * 0.25), y + 0.32 + t * 0.62, 0.95 - t * t * 0.32];
      b.rod(f(i / 6), f((i + 1) / 6), 0.06, "#dffaf6", "dm", 7);
    }
    b.halo(px, y + 1, 0.8, 3, "#4a8a84");
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lamp(b, px + s * (0.75 + i * 0.3), y - 0.1 + (i % 2) * 0.22, 1.04, 1.1);
  }
  // On the water: petals, lotuses.
  for (let i = 0; i < 46; i++) {
    const a = rand() * 6.28,
      r = Math.sqrt(rand()) * (pr - 0.8);
    b.sph(px + cos(a) * r, py + sin(a) * r, 0.65, 0.075, ["#f08aa8", "#fbd0dc", "#fff0ea"][i % 3], "m", 1, 0.65, 0.18, 7);
  }
  for (const [a, r, s] of [[2.5, 3.4, 1.25], [0.7, 3.5, 1.1], [4.1, 2.8, 0.95], [5.6, 3.3, 1.15], [3.3, 1.6, 0.8]]) {
    const [x, y] = [px + cos(a) * r, py + sin(a) * r];
    b.cyl(x + 0.3, y + 0.15, 0.635, 0.4 * s, 0.4 * s, 0.015, "#6aa870", "m", 16);
    for (let q = 0; q < 3; q++) for (let i = 0; i < 9; i++) {
      const u = i * 0.698 + q * 0.35,
        d = (0.26 - q * 0.075) * s;
      b.leaf(x + cos(u) * d, y + sin(u) * d, 0.7 + q * 0.07, 0.115 * s, ["#f59ab4", "#fbc4d2", "#fff0f0"][q], 0.8, 0.8, 1.35);
    }
    b.sph(x, y, 0.86, 0.06 * s, "#ffe08a", "on", 1, 1, 1, 9).halo(x, y, 0.88, 1.8, "#8a6a2a");
  }
  // A nest of cushions on each side.
  const nest = (x, y, tones, turn) => {
    b.at(x, y, 0, turn, 1, () => {
      b.box(-1.9, -1.0, 0, 3.8, 2.3, 0.3, "#c9906c", "wv", 0.08).box(-1.8, -0.9, 0.26, 3.6, 2.1, 0.26, "#fff2e2", "pl", 0.12);
      for (let i = 0; i < 6; i++) cushion(b, -1.45 + i * 0.58, -0.62 + (i % 2) * 0.12, 0.86, 0.46, tones[i % tones.length], -1.05, (i - 2.5) * 0.09);
      cushion(b, -1.35, 0.25, 0.62, 0.42, tones[1], -0.15, 0.4);
      cushion(b, 1.4, 0.3, 0.62, 0.44, tones[2], -0.1, -0.5);
      // Its canopy.
      for (const s of [-1, 1]) for (const t of [-1, 1]) b.cyl(s * 1.95, t < 0 ? -1.05 : 1.3, 0, 0.055, 0.055, 3.3, "#d9a883", "m", 9);
      b.box(-2.05, -1.15, 3.28, 4.1, 0.09, 0.09, "#d9a883").box(-2.05, 1.26, 3.28, 4.1, 0.09, 0.09, "#d9a883");
      for (let i = 0; i < 9; i++) {
        const f = (k, t) => [-2 + (4 * k) / 9, -1.1 + 2.4 * t, 3.34 - sin(t * PI) * 0.34 - (k % 2) * 0.05];
        for (let j = 0; j < 5; j++) b.poly([f(i, j / 5), f(i + 1, j / 5), f(i + 1, (j + 1) / 5), f(i, (j + 1) / 5)], shade("#fff1e6", i % 2 ? 1 : 0.95));
      }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const f = (k, t) => [s * (1.95 + sin(k * 2) * 0.05), -1.05 + k * 0.16 * (1 - sin(t * 1.57) * 0.5), 3.3 - t * 3.1];
        for (let j = 0; j < 6; j++) b.poly([f(i, j / 6), f(i + 1, j / 6), f(i + 1, (j + 1) / 6), f(i, (j + 1) / 6)], shade("#fbe3d8", i % 2 ? 1 : 0.92));
      }
      for (let i = 0; i < 9; i++) b.bulb(-1.9 + i * 0.475, 1.32, 3.2 - sin((i / 8) * PI) * 0.3, i, 0.045, "#ffe0a0").halo(-1.9 + i * 0.475, 1.32, 3.2 - sin((i / 8) * PI) * 0.3, 0.9, "#7a5426");
    });
    shut(x, y, 1.4);
  };
  nest(NEST[0], NEST[1], ["#e8a08a", "#f6d9c4", "#d8867a", "#f3c4b0"], 0);
  nest(5.4, 13.6, ["#a9bd98", "#f3ead4", "#e6b49a", "#c6d4b4"], 0);
  // Cushions around the water, for whoever stops a while.
  for (const [a, r, c] of [[0.45, 6.5, "#e8a08a"], [0.72, 6.7, "#f6d9c4"], [1.2, 6.55, "#d8b4c8"], [1.95, 6.6, "#a9bd98"], [2.4, 6.6, "#f3c4b0"], [2.68, 6.7, "#f6e2c4"], [-0.1, 6.6, "#f3c4b0"], [3.3, 6.6, "#e8a08a"]]) cushion(b, px + cos(a) * r, py + sin(a) * r, 0.2, 0.55, c, 0, a);
  // Tea, figs, honey.
  for (const [x, y] of [[17.9, 15.6], [8.2, 15.5]]) {
    b.cyl(x, y, 0, 0.62, 0.55, 0.32, "#c9906c", "wv", 22).tor(x, y, 0.33, 0.62, 0.035, GOLD, PI / 2, "me").sph(x - 0.12, y, 0.47, 0.15, GOLD, "me", 1, 1, 0.85, 14).cyl(x - 0.12, y, 0.58, 0.03, 0.07, 0.09, GOLD, "me", 9).rod([x + 0.02, y, 0.45], [x + 0.15, y, 0.56], 0.02, GOLD, "me", 6);
    for (const [u, v] of [[0.28, 0.15], [0.22, -0.24], [-0.3, 0.32]]) b.cyl(x + u, y + v, 0.33, 0.055, 0.045, 0.1, "#fff6ea", "gl", 10).cyl(x + u, y + v, 0.425, 0.045, 0.045, 0.005, "#b5702e", "m", 10);
    for (let i = 0; i < 5; i++) b.sph(x - 0.36 + (i % 3) * 0.09, y - 0.22 - (i > 2 ? 0.08 : 0), 0.38, 0.055, ["#8a3a6a", "#e8a04a", "#c8404d"][i % 3], "m", 1, 1, 1, 8);
    shut(x, y, 0.6);
  }
  for (const [x, y, s, c] of [[1.6, 1.6, 1.45, "#d39a80"], [24.4, 1.6, 1.45, "#a9bd98"], [1.5, 9, 1.15, "#f0d9c0"], [24.5, 9, 1.15, "#d39a80"], [1.7, 18.6, 1.3, "#d8b4a0"], [24.3, 18.6, 1.3, "#f0d9c0"], [8.3, 1.4, 0.95, "#a9bd98"], [17.7, 1.4, 0.95, "#d8b4a0"]]) {
    palm(b, x, y, s, c);
    shut(x, y, 0.8);
  }
  for (const [x, y] of [[7, 3.6], [19, 3.6], [6.3, 8], [19.8, 8], [10, 17], [16, 17], [2.6, 16.4], [23.4, 16.4], [12, 17.6], [14, 17.6]]) for (let i = 0; i < 3; i++) lamp(b, x + (i - 1) * 0.3, y + (i % 2) * 0.24, 0, 1 + (i % 2) * 0.4);
  // Lanterns of paper, in the air.
  for (const [x, y, z] of [[4.4, 6, 4.6], [21.8, 6, 4.8], [9.2, 4.2, 5.5], [16.8, 4.2, 5.3], [13, 14.6, 5.9], [3.4, 12, 5.4], [22.8, 11.4, 5.5]]) b.sph(x, y, z, 0.3, "#ffb95e", "on", 1, 1, 1.25, 14).tor(x, y, z + 0.36, 0.1, 0.03, GOLD, PI / 2, "me").tor(x, y, z - 0.36, 0.1, 0.03, GOLD, PI / 2, "me").halo(x, y, z, 4.4, "#8a5a2a");
  G.push(b.group());
  for (let i = 0; i < 9; i++) G.push(mist(px + cos(i * 2.4) * (1 + (i % 3)), py + sin(i * 2.4) * (1 + (i % 3)), 1.1 + (i % 4) * 0.45, 3 + (i % 3), i));
  // Those who are here already.
  for (const [g, x, y, z, a, back] of guests) {
    const p = new T.Group();
    p.add(g);
    g.rotation.x = -(back ?? 0);
    p.position.set(x, z, y);
    p.rotation.y = a;
    G.push(p);
  }
  void blaze;
  return {
    w, h, G, bl, walls: [], acts: [], labs: [], items: [],
    LT: [[13, 3.4, 3.4, "#ffd0a0"], [20.6, 13, 2.6, "#ffc890"], [5.4, 13, 2.6, "#ffc890"], [px, py, 2, "#a8f0e4"]],
    mood: { sky: "#ffe2cc", low: "#d89a86", day: 0.56, sun: "#ffc890", shine: 0.62, lamp: 1.0, far: 13, fog: "#eab79c" },
    name: "La Source", exit: [-9, -9], ok: () => true, pass: () => true,
  };
}
