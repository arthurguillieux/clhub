import { shade } from "./bricks";

/**
 * The plants of the house. Each is made of a few leaves, one shape per kind; a thirsty one lets them hang a little and
 * loses some of its green, no more: watering it is a pleasure, nothing here ever dies.
 */

const { sin, cos, PI } = Math;
const EARTH = "#5a4030";
const WOOD = "#a8703f";

/** Thirsty: 1; else 0. Set for the time of a drawing. */
let limp = 0;
const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const green = (c) => (limp ? mix(c, "#b3a45e", 0.34) : c);

const OVAL = (t) => sin(PI * Math.min(1, t * 0.94 + 0.06)) ** 0.75;
const BLADE = (t) => (t < 0.5 ? 0.75 + t * 0.5 : 1 - (t - 0.5) ** 2 * 3.9);
const HEART = (t) => (t < 0.22 ? 0.72 + t * 1.27 : cos(((t - 0.22) / 0.78) * (PI / 2)) ** 0.8);
/** A fiddle: a small waist, a wide head. */
const LYRE = (t) => (t < 0.35 ? 0.62 - sin((t / 0.35) * PI) * 0.12 + t * 0.2 : 0.7 + sin(((t - 0.35) / 0.65) * PI) * 0.34 - ((t - 0.35) / 0.65) ** 5 * 0.7);

/**
 * A leaf from `at`, going that way (`a`), rising (`up`) then bending down (`bend`), `L` long, `W` wide. `cut`: slits down
 * to the middle, as the monstera's. `under`: another colour for one half, or the stripes.
 */
function leaf(b, at, a, up, L, W, bend, c, { form = OVAL, n = 6, fold = 0.22, cut = 0, half = shade(c, 1.13), stripe } = {}) {
  const [ca, sa] = [cos(a), sin(a)],
    e0 = up - limp * 0.45,
    fall = bend + limp * 0.75,
    line = [[...at]];
  for (let i = 0; i < n; i++) {
    const e = e0 - fall * ((i + 0.5) / n),
      [x, y, z] = line[i],
      s = L / n;
    line.push([x + ca * cos(e) * s, y + sa * cos(e) * s, z + sin(e) * s]);
  }
  const rim = (i, s) => {
    const w = (W / 2) * Math.max(0, form(i / n)),
      [x, y, z] = line[i];
    return [x - sa * w * s, y + ca * w * s, z + w * fold];
  };
  const part = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const [p, q] = [rim(i, s), rim(i + 1, s)],
        far = cut && i > 0 && i < n - 1 ? part(p, q, 1 - cut) : q,
        k = stripe && i % 2 ? stripe : s > 0 ? half : c;
      b.poly([line[i], p, far, line[i + 1]], green(k), "gl");
    }
  return line[n];
}
/** A stalk from one point to another, bent in its middle. */
function stalk(b, p, q, r, c, lift = 0) {
  const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + lift];
  for (const [u, v] of [[p, m], [m, q]]) {
    const w = [v[1] - u[1], u[0] - v[0]],
      l = Math.hypot(...w) || 1,
      [i, j] = [(w[0] / l) * r, (w[1] / l) * r];
    b.poly([[u[0] - i, u[1] - j, u[2]], [u[0] + i, u[1] + j, u[2]], [v[0] + i, v[1] + j, v[2]], [v[0] - i, v[1] - j, v[2]]], green(c));
    b.poly([[u[0], u[1], u[2] - r], [u[0], u[1], u[2] + r], [v[0], v[1], v[2] + r], [v[0], v[1], v[2] - r]], green(shade(c, 0.85)));
  }
}

/** Pots: their top is where the earth is. */
const pot = (b, x, y, z, r, h, c, k = "m") => {
  b.cyl(x, y, z, r, r * 0.76, h, c, k, 20).cyl(x, y, z + h - 0.05, r * 1.07, r * 1.07, 0.06, shade(c, 1.1), k, 20).cyl(x, y, z + h - 0.02, r * 0.9, r * 0.9, 0.035, limp ? "#8a6b50" : EARTH, "m", 18);
};
const basket = (b, x, y, r, h, c) => {
  b.cyl(x, y, 0, r, r * 0.86, h, c, "m", 20);
  for (let i = 0; i < 4; i++) b.tor(x, y, 0.05 + (i * (h - 0.07)) / 3, r * (0.89 + i * 0.045), 0.02, shade(c, i % 2 ? 0.86 : 1.1), PI / 2);
  b.cyl(x, y, h - 0.02, r * 0.9, r * 0.9, 0.035, limp ? "#8a6b50" : EARTH, "m", 18);
};
/** A little stool, so that the small ones are seen. */
const stool = (b, h) => {
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + (i * 2 * PI) / 3;
    b.at(0.5 + cos(a) * 0.2, 0.5 + sin(a) * 0.2, 0, 0, 1, () => b.cyl(0, 0, 0, 0.028, 0.022, h, WOOD, "m", 8));
  }
  b.cyl(0.5, 0.5, h, 0.33, 0.31, 0.06, "#d09a63", "m", 22);
};
const legs = (b, r, h) => {
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2;
    b.box(0.5 + cos(a) * r - 0.025, 0.5 + sin(a) * r - 0.025, 0, 0.05, 0.05, h, WOOD, "m", 0.01);
  }
  b.box(0.5 - r * 0.75, 0.48, h * 0.4, r * 1.5, 0.04, 0.05, WOOD, "m", 0.01).box(0.48, 0.5 - r * 0.75, h * 0.4, 0.04, r * 1.5, 0.05, WOOD, "m", 0.01);
};
/** Keeps what is drawn around the middle of its cell inside it. */
const C = 0.5;

export const PLANT_DRAWINGS = {
  monstera: (b) => {
    basket(b, C, C, 0.29, 0.44, "#d8b483");
    b.cyl(C, C, 0.4, 0.032, 0.04, 1.1, "#6b4a32", "m", 8);
    for (let i = 0; i < 15; i++) {
      // Wide and heavy below, small and bright at the top.
      const k = i / 14,
        a = i * 2.4 + 0.4,
        r = 0.21 - k * 0.15,
        tip = [C + cos(a) * r, C + sin(a) * r, 0.72 + k * 1.08 - limp * 0.07];
      stalk(b, [C, C, Math.max(0.44, tip[2] - 0.32)], tip, 0.014, "#5f9a55", 0.05);
      leaf(b, tip, a, 0.5 + k * 0.6, 0.5 - k * 0.12, 0.56 - k * 0.16, 1.45, ["#2c7a48", "#338a50", "#44a05f"][Math.min(2, (k * 3) | 0)], { form: HEART, n: 7, cut: 0.34 });
    }
    // The new one, still rolled.
    if (!limp) b.at(C + 0.03, C, 0, 0, 1, () => b.cyl(0, 0, 1.6, 0.012, 0.03, 0.42, "#9fdc7a", "m", 7));
  },
  oxalis: (b) => {
    stool(b, 0.42);
    pot(b, C, C, 0.48, 0.19, 0.24, "#f1ece0", "gl");
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        r = 0.05 + 0.27 * Math.sqrt(i / 17),
        z = 1.12 - r * 0.62 + (i % 3) * 0.04 - limp * 0.12,
        [x, y] = [C + cos(a) * r, C + sin(a) * r];
      stalk(b, [C + cos(a) * 0.05, C + sin(a) * 0.05, 0.7], [x, y, z], 0.006, "#a86a9a");
      // Three folded triangles, like butterflies.
      for (let k = 0; k < 3; k++) {
        const t = a + (k * 2 * PI) / 3,
          at = (q, s, h) => [x + cos(t + q) * s, y + sin(t + q) * s, z + h - limp * s * 0.9],
          dark = i % 2 ? "#7b3f98" : "#6a3488";
        b.poly([[x, y, z], at(-0.62, 0.125, 0.03), at(0, 0.1, 0.005)], dark).poly([[x, y, z], at(0, 0.1, 0.005), at(0.62, 0.125, 0.03)], shade(dark, 1.16));
      }
    }
    if (!limp)
      for (const [a, r] of [[0.8, 0.1], [2.9, 0.14], [4.7, 0.09]]) {
        const [x, y] = [C + cos(a) * r, C + sin(a) * r];
        stalk(b, [C, C, 0.72], [x, y, 1.27], 0.006, "#c08ab0");
        for (let k = 0; k < 5; k++) b.sph(x + cos(k * 1.257) * 0.024, y + sin(k * 1.257) * 0.024, 1.28, 0.022, "#ffe3f2", "m", 1, 1, 0.7, 6);
        b.sph(x, y, 1.29, 0.012, "#ffd76a", "m", 1, 1, 1, 5);
      }
  },
  figuier: (b) => {
    basket(b, C, C, 0.25, 0.4, "#c9a070");
    b.cyl(C, C, 0.38, 0.028, 0.04, 1.25, "#7a5a40", "m", 9);
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        z = 0.95 + i * 0.058;
      leaf(b, [C + cos(a) * 0.03, C + sin(a) * 0.03, z], a, 0.62 + i * 0.03, 0.56 - i * 0.012, 0.32, 1.05, i > 12 ? "#5fae58" : "#33794a", { form: LYRE, fold: 0.3 });
    }
  },
  oiseau: (b) => {
    pot(b, C, C, 0, 0.29, 0.46, "#33334a", "gl");
    for (let i = 0; i < 9; i++) {
      const a = 0.5 + i * 2.4,
        r = 0.09 + (i % 3) * 0.03,
        h = 0.98 + (i % 4) * 0.17 - limp * 0.08,
        at = [C + cos(a) * r, C + sin(a) * r, h];
      stalk(b, [C + cos(a) * 0.05, C + sin(a) * 0.05, 0.44], at, 0.018, "#6ba36a");
      leaf(b, at, a, 1.18, 0.55, 0.26, 1.1, i % 2 ? "#3a8a5a" : "#2f7a50", { n: 5, fold: 0.35 });
    }
    for (const [a, h] of [[1.2, 1.45], [4.1, 1.28]]) {
      const at = [C + cos(a) * 0.2, C + sin(a) * 0.2, h];
      stalk(b, [C, C, 0.5], at, 0.014, "#6ba36a");
      leaf(b, at, a, 0.15, 0.26, 0.06, 0.2, "#4f7f6a", { n: 3, form: BLADE });
      for (const [q, c] of [[0.8, "#ff9a2e"], [1.15, "#ffb53e"], [1.5, "#ff8a1e"]]) leaf(b, [at[0], at[1], at[2] + 0.01], a, q, 0.24, 0.07, 0.1, c, { n: 3 });
      leaf(b, at, a, 0.55, 0.2, 0.035, 0, "#3f5fd0", { n: 2 });
    }
  },
  palmier: (b) => {
    basket(b, C, C, 0.27, 0.4, "#e3d3b4");
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + 0.2,
        up = 1.38 - (i % 4) * 0.13,
        L = 1.24 + (i % 3) * 0.14,
        n = 9,
        fall = 1.25 + limp * 0.4;
      let [x, y, z] = [C + cos(a) * 0.06, C + sin(a) * 0.06, 0.4];
      for (let s = 0; s < n; s++) {
        const e = up - fall * (s / n) ** 1.6,
          d = L / n,
          to = [x + cos(a) * cos(e) * d * 0.4, y + sin(a) * cos(e) * d * 0.4, z + sin(e) * d];
        stalk(b, [x, y, z], to, 0.011, "#a7b85a");
        if (s > 2)
          for (const k of [-1, 1]) leaf(b, to, a + k * 0.95, 0.25, 0.2 - Math.abs(s - 5) * 0.02, 0.055, 0.9, s % 2 ? "#5fb35a" : "#4a9d52", { n: 2, form: BLADE, fold: 0 });
        [x, y, z] = to;
      }
      leaf(b, [x, y, z], a, 0, 0.1, 0.05, 0.8, "#6fc063", { n: 2 });
    }
  },
  fougere: (b) => {
    legs(b, 0.24, 0.62);
    pot(b, C, C, 0.42, 0.24, 0.28, "#7fb0a4", "gl");
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        up = 1.35 - (i % 5) * 0.2,
        L = 0.58 + (i % 3) * 0.04;
      leaf(b, [C + cos(a) * 0.07, C + sin(a) * 0.07, 0.68], a, up, L, 0.13, 2.1, ["#5fb055", "#4b9a4d", "#77c566"][i % 3], { n: 8, form: BLADE, cut: 0.42, fold: 0.05 });
    }
  },
  calathea: (b) => {
    pot(b, C, C, 0, 0.25, 0.36, "#c97b8a");
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        r = 0.05 + (i / 15) * 0.13,
        h = 0.86 - (i / 15) * 0.32 - limp * 0.05,
        at = [C + cos(a) * r, C + sin(a) * r, h];
      stalk(b, [C, C, 0.34], at, 0.01, "#9a5a7a");
      leaf(b, at, a, 0.95 - (i / 15) * 0.35, 0.44, 0.25, 1.1, "#2f6f4f", { n: 7, half: "#37805a", stripe: "#a8d8a0", fold: 0.3 });
    }
  },
  sanse: (b) => {
    pot(b, C, C, 0, 0.23, 0.36, "#f1ece0", "gl");
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        r = 0.03 + (i / 11) * 0.12,
        L = 1.02 - (i / 11) * 0.38;
      leaf(b, [C + cos(a) * r, C + sin(a) * r, 0.34], a, 1.5 - (i / 11) * 0.12, L, 0.13, 0.12, i % 2 ? "#4c8a5e" : "#3f7a52", { n: 6, form: BLADE, half: "#d8cf7a", fold: 0.45 });
    }
  },
  pilea: (b) => {
    stool(b, 0.38);
    pot(b, C, C, 0.44, 0.19, 0.24, "#e8b04a");
    b.cyl(C, C, 0.66, 0.018, 0.022, 0.16, "#7a5a40", "m", 7);
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4,
        r = 0.1 + 0.26 * Math.sqrt(i / 20),
        z = 1.2 - (i / 20) * 0.42 - limp * 0.1,
        [x, y] = [C + cos(a) * r, C + sin(a) * r];
      stalk(b, [C, C, 0.78], [x, y, z], 0.006, "#a8b86a", 0.03);
      // Coins, held towards the light.
      const q = Array.from({ length: 9 }, (_, k) => [x + cos((k / 9) * 2 * PI) * 0.083, y + sin((k / 9) * 2 * PI) * 0.083, z + 0.01 - cos((k / 9) * 2 * PI - a) * (0.035 + limp * 0.03)]);
      b.poly(q, green(["#55a85a", "#3f9450", "#69bb66"][i % 3]), "gl").sph(x, y, z + 0.012, 0.012, "#d5ecb0", "m", 1, 1, 0.5, 5);
    }
  },
  orchidee: (b) => {
    stool(b, 0.42);
    pot(b, C, C, 0.48, 0.17, 0.22, "#e9e4f2", "gl");
    for (let i = 0; i < 5; i++) leaf(b, [C, C, 0.69], 0.4 + i * 1.257, 0.55, 0.32, 0.13, 1.2, i % 2 ? "#3f8f55" : "#347d4a", { fold: 0.35 });
    for (const [a, h] of [[0.5, 0.74], [2.9, 0.62]]) {
      let p = [C, C, 0.69];
      for (let s = 0; s < 8; s++) {
        const e = 1.5 - (s / 8) ** 2 * (2 + limp * 0.5),
          to = [p[0] + cos(a) * cos(e) * h * 0.14, p[1] + sin(a) * cos(e) * h * 0.14, p[2] + sin(e) * h * 0.17];
        stalk(b, p, to, 0.009, "#6f8f4a");
        p = to;
        if (s < 3) continue;
        const side = a + (s % 2 ? 1.2 : -1.2),
          [x, y, z] = [p[0] + cos(side) * 0.05, p[1] + sin(side) * 0.05, p[2] - 0.02];
        for (let k = 0; k < 5; k++) {
          const t = (k / 5) * 2 * PI + PI / 2;
          b.sph(x + cos(a) * 0.01 - sin(a) * cos(t) * 0.042, y + sin(a) * 0.01 + cos(a) * cos(t) * 0.042, z + sin(t) * 0.042, 0.034, k % 2 ? "#e88ac8" : "#f4a9d8", "m", 1, 1, 0.8, 5);
        }
        b.sph(x + cos(a) * 0.035, y + sin(a) * 0.035, z - 0.004, 0.019, "#c0307a", "m", 1, 1, 1, 4).sph(x + cos(a) * 0.05, y + sin(a) * 0.05, z, 0.009, "#ffd76a", "m", 1, 1, 1, 5);
      }
    }
  },
  cactus: (b) => {
    pot(b, C, C, 0, 0.26, 0.34, "#d9774e");
    const c = green("#4f9a62"),
      rib = green("#3f8453"),
      col = (x, y, z, r, h) => {
        b.cyl(x, y, z, r, r, h, c, "m", 14).sph(x, y, z + h, r, c, "m", 1, 1, 0.85, 14);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 2 * PI;
          b.box(x + cos(a) * r - 0.01, y + sin(a) * r - 0.01, z, 0.02, 0.02, h, rib, "m", 0);
          for (let k = 0.06; k < h; k += 0.17) b.poly([[x + cos(a) * r - sin(a) * 0.014, y + sin(a) * r + cos(a) * 0.014, z + k], [x + cos(a) * r + sin(a) * 0.014, y + sin(a) * r - cos(a) * 0.014, z + k], [x + cos(a) * (r + 0.05), y + sin(a) * (r + 0.05), z + k + 0.01]], "#fff6d8");
        }
      };
    const w = limp ? 0.9 : 1;
    col(C, C, 0.32, 0.135 * w, 0.92);
    for (const [s, z, h] of [[-1, 0.62, 0.34], [1, 0.78, 0.26]]) {
      b.at(C + s * 0.19, C, z, 0, 1, () => b.sph(0, 0, 0, 0.082 * w, c, "m", 1.6, 1, 1, 12));
      col(C + s * 0.27, C, z, 0.08 * w, h);
    }
    if (!limp) for (let k = 0; k < 6; k++) b.sph(C + cos(k * 1.047) * 0.045, C + sin(k * 1.047) * 0.045, 1.37, 0.036, k % 2 ? "#ff7fb2" : "#ff9ac4", "m", 1, 1, 0.9, 7);
    if (!limp) b.sph(C, C, 1.39, 0.026, "#ffd76a", "m", 1, 1, 1, 5);
  },
  grasses: (b) => {
    stool(b, 0.46);
    for (const [x, y, c, l, n, r] of [
      [0.36, 0.42, "#f1ece0", "#8fc7a4", 13, 0.105],
      [0.63, 0.38, "#e8a0a8", "#b99ad0", 15, 0.1],
      [0.52, 0.65, "#7fa6c9", "#a7cf6f", 12, 0.11],
    ]) {
      pot(b, x, y, 0.52, r, 0.13, c, "gl");
      for (let i = 0; i < n; i++) {
        const a = i * 2.4,
          k = i / n;
        leaf(b, [x + cos(a) * 0.012, y + sin(a) * 0.012, 0.65 + (1 - k) * 0.045], a, 1.15 - k * 0.95, 0.06 + k * 0.085, 0.062, -0.5, i % 2 ? l : shade(l, 1.1), { n: 3, fold: 0.4 });
      }
    }
  },
  // On the wall: a shelf, a pot, and leaves that run down.
  pothos: (b) => {
    b.box(0.12, 0, 1.76, 0.76, 0.32, 0.05, "#d09a63", "m", 0.015).box(0.2, 0, 1.6, 0.05, 0.24, 0.16, WOOD, "m", 0.01).box(0.75, 0, 1.6, 0.05, 0.24, 0.16, WOOD, "m", 0.01);
    pot(b, C, 0.17, 1.81, 0.145, 0.2, "#f1ece0", "gl");
    const tones = ["#5fb35a", "#7cc862", "#4a9d52", "#cfe08a"];
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      leaf(b, [C + cos(a) * 0.05, 0.17 + sin(a) * 0.05, 1.99], a, 0.95, 0.19 + (sin(a) > 0 ? 0.04 : 0), 0.14, 1.7, tones[i % 4], { form: HEART, n: 4 });
    }
    for (const [x, len, d] of [[0.2, 0.58, 0.2], [0.36, 0.74, 0.27], [0.55, 0.62, 0.29], [0.7, 0.76, 0.25], [0.84, 0.48, 0.18]]) {
      const n = Math.round(len / 0.095);
      let p = [C + (x - C) * 0.35, 0.24, 2];
      for (let s = 0; s <= n; s++) {
        const to = [x + sin(s * 1.3) * 0.02, d + 0.06, 1.99 - s * 0.095 - 0.02];
        stalk(b, p, to, 0.007, "#8fb35a");
        leaf(b, to, s % 2 ? 0.7 : 2.4, 0.1, 0.13, 0.115, 1.2, tones[(s + ((x * 10) | 0)) % 4], { form: HEART, n: 3 });
        p = to;
      }
    }
  },
  plante: (b) => {
    pot(b, C, C, 0, 0.24, 0.42, "#e08a5a");
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        q = 0.08 + (i % 3) * 0.07 + limp * 0.05;
      b.sph(C + cos(a) * q, C + sin(a) * q, 0.62 + i * 0.07 * (1 - limp * 0.18), 0.14, green(i % 2 ? "#3f8f5a" : "#56a86c"), "m", 0.8, 0.8, 1.7, 8);
    }
  },
};

/** Draws one, thirsty or not. */
export function drawPlant(b, k, dry) {
  limp = dry ? 1 : 0;
  PLANT_DRAWINGS[k](b);
  limp = 0;
}
