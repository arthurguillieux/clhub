import * as T from "three";
import { HALL, MID } from "../domain/hall";
import { WINGS } from "../domain/wings";
import { bend, blank, rand, shade } from "./bricks";
import { world } from "./state";

/**
 * What is painted by hand in the great hall: its floor, its walls, its stained glass, with their light and their shade in
 * the paint. One picture each: far lighter to draw than stones and panes by the thousand, and nothing lies on anything else.
 */
const small = matchMedia("(pointer:coarse)").matches;
const dry = new Map();
/** The same picture serves until the light or the season changes. */
function once(k, key, make) {
  const had = dry.get(k);
  if (had?.key == key) return had.it;
  had?.it.map?.dispose();
  had?.it.dispose?.();
  const it = make();
  dry.set(k, { key, it });
  return it;
}
/** Nobody has looked for a while: the pictures go too. */
export function washAway() {
  for (const { it } of dry.values()) {
    it.map?.dispose();
    it.dispose?.();
  }
  dry.clear();
}
const sheet = (w, h = w, o) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", o)];
};
const texture = (c) => {
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 8;
  return t;
};
/** The same picture, out of focus: made very small, then large again. */
const soften = (c, k) => {
  const [a, g] = sheet(Math.max(2, Math.round(c.width / k)), Math.max(2, Math.round(c.height / k)));
  g.drawImage(c, 0, 0, a.width, a.height);
  const [b, h] = sheet(Math.max(2, a.width >> 1), Math.max(2, a.height >> 1));
  h.drawImage(a, 0, 0, b.width, b.height);
  g.clearRect(0, 0, a.width, a.height);
  g.drawImage(b, 0, 0, a.width, a.height);
  return a;
};
const glow = (g, x, y, r, col, a) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r),
    [u, v, w] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
  for (const [t, k] of [[0, 1], [0.35, 0.5], [0.7, 0.14], [1, 0]]) q.addColorStop(t, `rgba(${u},${v},${w},${a * k})`);
  g.fillStyle = q;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
};

// ───────── The stained glass ─────────

/** In the medallions: what one does in the club. Each in a square from -1 to 1. */
const MOTIFS = {
  star(g) {
    g.beginPath();
    for (let i = 0; i < 16; i++) g.lineTo(Math.sin(i * 0.3927) * (i % 2 ? 0.34 : 0.86), -Math.cos(i * 0.3927) * (i % 2 ? 0.34 : 0.86));
    g.closePath();
    g.fill();
    g.stroke();
  },
  die(g) {
    g.save();
    g.rotate(0.3);
    g.beginPath();
    g.rect(-0.56, -0.56, 1.12, 1.12);
    g.fill();
    g.stroke();
    g.fillStyle = "#7a1f2c";
    for (const [x, y] of [[-0.28, -0.28], [0.28, -0.28], [0, 0], [-0.28, 0.28], [0.28, 0.28]]) {
      g.beginPath();
      g.arc(x, y, 0.115, 0, 7);
      g.fill();
    }
    g.restore();
  },
  heart(g) {
    g.beginPath();
    g.moveTo(0, 0.74);
    g.bezierCurveTo(-1.25, -0.1, -0.62, -0.98, 0, -0.32);
    g.bezierCurveTo(0.62, -0.98, 1.25, -0.1, 0, 0.74);
    g.fill();
    g.stroke();
  },
  book(g) {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, -0.38);
      g.quadraticCurveTo(s * 0.4, -0.66, s * 0.8, -0.44);
      g.lineTo(s * 0.8, 0.46);
      g.quadraticCurveTo(s * 0.4, 0.24, 0, 0.52);
      g.closePath();
      g.fill();
      g.stroke();
    }
  },
  note(g) {
    for (const x of [-0.42, 0.36]) {
      g.beginPath();
      g.ellipse(x, 0.46, 0.27, 0.2, -0.3, 0, 7);
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-0.24, 0.46);
    g.lineTo(-0.24, -0.6);
    g.lineTo(0.6, -0.78);
    g.lineTo(0.6, 0.32);
    g.lineTo(0.46, 0.32);
    g.lineTo(0.46, -0.44);
    g.lineTo(-0.1, -0.32);
    g.lineTo(-0.1, 0.46);
    g.closePath();
    g.fill();
    g.stroke();
  },
  cup(g) {
    g.beginPath();
    g.moveTo(-0.52, -0.7);
    g.lineTo(0.52, -0.7);
    g.quadraticCurveTo(0.5, 0.12, 0.1, 0.2);
    g.lineTo(0.1, 0.48);
    g.lineTo(0.42, 0.74);
    g.lineTo(-0.42, 0.74);
    g.lineTo(-0.1, 0.48);
    g.lineTo(-0.1, 0.2);
    g.quadraticCurveTo(-0.5, 0.12, -0.52, -0.7);
    g.closePath();
    g.fill();
    g.stroke();
  },
};
const LEAD = "#1d1820";
/** One of the two windows, 1 wide by `tall` high, its arch included; the outline comes from the wall. */
function glassPicture(which, tall, outline) {
  const W = 256,
    H = Math.round(W * tall),
    [c, g] = sheet(W, H),
    warm = which == 0;
  const arch = (k) => {
    g.beginPath();
    outline.forEach(([x, z]) => g.lineTo(W / 2 + x * W * k, H - z * W * (1 - (1 - k) * 0.24) - (1 - k) * W * 0.5));
    g.closePath();
  };
  world.seed = 400 + which;
  arch(1);
  g.fillStyle = LEAD;
  g.fill();
  g.save();
  arch(0.985);
  g.clip();
  // The ground: small panes in two families, warm at the heart and cool on the edges.
  const n = 9,
    s = W / n;
  for (let j = 0; j * s * 0.8 < H; j++)
    for (let i = -1; i <= n; i++) {
      const x = (i + (j % 2) / 2) * s,
        y = j * s * 0.8,
        far = Math.abs(x + s / 2 - W / 2) / (W / 2),
        pool = far > 0.62 ? ["#23479c", "#2f62b8", "#23479c", "#51408f"] : warm ? ["#e7a83a", "#efc46a", "#d9843a", "#f3d999"] : ["#3b97a6", "#63b7a8", "#2f7fa0", "#a7d6c0"];
      g.fillStyle = shade(pool[(rand() * 4) | 0], 0.86 + rand() * 0.28);
      g.beginPath();
      g.moveTo(x + s / 2, y - s * 0.32);
      g.lineTo(x + s, y + s * 0.2);
      g.lineTo(x + s, y + s * 0.66);
      g.lineTo(x + s / 2, y + s * 1.1);
      g.lineTo(x, y + s * 0.66);
      g.lineTo(x, y + s * 0.2);
      g.closePath();
      g.fill();
      g.strokeStyle = LEAD;
      g.lineWidth = 3;
      g.stroke();
    }
  // A stem that climbs from medallion to medallion, and its leaves.
  const mid = [0.17, 0.42, 0.67].map((k) => H * (1 - k)),
    R = W * 0.29;
  g.lineCap = "round";
  for (const [w, col] of [[11, LEAD], [6, "#5fae5a"]]) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(W / 2, H);
    for (let k = 0; k < 40; k++) g.lineTo(W / 2 + Math.sin(k * 0.42) * W * 0.36, H - (k / 39) * H * 0.94);
    g.stroke();
  }
  for (let k = 1; k < 26; k++) {
    const y = H - (k / 26) * H * 0.92,
      x = W / 2 + Math.sin(((H - y) / (H * 0.94)) * 39 * 0.42) * W * 0.36,
      a = k * 1.9;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = ["#4f9e63", "#7cc063", "#2f7f5a", "#b8315a"][k % 4];
    g.strokeStyle = LEAD;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(12, -13, 27, 0);
    g.quadraticCurveTo(12, 13, 0, 0);
    g.fill();
    g.stroke();
    g.restore();
  }
  const show = warm ? ["die", "book", "star"] : ["cup", "heart", "note"];
  mid.forEach((y, i) => {
    const col = warm ? ["#a3283c", "#24508f", "#3c2f7a"][i] : ["#3c2f7a", "#1f5f55", "#a3283c"][i];
    for (const [r, f] of [[R, LEAD], [R * 0.95, "#f4c65a"], [R * 0.82, LEAD], [R * 0.78, col]]) {
      g.fillStyle = f;
      g.beginPath();
      g.arc(W / 2, y, r, 0, 7);
      g.fill();
    }
    g.strokeStyle = LEAD;
    g.lineWidth = 2.5;
    for (let q = 0; q < 16; q++) {
      const a = q * 0.3927;
      g.beginPath();
      g.moveTo(W / 2 + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8);
      g.lineTo(W / 2 + Math.cos(a) * R * 0.97, y + Math.sin(a) * R * 0.97);
      g.stroke();
    }
    g.save();
    g.translate(W / 2, y);
    g.scale(R * 0.62, R * 0.62);
    g.fillStyle = "#fff0c4";
    g.lineWidth = 0.09;
    MOTIFS[show[i]](g);
    g.restore();
  });
  // Light comes through the middle; the glass is thicker at its edges.
  const q = g.createRadialGradient(W / 2, H * 0.48, W * 0.1, W / 2, H * 0.48, H * 0.62);
  q.addColorStop(0, "rgba(255,248,220,.3)");
  q.addColorStop(0.5, "rgba(255,240,210,.04)");
  q.addColorStop(1, "rgba(16,8,40,.42)");
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  g.restore();
  // Iron bars, as in the old ones.
  g.strokeStyle = LEAD;
  for (const k of [0.045, 0.295, 0.545, 0.8]) {
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, H * (1 - k));
    g.lineTo(W, H * (1 - k));
    g.stroke();
  }
  return c;
}
/** `outline`: the arch, for a window 1 wide whose foot is at 0. */
export const glass = (which, tall, outline, lit) =>
  once("glass" + which, String(lit), () => {
    const c = glassPicture(which, tall, outline),
      m = bend(new T.MeshBasicMaterial({ map: texture(c), vertexColors: true, color: lit ? "#a9b4ee" : "#fff6e2", side: T.DoubleSide }));
    m.userData.sheet = c;
    return m;
  });

// ───────── The wall ─────────

/** Stone by stone, `L` by `H`, with the shade of the vault, of the pillars and of the windows; `lit`: torches at both ends. */
export const stoneWall = (L, H, lit) =>
  once("wall", String(lit), () => {
    const S = small ? 768 : 1024,
      [c, g] = sheet(S),
      u = S / L,
      v = S / H,
      row = 0.72;
    world.seed = 77;
    g.fillStyle = "#a99575";
    g.fillRect(0, 0, S, S);
    for (let j = 0; j * row < H; j++) {
      let x = -rand() * 1.6;
      while (x < L) {
        const w = 1.05 + rand() * 0.95,
          k = 0.9 + rand() * 0.17,
          px = x * u,
          py = S - (j + 1) * row * v,
          pw = w * u - 2.4,
          ph = row * v - 2.4;
        g.fillStyle = shade(["#e9dabd", "#e3d2b2", "#ecdfc6", "#dfcba8", "#e6d3b8"][(rand() * 5) | 0], k);
        g.fillRect(px, py, pw, ph);
        g.fillStyle = "rgba(255,252,240,.4)";
        g.fillRect(px, py, pw, 2);
        g.fillRect(px, py, 1.5, ph);
        g.fillStyle = "rgba(90,66,40,.22)";
        g.fillRect(px, py + ph - 2.5, pw, 2.5);
        for (let i = 0; i < 5; i++) {
          g.fillStyle = `rgba(${rand() < 0.5 ? "110,84,52" : "255,250,236"},${rand() * 0.13})`;
          g.beginPath();
          g.ellipse(px + rand() * pw, py + rand() * ph, 2 + rand() * 16, 1 + rand() * 6, rand() * 3, 0, 7);
          g.fill();
        }
        x += w;
      }
    }
    const veil = (x0, y0, x1, y1, col, a, b = 0) => {
      const q = g.createLinearGradient(x0, y0, x1, y1);
      q.addColorStop(0, `rgba(${col},${a})`);
      q.addColorStop(0.55, `rgba(${col},${a * 0.28 + b * 0.5})`);
      q.addColorStop(1, `rgba(${col},${b})`);
      g.fillStyle = q;
      g.fillRect(0, 0, S, S);
    };
    // The vault is far above the lamps; the floor sends some light back.
    veil(0, 0, 0, S * 0.62, lit ? "30,34,92" : "96,72,70", lit ? 0.62 : 0.26);
    veil(0, S, 0, S * 0.8, "62,40,26", 0.42);
    veil(0, 0, S * 0.17, 0, "58,38,30", 0.46);
    veil(S, 0, S * 0.83, 0, "58,38,30", 0.46);
    // Under the cornice, and around each window.
    g.fillStyle = "rgba(50,32,26,.3)";
    g.fillRect(0, S - 9.35 * v, S, 0.34 * v);
    g.fillStyle = "rgba(50,32,26,.14)";
    g.fillRect(0, S - 9.02 * v, S, 0.3 * v);
    for (const s of [-1, 1]) {
      const x = (L / 2 + s * 3.55) * u;
      g.save();
      g.translate(x, S - 5.4 * v);
      g.scale(1.75 * u, 4.6 * v);
      const q = g.createRadialGradient(0, 0, 0.35, 0, 0, 1);
      q.addColorStop(0, "rgba(54,34,30,.4)");
      q.addColorStop(1, "rgba(54,34,30,0)");
      g.fillStyle = q;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    if (lit) {
      g.globalCompositeOperation = "soft-light";
      for (const x of [0.1, L - 0.1]) glow(g, x * u, S - 4.1 * v, 4.4 * u, "#ffb04a", 1);
      glow(g, S / 2, S - 2.2 * v, 3.8 * u, "#ffc26a", 0.85);
      g.globalCompositeOperation = "lighter";
      for (const x of [0.1, L - 0.1]) glow(g, x * u, S - 4.3 * v, 2.3 * u, "#8a4414", 0.7);
      g.globalCompositeOperation = "source-over";
    }
    return bend(new T.MeshStandardMaterial({ map: texture(c), vertexColors: true, roughness: 0.94, side: T.DoubleSide }));
  });

// ───────── The light one sees in the air ─────────

export const shaftMaterial = (lit) =>
  once("shaft", String(lit), () => {
    const [c, g] = sheet(128, 256),
      d = g.createImageData(128, 256);
    world.seed = 9;
    const streak = Array.from({ length: 128 }, (_, i) => 0.84 + 0.16 * Math.sin(i * 0.13) * Math.sin(i * 0.071 + 1));
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 128; x++) {
        const side = Math.sin((x / 127) * Math.PI) ** 2.2,
          t = y / 255,
          k = side * streak[x] * Math.min(1, t * 3.2) * (1 - t) ** 1.1,
          i = (y * 128 + x) * 4;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * k;
        d.data[i + 3] = 255;
      }
    g.putImageData(d, 0, 0);
    const m = bend(new T.MeshBasicMaterial({ map: texture(c), color: lit ? "#3f56b8" : "#b98a44", transparent: true, opacity: lit ? 0.5 : 0.42, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    // They add up: in any order.
    m.userData.any = true;
    return m;
  });

// ───────── The floor ─────────

const REACH = (MID + 0.35) / Math.cos(Math.PI / 8);
/** A carpet as one weaves them: a border, a frieze, a medallion, fringes. */
function carpet(g, x, y, w, d, col, seed) {
  const light = shade(col, 1.45),
    deep = shade(col, 0.62),
    gold = "#d9b25a",
    across = w > d;
  g.save();
  g.fillStyle = "rgba(30,16,10,.34)";
  g.fillRect(x - 0.05, y - 0.02, w + 0.12, d + 0.14);
  g.fillStyle = "#efe2c4";
  for (let i = 0; i < (across ? d : w) / 0.09; i++) {
    if (across) for (const s of [x - 0.13, x + w]) g.fillRect(s, y + i * 0.09, 0.13, 0.045);
    else for (const s of [y - 0.13, y + d]) g.fillRect(x + i * 0.09, s, 0.045, 0.13);
  }
  const bands = [[0, deep], [0.1, gold], [0.14, col], [0.52, gold], [0.56, shade(col, 1.16)]];
  for (const [k, c] of bands) {
    g.fillStyle = c;
    g.fillRect(x + k, y + k, w - 2 * k, d - 2 * k);
  }
  // The frieze.
  const lozenge = (u, v, r, c, q = 1) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(u, v - r * q);
    g.lineTo(u + r, v);
    g.lineTo(u, v + r * q);
    g.lineTo(u - r, v);
    g.fill();
  };
  const n = Math.round((w - 0.66) / 0.42),
    m = Math.round((d - 0.66) / 0.42);
  for (let i = 0; i <= n; i++) for (const v of [y + 0.33, y + d - 0.33]) lozenge(x + 0.33 + (i * (w - 0.66)) / n, v, 0.12, i % 2 ? light : gold);
  for (let i = 1; i < m; i++) for (const u of [x + 0.33, x + w - 0.33]) lozenge(u, y + 0.33 + (i * (d - 0.66)) / m, 0.12, i % 2 ? light : gold);
  // The field, strewn; the medallion.
  g.save();
  g.beginPath();
  g.rect(x + 0.56, y + 0.56, w - 1.12, d - 1.12);
  g.clip();
  for (let i = 0; i * 0.62 < w; i++) for (let j = 0; j * 0.62 < d; j++) lozenge(x + 0.7 + i * 0.62 + (j % 2) * 0.31, y + 0.7 + j * 0.62, 0.07, shade(col, 1.38));
  const [cx, cy, r] = [x + w / 2, y + d / 2, Math.min(w, d) / 2 - 0.72];
  for (const [k, c] of [[1, deep], [0.93, gold], [0.88, col], [0.62, light], [0.57, deep], [0.3, gold], [0.24, col]]) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 6.2832,
        q = r * k * (1 + 0.1 * Math.cos(a * (seed % 2 ? 8 : 12)));
      g.lineTo(cx + Math.cos(a) * q * (across ? 1.18 : 1), cy + Math.sin(a) * q);
    }
    g.fill();
  }
  g.restore();
  g.restore();
}
/** Everything that is on the ground, in one picture. `rugs`: [x, y, w, d, colour]; `under`: what stands there, [x, y, w, d]. */
function* paint({ lit, cloth, rugs = [], under, windows, tree }) {
  // Painted as we go, not all at the moment it is shown.
  const S = small ? 1536 : 2048,
    [c, g] = sheet(S, S, { willReadFrequently: true }),
    k = S / (2 * REACH);
  world.seed = 31;
  // From here on, in cells of the hall.
  const cells = () => g.setTransform(k, 0, 0, k, S / 2 - MID * k, S / 2 - MID * k);
  cells();
  const ring = (r, n = 8, turn = 0.5) => {
    g.beginPath();
    for (let i = 0; i < n; i++) g.lineTo(MID + Math.cos(((i + turn) / n) * 6.2832) * r, MID + Math.sin(((i + turn) / n) * 6.2832) * r);
    g.closePath();
  };
  const R = MID / Math.cos(Math.PI / 8);
  g.fillStyle = "#d8c6a4";
  g.fillRect(-2, -2, HALL + 4, HALL + 4);
  // Slabs of marble in two tones, laid askew.
  g.save();
  g.translate(MID, MID);
  g.rotate(Math.PI / 4);
  for (let i = -11; i < 11; i++) {
    if (i % 4 == 0) yield;
    for (let j = -11; j < 11; j++) {
      const s = 1.75,
        x = i * s,
        y = j * s;
      g.fillStyle = shade((i + j) & 1 ? "#cdb68f" : "#efe5d0", 0.95 + rand() * 0.09);
      g.fillRect(x, y, s, s);
      g.save();
      g.beginPath();
      g.rect(x, y, s, s);
      g.clip();
      for (let q = 0; q < 3; q++) {
        let [a, b] = [x + rand() * s, y + rand() * s];
        g.strokeStyle = (i + j) & 1 ? `rgba(110,80,44,${0.1 + rand() * 0.16})` : `rgba(150,124,86,${0.08 + rand() * 0.15})`;
        g.lineWidth = 0.012 + rand() * 0.03;
        g.beginPath();
        g.moveTo(a, b);
        for (let z = 0; z < 5; z++) g.lineTo((a += (rand() - 0.35) * 0.6), (b += (rand() - 0.5) * 0.7));
        g.stroke();
      }
      g.restore();
      g.strokeStyle = "rgba(96,70,40,.4)";
      g.lineWidth = 0.022;
      g.strokeRect(x, y, s, s);
    }
  }
  g.restore();
  const brass = (w) => {
    g.strokeStyle = "#7c5a22";
    g.lineWidth = w * 1.5;
    g.stroke();
    g.strokeStyle = "#e0b75e";
    g.lineWidth = w;
    g.stroke();
  };
  // Along the walls, a dark band and its gold.
  g.beginPath();
  for (const q of [1.05, 0.9]) {
    const o = Array.from({ length: 8 }, (_, i) => [MID + Math.cos((i + 0.5) * 0.7854) * R * q, MID + Math.sin((i + 0.5) * 0.7854) * R * q]);
    (q > 1 ? o : o.reverse()).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }
  g.fillStyle = "#5c3b3a";
  g.fill();
  for (const q of [0.985, 0.9]) {
    ring(R * q);
    brass(0.07);
  }
  // To each wing, a path in its colour.
  const way = { nw: -0.75, ne: -0.25, w: 1, e: 0 };
  for (const w of WINGS) {
    if (w.seat == null) continue;
    g.save();
    g.translate(MID, MID);
    g.rotate(way[w.side] * Math.PI);
    for (const [q, col] of [[0.78, "#e0b75e"], [0.72, shade(w.field, 0.86)], [0.5, "#e0b75e"], [0.46, "#efe5d0"], [0.2, shade(w.field, 1.1)]]) {
      g.fillStyle = col;
      g.fillRect(4, -q, MID - 4.1, 2 * q);
    }
    for (let i = 0; i < 9; i++) {
      g.fillStyle = "#e0b75e";
      g.beginPath();
      const x = 4.6 + i * 0.98;
      g.moveTo(x - 0.17, 0);
      g.lineTo(x, -0.17);
      g.lineTo(x + 0.17, 0);
      g.lineTo(x, 0.17);
      g.fill();
    }
    g.restore();
  }
  // The great star of the middle.
  for (const [r, col] of [[5.5, "#5c3b3a"], [5.1, "#efe5d0"]]) {
    ring(r, 64, 0);
    g.fillStyle = col;
    g.fill();
    brass(0.07);
  }
  for (const [n, long, short, a, b] of [[16, 5, 3.1, "#c9a25c", "#8a5f2c"], [8, 4.95, 2.4, "#a53a45", "#6d1f30"], [8, 4.2, 2, "#2f5f8f", "#1f3f68"]])
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 6.2832 + (n == 8 && long < 4.5 ? 0.3927 : 0);
      for (const s of [-1, 1]) {
        g.fillStyle = s < 0 ? a : b;
        g.beginPath();
        g.moveTo(MID, MID);
        g.lineTo(MID + Math.cos(t) * long, MID + Math.sin(t) * long);
        g.lineTo(MID + Math.cos(t + (s * 3.1416) / n) * short, MID + Math.sin(t + (s * 3.1416) / n) * short);
        g.fill();
      }
    }
  // The carpet from one door to the other, then those of the corners.
  for (const [y, d] of [[0.6, 8.9], [16.5, 9]]) {
    g.fillStyle = "rgba(30,16,10,.34)";
    g.fillRect(MID - 1.32, y, 2.64, d);
    for (const [q, col] of [[1.25, "#e0b75e"], [1.17, cloth], [0.92, "#e0b75e"], [0.87, shade(cloth, 1.3)]]) {
      g.fillStyle = col;
      g.fillRect(MID - q, y, 2 * q, d);
    }
    for (let i = 0; i * 0.5 < d; i++)
      for (const x of [-1.045, 1.045]) {
        g.fillStyle = "#e0b75e";
        g.beginPath();
        g.arc(MID + x, y + 0.25 + i * 0.5, 0.055, 0, 7);
        g.fill();
      }
  }
  yield;
  for (const [i, [x, y, w, d, col]] of rugs.entries()) {
    carpet(g, x, y, w, d, col, i);
    yield;
  }
  if (tree) {
    for (const [r, col] of [[3.5, "#e0b75e"], [3.38, shade(tree, 0.7)], [3.05, "#e0b75e"], [2.98, tree]]) {
      ring(r, 72, 0);
      g.fillStyle = col;
      g.fill();
    }
    for (let i = 0; i < 28; i++) {
      g.fillStyle = "#f4dc9a";
      g.beginPath();
      g.arc(MID + Math.cos((i / 28) * 6.2832) * 3.215, MID + Math.sin((i / 28) * 6.2832) * 3.215, 0.085, 0, 7);
      g.fill();
    }
  }
  // The shade under what stands there.
  const [a, h] = sheet(S / 4),
    q4 = k / 4;
  h.setTransform(q4, 0, 0, q4, S / 8 - MID * q4, S / 8 - MID * q4);
  h.fillStyle = "rgba(34,16,20,.46)";
  for (const [x, y, w, d] of under) h.fillRect(x - 0.12, y - 0.12, w + 0.24, d + 0.24);
  h.beginPath();
  h.arc(MID, MID, 1.7, 0, 7);
  h.fill();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(soften(a, 7), 0, 0, S, S);
  cells();
  yield;
  // Darker towards the walls, warm where there is fire.
  const edge = g.createRadialGradient(MID, MID, 5, MID, MID, 14.2);
  edge.addColorStop(0, "rgba(38,20,34,0)");
  edge.addColorStop(0.7, "rgba(38,20,34,.1)");
  edge.addColorStop(1, `rgba(38,20,34,${lit ? 0.66 : 0.4})`);
  g.fillStyle = edge;
  g.fillRect(-2, -2, HALL + 4, HALL + 4);
  // In the evening the marble rests: only the lamps wake it up.
  if (lit) {
    g.globalCompositeOperation = "multiply";
    g.fillStyle = "#a29ab8";
    g.fillRect(-2, -2, HALL + 4, HALL + 4);
    g.globalCompositeOperation = "source-over";
  }
  // What the windows throw on it: their own colours.
  for (const { x, y, a: turn, s, sheet: pane } of windows) {
    if (s < 0) yield;
    const long = 5.4,
      wide = 2.1,
      [p, o] = sheet(96, 224);
    o.drawImage(pane, 12, 14, 72, 196);
    g.save();
    g.translate(x, y);
    g.rotate(-turn);
    g.transform(1, 0, -s * 0.22, 1, 0, 0);
    const seen = soften(p, 2.4),
      put = [s * 3.55 - (wide * 96) / 144 + s * 0.35, 1.7, (wide * 96) / 72, (long * 224) / 196];
    for (const [how, much] of lit ? [["multiply", 0.4], ["lighter", 0.42]] : [["multiply", 0.66], ["lighter", 0.3]]) {
      g.globalCompositeOperation = how;
      g.globalAlpha = much;
      g.drawImage(seen, ...put);
    }
    g.restore();
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = "lighter";
  if (lit) {
    for (let i = 0; i < 8; i++) glow(g, MID + Math.cos((i + 0.5) * 0.7854) * (R - 1.3), MID + Math.sin((i + 0.5) * 0.7854) * (R - 1.3), 3, "#8a4a18", 0.6);
    glow(g, MID, 1.4, 4, "#a8743a", 0.7);
    glow(g, 9, 2.4, 2.8, "#a04a14", 0.6);
  } else glow(g, MID, 1.6, 3.6, "#80602c", 0.5);
  g.globalCompositeOperation = "source-over";
  return bend(new T.MeshStandardMaterial({ map: texture(c), vertexColors: true, roughness: 0.42, metalness: 0.04, side: T.DoubleSide }));
}
let painting = null;
/** A little more of the floor; the floor itself once it is dry. */
export function paintFloor(o) {
  const key = JSON.stringify([o.lit, o.cloth, o.rugs, o.under, o.tree]);
  if (dry.get("floor")?.key != key) {
    if (painting?.key != key) painting = { key, steps: paint(o), seed: 0 };
    // Others draw their luck meanwhile.
    const theirs = world.seed;
    world.seed = painting.seed;
    const { done, value } = painting.steps.next();
    painting.seed = world.seed;
    world.seed = theirs;
    if (!done) return null;
    painting = null;
    once("floor", key, () => value);
  }
  const material = dry.get("floor").it,
    m = new T.Mesh(blank(new T.CircleGeometry(REACH, 8, Math.PI / 8)), material);
  m.rotation.x = -Math.PI / 2;
  m.position.set(MID, 0, MID);
  m.receiveShadow = true;
  // The picture is a square around the octagon, whose corners it touches.
  return m;
}
