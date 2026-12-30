import * as T from "three";
import { CAPUCHIN, FURS, PLAIN_LOOK, SEKHMET, SKINS } from "../domain/look";
import { Batch, DG, shade } from "./bricks";
import { awayFromLamps } from "./lamplight";
import { villager } from "./people";

/**
 * The portraits of the founders' wing: their villager as it is today, dressed as an ancestor and painted in oils. Four
 * costumes, by the place on the wall; the face, the hair, the glasses stay theirs.
 */

const GOLD = "#e3b04b";
const LACE = "#fbf6ea";
const ring = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * Math.PI * 2, i);
};

/** A broad velvet bust over the body: from the shoulders down past the frame. */
const bust = (b, c, w = 1) => {
  b.cyl(0, 0, 0.02, 0.27 * w, 0.5 * w, 0.74, c, "pl", 30).sph(0, 0, 0.7, 0.32 * w, c, "pl", 1.12, 0.92, 0.5, 22);
  for (const s of [-1, 1])
    b.sph(s * 0.36 * w, 0, 0.6, 0.2, c, "pl", 1, 1, 0.95, 20).cyl(s * 0.385 * w, 0.02, -0.02, 0.185, 0.215, 0.62, c, "pl", 20);
};
const buttons = (b, zs, y = (z) => 0.5 - z * 0.27) => zs.forEach((z) => b.sph(0, y(z), z, 0.026, GOLD, "me"));
/** A chain on the chest, and what hangs from it. */
const chain = (b, c, r = 0.3) => {
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (i / 14);
    b.sph(Math.cos(a) * r, 0.3 + Math.sin(a) * 0.12, 0.7 - Math.sin(a) * 0.3, 0.027, GOLD, "me", 1, 1, 1, 8);
  }
  b.sph(0, 0.44, 0.33, 0.075, GOLD, "me", 1, 0.45, 1).sph(0, 0.475, 0.33, 0.042, c, "gl", 1, 0.5, 1);
};
const star = (b, x, y, z, c) => {
  for (let i = 0; i < 8; i++) b.sph(x + Math.sin(i * 0.785) * 0.05, y, z + Math.cos(i * 0.785) * 0.05, 0.026, GOLD, "me", 0.8, 0.5, 0.8, 7);
  b.sph(x, y + 0.012, z, 0.032, c, "gl", 1, 0.6, 1);
};

const COSTUMES = [
  // Black velvet, a great ruff, the family's chain.
  (b) => {
    bust(b, "#1f1a26");
    // Pleat after pleat, up and down all the way round.
    b.cyl(0, 0, 0.75, 0.41, 0.41, 0.09, shade(LACE, 0.55), "m", 30);
    for (const [z, r] of [
      [0.755, 0.39],
      [0.845, 0.36],
    ])
      ring(54, (a, i) => b.at(0, 0, z + (i % 2 ? 0.016 : -0.016), a, 1, () => b.sph(0, r, 0, 0.1, i % 2 ? LACE : shade(LACE, 0.88), "m", 0.31, 1, 0.52, 8)));
    buttons(b, [0.12, 0.2, 0.55]);
    chain(b, "#c22b3f");
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(s * 0.36 - 0.012 + (i - 1.5) * 0.07, 0.15, 0.5, 0.02, 0.05, 0.24, GOLD, "me", 0.006);
  },
  // A crimson mantle and its ermine.
  (b) => {
    bust(b, "#6f1424", 1.04);
    ring(22, (a) => b.sph(Math.cos(a) * 0.37, Math.sin(a) * 0.32, 0.7 - Math.max(0, Math.sin(a)) * 0.06, 0.125, "#f8f3e8", "m", 1.1, 1, 0.85, 12));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.sph(s * (0.09 + i * 0.012), 0.4 + i * 0.022, 0.56 - i * 0.15, 0.1, "#f8f3e8", "m", 0.9, 0.7, 1.15, 12);
    ring(15, (a, i) => b.sph(Math.cos(a) * 0.45, Math.sin(a) * 0.41, 0.7 - Math.max(0, Math.sin(a)) * 0.08 + (i % 2 ? 0.05 : -0.03), 0.02, "#1d1a22", "m", 0.8, 0.8, 1.7, 7));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.sph(s * (0.09 + i * 0.012), 0.475 + i * 0.022, 0.5 - i * 0.15, 0.017, "#1d1a22", "m", 0.8, 0.8, 1.8, 7);
    b.sph(0, 0.47, 0.61, 0.07, GOLD, "me", 1, 0.5, 1).sph(0, 0.505, 0.61, 0.042, "#2f7fe0", "gl", 1, 0.5, 1);
  },
  // A green coat, all lace in front, the sash and the gold of the shoulders.
  (b) => {
    bust(b, "#153f33");
    for (let i = 0; i < 7; i++) for (const x of [-1, 0, 1]) b.sph(x * (0.045 + i * 0.008), 0.37 + i * 0.018 + (x ? 0 : 0.02), 0.74 - i * 0.07, 0.062 + i * 0.003, i % 2 ? LACE : shade(LACE, 0.9), "m", 1.15, 0.6, 0.72, 9);
    b.sph(0, 0.42, 0.745, 0.036, "#c22b3f", "gl");
    for (const s of [-1, 1]) {
      b.sph(s * 0.39, 0, 0.75, 0.15, GOLD, "me", 1.15, 1, 0.42, 16);
      for (let i = 0; i < 15; i++) {
        const a = -0.6 + (i / 14) * 4.3;
        b.cyl(s * (0.39 + Math.sin(a) * 0.165), Math.cos(a) * 0.145, 0.585, 0.017, 0.013, 0.15, shade(GOLD, i % 2 ? 1 : 0.8), "me", 6);
      }
      b.box(s * 0.16 - 0.03, 0.37, 0.04, 0.06, 0.05, 0.6, GOLD, "me", 0.015);
    }
    star(b, -0.29, 0.42, 0.42, "#2f7fe0");
    star(b, -0.27, 0.45, 0.25, "#c22b3f");
  },
  // Midnight velvet, a collar that stands, a brooch and a monocle.
  (b, o) => {
    bust(b, "#2a1a42");
    for (let i = 0; i < 17; i++) {
      const a = Math.PI + (i / 16) * Math.PI,
        x = Math.cos(a),
        y = Math.sin(a),
        t = 0.34 + Math.abs(x) * 0.1;
      b.box(x * 0.47 - 0.065, y * 0.36 - 0.03, 0.62, 0.13, 0.05, t, "#2a1a42", "pl", 0.02).box(x * 0.44 - 0.06, y * 0.33 - 0.025, 0.63, 0.12, 0.05, t - 0.03, "#b3283c", "pl", 0.02);
    }
    for (const s of [-1, 1]) b.sph(s * 0.07, 0.4, 0.73, 0.085, LACE, "m", 1.25, 0.55, 0.75).sph(s * 0.045, 0.42, 0.58, 0.075, shade(LACE, 0.92), "m", 0.9, 0.5, 1.7);
    b.sph(0, 0.46, 0.72, 0.045, GOLD, "me", 1.1, 0.6, 1.1).sph(0, 0.485, 0.72, 0.028, "#c22b3f", "gl", 1.1, 0.6, 1.1);
    for (const s of [-1, 1]) for (const z of [0.12, 0.28, 0.44]) b.sph(s * 0.14, 0.45 - z * 0.24 + 0.03, z, 0.026, GOLD, "me");
    if (!o.gl) {
      b.tor(0.158, 0.47, 1.235, 0.108, 0.014, GOLD, 0, "me");
      for (let i = 0; i < 12; i++) b.sph(0.255 + Math.sin(i * 0.28) * 0.06, 0.44 - i * 0.004, 1.17 - i * 0.05, 0.011, GOLD, "me", 1, 1, 1, 6);
    }
  },
];
/** Bonnets, caps and headphones stay in the hall; a hat, a crown, antlers have their place in a portrait. */
const HATS_KEPT = [4, 5, 6, 8];

export function ancestor(look, n) {
  if (look.es == SEKHMET) return villager({ ...look, sm: 3 });
  if (look.es == CAPUCHIN) return villager(look);
  const o = { ...PLAIN_LOOK, ...look, ta: 1, si: 1, ac: 0, to: 0, mo: 0, bt: 0, ex: look.asleep ? 4 : 2 };
  if (!HATS_KEPT.includes(o.ht)) o.ht = n % 4 == 1 && (o.es || o.hs != 7) ? 8 : 0;
  const g = villager(o),
    { L, A } = g.userData;
  for (const m of [...L, ...A]) m.visible = false;
  const b = new Batch();
  COSTUMES[n % COSTUMES.length](b, o);
  // A hand on the heart, its lace cuff.
  const skin = o.es ? FURS[o.fu] : SKINS[o.sk],
    s = n % 2 ? -1 : 1;
  ring(9, (a) => b.sph(s * 0.235 + Math.cos(a) * 0.075, 0.5, 0.17 + Math.sin(a) * 0.075, 0.04, LACE, "m", 1, 0.9, 1, 7));
  b.sph(s * 0.17, 0.545, 0.19, 0.082, skin, "m", 1.15, 0.8, 0.9);
  g.add(b.group());
  return g;
}

const W = 480,
  H = 640;
let studio = null;
function sitting(look, n) {
  if (!studio) {
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(W, H, false);
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    // The light of an old master: one window, high on the left, and very little else.
    const scene = new T.Scene(),
      key = new T.DirectionalLight("#ffdca6", 2.15),
      rim = new T.DirectionalLight("#ff9a5c", 0.7);
    key.position.set(-4, 4.5, 4);
    rim.position.set(5, 2, -3);
    scene.add(new T.HemisphereLight("#b9a58c", "#2a1a12", 0.34), key, rim);
    studio = { r, scene };
  }
  const { r, scene } = studio,
    g = ancestor(look, n),
    lens = new T.PerspectiveCamera(16, W / H, 0.1, 50),
    turn = n % 2 ? -0.42 : 0.42;
  g.rotation.y = -turn;
  g.traverse((m) => m.isPoints && (m.visible = false));
  scene.add(g);
  // Long ears and tall crowns are painted whole: the painter steps back.
  const top = Math.max(2, new T.Box3().setFromObject(g.userData.head).max.y + 0.12),
    low = look.es == SEKHMET ? 0.98 : look.es == CAPUCHIN ? 0.5 : 0.14;
  lens.position.set(0, (top + low) / 2 + 0.05, (top - low) / 2 / Math.tan((8 * Math.PI) / 180) + 0.3);
  lens.lookAt(0, (top + low) / 2, 0);
  awayFromLamps(() => r.render(scene, lens));
  // Where their eyes are on the canvas, for them to follow whoever walks by (wing.js).
  g.updateMatrixWorld(true);
  studio.eyes = [-1, 1].map((s) => {
    const [ex, ey, ez] = g.userData.eye,
      p = g.userData.head.localToWorld(new T.Vector3(s * ex, ey, ez)).project(lens);
    return [(p.x + 1) / 2, (p.y + 1) / 2];
  });
  scene.remove(g);
  g.traverse((m) => m.geometry && m.geometry != DG && m.geometry.dispose());
  return r.domElement;
}

const DRAPES = ["#6b1a24", "#1d3a34", "#5a1f3c", "#7a4a1c"];
/** What is behind them: umber, a glow around the head, a heavy curtain. */
function backdrop(c, n, her) {
  const g = c.createRadialGradient(W * 0.5, H * 0.38, 40, W * 0.5, H * 0.42, H * 0.72);
  g.addColorStop(0, her ? "#c9702c" : "#8a6a42");
  g.addColorStop(0.45, her ? "#6b1f1c" : "#4d3823");
  g.addColorStop(1, her ? "#16090c" : "#1a110b");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // A heavy curtain, held back by its cord.
  const side = n % 2 ? 1 : -1,
    x = (v) => (side < 0 ? v : W - v),
    d = her ? "#7d0f20" : DRAPES[n % 4];
  c.save();
  c.beginPath();
  c.moveTo(x(230), -5);
  c.bezierCurveTo(x(215), H * 0.2, x(150), H * 0.36, x(62), H * 0.5);
  c.bezierCurveTo(x(95), H * 0.66, x(100), H * 0.85, x(92), H + 5);
  c.lineTo(x(-5), H + 5);
  c.lineTo(x(-5), -5);
  c.clip();
  for (let y = 0; y < H; y += 2) {
    // The folds gather at the cord, and fall free under it.
    const t = y / H,
      wide = t < 0.5 ? 235 - 175 * (t / 0.5) ** 1.5 : 62 + 40 * Math.min(1, (t - 0.5) * 3),
      f = c.createLinearGradient(x(0), 0, x(wide), 0);
    for (let k = 0; k <= 10; k++) f.addColorStop(k / 10, shade(d, k % 2 ? 1.2 - k * 0.03 : 0.38));
    c.fillStyle = f;
    c.fillRect(0, y, W, 2);
  }
  c.restore();
  c.strokeStyle = "#c8963a";
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(x(-5), H * 0.47);
  c.quadraticCurveTo(x(30), H * 0.525, x(68), H * 0.5);
  c.stroke();
}
/** Brush strokes: each point takes the colour of its calmest neighbourhood (Kuwahara). */
function brush(c, r = 4) {
  const src = c.getImageData(0, 0, W, H),
    s = src.data,
    out = c.createImageData(W, H),
    o = out.data,
    w1 = W + 1,
    S = [0, 1, 2, 3].map(() => new Float64Array(w1 * (H + 1)));
  // Sums of everything above and to the left: a square costs four readings, whatever its size.
  for (let y = 0; y < H; y++)
    for (let x = 0, a = 0, b = 0, d = 0, q = 0; x < W; x++) {
      const i = (y * W + x) * 4,
        l = 0.3 * s[i] + 0.59 * s[i + 1] + 0.11 * s[i + 2],
        k = (y + 1) * w1 + x + 1;
      S[0][k] = S[0][k - w1] + (a += s[i]);
      S[1][k] = S[1][k - w1] + (b += s[i + 1]);
      S[2][k] = S[2][k - w1] + (d += s[i + 2]);
      S[3][k] = S[3][k - w1] + (q += l * l);
    }
  const cut = (T_, x0, y0, x1, y1) => T_[y1 * w1 + x1] - T_[y0 * w1 + x1] - T_[y1 * w1 + x0] + T_[y0 * w1 + x0];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let best = Infinity,
        i = (y * W + x) * 4;
      for (let k = 0; k < 4; k++) {
        const x0 = Math.max(0, k & 1 ? x : x - r),
          y0 = Math.max(0, k & 2 ? y : y - r),
          x1 = Math.min(W, (k & 1 ? x + r : x) + 1),
          y1 = Math.min(H, (k & 2 ? y + r : y) + 1),
          n = (x1 - x0) * (y1 - y0),
          R = cut(S[0], x0, y0, x1, y1) / n,
          G = cut(S[1], x0, y0, x1, y1) / n,
          B = cut(S[2], x0, y0, x1, y1) / n,
          l = 0.3 * R + 0.59 * G + 0.11 * B,
          v = cut(S[3], x0, y0, x1, y1) / n - l * l;
        if (v < best) {
          best = v;
          o[i] = R;
          o[i + 1] = G;
          o[i + 2] = B;
        }
      }
      o[i + 3] = 255;
    }
  c.putImageData(out, 0, 0);
}
/** The years: varnish, darkened edges, the weave of the canvas and its fine cracks. */
function age(c, n) {
  let seed = 41 + n * 97;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.globalCompositeOperation = "saturation";
  c.fillStyle = "rgba(128,128,128,.24)";
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "multiply";
  c.fillStyle = "rgba(255,216,150,.62)";
  c.fillRect(0, 0, W, H);
  // The hairs of the brush, here and there.
  c.globalCompositeOperation = "soft-light";
  for (let i = 0; i < 1500; i++) {
    const [x, y, a, l] = [rnd() * W, rnd() * H, -0.6 + rnd() * 1.2, 8 + rnd() * 22];
    c.strokeStyle = rnd() < 0.5 ? "rgba(255,236,200,.17)" : "rgba(20,8,0,.2)";
    c.lineWidth = 1 + rnd() * 3;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + l * 0.5, y + a * l * 0.7, x + l, y + a * l);
    c.stroke();
  }
  c.globalCompositeOperation = "multiply";
  const v = c.createRadialGradient(W / 2, H * 0.42, H * 0.3, W / 2, H * 0.46, H * 0.74);
  v.addColorStop(0, "rgba(255,255,255,1)");
  v.addColorStop(1, "rgba(58,34,18,1)");
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "source-over";
  c.lineWidth = 1;
  for (let i = 0; i < W; i += 3) {
    c.fillStyle = `rgba(255,240,210,${0.02 + rnd() * 0.02})`;
    c.fillRect(i, 0, 1, H);
  }
  for (let i = 0; i < H; i += 3) {
    c.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.03})`;
    c.fillRect(0, i, W, 1);
  }
  c.strokeStyle = "rgba(25,14,8,.2)";
  c.lineWidth = 0.7;
  for (let i = 0; i < 90; i++) {
    let [x, y, a] = [rnd() * W, rnd() * H, rnd() * 6.28];
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 7; k++) {
      a += (rnd() - 0.5) * 1.5;
      c.lineTo((x += Math.cos(a) * 9), (y += Math.sin(a) * 9));
    }
    c.stroke();
  }
}

/** Their portrait, painted: a canvas of 480 by 640. */
export function paint(look, n) {
  const e = document.createElement("canvas");
  e.width = W;
  e.height = H;
  const c = e.getContext("2d", { willReadFrequently: true });
  backdrop(c, n, look.es == SEKHMET);
  c.drawImage(sitting(look, n), 0, 0);
  brush(c);
  age(c, n);
  e.eyes = studio.eyes;
  return e;
}
export function closeSitting() {
  studio?.r.dispose();
  studio?.r.forceContextLoss();
  studio = null;
}
