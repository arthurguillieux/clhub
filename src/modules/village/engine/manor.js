import * as T from "three";
import { Batch, bend, shade } from "./bricks";
import { emptyRoom } from "./worksite";

/** What the founders' wing and the museum are made of: an old manor, damask above, dark panelling below, gold wherever it catches the light. */

export const HIGH = 5.6;
/** All around it. */
export const DARK = "#120e19";
export const GOLD = "#d9a441";
export const WOOD = "#4a2c1b";
/** Along the west wall, the middle of the door of a corridor. */
export const SILL = 4.6;

/**
 * The floor, the two walls that stand and their cornice; `runner`: the red carpet all along. `north` and `west`: where a
 * door is, from … to …, so that nothing sticks out in front of it.
 */
export function manor(b, w, h, { tone = "#1f4336", north = [], west = [], runner = true } = {}) {
  const free = (gaps, from, to) => gaps.every(([a, z]) => to < a || from > z),
    panel = shade(WOOD, 1.28),
    lozenge = shade(tone, 1.32);
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.5, DARK, "m", 48);
  b.box(0, 0, -0.35, w, h, 0.35, "#6d452b", "pq", 0);
  b.box(-0.25, -0.25, -0.35, w + 0.25, 0.25, HIGH + 0.35, tone, "pl", 0.01).box(-0.25, 0, -0.35, 0.25, h, HIGH + 0.35, shade(tone, 0.9), "pl", 0.01);
  for (let r = 0; r < 6; r++) {
    for (let x = 0.6 + (r % 2) * 0.55; x < w; x += 1.1) if (free(north, x, x)) b.sph(x, 0.005, 1.75 + r * 0.62, 0.13, lozenge, "m", 0.62, 0.08, 1.25, 6);
    for (let y = 0.6 + (r % 2) * 0.55; y < h; y += 1.1) if (free(west, y, y)) b.sph(0.005, y, 1.75 + r * 0.62, 0.13, lozenge, "m", 0.08, 0.62, 1.25, 6);
  }
  b.box(0, 0, 0, w, 0.08, 1.25, WOOD, "wv").box(0, 0, 0, 0.08, h, 1.25, WOOD, "wv").box(0, 0, 1.22, w, 0.15, 0.08, panel, "wv").box(0, 0, 1.22, 0.15, h, 0.08, panel, "wv");
  for (let x = 0.25; x < w - 1; x += 1.5) if (free(north, x, x + 1.2)) b.box(x, 0.06, 0.2, 1.2, 0.05, 0.84, panel, "wv", 0.03);
  for (let y = 0.25; y < h - 1; y += 1.5) if (free(west, y, y + 1.2)) b.box(0.06, y, 0.2, 0.05, 1.2, 0.84, panel, "wv", 0.03);
  for (const [z, d] of [[HIGH - 0.3, 0.16], [HIGH - 0.12, 0.3]]) b.box(-0.25, -0.25, z, w + 0.25, 0.25 + d, 0.2, panel, "wv", 0.03).box(-0.25, 0, z, 0.25 + d, h, 0.2, panel, "wv", 0.03);
  if (runner) b.box(0.4, 2.7, 0, w - 0.8, 3, 0.03, GOLD, "pl", 0.01).box(0.4, 2.85, 0.005, w - 0.8, 2.7, 0.03, "#6d1424", "pl", 0.01).box(0.4, 3.15, 0.01, w - 0.8, 2.1, 0.03, "#8c1f33", "pl", 0.01);
}

/** A door in the wall, through which one sees where it leads. `look`: how it is drawn (worksite.js). */
export function doorway(x, y, left, look, t, more = {}, w = 1.8, high = 3) {
  const b = new Batch(),
    // In front of whatever runs along the foot of the wall.
    o = 0.13;
  b.box(-w / 2 - 0.2, 0, 0, 0.24, o + 0.16, high + 0.1, WOOD, "wv", 0.03)
    .box(w / 2 - 0.04, 0, 0, 0.24, o + 0.16, high + 0.1, WOOD, "wv", 0.03)
    .box(-w / 2 - 0.32, 0, high + 0.05, w + 0.64, o + 0.22, 0.26, GOLD, "me", 0.03)
    .box(-w / 2, 0, 0, w, o + 0.12, 0.035, shade(WOOD, 0.8), "wv", 0.01);
  const g = b.group(),
    room = emptyRoom([[-w / 2, 0.03], [w / 2, 0.03], [w / 2, high + 0.08], [-w / 2, high + 0.08]], { look, w: 6, h: 4.4, d: 5, ...more });
  room.position.z = o;
  g.add(room);
  g.userData.t = t;
  return (g.position.set(left ? 0 : x, 0, left ? y : 0), (g.rotation.y = left ? Math.PI / 2 : 0), g);
}

export const candles = (b, x) => {
  b.box(x - 0.1, 0.02, 2.25, 0.2, 0.05, 0.62, GOLD, "me", 0.04).sph(x, 0.1, 2.25, 0.09, GOLD, "me");
  for (const s of [-1, 0, 1]) {
    const z = 2.62 + (s ? 0 : 0.18),
      y = s ? 0.3 : 0.4;
    b.box(x + Math.min(0, s * 0.3) - (s ? 0 : 0.02), 0.1, 2.42, s ? 0.3 : 0.04, y - 0.06, 0.04, GOLD, "me", 0.01)
      .cyl(x + s * 0.3, y, 2.4, 0.03, 0.03, z - 2.4, GOLD, "me", 8)
      .cyl(x + s * 0.3, y, z, 0.085, 0.05, 0.06, GOLD, "me", 12)
      .cyl(x + s * 0.3, y, z + 0.05, 0.036, 0.036, 0.24, "#f7efdc", "m", 10)
      .sph(x + s * 0.3, y, z + 0.36, 0.035, "#ffd37a", "on", 0.8, 0.8, 2, 8)
      .halo(x + s * 0.3, y, z + 0.36, 0.5, "#a8601f");
  }
};
/** A name, and a motto under it, cut in brass: part of the wall, so that whoever stands in front of it hides it. `size`: how wide, how high. */
export function plaque(f, size) {
  const c = document.createElement("canvas"),
    [w, h] = [1000, Math.round((1000 * size[1]) / size[0])];
  c.width = w;
  c.height = h;
  const g = c.getContext("2d"),
    map = new T.CanvasTexture(c),
    face = () => (getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage") || "Georgia") + ", Georgia, serif";
  map.encoding = T.sRGBEncoding;
  map.anisotropy = 8;
  const cut = (text, y) => {
    g.fillStyle = "rgba(255,246,214,.8)";
    g.fillText(text, w / 2, y + 2.5);
    g.fillStyle = "#38230a";
    g.fillText(text, w / 2, y);
  };
  const draw = () => {
    const q = g.createLinearGradient(0, 0, w * 0.3, h);
    q.addColorStop(0, "#f6dfa0");
    q.addColorStop(0.5, "#dcb45a");
    q.addColorStop(1, "#c4963c");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(90,55,10,.55)";
    g.lineWidth = 5;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const lines = [];
    let tall = h * 0.27;
    if (f.motto) {
      // As large as it can be on three lines at most.
      for (tall = 86; tall > 34; tall -= 4) {
        g.font = `700 ${tall}px ${face()}`;
        lines.length = 0;
        for (const word of `« ${f.motto} »`.replace(/« /, "«\u00a0").replace(/ »/, "\u00a0»").split(" ")) {
          const last = lines.length - 1;
          if (last >= 0 && g.measureText(lines[last] + " " + word).width < w - 80) lines[last] += " " + word;
          else lines.push(word);
        }
        if (lines.length * tall * 1.08 < h - 128 && lines.every((l) => g.measureText(l).width < w - 70)) break;
      }
    }
    let name = f.motto ? 60 : Math.min(150, h * 0.62);
    for (; name > 40; name -= 4) if (((g.font = `800 ${name}px ${face()}`), g.measureText(f.n).width < w - 90)) break;
    cut(f.n, f.motto ? 60 : h / 2);
    g.font = `700 ${tall}px ${face()}`;
    const mid = (104 + h - 22) / 2;
    lines.forEach((l, i) => cut(l, mid + (i - (lines.length - 1) / 2) * tall * 1.08));
    map.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return new T.Mesh(new T.PlaneGeometry(size[0], size[1]), bend(new T.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.1, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.28 })));
}
