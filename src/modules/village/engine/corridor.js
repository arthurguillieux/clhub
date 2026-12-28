import * as T from "three";
import { Batch, bas, rand, shade } from "./bricks";
import { world } from "./state";
import { canvas, glow, painted } from "./temple";

/** The corridor of the women: ten pictures, in the order of time, then the two of the next 8th of March under their veil, and at the end the frame of all the others. */
export const LONG = { w: 11, h: 49 };
/** Round the frame at the end, a small oval for each portrait: [x, z]. Beyond six, they stand two by two. */
export const ovals = (n) => [5.8, 3.9, 2.0].flatMap((z) => (n > 6 ? [-3.02, 3.02, -4.58, 4.58] : [-3.95, 3.95]).map((x) => [x, z])).slice(0, n);
const GOLD = "#d9a43a",
  { sin, cos, PI } = Math,
  HIGH = 7;
/** Where the picture `i` hangs: the wall (-1 left, 1 right), and how far along. Entering from the south. */
export const spotOf = (i) => ({ side: i % 2 ? 1 : -1, y: LONG.h - 5.2 - Math.floor(i / 2) * 7 });

const font = (name) => (getComputedStyle(document.documentElement).getPropertyValue(name) || "Georgia") + ", Georgia, serif";
const fine = (url) => {
  const t = new T.Texture();
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 8;
  const i = new Image();
  i.onload = () => ((t.image = i), (t.needsUpdate = true));
  i.src = url;
  return t;
};
/** All of them side by side, small: what one sees of the corridor through its door. */
let strip = null;
export function album(art) {
  const of = art.map((a) => a.src).join();
  if (strip?.of == of) return strip;
  const [c, g] = canvas(art.length * 160, 120),
    map = new T.CanvasTexture(c);
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  art.forEach((a, i) => {
    for (let x = 0; x < 160; x += 2) {
      g.fillStyle = shade("#7a2f96", 0.75 + 0.35 * sin(x * 0.2));
      g.fillRect(i * 160 + x, 0, 2, 120);
    }
    if (!a.src) return;
    const img = new Image();
    img.onload = () => {
      g.drawImage(img, i * 160, 0, 160, 120);
      map.needsUpdate = true;
    };
    img.src = a.src;
  });
  return (strip = { map, n: art.length, of });
}
function wall(L, seed) {
  const k = 64,
    [c, g] = canvas(L * k, HIGH * k);
  world.seed = seed;
  g.setTransform(k, 0, 0, k, 0, HIGH * k);
  const q = g.createLinearGradient(0, -HIGH, 0, 0);
  q.addColorStop(0, "#1d1030");
  q.addColorStop(0.5, "#4a2352");
  q.addColorStop(1, "#35183c");
  g.fillStyle = q;
  g.fillRect(0, -HIGH, L, HIGH);
  // A paper of moons and branches, hardly seen.
  g.strokeStyle = "rgba(232,190,120,.16)";
  g.fillStyle = "rgba(232,190,120,.16)";
  g.lineWidth = 0.022;
  for (let x = 0.45; x < L; x += 0.9)
    for (let j = 0; j < 6; j++) {
      const [u, y] = [x + (j % 2) * 0.45, -1.9 - j * 0.85];
      if (j % 2) {
        g.beginPath();
        g.arc(u, y, 0.14, 0.6, 5.2);
        g.arc(u + 0.06, y, 0.11, 5, 0.8, true);
        g.fill();
      } else {
        g.beginPath();
        g.moveTo(u, y + 0.24);
        g.quadraticCurveTo(u + 0.06, y, u, y - 0.24);
        g.stroke();
        for (let i = -2; i < 3; i++) for (const s of [-1, 1]) {
          g.beginPath();
          g.ellipse(u + s * 0.08, y + i * 0.09, 0.065, 0.024, s * -0.6, 0, 7);
          g.fill();
        }
      }
    }
  // Panels of dark wood below.
  g.fillStyle = "#24121c";
  g.fillRect(0, -1.35, L, 1.35);
  for (let x = 0.1; x < L; x += 1.4) {
    g.strokeStyle = "#0f070c";
    g.lineWidth = 0.05;
    g.strokeRect(x + 0.1, -1.18, 1.2, 0.95);
    g.strokeStyle = "rgba(217,164,58,.55)";
    g.lineWidth = 0.02;
    g.strokeRect(x + 0.17, -1.11, 1.06, 0.81);
  }
  g.globalCompositeOperation = "lighter";
  return [c, g];
}
function carpet() {
  const { w, h } = LONG,
    k = 56,
    [c, g] = canvas(w * k, h * k);
  world.seed = 4;
  g.scale(k, k);
  for (let x = 0; x < w; x += 0.5)
    for (let y = 0; y < h; y += 0.25) {
      const n = (Math.round(x * 2) + Math.round(y * 4)) % 2;
      g.save();
      g.translate(x + 0.25, y + 0.125);
      g.rotate(n ? 0.72 : -0.72);
      g.fillStyle = shade("#3a2019", 0.88 + rand() * 0.2);
      g.fillRect(-0.42, -0.12, 0.84, 0.23);
      g.restore();
    }
  const a = w / 2 - 1.7;
  for (const [m, col] of [[0, "#c8963a"], [0.09, "#2a0f3a"], [0.3, "#c8963a"], [0.34, "#5a1f6a"]]) {
    g.fillStyle = col;
    g.fillRect(a + m, 1.6, 3.4 - m * 2, h);
  }
  g.fillStyle = g.strokeStyle = "rgba(232,190,110,.75)";
  g.lineWidth = 0.035;
  for (let y = 3; y < h; y += 1.75) {
    g.beginPath();
    g.arc(w / 2, y, 0.42, 0.7, 5.6);
    g.arc(w / 2 + 0.17, y, 0.34, 5.2, 1.1, true);
    g.fill();
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const u = (i / 5) * PI * 2 - PI / 2;
      g[i ? "lineTo" : (g.beginPath(), "moveTo")](w / 2 + s * 0.95 + cos(u * 1) * 0.12, y + 0.85 + sin(u) * 0.12);
      if (i == 4) g.fill();
    }
  }
  g.globalCompositeOperation = "lighter";
  for (let y = 3; y < h; y += 4) glow(g, w / 2, y, 5, "255,170,90", 0.13);
  g.globalCompositeOperation = "source-over";
  return painted(c, { roughness: 0.6 });
}
/** Carved and gilded; `b` is turned towards the room, its centre at (0, z). */
export function frame(b, w, h, z) {
  for (const [r, d, t, c] of [[0, 0.1, 0.34, GOLD], [0.1, 0.17, 0.13, "#f0cd7a"], [-0.02, 0.2, 0.06, "#8a5f1e"], [0.3, 0.14, 0.06, "#f0cd7a"]]) {
    const [u, v] = [w / 2 + r, h / 2 + r];
    b.box(-u - t, 0, z - v - t, 2 * (u + t), d, t, c, "me", 0.03).box(-u - t, 0, z + v, 2 * (u + t), d, t, c, "me", 0.03).box(-u - t, 0, z - v, t, d, 2 * v, c, "me", 0.03).box(u, 0, z - v, t, d, 2 * v, c, "me", 0.03);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (let i = 0; i < 5; i++) {
    const a = i * 0.39;
    b.sph(s * (w / 2 + 0.02 + cos(a) * 0.3), 0.2, z + t * (h / 2 + 0.02 + sin(a) * 0.3), 0.115, i % 2 ? GOLD : "#f0cd7a", "me", 1, 0.6, 1, 9);
  }
  for (let i = -3; i <= 3; i++) b.sph(i * 0.15, 0.2, z + h / 2 + 0.36 - Math.abs(i) * 0.05, 0.13, i % 2 ? GOLD : "#f0cd7a", "me", 0.8, 0.6, 1.3, 9);
}
/** A veil of velvet over a picture not yet shown, held by two golden knots; `w` wide, from `z1` down to `z0`. */
const veil = (b, w, z0, z1, c) => {
  const n = 72,
    at = (i, t) => {
      const u = i / n - 0.5,
        fold = sin(i * 0.62) * 0.08 + sin(i * 0.27 + 1) * 0.05,
        // Gathered at the two knots, it sags between them.
        sag = cos(u * PI) * 0.34 * (1 - t);
      return [u * w * (1 + t * 0.03), 0.3 + fold * (0.35 + t), z1 - sag - (z1 - z0 - sag + sin(i * 0.36) * 0.05) * t];
    };
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) {
    const m = shade(c, 0.6 + 0.62 * (0.5 + 0.5 * sin(i * 0.62 + 0.9)) ** 1.4 + 0.08 * sin(i * 0.27));
    b.poly([at(i, k / 6), at(i + 1, k / 6), at(i + 1, (k + 1) / 6), at(i, (k + 1) / 6)], k == 5 ? GOLD : m, k == 5 ? "me" : "pl");
  }
  for (const s of [-1, 1]) b.sph(s * w * 0.5, 0.36, z1, 0.15, GOLD, "me", 1, 0.8, 1, 12).cyl(s * w * 0.5, 0.36, z1 - 0.75, 0.09, 0.05, 0.6, GOLD, "me", 10);
};
/** `women`: the portraits of the last frame, { big, small }; `first`: the one shown large. */
export function corridorScene(art, women = [], first = 0) {
  const { w, h } = LONG,
    b = new Batch(),
    G = [],
    walls = [],
    bl = new Set();
  b.cyl(w / 2, h / 2, -0.9, 95, 95, 0.5, "#0b0612", "m", 40);
  const floor = new T.Mesh(new T.PlaneGeometry(w, h), carpet());
  floor.rotation.x = -PI / 2;
  floor.position.set(w / 2, 0, h / 2);
  floor.receiveShadow = true;
  G.push(floor);
  for (const side of [-1, 1]) {
    const g = new T.Group(),
      q = new Batch(),
      [c, t] = wall(h, 6 + side),
      at = (y) => (side < 0 ? h / 2 - y : y - h / 2);
    art.forEach((a, i) => {
      const s = spotOf(i);
      if (s.side != side) return;
      const u = at(s.y);
      glow(t, u + h / 2, -3.3, 3.6, "255,176,96", 0.5);
      if (a.src) {
        const m = new T.Mesh(new T.PlaneGeometry(4.2, 3.15), bas({ map: fine(a.src), vertexColors: false }));
        m.position.set(u, 3.35, 0.09);
        m.userData.t = "tableau:" + a.id;
        g.add(m);
      }
      q.at(u, 0, 0, 0, 1, () => {
        if (!a.src) veil(q, 4.7, 1.5, 5.25, "#7a2f96");
        frame(q, 4.2, 3.15, 3.35);
        q.cyl(0, 0.62, 5.62, 0.07, 0.07, 0.001, GOLD, "me");
        q.rod([0, 0.1, 5.75], [0, 0.6, 5.72], 0.03, GOLD, "me", 7).rod([-0.75, 0.62, 5.7], [0.75, 0.62, 5.7], 0.075, GOLD, "me", 10).rod([-0.7, 0.62, 5.63], [0.7, 0.62, 5.63], 0.05, "#fff0c0", "on", 8);
        q.halo(0, 0.6, 5.5, 4, "#7a5020");
      });
      const [n, p] = canvas(512, 128);
      const o = p.createLinearGradient(0, 0, 0, 128);
      o.addColorStop(0, "#f0d48a");
      o.addColorStop(1, "#b98a34");
      p.fillStyle = o;
      p.fillRect(0, 0, 512, 128);
      p.strokeStyle = "#6a4614";
      p.lineWidth = 5;
      p.strokeRect(8, 8, 496, 112);
      p.fillStyle = "#33200a";
      p.textAlign = "center";
      p.font = "800 42px " + font("--font-bricolage");
      p.fillText(a.name, 256, 60, 470);
      p.font = "600 31px " + font("--font-bricolage");
      p.fillText(a.when, 256, 101, 470);
      const l = new T.Mesh(new T.PlaneGeometry(1.7, 0.425), painted(n, { roughness: 0.35, metalness: 0.2 }));
      l.position.set(u, 1.12, 0.1);
      g.add(l);
    });
    // Between two pictures, a lamp and roses.
    for (let i = 0; i < 7; i++) {
      const u = at(h - 1.7 - i * 7);
      q.at(u, 0, 0, 0, 1, () => {
        q.box(-0.07, 0, 2.7, 0.14, 0.1, 0.7, GOLD, "me", 0.03);
        for (const s of [-1, 1]) q.rod([0, 0.1, 2.95], [s * 0.26, 0.3, 3.05], 0.028, GOLD, "me", 7).cyl(s * 0.26, 0.3, 3.05, 0.075, 0.04, 0.07, GOLD, "me", 10).cyl(s * 0.26, 0.3, 3.12, 0.035, 0.035, 0.24, "#f6ecd4", "m", 8).sph(s * 0.26, 0.3, 3.42, 0.035, "#ffd37a", "on", 0.8, 0.8, 1.9, 7).halo(s * 0.26, 0.3, 3.42, 2, "#8a4a14");
        q.cyl(0, 0.5, 0, 0.2, 0.15, 0.5, "#5a1f6a", "gl", 16).tor(0, 0.5, 0.5, 0.2, 0.025, GOLD, PI / 2, "me");
        for (let k = 0; k < 11; k++) {
          const a = k * 2.4,
            r = 0.1 + (k % 4) * 0.055;
          q.rod([cos(a) * r * 0.4, 0.5 + sin(a) * r * 0.4, 0.45], [cos(a) * r, 0.5 + sin(a) * r, 0.72 + (k % 3) * 0.1], 0.012, "#3f6a3a", "m", 5).sph(cos(a) * r, 0.5 + sin(a) * r, 0.78 + (k % 3) * 0.1, 0.085, ["#e8404d", "#f3dcd0", "#8f57c9"][k % 3], "m", 1, 1, 0.85, 9);
        }
      });
      glow(t, u + h / 2, -3.3, 1.8, "255,150,70", 0.45);
    }
    q.box(-h / 2, -0.4, HIGH, h, 0.8, 0.3, GOLD, "me", 0.05).box(-h / 2, -0.4, HIGH + 0.28, h, 0.95, 0.24, "#24121c", "m", 0.04).box(-h / 2, -0.4, -0.3, h, 0.34, HIGH + 0.3, "#1d1030", "m", 0).box(-h / 2, 0, 1.33, h, 0.09, 0.09, GOLD, "me", 0.02);
    const p = new T.Mesh(new T.PlaneGeometry(h, HIGH), painted(c));
    p.position.y = HIGH / 2;
    p.receiveShadow = true;
    g.add(p, q.group());
    g.position.set(side < 0 ? 0 : w, 0, h / 2);
    g.rotation.y = side < 0 ? PI / 2 : -PI / 2;
    G.push(g);
    walls.push({ x: side < 0 ? 0 : w, y: h / 2, n: [-side, 0], parts: [g] });
  }
  // At the end: the women of our lives, one large, all in their oval; as long as there is none, a veil.
  {
    const g = new T.Group(),
      q = new Batch(),
      [c, t] = wall(w, 9);
    glow(t, w / 2, -3.7, 4.2, "255,200,150", 0.6);
    const p = new T.Mesh(new T.PlaneGeometry(w, HIGH), painted(c));
    p.position.y = HIGH / 2;
    const m = new T.Mesh(new T.PlaneGeometry(3.2, 4.267), women.length ? bas({ map: fine(women[first].big), vertexColors: false }) : bas({ color: "#1a0f22", vertexColors: false }));
    if (!women.length) veil(q, 3.7, 1.65, 6.1, "#7a2f96");
    m.position.set(0, 3.75, 0.1);
    m.userData.t = "tableau:dernier";
    const maps = [];
    maps[first] = m.material.map;
    G.last = { at: first, show: (i) => women[i] && ((G.last.at = i), (m.material.map = maps[i] ??= fine(women[i].big)), (m.material.needsUpdate = true)), drop: () => maps.forEach((t) => t?.dispose()) };
    frame(q, 3.2, 4.267, 3.75);
    ovals(women.length).forEach(([x, z], i) => {
      const o = new T.Mesh(new T.CircleGeometry(0.5, 40), bas({ map: fine(women[i].small), vertexColors: false })),
        uv = o.geometry.attributes.uv;
      // The face: the upper middle of the picture.
      for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.5 + (uv.getX(k) - 0.5) * 0.74, 0.6 + (uv.getY(k) - 0.5) * 0.7);
      o.scale.set(1.0, 1.24, 1);
      o.position.set(x, z, 0.12);
      o.userData.t = "medaillon:" + i;
      g.add(o);
      for (let k = 0; k < 34; k++) {
        const t = (k / 34) * PI * 2;
        q.sph(x + cos(t) * 0.56, 0.13, z + sin(t) * 0.69, 0.085, k % 2 ? GOLD : "#f0cd7a", "me", 1, 0.7, 1, 9);
      }
      for (let k = -2; k <= 2; k++) q.sph(x + k * 0.12, 0.18, z + 0.8 - Math.abs(k) * 0.05, 0.085, k % 2 ? GOLD : "#f0cd7a", "me", 0.8, 0.6, 1.3, 9);
      q.halo(x, 0.5, z, 2.6, "#4a3018");
    });
    q.box(-w / 2 - 0.4, -0.4, -0.3, w + 0.8, 0.34, HIGH + 0.3, "#1d1030", "m", 0).box(-w / 2, -0.4, HIGH, w, 0.8, 0.3, GOLD, "me", 0.05).halo(0, 0.6, 3.8, 7, "#6a4a2a");
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) q.cyl(s * (2.5 + (i % 3) * 0.36), 0.6 + (i % 2) * 0.4, 0, 0.06, 0.07, 0.25 + ((i * 3) % 5) * 0.16, "#f3e6d0", "m", 9).sph(s * (2.5 + (i % 3) * 0.36), 0.6 + (i % 2) * 0.4, 0.34 + ((i * 3) % 5) * 0.16, 0.036, "#ffd37a", "on", 0.8, 0.8, 1.9, 7).halo(s * (2.5 + (i % 3) * 0.36), 0.6 + (i % 2) * 0.4, 0.34 + ((i * 3) % 5) * 0.16, 1.3, "#7a4a1a");
    g.add(p, m, q.group());
    g.position.set(w / 2, 0, 0);
    G.push(g);
  }
  G.push(b.group());
  return {
    w, h, G, bl, walls, last: G.last, acts: [], labs: [], items: [],
    LT: [[w / 2, 4, 5, "#ffd0a0"], [w / 2, 17, 5, "#ffb880"], [w / 2, 30, 5, "#ffb880"], [w / 2, 43, 5, "#ffb880"]],
    mood: { sky: "#ffe0d0", low: "#5a2a5a", day: 0.6, sun: "#ffd8b0", shine: 0.45, lamp: 1.5, far: 15, fog: "#0b0612" },
    name: "Le couloir", exit: [-9, -9], ok: () => true, pass: () => true,
  };
}
