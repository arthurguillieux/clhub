import { gift, pine, pumpkin } from "./nature";

/** What Christmas and Halloween bring: in the houses, the gardens and the streets. Each is drawn on its cells, from their corner. */

const RED = "#d9343f";
const GOLD = "#ffe27a";
const NIGHT = "#1b1826";
const STONE = "#8d92a0";

/** A string of lights between two points, hanging a little; `cs` its colours, those of Christmas otherwise. */
export const string = (b, [x0, y0, z0], [x1, y1, z1], sag = 0.4, n = 14, cs = 0) => {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    b.bulb(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - Math.sin(t * Math.PI) * sag, i, 0.055, cs && cs[i % cs.length]);
  }
};
const SPOOKY = ["#ff8a2a", "#a85be0"];

export const cane = (b, x, y, s = 1) =>
  b.at(x, y, 0, 0, s, () => {
    for (let i = 0; i < 9; i++) b.cyl(0, 0, i * 0.12, 0.055, 0.055, 0.125, i % 2 ? "#ffffff" : RED, "gl", 10);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI - (i / 6) * Math.PI;
      b.sph(0.16 + Math.cos(a) * 0.16, 0, 1.1 + Math.sin(a) * 0.17, 0.062, i % 2 ? RED : "#ffffff", "gl", 1, 1, 1, 8);
    }
    b.tor(0, 0, 0.62, 0.07, 0.03, "#2f9e6b");
  });

export const ghost = (b, x, y, s = 1) =>
  b.at(x, y, 0, 0, s, () => {
    b.sph(0, 0, 1.05, 0.28, "#f6f4ff")
      .cyl(0, 0, 0.35, 0.3, 0.35, 0.7, "#f6f4ff", "m", 14)
      .sph(-0.1, 0.26, 1.1, 0.045, NIGHT)
      .sph(0.1, 0.26, 1.1, 0.045, NIGHT)
      .sph(0, 0.28, 0.95, 0.05, NIGHT, "m", 1, 1, 1.4)
      .halo(0, 0, 0.9, 2, "#4a4470");
    for (let i = 0; i < 6; i++) b.sph(Math.cos(i * 1.05) * 0.26, Math.sin(i * 1.05) * 0.26, 0.35, 0.1, "#f6f4ff", "m", 1, 1, 1, 7);
  });

export const tomb = (b, x, y, s = 1) =>
  b.at(x, y, 0, 0, s, () =>
    b
      .box(-0.36, -0.2, 0, 0.72, 0.4, 0.1, "#6d727f", "st")
      .box(-0.27, -0.09, 0.05, 0.54, 0.18, 0.55, STONE, "st", 0.03)
      .cyl(0, 0, 0, 0.001, 0.001, 0.01, STONE)
      .sph(0, 0, 0.6, 0.27, STONE, "st", 1, 0.34, 0.75, 14)
      .box(-0.03, 0.09, 0.3, 0.06, 0.02, 0.3, "#5a5f6c")
      .box(-0.1, 0.09, 0.45, 0.2, 0.02, 0.06, "#5a5f6c")
      .sph(0.3, 0.2, 0.06, 0.09, "#6f8a4a", "m", 1, 1, 0.6, 7),
  );

/** A web between two posts, 2 × 1. */
const web = (b, w, h) => {
  const [cx, cz] = [w / 2, h * 0.52];
  const at = (a, k) => [cx + Math.cos(a) * k * (w / 2 - 0.12), 0.5, cz + Math.sin(a) * k * (h * 0.44)];
  const line = (p, q) => {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      b.box(p[0] + (q[0] - p[0]) * t - 0.012, 0.49, p[2] + (q[2] - p[2]) * t - 0.012, Math.abs(q[0] - p[0]) / n + 0.024, 0.02, Math.abs(q[2] - p[2]) / n + 0.024, "#e9e6f5", "m", 0);
    }
  };
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    line([cx, 0.5, cz], at(a, 1));
    for (const k of [0.35, 0.65, 0.95]) line(at(a, k), at(a + Math.PI / 4, k));
  }
  b.sph(cx + 0.2, 0.56, cz + 0.12, 0.09, NIGHT, "gl").sph(cx + 0.2, 0.6, cz + 0.23, 0.055, NIGHT, "gl");
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(cx + 0.2 + (s > 0 ? 0.05 : -0.22), 0.57, cz + 0.05 + i * 0.07, 0.17, 0.015, 0.015, NIGHT, "m", 0);
};

const reindeer = (b, lit) => {
  const c = lit ? "#ffe9b0" : "#9a6a42",
    k = lit ? "on" : "m";
  for (const [x, y] of [
    [0.55, 0.36],
    [0.55, 0.62],
    [1.15, 0.36],
    [1.15, 0.62],
  ])
    b.box(x, y, 0, 0.08, 0.08, 0.6, c, k, 0.02);
  b.sph(0.9, 0.52, 0.72, 0.24, c, k, 1.75, 0.8, 0.8).cyl(1.28, 0.52, 0.75, 0.08, 0.12, 0.42, c, k, 9).sph(1.38, 0.52, 1.22, 0.15, c, k, 1.35, 0.85, 0.85).sph(1.58, 0.52, 1.2, 0.06, "#ff3b3b", "on").halo(1.6, 0.52, 1.2, 0.8, "#a02018");
  for (const y of [0.44, 0.6]) {
    const s = y < 0.5 ? -1 : 1;
    b.box(1.29, y - 0.015, 1.32, 0.035, 0.035, 0.4, "#7a5230", "m", 0.01).box(1.16, y - 0.015 + s * 0.05, 1.5, 0.16, 0.035, 0.035, "#7a5230", "m", 0.01).box(1.29, y - 0.015 + (s > 0 ? 0 : -0.13), 1.66, 0.035, 0.16, 0.035, "#7a5230", "m", 0.01);
  }
  b.sph(0.46, 0.52, 0.86, 0.07, "#ffffff").tor(1.26, 0.52, 0.92, 0.12, 0.035, RED);
  if (lit) b.halo(0.95, 0.5, 0.8, 2.6, "#8a6420");
};

/** The gardens' (engine/yard.js). */
export const FESTIVE_GARDEN = {
  traineau: (b) => {
    for (const y of [0.35, 1.5]) b.box(0.25, y, 0.02, 2.4, 0.08, 0.07, GOLD, "me", 0.02).box(2.6, y, 0.05, 0.08, 0.08, 0.35, GOLD, "me", 0.02).box(0.6, y, 0.05, 0.06, 0.06, 0.28, GOLD, "me").box(2, y, 0.05, 0.06, 0.06, 0.28, GOLD, "me");
    b.box(0.35, 0.4, 0.3, 2.1, 1.15, 0.14, RED, "gl", 0.05)
      .box(0.3, 0.4, 0.4, 0.16, 1.15, 0.75, RED, "gl", 0.06)
      .box(0.35, 0.36, 0.4, 1.7, 0.1, 0.38, "#b5242f", "gl", 0.04)
      .box(0.35, 1.49, 0.4, 1.7, 0.1, 0.38, "#b5242f", "gl", 0.04)
      .box(1.5, 0.5, 0.42, 0.45, 0.95, 0.22, "#2f6b4a", "m", 0.06)
      .box(0.28, 0.38, 1.12, 0.2, 1.19, 0.07, GOLD, "me", 0.02);
    gift(b, 0.6, 0.55, 0.5, "#2f9e6b", GOLD);
    b.at(0.55, 1, 0.42, 0, 1, () => gift(b, 0, 0, 0.42, "#3f7fe0", "#ffffff"));
    b.sph(1.15, 0.95, 0.72, 0.34, "#8a5a35", "m", 1, 1, 0.95).halo(1.3, 1, 0.7, 2.6, "#7a4a18");
  },
  renne: (b) => reindeer(b, 1),
  sucre: (b) => {
    cane(b, 0.35, 0.5, 1.15);
    b.at(0.68, 0.5, 0, 2, 1, () => cane(b, 0, 0, 0.9));
    b.halo(0.5, 0.5, 0.7, 1.3, "#70202a");
  },
  paquets: (b) => {
    gift(b, 0.02, 0.05, 0.52, RED, GOLD);
    gift(b, 0.52, 0.4, 0.44, "#2f9e6b", "#ffffff");
    gift(b, 0.08, 0.62, 0.32, "#8f57c9", GOLD);
    b.at(0.12, 0.14, 0.44, 0, 1, () => gift(b, 0, 0, 0.3, "#3f7fe0", "#ffffff"));
  },
  arche: (b) => {
    for (const x of [0.2, 2.8]) b.cyl(x, 0.5, 0, 0.1, 0.13, 0.12, "#33334a").cyl(x, 0.5, 0, 0.045, 0.05, 1.5, "#2f6b4a", "m", 9);
    for (let i = 0; i <= 26; i++) {
      const a = Math.PI - (i / 26) * Math.PI;
      const [x, z] = [1.5 + Math.cos(a) * 1.3, 1.45 + Math.sin(a) * 0.85];
      b.sph(x, 0.5, z, 0.1, i % 2 ? "#2f6b4a" : "#3a8159", "m", 1, 1, 1, 7).bulb(x, 0.6, z, i, 0.055);
    }
    b.sph(1.5, 0.62, 2.32, 0.15, GOLD, "on", 1, 1, 1, 6).halo(1.5, 0.6, 1.9, 3, "#8a5a20");
  },
  citrouilles: (b) => {
    pumpkin(b, 0.5, 0.5, 1.25);
    pumpkin(b, 1.2, 0.62, 0.9);
    pumpkin(b, 1.65, 0.45, 0.65);
  },
  fantome: (b) => ghost(b, 0.5, 0.5, 1.1),
  tombe: (b) => tomb(b, 0.5, 0.5, 1.15),
  epouvantail: (b) => {
    b.box(0.46, 0.46, 0, 0.08, 0.08, 1.4, "#7a5230")
      .box(0.02, 0.46, 1, 0.96, 0.07, 0.07, "#7a5230")
      .box(0.28, 0.36, 0.6, 0.44, 0.28, 0.52, "#b5402e", "m", 0.06)
      .box(0.08, 0.4, 0.93, 0.24, 0.2, 0.2, "#b5402e", "m", 0.05)
      .box(0.68, 0.4, 0.93, 0.24, 0.2, 0.2, "#b5402e", "m", 0.05)
      .box(0.32, 0.38, 0.28, 0.16, 0.22, 0.36, "#3f5f8f", "m", 0.04)
      .box(0.52, 0.38, 0.28, 0.16, 0.22, 0.36, "#3f5f8f", "m", 0.04);
    for (const x of [0.04, 0.96]) for (const d of [-0.05, 0, 0.05]) b.box(x - 0.02, 0.48 + d, 0.9, 0.04, 0.02, 0.18, "#e8c45a", "m", 0);
    b.sph(0.5, 0.5, 1.32, 0.2, "#e8c98a").sph(0.43, 0.68, 1.36, 0.03, NIGHT).sph(0.57, 0.68, 1.36, 0.03, NIGHT).box(0.41, 0.68, 1.24, 0.18, 0.02, 0.025, NIGHT, "m", 0);
    b.cyl(0.5, 0.5, 1.44, 0.34, 0.34, 0.04, "#4a3b34", "m", 16).cyl(0.5, 0.5, 1.46, 0.09, 0.19, 0.28, "#4a3b34", "m", 12);
  },
  toiles: (b) => {
    for (const x of [0.06, 1.88]) b.box(x, 0.45, 0, 0.07, 0.1, 1.5, "#4a3b34").sph(x + 0.035, 0.5, 1.56, 0.08, "#ff8a2a", "on").halo(x, 0.5, 1.5, 0.9, "#8a4a10");
    web(b, 2, 1.45);
  },
};
export const FESTIVE_INSIDE = {
  chaussettes: (b) => {
    b.box(0.05, 0.05, 1.45, 1.9, 0.1, 0.08, "#7a5230").box(0.08, 0.06, 0, 0.07, 0.07, 1.5, "#7a5230").box(1.85, 0.06, 0, 0.07, 0.07, 1.5, "#7a5230");
    [RED, "#2f9e6b", "#f1ece0"].forEach((c, i) => {
      const x = 0.35 + i * 0.52;
      b.box(x, 0.12, 0.9, 0.2, 0.12, 0.42, c, "pl", 0.05).box(x, 0.12, 0.78, 0.34, 0.12, 0.18, c, "pl", 0.06).box(x - 0.03, 0.1, 1.26, 0.26, 0.16, 0.12, i == 2 ? RED : "#ffffff", "pl", 0.04);
    });
    string(b, [0.1, 0.16, 1.56], [1.9, 0.16, 1.56], 0.1, 10);
  },
  train: (b) => {
    b.tor(1, 1, 0.04, 0.78, 0.03, "#5a5f6c").tor(1, 1, 0.04, 0.62, 0.03, "#5a5f6c");
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283;
      b.at(1 + Math.cos(a) * 0.7, 1 + Math.sin(a) * 0.7, 0, (a * 2) / Math.PI, 1, () => b.box(-0.13, -0.03, 0, 0.26, 0.06, 0.03, "#8a5a35", "m", 0));
    }
    [RED, "#2f9e6b", "#3f7fe0"].forEach((c, i) => {
      const a = 0.9 + i * 0.52;
      b.at(1 + Math.cos(a) * 0.7, 1 + Math.sin(a) * 0.7, 0.06, (a * 2) / Math.PI, 1, () => {
        b.box(-0.1, -0.15, 0.03, 0.2, 0.3, i ? 0.13 : 0.18, c, "gl", 0.03);
        if (!i) b.cyl(0, -0.08, 0.2, 0.035, 0.045, 0.12, NIGHT, "m", 8).box(-0.09, 0.02, 0.2, 0.18, 0.12, 0.12, c, "gl", 0.02);
        else b.sph(0, 0, 0.18, 0.08, GOLD, "me");
      });
    });
    pine(b, 1, 1, 0.42, 1, 1);
  },
  rennep: (b) => b.at(0.5, 0.5, 0, 0, 0.62, () => b.at(-0.95, -0.5, 0, 0, 1, () => reindeer(b, 0))),
  toile: (b) => {
    for (const x of [0.03, 0.91]) b.box(x, 0.46, 0, 0.06, 0.08, 1.35, "#4a3b34");
    web(b, 1, 1.35);
  },
  squel: (b) => {
    const c = "#f3efe2";
    b.sph(0.5, 0.5, 1.32, 0.19, c, "m", 1, 0.95, 1).box(0.41, 0.52, 1.1, 0.18, 0.14, 0.1, c, "m", 0.03);
    for (const x of [0.43, 0.57]) b.sph(x, 0.66, 1.34, 0.05, NIGHT);
    b.box(0.47, 0.47, 0.55, 0.06, 0.06, 0.58, c, "m", 0.02);
    for (let i = 0; i < 4; i++) b.box(0.32 + i * 0.015, 0.42, 0.98 - i * 0.09, 0.36 - i * 0.03, 0.16, 0.035, c, "m", 0.015);
    b.box(0.36, 0.43, 0.52, 0.28, 0.14, 0.09, c, "m", 0.03);
    for (const s of [-1, 1])
      b.box(0.5 + s * 0.1 - 0.025, 0.47, 0.04, 0.05, 0.05, 0.5, c, "m", 0.02)
        .box(0.5 + s * 0.1 - 0.04, 0.46, 0, 0.08, 0.16, 0.05, c, "m", 0.02)
        .box(0.5 + s * 0.24 - 0.022, 0.48, 0.55, 0.044, 0.044, 0.5, c, "m", 0.02);
  },
};

/** Lights over a road, from one side to the other: `r` 0 across a road running north to south. */
const overRoad = (b, x, y, r, hall) =>
  b.at(x, y, 0, r, 1, () => {
    for (const q of [-1.35, 1.35]) {
      b.cyl(q, 0, 0, 0.05, 0.07, 2.5, "#33334a", "me", 8).cyl(q, 0, 0, 0.13, 0.16, 0.14, "#33334a", "me", 8);
      if (hall) pumpkin(b, q, 0.32, 0.75);
      else b.box(q - 0.12, 0.05, 1.5, 0.24, 0.07, 0.12, RED, "gl", 0.03).box(q - 0.03, 0.06, 1.32, 0.06, 0.05, 0.24, RED, "gl", 0.02);
    }
    for (const z of [2.5, 2.2]) string(b, [-1.35, 0, z], [1.35, 0, z], 0.35, 13, hall ? SPOOKY : 0);
    if (hall) b.at(0, 0, 1.75, 0, 1, () => pumpkin(b, 0, 0, 0.8));
    else b.sph(0, 0, 2.05, 0.2, GOLD, "on", 1, 1, 1, 6).halo(0, 0, 2.05, 2.2, "#8a5a20");
  });

/** Where something stands around the Agora during the festivities: nobody walks through it. */
export const STREET_CELLS = [
  [15, 17],
  [15, 23],
  [26, 17],
  [26, 23],
  [17, 15],
  [24, 15],
];
/** The streets, dressed: strings of lights over the roads, and the square of the Agora. */
export function dressStreets(b, dec, roads, free) {
  const hall = dec == "hall";
  for (const x of [14, 28]) for (const y of [6, 36]) overRoad(b, x, y, 0, hall);
  for (const y of roads) for (const x of [3, 18, 24, 39]) if (free(x, y + 1)) overRoad(b, x, y + 1, 1, hall);
  STREET_CELLS.forEach(([x, y], i) => {
    if (!hall) cane(b, x + 0.5, y + 0.5, 1.25);
    else if (i % 3 == 0) ghost(b, x + 0.5, y + 0.5, 1);
    else if (i % 3 == 1) tomb(b, x + 0.5, y + 0.5, 1.2);
    else pumpkin(b, x + 0.5, y + 0.5, 1.3);
  });
  if (!hall) {
    gift(b, 15.6, 25.9, 0.55, RED, GOLD);
    gift(b, 16.3, 26.2, 0.4, "#2f9e6b", "#ffffff");
    gift(b, 15.4, 25.2, 0.38, "#3f7fe0", GOLD);
  }
}
/** The same along the road of the band. */
export function dressBand(b, dec, w) {
  for (let q = 7.5, i = 0; q < w; q += 9, i++) {
    if (dec != "hall") cane(b, q, 8.1, 1);
    else if (i % 2) pumpkin(b, q, 8.1, 1.1);
    else ghost(b, q, 8, 0.8);
  }
}
