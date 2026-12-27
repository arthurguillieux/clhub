import * as T from "three";
import { Batch, bas, rand, shade } from "./bricks";
import { lionFace } from "./face";
import { world } from "./state";
import { flames, lava } from "./molten";
import { canvas, glow, painted } from "./temple";
import { emptyRoom } from "./worksite";

/** The Fury: a cathedral of basalt, a cauldron whose fire goes up to the sky, and in the wall a lioness who roars at whoever looks away. */
export const FURY = { w: 30, h: 28 };
export const CAULDRON = [15, 14.5];
export const GRIMOIRE = [15, 19.6];
/** How far from the middle the moat runs, and the two falls. */
const MOAT = 12.2,
  FALL = 8.6,
  POT = 0.6;
/** Is one in the fire: the moat along the walls, the one that runs at their foot, or against the cauldron? */
export const inFire = (x, y) => Math.abs(x - CAULDRON[0]) > MOAT - 0.95 || (y < 2.4 && Math.abs(x - CAULDRON[0]) > 3.9) || Math.hypot(x - CAULDRON[0], y - CAULDRON[1]) < 2.55;
const ROCK = "#2a2128",
  GOLD = "#e2aa38";
const { sin, cos, PI, hypot, abs } = Math;

/** The ground: cracked, with its embers; around the cauldron, the circle of the witches. */
function ground() {
  const { w, h } = FURY,
    k = 64,
    [c, g] = canvas(w * k, h * k),
    [e, q] = canvas(w * k, h * k);
  world.seed = 21;
  g.scale(k, k);
  q.scale(k, k);
  g.fillStyle = "#1f181d";
  g.fillRect(0, 0, w, h);
  q.fillStyle = "#000";
  q.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? "0,0,0" : "120,86,96"},${rand() * 0.22})`;
    g.beginPath();
    g.ellipse(rand() * w, rand() * h, 0.1 + rand() * 0.9, 0.05 + rand() * 0.4, rand() * 3, 0, 7);
    g.fill();
  }
  const [cx, cy] = CAULDRON,
    crack = (x, y, a, n, r) => {
      const p = [[x, y]];
      for (let i = 0; i < n; i++) {
        a += (rand() - 0.5) * 1.1;
        x += cos(a) * 0.55;
        y += sin(a) * 0.55;
        p.push([x, y]);
        if (rand() < 0.2 && n > 5) crack(x, y, a + (rand() < 0.5 ? 0.9 : -0.9), (n * 0.45) | 0, r * 0.6);
      }
      for (const [t, m, col] of [[g, 2.6, "#0c070a"], [q, 5, "rgba(150,26,2,.35)"], [q, 2.2, "rgba(255,70,8,.8)"], [q, 0.9, "#ffc45a"]]) {
        t.strokeStyle = col;
        t.lineWidth = r * m;
        t.lineJoin = t.lineCap = "round";
        t.beginPath();
        p.forEach(([u, v], i) => t[i ? "lineTo" : "moveTo"](u, v));
        t.stroke();
      }
    };
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * PI * 2 + rand() * 0.3;
    crack(cx + cos(a) * 6.7, cy + sin(a) * 6.7, a, 11 + rand() * 9, 0.05 + rand() * 0.05);
  }
  // The circle: rings, a star with seven points, the moons.
  for (const t of [g, q]) {
    const on = t == q;
    t.save();
    t.translate(cx, cy);
    t.lineJoin = "round";
    if (!on) {
      t.fillStyle = "#140d14";
      t.beginPath();
      t.arc(0, 0, 6.3, 0, 7);
      t.fill();
    }
    const line = (lw, col, f) => {
      t.strokeStyle = col;
      t.lineWidth = lw;
      t.beginPath();
      f();
      t.stroke();
    };
    for (const [lw, col] of on ? [[0.24, "rgba(170,30,90,.4)"], [0.075, "#ff7a4a"]] : [[0.12, "#5a2a30"]]) {
      for (const r of [6.1, 5.25, 3.3]) line(lw, col, () => t.arc(0, 0, r, 0, 7));
      line(lw, col, () => {
        for (let i = 0; i <= 7; i++) {
          const a = ((i * 3) % 7) * ((PI * 2) / 7) - PI / 2;
          t[i ? "lineTo" : "moveTo"](cos(a) * 5.25, sin(a) * 5.25);
        }
      });
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * PI * 2;
        t.save();
        t.rotate(a);
        t.translate(0, -5.68);
        t.fillStyle = col;
        if (i % 4 == 0) {
          // A moon, a little further along its month each time.
          const p = ((i / 28) * 2 - 1) * 0.24;
          t.beginPath();
          t.arc(0, 0, 0.24, -PI / 2, PI / 2);
          t.ellipse(0, 0, abs(p), 0.24, 0, PI / 2, -PI / 2, p > 0);
          t.fill();
          line(lw * 0.6, col, () => t.arc(0, 0, 0.24, 0, 7));
        } else {
          const s = [[[-0.12, 0.2], [0, -0.2], [0.12, 0.2]], [[-0.1, -0.2], [0.1, 0], [-0.1, 0.2]], [[0, -0.22], [0, 0.22], [0.12, 0.08]], [[-0.13, 0], [0.13, 0], [0, -0.2], [-0.13, 0]]][i % 3];
          line(lw * 0.7, col, () => s.forEach(([u, v], j) => t[j ? "lineTo" : "moveTo"](u, v)));
        }
        t.restore();
      }
    }
    t.restore();
  }
  g.globalCompositeOperation = "lighter";
  glow(g, cx, cy, 10, "255,80,20", 0.5);
  g.globalCompositeOperation = "source-over";
  const v = g.createRadialGradient(cx, cy, 8, cx, cy, 19);
  v.addColorStop(0, "rgba(4,0,6,0)");
  v.addColorStop(1, "rgba(4,0,6,.75)");
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  const t = new T.CanvasTexture(e);
  t.encoding = T.sRGBEncoding;
  return painted(c, { roughness: 0.5, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 1.25 });
}
/** Sparks that rise and turn (`embers`: the page lifts them). */
export function embers(n, [x, y], r, high, tones) {
  const p = new Float32Array(n * 3),
    c = new Float32Array(n * 3),
    k = [];
  for (let i = 0; i < n; i++) {
    k.push([rand() * 6.28, Math.sqrt(rand()) * r, rand(), 0.5 + rand()]);
    const q = new T.Color(tones[i % tones.length]);
    c.set([q.r, q.g, q.b], i * 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setAttribute("color", new T.BufferAttribute(c, 3));
  const m = new T.Points(g, new T.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, map: dot() }));
  m.frustumCulled = false;
  m.userData.embers = { x, y, high, k };
  return m;
}
let spark = null;
function dot() {
  if (spark) return spark;
  const [c, g] = canvas(32, 32);
  glow(g, 16, 16, 16, "255,255,255", 1);
  return (spark = new T.CanvasTexture(c));
}
const candle = (b, x, y, z, h, c = "#efe3cc") => b.cyl(x, y, z, 0.055, 0.065, h, c, "m", 9).sph(x, y, z + h + 0.07, 0.034, "#ffd37a", "on", 0.8, 0.8, 1.9, 7).halo(x, y, z + h + 0.07, 1.3, "#8a4a14");
const hat = (b, x, y, z, a, c) =>
  b.at(x, y, z, a, 1, () => {
    b.cyl(0, 0, 0, 0.47, 0.49, 0.03, c, "m", 24).cyl(0, 0, 0.02, 0.16, 0.27, 0.3, c, "m", 18).cyl(0.03, 0, 0.31, 0.06, 0.16, 0.26, c, "m", 14).rod([0.03, 0, 0.55], [0.17, 0, 0.7], 0.045, c, "m", 8).tor(0, 0, 0.07, 0.265, 0.03, "#c22b3f").box(-0.05, 0.25, 0.03, 0.1, 0.03, 0.09, GOLD, "me", 0.01);
  });
const broom = (b, x, y, z, lean) => {
  const top = [x + lean, y, z + 2.2];
  b.rod([x, y, z + 0.4], top, 0.03, "#7a4a28", "m", 7);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.05 + (i % 4) * 0.035;
    b.rod([x, y, z + 0.52], [x + cos(a) * r - lean * 0.2, y + sin(a) * r, z], 0.022, shade("#c08a3a", 0.8 + (i % 3) * 0.15), "m", 5);
  }
  b.tor(x, y, z + 0.5, 0.055, 0.016, "#8f1022", PI / 2);
};
const crow = (b, x, y, z, a) =>
  b.at(x, y, z, a, 1, () => {
    b.sph(0, 0, 0.2, 0.15, "#121017", "gl", 0.8, 1.35, 0.95, 12).sph(0, 0.2, 0.36, 0.1, "#121017", "gl", 1, 1.05, 1, 12).rod([0, 0.28, 0.35], [0, 0.42, 0.32], 0.028, "#3a3230", "gl", 6).rod([0, -0.16, 0.17], [0, -0.38, 0.08], 0.06, "#0c0a10", "gl", 6);
    for (const s of [-1, 1]) b.sph(s * 0.07, 0.25, 0.39, 0.02, "#ffb22e", "on", 1, 1, 1, 6).rod([s * 0.05, 0, 0.1], [s * 0.05, 0.03, 0], 0.012, "#3a3230", "m", 5);
  });
/** A chain that held, link by link, down from (x, y, z): its last link is open. */
const chain = (b, x, y, z, n, drift) => {
  for (let i = 0; i < n; i++) {
    const last = i == n - 1;
    b.mat(new T.Matrix4().compose(new T.Vector3(x + sin(i * 0.5) * drift, z - i * 0.42, y + (last ? 0.12 : 0)), new T.Quaternion().setFromEuler(new T.Euler(0, i % 2 ? PI / 2 : 0, last ? 0.6 : sin(i * 0.5) * 0.12)), new T.Vector3(0.72, 1.25, 1)), () => b.tor(0, 0, 0, 0.21, 0.055, "#6a6470", 0, "me", last ? PI * 1.35 : PI * 2, last ? 0.8 : 0));
  }
};

/** `pics`: what hangs in the corridor behind (corridor.js › album). */
export function furyScene(pics) {
  const { w, h } = FURY,
    b = new Batch(),
    G = [],
    bl = new Set(),
    [cx, cy] = CAULDRON,
    shut = (x, y, r) => {
      for (let u = Math.floor(x - r); u <= x + r; u++) for (let v = Math.floor(y - r); v <= y + r; v++) if (hypot(u + 0.5 - x, v + 0.5 - y) < r + 0.3) bl.add(u + "," + v);
    };
  world.seed = 77;
  b.cyl(w / 2, h / 2, -1.2, 95, 95, 0.5, "#0b0509", "m", 40);
  const floor = new T.Mesh(new T.PlaneGeometry(w, h), ground());
  floor.rotation.x = -PI / 2;
  floor.position.set(w / 2, 0, h / 2);
  floor.receiveShadow = true;
  G.push(floor);
  // Organ pipes of basalt, higher and higher towards the back.
  const pipe = (x, y, z, r) => {
    const c = shade(ROCK, 0.75 + rand() * 0.6);
    b.cyl(x, y, -0.6, r * 0.93, r, z + 0.6, c, "gl", 6);
    if (rand() < 0.16) b.halo(x, y + 0.5, 0.3, 3, "#7a1e04");
  };
  for (let x = -0.6; x < w + 1; x += 0.92) for (let j = 0; j < 3; j++) if (abs(x - cx) > 1.9 || j > 0) pipe(x + (j % 2) * 0.46, -0.5 - j * 0.85, abs(x - cx) < 2.4 && j < 2 ? 5 + rand() * 0.9 : abs(x - cx) < 6.4 && j == 2 ? 15.5 - abs(x - cx) * 0.9 + rand() * 1.6 : 5.6 + j * 2 + rand() * 2.6 + abs(x - cx) * 0.13, 0.56);
  for (const s of [0, 1]) {
    for (let y = 0.4; y < h; y += 0.92) for (let j = 0; j < 2; j++) pipe(s ? w + 0.4 + j * 0.85 : -0.4 - j * 0.85, y + (j % 2) * 0.46, 1.2 + (1 - y / h) * 6 + j * 1.6 + rand() * 1.8, 0.56);
    for (let i = 0; i < 6; i++) pipe(s ? w - 0.5 - rand() * 0.5 : 0.5 + rand() * 0.5, 1.2 + i * 4.4 + rand(), 0.8 + rand() * 1.6, 0.5);
  }
  // The lioness in the wall: eyes of fire, and between her paws the way to the corridor.
  {
    const q = new Batch();
    lionFace(q, 0, { stone: { body: "#3b2c33", deep: "#120a0e", line: "#ff8a2a", eye: "#ffd23a", glow: true } });
    const g = q.group();
    g.scale.setScalar(15.5);
    g.position.set(cx, 10.6, -1.7);
    g.rotation.x = 0.16;
    G.push(g);
    for (const s of [-1, 1]) b.halo(cx + s * 1.8, 3.2, 11.7, 6.5, "#c0480c");
  }
  for (const s of [-1, 1]) {
    b.box(cx + s * 2.5 - 0.62, -0.6, 0, 1.24, 3.4, 1.0, "#33262d", "gl", 0.3).box(cx + s * 2.5 - 0.5, -0.9, 0.8, 1.0, 2.0, 3.6, "#33262d", "gl", 0.35);
    for (const t of [-1, 0, 1]) b.sph(cx + s * 2.5 + t * 0.37, 2.75, 0.38, 0.27, "#3b2c33", "gl", 0.9, 1.25, 1.1, 14).cyl(cx + s * 2.5 + t * 0.37, 3.08, 0.12, 0.001, 0.07, 0.24, GOLD, "me", 8);
    shut(cx + s * 2.5, 1.4, 1.2);
  }
  // The way: the corridor, seen from its threshold.
  {
    const a = [[1.55, 0]];
    for (let i = 0; i <= 12; i++) a.push([cos((PI * i) / 12) * 1.55, 2.6 + sin((PI * i) / 12) * 1.7]);
    a.push([-1.55, 0]);
    const way = emptyRoom(a, { look: "WOMEN", w: 6.4, h: 5.6, d: 27, pics });
    way.position.set(cx, 0, 0.3);
    way.userData.t = "porte:-4";
    G.push(way);
    for (let i = 0; i + 1 < a.length; i++) b.rod([cx + a[i][0], 0.36, a[i][1]], [cx + a[i + 1][0], 0.36, a[i + 1][1]], 0.11, GOLD, "me", 8);
    b.pool(cx - 2, 0.4, 0.05, 4, 5, "#8a52b8");
  }
  // The moat: molten rock all along the walls, between two kerbs of black stone inlaid with gold, and the fire that stands in it.
  const fire = [];
  for (const s of [-1, 1]) {
    const x = cx + s * MOAT,
      side = lava(1.7, h - 1.6, { speed: 0.05, seed: s + 2 }),
      inner = cx + s * 3.75,
      len = MOAT - 3.75 + 0.85,
      back = lava(1.7, len, { speed: 0.05, seed: s + 5 });
    side.rotation.x = -PI / 2;
    side.position.set(x, 0.05, (h + 1.6) / 2);
    back.rotation.set(-PI / 2, 0, (s * PI) / 2);
    back.position.set(inner + (s * len) / 2, 0.056, 1.45);
    G.push(side, back);
    const kerb = (u, v, a, c) => {
      const k = shade(ROCK, 1.15 + rand() * 0.4);
      b.box(u, v, 0, a, c, 0.24, k, "gl", 0.06);
    };
    for (let y = 2.4; y < h - 0.2; y += 1.3) {
      kerb(x - s * 1.02 - 0.19, y, 0.38, 1.24);
      b.box(x - s * 1.02 - 0.05, y + 0.2, 0.225, 0.1, 0.84, 0.04, GOLD, "me", 0.015);
    }
    for (let i = 0; i < Math.floor((len - 1.7) / 1.3); i++) {
      const u = inner + s * (0.65 + i * 1.3);
      kerb(u - 0.62, 2.32, 1.24, 0.38);
      b.box(u - 0.42, 2.46, 0.225, 0.84, 0.1, 0.04, GOLD, "me", 0.015);
    }
    kerb(inner - 0.19, 0.5, 0.38, 2.2);
    // Its light, on the ground and on the rock behind.
    for (let y = 3; y < h; y += 3.4) b.halo(x + s * 0.5, y, 0.9, 6.2, "#7a2606");
    for (let i = 0; i < 3; i++) b.halo(inner + s * (1.4 + i * 3), 0.8, 0.9, 5.6, "#7a2606");
    b.pool(Math.min(x - s * 1.2, x - s * 3.4), 2.7, 0.03, 2.2, h - 3, "#8a2a06");
    for (let i = 0; i < 15; i++) fire.push([x + s * (0.2 + (i % 2) * 0.35), 2.1 + i * 1.72, 0.02, 1.9 + rand() * 0.7, 2.5 + rand() * 1.9 + (1 - i / 15) * 1.2]);
    for (let i = 0; i < 4; i++) if (i != 2) fire.push([inner + s * (0.9 + i * 1.75), 1.15, 0.02, 1.9 + rand() * 0.6, 2.5 + rand() * 1.3]);
    // One may wade in it (engine/wrath.js): only the pipes behind stop.
    for (let y = 0; y < h; y++) bl.add((s > 0 ? Math.floor(x + 1) : Math.floor(x - 0.9)) + "," + y);
    for (let u = 0; u < len; u++) bl.add(Math.floor(inner + s * u) + ",0");
    // A fall: from the mouth of a lioness of stone, high in the pipes, down into the moat.
    const f = cx + s * FALL,
      drop = lava(2.0, 8.0, { fall: true, speed: 0.16, seed: s + 9 });
    drop.position.set(f, 4.05, 0.62);
    G.push(drop);
    b.at(f, 0.25, 8.35, 0, 6, () => lionFace(b, 0, { stone: { body: "#3b2c33", deep: "#120a0e", line: "#e2aa38", eye: "#ffb22e", glow: true } }));
    b.halo(f, 1.4, 1, 6.5, "#a83a08").halo(f, 1.2, 7.4, 5, "#7a2606").halo(f, 1.2, 4.2, 5.5, "#7a2606");
    for (let i = 0; i < 7; i++) b.sph(f + (rand() - 0.5) * 2.6, 1.1 + rand() * 0.9, 0.05, 0.16 + rand() * 0.2, shade(ROCK, 0.8 + rand() * 0.4), "gl", 1.3, 1, 0.6, 9);
  }
  // The cauldron, on three claws, on its pyre: the size of a cauldron, and a fire as high as the wall.
  {
    b.at(cx, cy, 0, 0, POT, () => {
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4,
          r = 1.6 + rand() * 1.4;
        b.rod([cos(a) * r, sin(a) * r, 0.1], [-cos(a + 0.5) * r * 0.7, -sin(a + 0.5) * r * 0.7, 0.5 + rand() * 0.25], 0.17, shade("#4a2614", 0.8 + rand() * 0.5), "m", 8);
      }
      const prof = [[0.05, 0.75], [1.1, 0.8], [1.9, 1.15], [2.35, 1.8], [2.4, 2.4], [2.15, 2.9], [2.02, 3.08], [2.35, 3.26], [2.35, 3.42], [2.0, 3.42], [1.95, 3.1]].map(([r, z]) => new T.Vector2(r, z)),
        pot = new T.LatheGeometry(new T.SplineCurve(prof).getPoints(44), 44).toNonIndexed();
      b.geo(pot, new T.Matrix4(), "#1b1519", "gl");
      b.tor(0, 0, 3.4, 2.2, 0.12, GOLD, PI / 2, "me").cyl(0, 0, 3.02, 2.0, 2.0, 0.08, "#ff8a2a", "on", 32);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.52;
        b.rod([cos(a) * 1.7, sin(a) * 1.7, 1.2], [cos(a) * 2.5, sin(a) * 2.5, 0.35], 0.2, "#1b1519", "gl", 10).sph(cos(a) * 2.55, sin(a) * 2.55, 0.22, 0.3, GOLD, "me", 1.15, 1.15, 0.7, 12);
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2;
        b.sph(cos(a) * 2.41, sin(a) * 2.41, 2.2, 0.13, i % 2 ? GOLD : "#d8301a", "me", 1, 1, 1, 10);
      }
    });
    const top = 3.05 * POT;
    // Under it, small ones; in it, the great one, with those that hold it up.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2 + 0.3;
      fire.push([cx + cos(a) * 1.15, cy + sin(a) * 1.15, 0.02, 1.15, 1.35 + (i % 2) * 0.4]);
    }
    fire.push([cx, cy - 0.15, top, 4.1, 12.5], [cx - 0.55, cy, top, 2.5, 7.6], [cx + 0.55, cy + 0.05, top, 2.6, 8.4], [cx - 0.1, cy + 0.35, top, 2.3, 4.6]);
    b.halo(cx, cy, 3.4, 11, "#6a2006").halo(cx, cy, 7.5, 13, "#4a1604");
    shut(cx, cy, 1.75);
  }
  G.push(flames(fire));
  // Her book, open on its stand; ink, a quill, and paper for whoever comes.
  {
    const [x, y] = GRIMOIRE;
    b.cyl(x, y, 0, 0.32, 0.46, 0.14, "#33262d", "gl", 14).cyl(x, y, 0.12, 0.09, 0.14, 0.9, "#4a2614", "m", 10);
    b.mat(new T.Matrix4().compose(new T.Vector3(x, 1.1, y), new T.Quaternion().setFromEuler(new T.Euler(0.55, 0, 0)), new T.Vector3(1, 1, 1)), () => {
      b.box(-0.58, -0.4, -0.05, 1.16, 0.8, 0.07, "#3a1a14", "wv", 0.02).box(-0.52, -0.35, 0.02, 1.04, 0.7, 0.06, "#8f1022", "pl", 0.02);
      for (const s of [-1, 1]) {
        b.box(s * 0.245 - 0.235, -0.31, 0.07, 0.47, 0.62, 0.05, "#f3e4c0", "m", 0.02);
        for (let i = 0; i < 6; i++) b.box(s * 0.245 - 0.17, -0.22 + i * 0.08, 0.121, i % 3 == 2 ? 0.2 : 0.34, 0.018, 0.004, "#6a4632", "m", 0);
      }
      b.tor(0.24, 0.2, 0.125, 0.07, 0.008, "#8f1022", PI / 2);
    });
    candle(b, x - 0.75, y - 0.1, 0, 0.9);
    candle(b, x + 0.78, y + 0.05, 0, 0.62);
    candle(b, x + 0.95, y - 0.2, 0, 0.4);
    shut(x, y, 0.5);
  }
  // What the witches left: hats, brooms, their cat, their crows.
  for (const [x, y, s] of [[6.2, 14, 1], [23.8, 14, -1]]) {
    for (const t of [-1, 1]) b.cyl(x, y + t * 1.5, 0, 0.07, 0.09, 2.1, "#4a2614", "m", 9).sph(x, y + t * 1.5, 2.14, 0.1, GOLD, "me");
    b.rod([x, y - 1.5, 1.95], [x, y + 1.5, 1.95], 0.05, "#5a3018", "m", 8);
    for (let i = 0; i < 3; i++) hat(b, x + s * 0.06, y - 1 + i, 1.98, 0.3 + i, ["#1c1626", "#2a1836", "#1a1a22"][i]);
    for (let i = 0; i < 3; i++) b.at(x + s * 0.28, y - 0.9 + i * 0.85, 0, 1, 1, () => broom(b, 0, 0, 0, 0.12 - i * 0.1));
    shut(x, y - 1, 0.5);
    shut(x, y, 0.5);
    shut(x, y + 1, 0.5);
  }
  for (const [x, y, z, a] of [[9.3, 0.3, 5.6, 0.6], [22.2, 0.4, 5.9, -0.6], [6.2, 12.4, 2.24, 1.2]]) crow(b, x, y, z, a);
  b.at(18.7, 19.3, 0, 0.5, 1, () => {
    b.sph(0, 0, 0.26, 0.24, "#131018", "m", 0.8, 0.95, 1.1, 14).sph(0, 0.1, 0.62, 0.18, "#131018", "m", 1, 0.95, 0.9, 14);
    for (const s of [-1, 1]) b.cyl(s * 0.1, 0.08, 0.74, 0.004, 0.06, 0.16, "#131018", "m", 6).sph(s * 0.07, 0.26, 0.65, 0.032, "#9aff6a", "on", 1, 0.6, 1.1, 8).cyl(s * 0.08, 0.17, 0, 0.045, 0.05, 0.22, "#131018", "m", 8);
    b.rod([0, -0.2, 0.1], [0.3, -0.3, 0.12], 0.04, "#131018", "m", 7).rod([0.3, -0.3, 0.12], [0.42, -0.2, 0.42], 0.038, "#131018", "m", 7);
  });
  // Chains that no longer hold anyone.
  for (const [x, y, z, n] of [[3.4, 3, 8.2, 8], [6.3, 1.6, 9, 11], [23.7, 1.6, 9, 9], [26.6, 3, 8.2, 11]]) chain(b, x, y, z, n, 0.12);
  // Candles all along the circle.
  for (let i = 0; i < 21; i++) {
    const a = (i / 21) * PI * 2 + 0.15;
    if (abs(a - PI / 2) < 0.35 || abs(a - PI * 1.5) < 0.3) continue;
    const r = 6.75 + (i % 3) * 0.28;
    candle(b, cx + cos(a) * r, cy + sin(a) * r, 0, 0.18 + (i % 4) * 0.16, i % 4 == 1 ? "#b3283c" : "#efe3cc");
  }
  // The night, red at the bottom, with the smoke that goes up.
  {
    const [c, g] = canvas(1024, 512),
      q = g.createLinearGradient(0, 0, 0, 512);
    for (const [t, col] of [[0, "#0a0410"], [0.3, "#1d0716"], [0.44, "#4a0f16"], [0.52, "#8a2412"], [1, "#0b0509"]]) q.addColorStop(t, col);
    g.fillStyle = q;
    g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 70; i++) glow(g, rand() * 1024, 90 + rand() * 150, 26 + rand() * 60, i % 3 ? "20,4,12" : "170,46,20", 0.2);
    for (let i = 0; i < 120; i++) glow(g, rand() * 1024, rand() * 130, 1 + rand() * 1.4, "255,220,200", 0.8);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    const m = new T.Mesh(new T.SphereGeometry(70, 40, 20), bas({ map: t, side: T.BackSide, vertexColors: false, toneMapped: false, fog: false }));
    m.position.set(w / 2, 0, h / 2);
    m.raycast = () => {};
    G.push(m);
  }
  // A blood moon, over the wall.
  {
    const [c, g] = canvas(256, 256);
    const q = g.createRadialGradient(100, 96, 10, 128, 128, 126);
    q.addColorStop(0, "#ffd0a0");
    q.addColorStop(0.6, "#e8602e");
    q.addColorStop(1, "#8a1a16");
    g.fillStyle = q;
    g.beginPath();
    g.arc(128, 128, 125, 0, 7);
    g.fill();
    for (const [x, y, r] of [[90, 90, 20], [160, 70, 13], [170, 150, 26], [100, 170, 16], [60, 130, 10]]) {
      g.fillStyle = "rgba(110,20,16,.28)";
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    const m = new T.Mesh(new T.PlaneGeometry(6.4, 6.4), bas({ map: t, transparent: true, vertexColors: false, toneMapped: false, fog: false }));
    m.position.set(cx - 9.6, 15.4, -12);
    m.raycast = () => {};
    G.push(m);
    b.halo(cx - 9.6, -11.8, 15.4, 17, "#7a2410");
  }
  G.push(b.group(), embers(190, CAULDRON, 1.9, 17, ["#ffb04a", "#ff7a1f", "#ffe08a", "#ff4a1a"]), embers(70, [cx, 8], 13, 9, ["#ff7a1f", "#ffb04a"]));
  return {
    w, h, G, bl, walls: [], acts: [], labs: [], items: [],
    LT: [[cx, cy + 2.6, 4.6, "#ff7a2a"], [cx, 3.6, 6.4, "#ff6a2a"], [cx - 10, 9, 5.4, "#ff5a1a"], [cx + 10, 9, 5.4, "#ff5a1a"]],
    mood: { sky: "#ff9a7a", low: "#7a1a10", day: 0.34, sun: "#ffb48a", shine: 0.42, lamp: 3.4, far: 20, fog: "#1a070a" },
    name: "La Fureur", exit: [-9, -9], ok: () => true, pass: () => true,
  };
}
