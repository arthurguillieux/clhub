import { Batch, shade } from "./bricks";
import { MID } from "../domain/hall";
import { air, nightOf } from "./sun";

/**
 * The way out of each place: a door one recognises from inside, whatever the side one looks from, and what one steps on
 * beyond it. Its walls being cut away on that side, it stands there by itself.
 */

/** A lantern on its post, lit when it is dark. */
const lantern = (b, x, y, z, lit, metal = "#3a3340") => {
  b.cyl(x, y, z, 0.05, 0.05, 0.04, metal, "me", 8).box(x - 0.11, y - 0.11, z + 0.04, 0.22, 0.22, 0.3, lit ? "#ffd27a" : "#fff3cf", "on", 0.02).box(x - 0.14, y - 0.14, z + 0.34, 0.28, 0.28, 0.05, metal, "me", 0.02).cyl(x, y, z + 0.39, 0.02, 0.1, 0.12, metal, "me", 8);
  if (lit) b.halo(x, y, z + 0.2, 1.9, "#a8641c");
};
/** Paving stones from the threshold out, one step down, that lose themselves in the ground. */
function path(b, w, m, far) {
  const stone = m.lit ? shade(m.rd, 0.62) : m.rd;
  b.box(-w / 2 - 0.25, 0, -0.42, w + 0.5, 0.62, 0.36, shade(stone, 1.12), "m", 0.04);
  for (let i = 0; i < far; i++)
    for (const s of [-1, 0, 1]) {
      const q = (w / 3) * 0.94,
        d = 0.72 + i * 0.62;
      b.box((s * w) / 3 - q / 2 + ((i * 7 + s * 3) % 5) * 0.02, d, -0.36, q, 0.56, 0.12, shade(stone, 0.9 + ((i * 5 + s + 7) % 4) * 0.06), "m", 0.05);
    }
  if (m.snow) for (const s of [-1, 1]) for (let i = 0; i < far; i++) b.sph(s * (w / 2 + 0.2 + (i % 2) * 0.1), 0.95 + i * 0.6, -0.32, 0.3, m.lit ? shade(m.lot, 0.6) : "#f3f7ff", "m", 1.1, 1.3, 0.5, 8);
}
/** Two posts and what they carry. */
const posts = (b, w, high, c, k, foot) => {
  for (const s of [-1, 1]) b.box((s * w) / 2 - 0.13 + s * 0.13, -0.1, 0, 0.26, 0.26, high, c, k, 0.03).box((s * w) / 2 - 0.2 + s * 0.13, -0.17, 0, 0.4, 0.4, 0.2, foot, "m", 0.03);
};
export const obelisks = (b, stone, foot, carpet, light) => {
  const w = 3.1,
    gold = "#e2aa38";
  for (const s of [-1, 1]) {
    const x = (s * w) / 2;
    b.box(x - 0.36, -0.36, 0, 0.72, 0.72, 0.22, foot, "gl", 0.03).box(x - 0.29, -0.29, 0.22, 0.58, 0.58, 0.07, gold, "me", 0.01);
    // Each course a little narrower than the one below.
    for (let i = 0; i < 6; i++) {
      const r = 0.23 - i * 0.017;
      b.box(x - r, -r, 0.29 + i * 0.36, 2 * r, 2 * r, 0.36, stone, "gl", 0.01);
    }
    for (const z of [0.98, 2.42]) b.box(x - 0.21, -0.21, z, 0.42, 0.42, 0.05, gold, "me", 0.01);
    b.cyl(x, 0, 2.47, 0.02, 0.2, 0.34, gold, "me", 4);
  }
  b.box(-w / 2 - 0.36, 0.3, -0.3, w + 0.72, 1.7, 0.27, foot, "gl", 0).box(-0.95, 0.02, -0.03, 1.9, 1.98, 0.034, carpet, "pl", 0);
  for (const s of [-1, 1]) b.box(s * 0.86 - 0.04, 0.02, 0.004, 0.08, 1.98, 0.006, gold, "pl", 0);
  b.pool(-1.7, -0.9, 0.05, 3.4, 3, light);
};
const LOOKS = {
  /** Out of the Agora: low enough for one to see everything over it. */
  agora(b, m) {
    const w = 3.6;
    for (const s of [-1, 1]) {
      const x = (s * w) / 2 + s * 0.3;
      b.box(x - 0.34, -0.45, 0, 0.68, 0.68, 0.24, "#cbbb9d", "m", 0.04).box(x - 0.24, -0.35, 0.24, 0.48, 0.48, 0.95, "#f1e6d0", "m", 0.04).box(x - 0.32, -0.43, 1.19, 0.64, 0.64, 0.12, "#e6c56c", "me", 0.03);
      lantern(b, x, -0.11, 1.31, m.lit, "#b98f45");
    }
    path(b, w, m, 7);
  },
  home(b, m) {
    const w = 1.9,
      high = 2.35,
      c = "#fbf7ee";
    for (const s of [-1, 1]) b.box((s * w) / 2 - 0.06, -0.1, 0, 0.12, 0.16, high, c, "m", 0.02);
    b.box(-w / 2 - 0.12, -0.12, high, w + 0.24, 0.2, 0.13, c, "m", 0.02);
    // Its leaf, opened towards the garden.
    b.at(-w / 2 + 0.06, 0.05, 0, 0.86, 1, () => {
      b.box(0, -0.035, 0.04, w - 0.16, 0.07, high - 0.08, "#b5483a", "wv", 0.02);
      for (const [z, h] of [[0.2, 0.75], [1.1, 1]]) b.box(0.2, -0.05, z, w - 0.56, 0.1, h, "#98392d", "pl", 0.02);
      b.sph(w - 0.34, 0.08, 1.04, 0.055, "#e8b84a", "me").sph(w - 0.34, -0.08, 1.04, 0.055, "#e8b84a", "me");
    });
    path(b, w, m, 4);
  },
  /** From one room of the museum back to the one before. */
  gallery(b) {
    const w = 2.5,
      high = 3;
    posts(b, w, high, "#5a3521", "wv", "#3b2316");
    b.box(-w / 2 - 0.42, -0.16, high, w + 0.84, 0.36, 0.26, "#d9a441", "me", 0.03);
    // The carpet of the next room comes up to here.
    b.box(-w / 2 - 0.26, 0.02, -0.35, w + 0.52, 2.5, 0.33, "#6b4630", "pq", 0).box(-0.95, 0.02, -0.02, 1.9, 2.5, 0.025, "#a8203a", "pl", 0);
    for (const s of [-1, 1]) b.box(s * 0.86 - 0.04, 0.02, 0.006, 0.08, 2.5, 0.006, "#d9a441", "pl", 0);
    b.pool(-1.7, -1, 0.04, 3.4, 3.4, "#ffcf8a");
  },
  /** Out of the tea room: painted wood, and its two bay trees. */
  the(b, m) {
    const w = 2;
    posts(b, w, 1.5, "#5f8a72", "wv", "#fbf3e2");
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.13);
      b.cyl(x, 0.03, 1.5, 0.2, 0.15, 0.24, "#c9807a", "pl", 14).sph(x, 0.03, 1.95, 0.26, m.snow ? "#e4eef0" : "#6a9a5c", "m", 1, 1, 1, 10);
    }
    path(b, w, m, 5);
  },
  /** Out of L'Atelier: two beams, and a wheel of tape on one, a lantern on the other. */
  atelier(b, m) {
    const w = 2,
      x = w / 2 + 0.13;
    posts(b, w, 1.55, "#b98a58", "wv", "#3f6f8a");
    b.tor(-x, 0.18, 1.2, 0.13, 0.035, "#f2b632", 0, "gl");
    for (const s of [-1, 1]) b.box(s * x - 0.15, -0.12, 1.55, 0.3, 0.3, 0.07, "#3f6f8a", "m", 0.02);
    lantern(b, x, 0.03, 1.62, m.lit, "#4a4f5c");
    path(b, w, m, 5);
  },
  /** Out of the laboratory: two posts of the station, and a flask on each. */
  labo(b, m) {
    const w = 2;
    posts(b, w, 1.5, "#2f7d74", "wv", "#f7fbf7");
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.13),
        c = s < 0 ? "#7fe0a0" : "#ff9ec6";
      b.cyl(x, 0.03, 1.5, 0.06, 0.2, 0.26, c, m.lit ? "on" : "gl", 14).cyl(x, 0.03, 1.76, 0.055, 0.055, 0.14, "#eaf7f8", "gl", 10);
      if (m.lit) b.halo(x, 0.03, 1.65, 1.5, shade(c, 0.35));
    }
    path(b, w, m, 5);
  },
  /** Out of the bar: two dark posts, a line of light on each. */
  bar(b, m) {
    const w = 2;
    posts(b, w, 1.7, "#1c2438", "wv", "#33271f");
    [["#ff5fa8", -1], ["#58e0ff", 1]].forEach(([c, s]) => {
      const x = s * (w / 2 + 0.13);
      b.rod([x, 0.19, 0.3], [x, 0.19, 1.6], 0.024, c, "on", 6).halo(x, 0.22, 1, 1.4, shade(c, 0.4)).sph(x, 0.03, 1.8, 0.12, "#d3a13f", "me");
    });
    path(b, w, m, 5);
  },
  /** Her rooms: two obelisks tipped with gold, and nothing over one's head. */
  temple: (b) => obelisks(b, "#2a1a24", "#1d141b", "#8f1022", "#ff8a3a"),
  spring: (b) => obelisks(b, "#fbf4ea", "#ead9c8", "#e79aa6", "#ffe0b0"),
};
/** The door of this kind, whose threshold is at (x, y): one goes out towards the south, or the east. */
export function wayOut(kind, x, y, b = new Batch(), side = "s") {
  b.at(x, y, 0, side == "e" ? TOWARDS_EAST : 0, 1, () => LOOKS[kind](b, air()));
  return b;
}
const TOWARDS_EAST = 3;
export const AGORA_SILL = [MID, MID * 2];
/** What one sees from inside through a door that gives on the village: its sky, its ground, its road. */
export const outside = () => {
  const m = air();
  return { sky: m.top, far: m.hor, ground: m.lit ? nightOf(m) : m.g, road: m.rd, snow: m.snow ? 1 : 0 };
};
