import * as T from "three";
import { CAPUCHIN, NATURAL_FUR, PLAIN_LOOK, SEKHMET } from "../domain/look";
import { clothsOf, WINGS, wingName } from "../domain/wings";
import { Batch, bend, blank, clamp, shade } from "./bricks";
import { ogive, WALLS } from "./greathall";
import { portrait } from "./portraits";
import { mayPass } from "./shells";
import { world } from "./state";
import { capuchinBanner } from "./crest";
import { sekhmetBanner } from "./glyphs";
import { blaze, brazier, statue } from "./temple";
import { glimpse } from "./wing";
import { emptyRoom, worksite } from "./worksite";

const BEAR = 1;
/** The Agora's wings as they are today: each with the founder it goes to and their totem. */
export const wings = () =>
  WINGS.map((w) => {
    const f = w.seat == null ? null : world.founders.find((q) => q.seat == w.seat),
      totem = f?.totem ?? null;
    // Hers is finished, and so is the library of the Bear: one goes in.
    return { ...w, ...clothsOf(w, totem), open: w.seat == null, hers: totem == SEKHMET, may: w.seat != null && mayPass(w.seat), books: totem == BEAR, totem, name: wingName(w, totem) };
  });

const inks = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** The head of an animal, engraved: its own lights and shades in two inks, those of the banner. */
function engrave(img, field, metal) {
  const e = document.createElement("canvas");
  e.width = e.height = 176;
  const h = e.getContext("2d");
  h.drawImage(img, 0, 0, 176, 176);
  const d = h.getImageData(0, 0, 176, 176),
    p = d.data,
    [a, b] = [inks(field), inks(metal)],
    lum = (i) => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11,
    all = [];
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 128) all.push(lum(i));
  all.sort((x, y) => x - y);
  const lo = all[(all.length * 0.04) | 0],
    range = Math.max(40, all[(all.length * 0.72) | 0] - lo),
    // Black on gold: the lights are then the banner's own.
    dark = inks(metal).reduce((x, y) => x + y) < inks(field).reduce((x, y) => x + y);
  for (let i = 0; i < p.length; i += 4) {
    const v = clamp((lum(i) - lo) / range, 0, 1),
      k = dark ? (v > 0.78 ? 1 : 0.1) : v < 0.3 ? 0.08 : v < 0.62 ? 0.72 : 1;
    for (let q = 0; q < 3; q++) p[i + q] = a[q] + (b[q] - a[q]) * k;
  }
  h.putImageData(d, 0, 0);
  return e;
}
/** The bear is drawn by hand; the others from their villager. */
function bear(g, o) {
  g.fillStyle = o.metal;
  const disc = (x, y, r, q = r) => {
    g.beginPath();
    g.ellipse(x, y, r, q, 0, 0, 7);
    g.fill();
  };
  for (const s of [-1, 1]) disc(64 + s * 24, 90, 12);
  disc(64, 115, 33, 29);
  g.fillStyle = o.field;
  for (const s of [-1, 1]) disc(64 + s * 12, 110, 4);
  disc(64, 125, 8, 5.5);
}
/** What is in the ring of the banner. `dry` once it is there. */
function arms(g, o, dry) {
  if (o.totem == 1) return bear(g, o);
  if (!o.totem) {
    g.fillStyle = o.metal;
    g.font = "800 78px " + (getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage") || "Georgia") + ", Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    return g.fillText("?", 64, 116);
  }
  const img = new Image();
  img.onload = () => {
    g.save();
    g.beginPath();
    g.arc(64, 112, 47, 0, 7);
    g.clip();
    g.drawImage(engrave(img, o.field, o.metal), 19, 67, 90, 90);
    g.restore();
    dry();
  };
  img.src = portrait({ ...PLAIN_LOOK, es: o.totem, fu: NATURAL_FUR[o.totem] }, { head: true, size: 256, a: 0, p: 0.02, zoom: 1.12 });
}
const CLOTH = blank(new T.PlaneGeometry(1, 1));
const SEWN = { [SEKHMET]: sekhmetBanner, [CAPUCHIN]: capuchinBanner };
function banner(o) {
  if (SEWN[o.totem]) {
    const t = new T.CanvasTexture(SEWN[o.totem](3));
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    const m = new T.Mesh(CLOTH, bend(new T.MeshStandardMaterial({ map: t, vertexColors: true, transparent: true, roughness: 0.94, side: T.DoubleSide })));
    m.scale.set(1.62, 3.1, 1);
    m.position.set(0, 5.78, 0.42);
    m.userData.cloth = true;
    m.raycast = () => {};
    return m;
  }
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const g = c.getContext("2d"),
    cut = (m) => {
      g.beginPath();
      g.moveTo(m, m * 0.5);
      g.lineTo(128 - m, m * 0.5);
      g.lineTo(128 - m, 252 - m * 1.3);
      g.lineTo(64, 212 - m);
      g.lineTo(m, 252 - m * 1.3);
      g.closePath();
    };
  g.fillStyle = o.field;
  cut(0);
  g.fill();
  const q = g.createLinearGradient(0, 0, 128, 0);
  for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, i % 2 ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.12)");
  g.fillStyle = q;
  cut(0);
  g.fill();
  g.strokeStyle = o.metal;
  g.lineWidth = 5;
  cut(8);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.arc(64, 112, 50, 0, 7);
  g.stroke();
  g.fillStyle = o.metal;
  for (const x of [40, 64, 88]) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283 - 1.571,
        r = i % 2 ? 3 : 7.5;
      g.lineTo(x + Math.cos(a) * r, 184 - (x == 64 ? -6 : 0) + Math.sin(a) * r);
    }
    g.fill();
  }
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  arms(g, o, () => (t.needsUpdate = true));
  const m = new T.Mesh(CLOTH, bend(new T.MeshStandardMaterial({ map: t, vertexColors: true, transparent: true, roughness: 0.94, side: T.DoubleSide })));
  m.scale.set(1.45, 2.75, 1);
  m.position.set(0, 5.95, 0.42);
  m.userData.cloth = true;
  m.raycast = () => {};
  return m;
}

/** The statue before her door, made once. */
let guard = null;
export const guardian = () => (guard ??= statue(0, true));
/** A door as high as those of a castle; while its wing is being built, one sees the empty room through it. */
export function portal(o) {
  const b = new Batch(),
    W = 2.1,
    out = ogive(W, 2.05, 3.55),
    at = (q, y) => [q[0], y, q[1]],
    stone = "#f1e6d0",
    // Black on its banner, but not on its door.
    metal = o.metal == "#2a2118" ? "#d8a23a" : o.metal;
  const fill = (o2, y, c, k) => {
    b.poly(o2.map((q) => at(q, y)), c, k).poly([...o2].reverse().map((q) => at(q, y)), c, k);
  };
  fill(ogive(W * 1.34, 2.05, 4.02), 0.03, "#d9caa9", "pl");
  // Three mouldings, one inside the other.
  for (const [k, r, y, c] of [
    [1.3, 0.13, 0.12, stone],
    [1.15, 0.1, 0.17, metal],
    [1.04, 0.1, 0.1, stone],
  ]) {
    const line = ogive(W * k, 2.05, 3.55 + (k - 1) * 1.55, 14);
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i], line[i + 1]],
        far = [p[0], y, p[1]];
      if (i == 0 || i == line.length - 2) b.cyl(p[0], y, 0, r, r, 2.05, c, c == stone ? "m" : "me", 10);
      else b.rod(far, [q[0], y, q[1]], r, c, c == stone ? "m" : "me", 8);
    }
  }
  for (const s of [-1, 1]) b.box(s * W * 0.6 - 0.24, 0, 0, 0.48, 0.42, 0.34, "#cbbb9d", "m", 0.04);
  b.box(-W * 0.72, 0.05, 0, W * 1.44, 0.75, 0.06, "#d9caa9", "m", 0.03);
  if (o.open) {
    // Its two leaves, pushed back.
    for (const s of [-1, 1]) {
      const x = s * W * 0.5;
      for (const [y0, y1] of [[0.12, 0.95]]) {
        const leafy = [[x, y0, 0.06], [x + s * 0.12, y1, 0.06], [x + s * 0.12, y1, 2.35], [x, y0, 3]];
        b.poly(leafy, shade(o.field, 0.7), "wv").poly([...leafy].reverse(), o.field, "wv");
      }
    }
    b.pool(-1.5, 0.3, 0.07, 3, 3.6, "#ffcf7a");
  } else if (o.totem == SEKHMET) {
    // Black and gold, its two leaves pushed back towards whoever comes.
    for (const s of [-1, 1])
      b.at((s * W) / 2, 0.1, 0, -s * 0.9, 1, () => {
        const half = ogive(W, 2.05, 3.55, 14).filter((q) => q[0] <= 0.001).map(([x, y]) => [-s * (x + W / 2), y]),
          leaf = half.some(([x]) => Math.abs(x) < 0.01) ? [...half, [-s * (W / 2), 0.02]] : half;
        for (const [y, c] of [[0, "#1d141b"], [0.07, "#2a1a24"]]) b.poly(leaf.map(([x, h]) => [x, y, h]), c, "gl").poly([...leaf].reverse().map(([x, h]) => [x, y, h]), c, "gl");
        for (const [z, h] of [[0.28, 0.74], [1.12, 0.86]])
          for (const y of [-0.03, 0.08]) {
            const X = s > 0 ? -0.93 : 0.13;
            b.box(X, y, z, 0.8, 0.03, h, "#8f1022", "pl", 0.01);
            for (const [u, v, w, c] of [[0, 0, 0.8, 0.04], [0, h - 0.04, 0.8, 0.04], [0, 0, 0.04, h], [0.76, 0, 0.04, h]]) b.box(X + u, y - 0.01, z + v, w, 0.05, c, "#e2aa38", "me", 0.01);
          }
        b.tor(-s * 0.94, 0.13, 1.07, 0.08, 0.022, "#e2aa38", 0, "me");
      });
    b.pool(-1.6, 0.1, 0.075, 3.2, 2.6, "#ff7a2a");
    for (const s of [-1, 1]) brazier(b, s * 1.62, 1.75);
  } else if (o.books) {
    // Midnight blue and gold, its two leaves pushed back; the light of the lamps falls through.
    for (const s of [-1, 1]) {
      const x = s * W * 0.5,
        lean = (u, z) => [x + s * 0.12 * u, 0.12 + 0.83 * u, z],
        leaf = (q, c) => b.poly(q, c, "wv").poly([...q].reverse(), c, "wv");
      leaf([lean(0, 0.06), lean(1, 0.06), lean(1, 2.35), lean(0, 3)], "#16295c");
      for (const [z0, z1] of [[0.3, 1.05], [1.25, 2.1]]) {
        const inner = (u, z) => [lean(u, z)[0] - s * 0.012, lean(u, z)[1], z];
        leaf([inner(0.16, z0), inner(0.84, z0), inner(0.84, z1), inner(0.16, z1)], "#24489a");
        for (const [p, q] of [[[0.16, z0], [0.84, z0]], [[0.84, z0], [0.84, z1]], [[0.84, z1], [0.16, z1]], [[0.16, z1], [0.16, z0]]]) b.rod(inner(...p), inner(...q), 0.016, "#d8a23a", "me", 5);
      }
      b.sph(x - s * 0.02 + s * 0.11, 0.85, 1.15, 0.055, "#e6b84a", "me");
    }
    b.pool(-1.5, 0.3, 0.07, 3, 3.2, "#ffc56a");
  } else worksite(b, W, 3.55, o.field);
  if (!o.open) b.cyl(0, 0.42, 7.3, 0.035, 0.035, 0.01, "#000").box(-0.9, 0.4, 7.28, 1.8, 0.07, 0.07, "#d9b25a", "me", 0.02).sph(-0.92, 0.43, 7.31, 0.08, "#d9b25a", "me").sph(0.92, 0.43, 7.31, 0.08, "#d9b25a", "me");
  const g = b.group();
  {
    // The museum opens on the founders' corridor, or straight on its first room.
    const room = emptyRoom(out, o.open ? { look: "GALLERY", tone: "#1b4a36", w: 3.1, h: 5, d: 18, along: 1, pics: glimpse() } : o.hers ? { temple: true, w: 6, h: 5.2, d: 9 } : o.books ? { look: "BOOKS", w: 5.4, h: 6.4, d: 16 } : { tone: o.field, n: o.seat });
    // In front of the rail that runs along the walls.
    room.position.z = o.open ? 0.155 : 0.19;
    g.add(room);
  }
  // Over the museum's door there is the rose window.
  if (!o.open) g.add(banner(o));
  if (o.totem == SEKHMET)
    for (const s of [-1, 1]) {
      const q = guardian().clone(),
        f = blaze(0.55);
      q.scale.setScalar(1.12);
      q.position.set(s * 1.72, 0, 0.6);
      f.position.set(s * 1.62, 1.18, 1.75);
      g.add(q, f);
    }
  // Drawn with its wall (weld.js), which casts no shadow.
  g.traverse((m) => (m.castShadow = false));
  const spot = WALLS[o.side];
  g.position.set(spot.x, 0, spot.y);
  g.rotation.y = spot.a;
  // The museum's is the largest: one sees it over the tree.
  g.scale.setScalar(o.open ? 1.62 : 1.3);
  g.userData.t = o.open ? "musee" : o.hers ? "porte:-2" : "aile:" + o.id;
  return g;
}
