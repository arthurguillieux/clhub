import { lampPost } from "./nature";
import { shade } from "./bricks";
import { SEATS } from "../domain/square";

/**
 * The heart of the village: a square of brick, the Agora at its head (a palace of science, brick and black glass), and
 * its shops all round, turned towards whoever stands in the middle. Drawn around its own centre.
 */
const STONE = "#e4d8c0";
const BRICK = "#a5523c";
const BRASS = "#d3a13f";
const NIGHT = "#12141f";
const IRON = "#2a2d3a";

/** A tall arched window: its frame of stone, its glass. */
function arched(b, m, x, y, z, w, h, frame = STONE) {
  const r = w / 2;
  b.box(x - r - 0.08, y - 0.05, z - 0.1, w + 0.16, 0.13, 0.1, frame);
  for (const s of [-1, 1]) b.box(x + s * (r + 0.05) - 0.05, y - 0.05, z, 0.1, 0.1, h, frame);
  b.tor(x, y, z + h, r + 0.05, 0.055, frame, 0, "m", Math.PI);
  const k = m.lit ? "wi" : "gl",
    c = m.lit ? "#ffffff" : "#2c3a4c";
  b.pane(x - r, y + 0.012, z, w, h, k, c);
  const arc = Array.from({ length: 11 }, (_, i) => [x + Math.cos((i / 10) * Math.PI) * r, y + 0.012, z + h + Math.sin((i / 10) * Math.PI) * r]).reverse();
  b.poly(arc.map(([X, Y, Z]) => [X, Y, Z]), m.lit ? "#ffcf87" : c, m.lit ? "on" : "gl");
  b.box(x - 0.02, y + 0.01, z, 0.04, 0.03, h + r, IRON, "m", 0).box(x - r, y + 0.01, z + h - 0.02, w, 0.03, 0.04, IRON, "m", 0);
  if (m.lit) b.halo(x, y + 0.3, z + h * 0.6, w * 2.6, "#7a4a1c");
}
/** The shell of an ammonite, in brass: the badge of the house. */
function ammonite(b, x, y, z, s) {
  for (let i = 0; i < 44; i++) {
    const a = i * 0.36,
      r = s * 0.075 * Math.exp(a * 0.17),
      p = [Math.cos(a) * r, Math.sin(a) * r];
    b.sph(x + p[0], y, z + p[1], r * 0.32, i % 2 ? BRASS : "#b9862f", "me", 1, 0.6, 1, 7);
  }
}

/** Leaves that climb along a wall, from `x0` to `x1` and up to `top`, thinner as they rise; `bloom`: the colours of its flowers. */
function climber(b, m, x0, x1, top, y, bloom = [], n = 90) {
  const green = m.dec == "hall" ? ["#b5562f", "#c9772f", "#8a3f2a"] : m.snow ? ["#3f6b55", "#4c7a5f", "#335a48"] : ["#4f9a4f", "#62ab55", "#3f8347"];
  for (let i = 0; i < n; i++) {
    // Always the same leaves, whatever was drawn before.
    const u = (i * 0.618034) % 1,
      v = ((i * 0.754877 + 0.3) % 1) ** 1.35,
      sway = Math.sin(v * 5 + x0) * 0.16,
      x = x0 + (x1 - x0) * (0.5 + (u - 0.5) * (1 - v * 0.55)) + sway,
      z = 0.2 + v * top;
    b.leaf(x, y + 0.05 + (i % 3) * 0.03, z, 0.13 + (i % 4) * 0.022, green[i % 3], 1, 0.55, 1);
    if (bloom.length && !m.snow && (i * i * 7 + i * 3) % 11 < 3) b.sph(x + 0.05, y + 0.14, z + 0.05, 0.055, bloom[i % bloom.length], "m", 1, 1, 1, 6);
    if (m.snow && i % 5 == 0) b.sph(x, y + 0.1, z + 0.08, 0.075, "#ffffff", "sn", 1.2, 0.8, 0.6, 6);
  }
}
const BLOOMS = ["#ff6f7d", "#ffd23f", "#ffffff", "#b98bf0", "#ff9a4d"];
/** A long box of stone, full of flowers; of box trees under the snow. */
function planter(b, m, x, y, w) {
  b.box(x - w / 2, y, 0.05, w, 0.34, 0.34, STONE, "st", 0.02);
  for (let i = 0, n = Math.round(w / 0.24); i < n; i++) {
    const u = x - w / 2 + (w * (i + 0.5)) / n;
    b.sph(u, y + 0.17, 0.42, 0.15, m.snow ? "#dfeaf0" : ["#5fa757", "#549a50"][i % 2], m.snow ? "sn" : "m", 1, 1, 0.9, 7);
    if (!m.snow) b.sph(u + 0.03, y + 0.2, 0.56, 0.07, BLOOMS[i % 5], "m", 1, 1, 0.8, 6);
  }
}
/** The sky as one reads it: a night laid in stone, its stars in brass, the ones one knows tied together. */
function planisphere(b, m, z, r) {
  b.at(0, 0, 0, 0, 1, () => {
    const disc = (R, y, c, k) => b.poly(Array.from({ length: 40 }, (_, i) => [Math.cos(-i * 0.15708) * R, y, z + Math.sin(-i * 0.15708) * R]), c, k);
    disc(r + 0.16, 0.03, STONE, "m");
    disc(r, 0.05, "#1b2450", "m");
  });
  b.tor(0, 0.06, z, r + 0.08, 0.09, STONE, 0).tor(0, 0.09, z, r - 0.03, 0.035, BRASS, 0, "me").tor(0.1, 0.07, z + 0.08, r * 0.62, 0.016, BRASS, 0, "me");
  for (let i = 0; i < 24; i++) {
    const a = i * 0.2618,
      l = i % 6 ? 0.07 : 0.14;
    b.rod([Math.cos(a) * (r - 0.05), 0.09, z + Math.sin(a) * (r - 0.05)], [Math.cos(a) * (r - 0.05 - l), 0.09, z + Math.sin(a) * (r - 0.05 - l)], 0.012, BRASS, "me", 4);
  }
  const star = ([u, v], s) => b.sph(u * r, 0.075, z + v * r, s, m.lit ? "#ffe9b8" : "#f0dca8", m.lit ? "on" : "me", 1, 0.5, 1, 7);
  // The great bear and its star of the north; the hunter; the swan.
  for (const line of [
    [[-0.72, 0.12], [-0.55, 0.26], [-0.4, 0.27], [-0.24, 0.22], [-0.2, 0.05], [-0.02, 0.09], [0.02, 0.28], [-0.24, 0.22]],
    [[0.24, -0.02], [0.33, -0.27], [0.41, -0.3], [0.49, -0.33], [0.36, -0.62]],
    [[0.49, -0.33], [0.6, -0.06]],
    [[-0.52, -0.2], [-0.36, -0.38], [-0.2, -0.56]],
    [[-0.55, -0.46], [-0.36, -0.38], [-0.14, -0.3]],
  ]) {
    line.forEach((p, i) => {
      star(p, 0.034 + (i % 3) * 0.008);
      if (i) b.rod([line[i - 1][0] * r, 0.065, z + line[i - 1][1] * r], [p[0] * r, 0.065, z + p[1] * r], 0.007, "#9fb0e0", "m", 4);
    });
  }
  star([0.2, 0.66], 0.06);
  for (let i = 0; i < 26; i++) star([Math.cos(i * 2.4) * (0.2 + ((i * 7) % 17) / 26), Math.sin(i * 2.4) * (0.2 + ((i * 7) % 17) / 26)], 0.013);
  if (m.lit) b.halo(0, 0.4, z, 3.4, "#2a3470");
}
/** The sides of the palace one only sees by walking round it: as looked after as its front. */
function behind(b, m) {
  // Its back: the galleries go on, and the sky is over the middle.
  b.at(0, -7.3, 0, 2, 1, () => {
    for (const s of [-1, 1]) {
      for (const x of [2.95, 3.95, 4.95]) arched(b, m, s * x, 0.02, 0.95, 0.56, 1.25);
      for (const x of [2.45, 3.45, 4.45]) b.box(s * x - 0.08, -0.06, 0.42, 0.16, 0.16, 2.7, STONE);
      planter(b, m, s * 3.7, 0.3, 2.6);
    }
  });
  b.at(0, -7.4, 0, 2, 1, () => {
    for (const s of [-1, 1]) b.box(s * 2.02 - 0.13, -0.04, 0.42, 0.26, 0.16, 3.46, STONE).box(s * 2.02 - 0.18, -0.04, 3.3, 0.36, 0.2, 0.14, STONE);
    b.box(-2.25, -0.05, 3.72, 4.5, 0.26, 0.2, STONE);
    b.at(0, 0.07, 0, 0, 1, () => planisphere(b, m, 2.36, 1.12));
    for (const x of [-1.25, 0, 1.25]) b.box(x - 0.34, 0, 0.55, 0.68, 0.08, 0.36, shade(BRICK, 0.8), "br", 0.02);
    b.box(-1.9, 0, 0.98, 3.8, 0.12, 0.1, STONE);
    planter(b, m, 0, 0.2, 3.2);
  });
  // The pavilions: their back, and their two outer sides.
  for (const s of [-1, 1]) {
    b.at(s * 6.25, -7.55, 0, 2, 1, () => {
      for (const u of [-1.05, 0.87]) for (let i = 0; i < 8; i++) b.box(u - 0.03, 0, 0.45 + i * 0.4, 0.24, 0.05, 0.22, STONE, "m", 0.02);
      arched(b, m, 0, 0.02, 0.95, 0.86, 1.35);
    });
    b.at(s * 7.3, -4.95, 0, -s, 1, () => {
      for (const u of [-2.6, 2.4]) for (let i = 0; i < 8; i++) b.box(u, 0, 0.45 + i * 0.4, 0.22, 0.05, 0.22, STONE, "m", 0.02);
      for (const x of [-1.55, 0, 1.55]) arched(b, m, x, 0.02, 0.95, 0.72, 1.3);
      for (const x of [-0.78, 0.78]) b.box(x - 0.08, -0.02, 0.42, 0.16, 0.12, 3.1, STONE);
      climber(b, m, s * 1.7, s * 2.75, 2.7, 0.02, ["#e6d3ff", "#b98bf0"], 80);
    });
  }
}

export function palace(b, m) {
  behind(b, m);
  const snow = (x, y, z, w, d) => m.snow && b.box(x, y, z, w, d, 0.09, "#ffffff", "sn", 0.04);
  // The steps, then the body.
  for (let i = 0; i < 4; i++) b.box(-2.3 - (3 - i) * 0.24, -2.1, 0, 4.6 + (3 - i) * 0.48, 1 + (3 - i) * 0.26 - 0.8, 0.1 + i * 0.1, i % 2 ? STONE : shade(STONE, 0.94), "st", 0.02);
  b.box(-7.1, -7.6, 0, 14.2, 5.1, 0.42, shade(STONE, 0.9), "st", 0.05);
  b.box(-6.6, -7.3, 0.4, 13.2, 4.5, 2.75, BRICK, "br", 0.03);
  b.box(-6.8, -7.45, 3.1, 13.6, 4.8, 0.2, STONE, "m", 0.05).box(-6.7, -7.4, 3.3, 13.4, 4.7, 0.1, m.snow ? "#ffffff" : "#6d6a72", m.snow ? "sn" : "m", 0.02);
  // A row of little posts above.
  for (let x = -5; x <= 5; x += 0.42) if (Math.abs(x) > 2.4) b.cyl(x, -2.82, 3.38, 0.05, 0.07, 0.3, STONE, "m", 6);
  for (const s of [-1, 1]) b.box(s > 0 ? 2.4 : -5.2, -2.92, 3.66, 2.8, 0.2, 0.09, STONE);
  // The windows of the galleries, a pilaster between two.
  for (const s of [-1, 1]) {
    for (const x of [2.95, 3.95, 4.95]) arched(b, m, s * x, -2.78, 0.95, 0.56, 1.25);
    for (const x of [2.45, 3.45, 4.45]) b.box(s * x - 0.08, -2.86, 0.42, 0.16, 0.16, 2.7, STONE);
    // The pavilion at the end, under its small roof of black glass.
    b.box(s * 6.25 - 1.05, -7.55, 0.4, 2.1, 5.2, 3.2, BRICK, "br", 0.03);
    for (const u of [-1.05, 0.87]) for (let i = 0; i < 8; i++) b.box(s * 6.25 + u - 0.03, -2.42, 0.45 + i * 0.4, 0.24, 0.13, 0.22, STONE, "m", 0.02);
    arched(b, m, s * 6.25, -2.32, 0.95, 0.86, 1.35);
    b.box(s * 6.25 - 1.2, -7.7, 3.55, 2.4, 5.5, 0.2, STONE);
    for (const y of [-3.45, -6.35]) {
      b.at(s * 6.25, y, 3.75, 0.5, 1, () => b.cyl(0, 0, 0, 0.12, 1.5, 1.15, NIGHT, "gl", 4).cyl(0, 0, 1.13, 0.16, 0.16, 0.08, BRASS, "me", 4));
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.rod([s * 6.25 + u * 1.06, y + v * 1.06, 3.76], [s * 6.25 + u * 0.08, y + v * 0.08, 4.92], 0.035, BRASS, "me");
      b.sph(s * 6.25, y, 5.03, 0.09, BRASS, "me");
    }
  }
  // The great porch.
  b.box(-2.15, -7.4, 0.4, 4.3, 5.35, 3.5, BRICK, "br", 0.03);
  for (const s of [-1, 1]) {
    for (const x of [1.95, 1.4]) b.cyl(s * x, -1.88, 0.42, 0.13, 0.16, 2.55, STONE, "m", 14).cyl(s * x, -1.88, 0.42, 0.2, 0.22, 0.12, STONE, "m", 14).cyl(s * x, -1.88, 2.94, 0.21, 0.14, 0.14, STONE, "m", 14);
    b.box(s * 1.68 - 0.5, -2.1, 3.06, 1, 0.5, 0.2, STONE);
  }
  // Its glass front, and the doors.
  arched(b, m, 0, -2.03, 0.42, 1.9, 1.62);
  for (const s of [-1, 1]) {
    b.box(s > 0 ? 0.03 : -0.75, -2.03, 0.42, 0.72, 0.09, 1.35, "#5a2f22", "wv", 0.02).sph(s * 0.13, -1.93, 1.05, 0.045, BRASS, "me");
    b.box(s > 0 ? 0.13 : -0.65, -1.95, 1.12, 0.52, 0.02, 0.5, m.lit ? "#ffd891" : "#33465a", m.lit ? "on" : "gl", 0.02);
  }
  b.box(-0.95, -2.02, 1.78, 1.9, 0.1, 0.09, STONE);
  b.box(-2.35, -2.15, 3.72, 4.7, 0.5, 0.22, STONE);
  b.poly([[-2.45, -1.62, 3.93], [2.45, -1.62, 3.93], [0, -1.62, 4.95]], shade(BRICK, 1.06), "br");
  // Well in front of the bricks: the ground curves, and what is too close goes through.
  b.poly([[-2.1, -1.55, 4.0], [2.1, -1.55, 4.0], [0, -1.55, 4.84]], shade(STONE, 1.03));
  for (const s of [-1, 1]) b.slab([[s * 2.6, -1.5, 3.95], [0, -1.5, 5.06], [0, -2.4, 5.06], [s * 2.6, -2.4, 3.95]], 0.12, m.snow ? "#ffffff" : STONE, m.snow ? "sn" : "m", STONE);
  ammonite(b, 0.03, -1.51, 4.28, 0.42);
  // The drum, its round windows, and the dome of black glass, ribbed with brass.
  const y0 = -4.95,
    R = 2.5;
  b.cyl(0, y0, 3.85, 2.75, 2.85, 0.28, STONE, "m", 40).cyl(0, y0, 4.1, 2.55, 2.55, 0.85, BRICK, "br", 40).cyl(0, y0, 4.92, 2.72, 2.6, 0.18, STONE, "m", 40);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.196,
      [x, y] = [Math.cos(a) * 2.56, y0 + Math.sin(a) * 2.56];
    b.sph(x, y, 4.52, 0.2, m.lit ? "#ffcf87" : "#2c3a4c", m.lit ? "on" : "gl", 1, 1, 1, 10);
    b.at(x, y, 4.52, -(Math.PI / 2 - a) / (Math.PI / 2), 1, () => b.tor(0, 0.04, 0, 0.23, 0.045, STONE, 0));
  }
  b.cap(0, y0, 5.08, R, NIGHT, 0.5, 0, "gl");
  for (let i = 0; i < 12; i++) b.at(0, y0, 5.08, i / 6, 1, () => b.tor(0, 0, 0, R + 0.01, 0.035, BRASS, 0, "me", Math.PI));
  for (const h of [0.12, 0.36, 0.6, 0.82]) b.tor(0, y0, 5.08 + Math.sin(h * 1.57) * R, Math.cos(h * 1.57) * R + 0.01, 0.028, BRASS, Math.PI / 2, "me");
  // A few panes are lit from within: the stars one looks at in there.
  if (m.lit)
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399,
        h = 0.15 + ((i * 7) % 11) / 15;
      b.sph(Math.cos(a) * Math.cos(h * 1.5) * R * 1.005, y0 + Math.sin(a) * Math.cos(h * 1.5) * R * 1.005, 5.08 + Math.sin(h * 1.5) * R * 1.005, 0.035 + (i % 3) * 0.012, i % 4 ? "#ffe9b8" : "#9fd8ff", "on", 1, 1, 1, 6);
    }
  b.cyl(0, y0, 7.5, 0.4, 0.55, 0.16, STONE, "m", 16);
  for (let i = 0; i < 6; i++) b.cyl(Math.cos(i * 1.047) * 0.33, y0 + Math.sin(i * 1.047) * 0.33, 7.66, 0.04, 0.04, 0.42, BRASS, "me", 6);
  b.cyl(0, y0, 7.66, 0.2, 0.2, 0.4, m.lit ? "#ffdf9c" : "#2c3a4c", m.lit ? "on" : "gl", 12).cap(0, y0, 8.06, 0.44, NIGHT, 0.5, 0, "gl").tor(0, y0, 8.08, 0.44, 0.04, BRASS, Math.PI / 2, "me");
  // An armillary sphere at the very top.
  b.cyl(0, y0, 8.48, 0.03, 0.05, 0.3, BRASS, "me", 8).sph(0, y0, 9.1, 0.12, "#4a90d9", "gl");
  for (const [rx, rz] of [[0, 0], [1.57, 0], [1.1, 0.5], [2, 0.4]]) b.tor(0, y0, 9.1, 0.36, 0.022, BRASS, rx, "me", Math.PI * 2, rz);
  if (m.lit) b.halo(0, y0, 6.2, 8, "#3a3420").halo(0, -1.4, 1.6, 4, "#8a5420").pool(-2, -1.6, 0.1, 4, 3, "#a8622a");
  snow(-6.6, -7.3, 3.36, 4.2, 4.4);
  snow(2.4, -7.3, 3.36, 4.2, 4.4);
}

/** A bicycle, on its two wheels, along x. */
export function bicycle(b, c, s = 1, x = 0, y = 0, z = 0) {
  b.at(x, y, z, 0, s, () => {
    for (const u of [-0.42, 0.42]) {
      b.tor(u, 0, 0.28, 0.27, 0.028, "#23232b", 0).tor(u, 0, 0.28, 0.235, 0.012, "#d9dde6", 0, "me");
      for (let i = 0; i < 4; i++) b.rod([u - Math.cos(i * 0.785) * 0.23, 0, 0.28 - Math.sin(i * 0.785) * 0.23], [u + Math.cos(i * 0.785) * 0.23, 0, 0.28 + Math.sin(i * 0.785) * 0.23], 0.006, "#d9dde6", "me", 4);
    }
    const P = { back: [-0.42, 0, 0.28], front: [0.42, 0, 0.28], crank: [-0.06, 0, 0.27], seat: [-0.18, 0, 0.66], head: [0.29, 0, 0.7] };
    for (const [p, q] of [["back", "crank"], ["back", "seat"], ["crank", "seat"], ["crank", "head"], ["seat", "head"], ["front", "head"]]) b.rod(P[p], P[q], 0.024, c, "gl");
    b.rod(P.seat, [-0.21, 0, 0.76], 0.018, "#c9ced8", "me").box(-0.32, -0.05, 0.75, 0.22, 0.1, 0.05, "#4a2c1c", "m", 0.02);
    b.rod(P.head, [0.27, 0, 0.82], 0.018, "#c9ced8", "me").rod([0.27, -0.17, 0.83], [0.27, 0.17, 0.83], 0.018, "#c9ced8", "me").sph(0.27, -0.17, 0.83, 0.03, "#23232b").sph(0.27, 0.17, 0.83, 0.03, "#23232b");
    b.sph(0.37, 0, 0.74, 0.045, "#ffe9b0", "on");
    b.box(0.28, -0.11, 0.58, 0.2, 0.22, 0.13, "#c08a4e", "wv", 0.02);
  });
}

/** A shop, facing south, its door in the middle of its own (0, 0). `c`: walls, front, awning, roof. */
function shop(b, m, { w = 3.3, d = 2.5, h = 2, wall, front, awn, roof, k = "pl", over = 0 }, dress, back) {
  const y = d / 2,
    x = -w / 2;
  b.box(x - 0.08, -y - 0.05, 0, w + 0.16, d + 0.1, 0.16, "#b9b2a6", "st");
  b.box(x, -y, 0.14, w, d, h, wall, k, 0.03);
  // Upstairs, under the roof: two small windows and their boxes of flowers.
  b.box(x + 0.02, -y + 0.02, h + 0.1, w - 0.04, d - 0.04, 1.0, wall, k, 0.03);
  for (const s of [-1, 1]) {
    b.box(s * w * 0.25 - 0.3, y - 0.05, h + 0.32, 0.6, 0.1, 0.66, "#fffaf0", "m", 0.02).pane(s * w * 0.25 - 0.24, y + 0.057, h + 0.38, 0.48, 0.54, m.lit ? "wi" : "gl", m.lit ? "#ffffff" : "#8fb8d4");
    b.box(s * w * 0.25 - 0.34, y + 0.02, h + 0.2, 0.68, 0.17, 0.12, front, "wv", 0.02);
    for (let i = 0; i < 5; i++) b.sph(s * w * 0.25 - 0.26 + i * 0.13, y + 0.11, h + 0.36, 0.075, m.snow ? "#ffffff" : ["#ff6f7d", "#ffd23f", "#ffffff", "#ff9a4d", "#b98bf0"][i], "m", 1, 1, 1, 6);
  }
  // The roof; `over`: a little above those of its neighbours, which it overlaps.
  const t = h + 1.1,
    top = t + 0.95;
  for (const s of [-1, 1]) {
    b.slab([[x - 0.18, s * (y + 0.2), t - 0.02 + over], [-x + 0.18, s * (y + 0.2), t - 0.02 + over], [-x + 0.18, 0, top + over], [x - 0.18, 0, top + over]], 0.12, m.snow ? "#ffffff" : roof, m.snow ? "sn" : "to", "#fffaf0");
    b.poly([[s * (w / 2 - 0.02), -y + 0.02, t - 0.02], [s * (w / 2 - 0.02), y - 0.02, t - 0.02], [s * (w / 2 - 0.02), 0, top - 0.1]], wall, k);
  }
  b.box(w * 0.22, -0.5, t + 0.3, 0.36, 0.36, 1, BRICK, "br").box(w * 0.22 - 0.05, -0.55, t + 1.28, 0.46, 0.46, 0.08, STONE);
  // The front: a frame of painted wood, the glass, the door.
  b.box(x + 0.08, y - 0.02, 0.14, w - 0.16, 0.12, 1.72, front, "wv", 0.02);
  const glass = m.lit ? ["on", "#ffd48a"] : ["gl", "#3a5266"];
  for (const s of [-1, 1]) b.box(s > 0 ? 0.42 : -w / 2 + 0.24, y + 0.08, 0.52, w / 2 - 0.66, 0.035, 1.05, glass[1], glass[0], 0.01);
  b.box(-0.34, y + 0.06, 0.16, 0.68, 0.07, 1.42, shade(front, 1.22), "wv", 0.02).box(-0.24, y + 0.12, 0.72, 0.48, 0.02, 0.76, glass[1], glass[0], 0.01).sph(0.24, y + 0.15, 0.7, 0.035, BRASS, "me");
  // The awning, striped.
  const n = Math.round(w / 0.3),
    u = (w - 0.06) / n;
  for (let i = 0; i < n; i++) {
    const a = x + 0.03 + i * u,
      c = awn[i % 2];
    b.slab([[a, y + 0.06, 1.98], [a + u, y + 0.06, 1.98], [a + u, y + 0.82, 1.64], [a, y + 0.82, 1.64]].reverse(), -0.03, c, "m", c);
    b.at(a + u / 2, y + 0.82, 1.64, 0, 1, () => b.box(-u / 2, -0.01, -0.16, u, 0.025, 0.17, c, "m", 0.008));
  }
  b.box(x + 0.06, y - 0.02, 1.96, w - 0.12, 0.14, 0.3, shade(front, 0.82), "wv", 0.02);
  if (m.lit) b.halo(0, y + 0.7, 1.1, 3.6, "#8a5420").pool(-w / 2, y + 0.1, 0.11, w, 2.2, "#c07a35");
  dress?.(y, w);
  // What one sees from the park.
  if (back) b.at(0, 0, 0, 2, 1, () => back(y, w));
}
/** A window with its shutters open, and flowers on its sill. */
function shuttered(b, m, x, y, z, w, h, c) {
  b.box(x - w / 2 - 0.07, y - 0.03, z - 0.07, w + 0.14, 0.09, h + 0.14, "#fffaf0", "m", 0.02).pane(x - w / 2, y + 0.067, z, w, h, m.lit ? "wi" : "gl", m.lit ? "#ffffff" : "#8fb8d4");
  b.box(x - 0.02, y + 0.06, z, 0.04, 0.03, h, "#fffaf0", "m", 0).box(x - w / 2, y + 0.06, z + h * 0.55, w, 0.03, 0.04, "#fffaf0", "m", 0);
  for (const s of [-1, 1]) {
    const u = x + s * (w * 0.75 + 0.1);
    b.box(u - w / 4, y, z - 0.04, w / 2, 0.06, h + 0.08, c, "wv", 0.02);
    for (let i = 0; i < 4; i++) b.box(u - w / 4 + 0.05, y + 0.055, z + 0.06 + (i * h) / 4, w / 2 - 0.1, 0.02, h / 4 - 0.07, shade(c, 0.86), "wv", 0);
  }
  b.box(x - w / 2 - 0.06, y + 0.04, z - 0.2, w + 0.12, 0.18, 0.13, c, "wv", 0.02);
  for (let i = 0; i < 6; i++) b.sph(x - w / 2 + 0.06 + (i * (w - 0.12)) / 5, y + 0.13, z - 0.04, 0.075, m.snow ? "#ffffff" : BLOOMS[i % 5], m.snow ? "sn" : "m", 1, 1, 1, 6);
  if (m.lit) b.halo(x, y + 0.3, z + h / 2, w * 2.4, "#7a4a1c");
}

const chair = (b, x, y, r, c) =>
  b.at(x, y, 0, r, 1, () => {
    b.box(-0.17, -0.16, 0.34, 0.34, 0.32, 0.045, c, "wv", 0.01).box(-0.17, -0.18, 0.4, 0.34, 0.04, 0.34, c, "wv", 0.01);
    for (const [u, v] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]]) b.rod([u, v, 0], [u, v, 0.35], 0.018, IRON);
  });
function table(b, m, x, y, c, shaded) {
  b.cyl(x, y, 0.02, 0.2, 0.22, 0.03, IRON, "m", 14).cyl(x, y, 0, 0.03, 0.03, 0.58, IRON, "m", 8).cyl(x, y, 0.57, 0.36, 0.36, 0.04, "#f4eee0", "m", 20).tor(x, y, 0.59, 0.36, 0.022, BRASS, Math.PI / 2, "me");
  chair(b, x - 0.62, y, -1, c);
  chair(b, x + 0.62, y, 1, c);
  b.cyl(x + 0.14, y + 0.12, 0.61, 0.05, 0.035, 0.08, "#ffffff", "gl", 10).cyl(x - 0.13, y - 0.1, 0.61, 0.05, 0.035, 0.08, "#ffffff", "gl", 10);
  if (!shaded) return b.cyl(x, y, 0.61, 0.04, 0.05, 0.13, "#4a90d9", "gl", 8).sph(x, y, 0.8, 0.08, "#ff6f7d", "m", 1, 1, 1, 6);
  b.cyl(x, y, 0.6, 0.025, 0.025, 1.35, "#8a5a35", "m", 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832 + 0.39,
      e = ((i + 1) / 8) * 6.2832 + 0.39,
      R = 0.92;
    b.poly([[x + Math.cos(a) * R, y + Math.sin(a) * R, 1.68], [x, y, 2.08], [x + Math.cos(e) * R, y + Math.sin(e) * R, 1.68]], i % 2 ? shaded : "#fff6e2");
    b.poly([[x + Math.cos(e) * R, y + Math.sin(e) * R, 1.68], [x, y, 2.08], [x + Math.cos(a) * R, y + Math.sin(a) * R, 1.68]], i % 2 ? shaded : "#fff6e2");
  }
  b.sph(x, y, 2.1, 0.05, BRASS, "me");
}
/** A string of bulbs from one post to another, sagging. */
function garland(b, p, q, sag = 0.5, n = 12) {
  const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - Math.sin(t * Math.PI) * sag];
  for (let i = 0; i < n; i++) b.rod(at(i / n), at((i + 1) / n), 0.012, "#2a2d3a", "m", 4);
  for (let i = 1; i < n; i++) {
    const [x, y, z] = at(i / n);
    b.sph(x, y, z - 0.07, 0.062, ["#ffd98a", "#ffd98a", "#ff8f6b", "#ffd98a", "#8fe0b0"][i % 5], "on", 1, 1, 1.2, 7).halo(x, y, z - 0.07, 0.6, "#6a4a1c");
  }
}
const post = (b, x, y, h = 2.7) => b.cyl(x, y, 0, 0.05, 0.07, h, "#7a4a2c", "wv", 8).sph(x, y, h + 0.04, 0.08, BRASS, "me");

/** The badge of the club (public/icons/icon-512.png), its heart and its five friends: sage laid in pale stone, that glows a little at night. */
function badge(b, m, x, y) {
  const SAGE = m.lit ? "#a5dcbc" : "#8fbfa2",
    K = 1.26 / 164,
    // Upright for whoever looks from where the view starts (engine/space.js).
    UP = -Math.PI * 0.75;
  b.cyl(x, y, 0.05, 2.05, 2.05, 0.045, STONE, "st", 56).cyl(x, y, 0.06, 1.84, 1.84, 0.05, "#c9a878", "m", 56).cyl(x, y, 0.07, 1.78, 1.78, 0.05, "#f1e7d3", "st", 56);
  /** Its outline a little wider and darker first, as on the icon; then itself. */
  for (const [heart, friend, arm, z, c, k] of [[72, 40, 20, 0.13, "#5f8d78", "m"], [52, 28, 9, 0.15, SAGE, m.lit ? "on" : "m"]]) {
    b.cyl(x, y, z - 0.03, heart * K, heart * K, 0.034, c, k, 36);
    for (let i = 0; i < 5; i++) {
      const a = UP + i * Math.PI * 0.4,
        [u, v] = [Math.cos(a), Math.sin(a)],
        [p, q, w] = [30 * K, 164 * K, arm * K];
      b.cyl(x + u * q, y + v * q, z - 0.03, friend * K, friend * K, 0.034, c, k, 24);
      b.poly([[p, -w], [q, -w], [q, w], [p, w]].map(([l, s]) => [x + u * l - v * s, y + v * l + u * s, z]), c, k);
    }
  }
  if (m.lit) b.halo(x, y, 0.5, 4, "#1c3a2c").pool(x - 2.2, y - 2.2, 0.17, 4.4, 4.4, "#1c3a2c");
}
export function centre(b, m) {
  // The ground: brick laid flat, a border of stone, and in the middle the badge of the club.
  for (let x = -8; x < 8; x += 4) for (let y = -8; y < 8; y += 4) b.box(x, y, -0.05, 4, 4, 0.11, m.snow ? "#e3e7f0" : "#cdbfa6", m.snow ? "sn" : "st", 0);
  for (let x = -5; x < 7; x += 2) for (let y = -1; y < 7; y += 2) b.box(x + 0.02, y + 0.02, 0.02, 1.96, 1.96, 0.065, (((x + 5) / 2 + (y + 1) / 2) | 0) % 2 ? "#b4654a" : "#a95a41", "br", 0.01);
  badge(b, m, 1.4, 2.7);
  palace(b, m);
  // The shops stand along the west side, their windows to the square, where one always sees them.
  const front = (y, o, dress, back) => b.at(-6.45, y, 0.05, -1, 1, () => shop(b, m, o, dress, back));
  front(-0.78, { w: 3.1, wall: "#dfe6dc", front: "#3f6f8a", awn: ["#f2b632", "#fffaf0"], roof: "#3f6f8a" }, (y) => {
    // A spanner and a hammer crossed over the door; a ladder, and a crate of things to give outside.
    const steel = "#c9ced8";
    b.rod([-0.32, y + 0.14, 2.36], [0.26, y + 0.14, 2.86], 0.045, steel, "me", 8).tor(0.33, y + 0.14, 2.92, 0.1, 0.04, steel, 0, "me", 4.4).tor(-0.37, y + 0.14, 2.31, 0.07, 0.03, steel, 0, "me");
    b.rod([0.34, y + 0.2, 2.32], [-0.24, y + 0.2, 2.84], 0.042, "#a8703f", "wv", 8).at(-0.27, y + 0.2, 2.86, 0, 1, () => b.box(-0.2, -0.07, -0.02, 0.36, 0.14, 0.15, "#5a5f6c", "me", 0.03));
    for (const s of [-1, 1]) b.rod([-1.18 + s * 0.17, y + 0.62, 0], [-1.18 + s * 0.13, y + 0.16, 1.75], 0.03, "#c08a4e", "wv", 6);
    for (let i = 0; i < 6; i++) b.rod([-1.33, y + 0.58 - i * 0.075, 0.2 + i * 0.27], [-1.03, y + 0.58 - i * 0.075, 0.2 + i * 0.27], 0.02, "#c08a4e", "wv", 6);
    b.box(0.82, y + 0.28, 0, 0.74, 0.5, 0.36, "#a8703f", "wv", 0.02).sph(1.02, y + 0.5, 0.42, 0.15, "#ff8a6b", "m", 1, 1, 1, 10).box(1.16, y + 0.4, 0.3, 0.13, 0.26, 0.3, "#4a90d9", "m", 0.02).box(1.32, y + 0.4, 0.3, 0.1, 0.26, 0.24, "#e8b33a", "m", 0.02).cyl(1.0, y + 0.36, 0.3, 0.02, 0.02, 0.42, "#7a5230", "m", 6).sph(1.0, y + 0.36, 0.74, 0.06, "#8fbfa2");
  }, (y) => {
    // The workshop goes on outside: its wood is stacked under a small roof, its tools hang on the wall.
    shuttered(b, m, 0.76, y, 1.98, 0.54, 0.74, "#3f6f8a");
    shuttered(b, m, -0.76, y, 1.98, 0.54, 0.74, "#3f6f8a");
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r % 2); i++) {
      const u = -1.3 + (r % 2) * 0.1 + i * 0.2;
      b.rod([u, y + 0.02, 0.28 + r * 0.175], [u, y + 0.36, 0.28 + r * 0.175], 0.092, ["#9a6b3f", "#86592f"][(i + r) % 2], "wv", 8).rod([u, y + 0.355, 0.28 + r * 0.175], [u, y + 0.37, 0.28 + r * 0.175], 0.07, "#e2bd86", "m", 8);
    }
    b.slab([[-1.5, y, 1.36], [-0.14, y, 1.36], [-0.14, y + 0.48, 1.14], [-1.5, y + 0.48, 1.14]].reverse(), -0.05, m.snow ? "#ffffff" : "#3f6f8a", m.snow ? "sn" : "wv", "#8a5a35");
    for (const u of [-1.46, -0.18]) b.box(u - 0.03, y + 0.38, 0.05, 0.06, 0.06, 1.12, "#8a5a35", "wv", 0.01);
    b.box(0.14, y, 0.62, 1.26, 0.04, 0.9, "#c99a5f", "wv", 0.02);
    b.rod([0.36, y + 0.08, 0.74], [0.36, y + 0.08, 1.24], 0.03, "#a8703f", "wv", 6).box(0.24, y + 0.05, 1.2, 0.24, 0.08, 0.11, "#5a5f6c", "me", 0.02);
    b.rod([0.68, y + 0.08, 0.76], [0.68, y + 0.08, 1.2], 0.028, "#c9ced8", "me", 6).tor(0.68, y + 0.08, 1.28, 0.075, 0.03, "#c9ced8", 0, "me", 4.4);
    b.slab([[0.92, y + 0.07, 0.8], [1.02, y + 0.07, 0.8], [1.16, y + 0.07, 1.34], [0.92, y + 0.07, 1.34]], 0.015, "#d9dde6", "me").box(0.95, y + 0.05, 1.3, 0.16, 0.06, 0.14, "#d9443f", "m", 0.03);
    b.cyl(1.24, y + 0.24, 0.05, 0.15, 0.13, 0.36, "#8aa0ad", "me", 12);
  });
  front(2.5, { w: 3.3, wall: "#f0e2c4", front: "#2f6b58", awn: ["#7fb59a", "#fff6e2"], roof: "#4b5a70", over: 0.06 }, (y) => {
    // A cup, large, over the door; and books, in the window and on a crate outside.
    b.cyl(0, y + 0.16, 2.34, 0.24, 0.16, 0.3, "#ffffff", "gl", 18).cyl(0, y + 0.16, 2.635, 0.205, 0.205, 0.025, "#8a5a24", "m", 18).tor(0.27, y + 0.16, 2.5, 0.09, 0.03, "#ffffff", 0, "gl").cyl(0, y + 0.16, 2.31, 0.33, 0.28, 0.035, "#ffffff", "gl", 20);
    const books = ["#d9443f", "#e8b33a", "#4a90d9", "#8f57c9", "#4fae76", "#f0e2c4"];
    b.box(-1.55, y + 0.24, 0, 0.62, 0.36, 0.5, "#8a5a35", "wv", 0.02);
    for (let i = 0; i < 5; i++) b.box(-1.5 + i * 0.11, y + 0.3, 0.44, 0.09, 0.24, 0.26 + (i % 3) * 0.05, books[i], "m", 0.01);
    for (let i = 0; i < 4; i++) b.box(1.08 - (i % 2) * 0.04, y + 0.28, i * 0.09, 0.44, 0.32, 0.085, books[(i + 2) % 6], "m", 0.01);
  }, (y) => {
    // Roses climb up to the windows, and a teapot pours over the wall.
    shuttered(b, m, 0.86, y, 1.98, 0.62, 0.74, "#2f6b58");
    shuttered(b, m, -0.86, y, 1.98, 0.62, 0.74, "#2f6b58");
    const wood = "#fffaf0";
    for (let i = 0; i < 6; i++) b.box(-1.52 + i * 0.22, y, 0.2, 0.035, 0.05, 1.5, wood, "wv", 0);
    for (let i = 0; i < 5; i++) b.box(-1.56, y + 0.03, 0.34 + i * 0.3, 1.2, 0.03, 0.035, wood, "wv", 0);
    climber(b, m, -1.6, -0.3, 1.75, y + 0.02, ["#ff8fb0", "#ff6f7d", "#ffd9e4"], 90);
    b.box(0.02, y, 0.62, 1.44, 0.05, 1, "#2f6b58", "wv", 0.03).box(0.08, y + 0.03, 0.68, 1.32, 0.03, 0.88, "#f7efdc", "m", 0.02);
    b.sph(0.62, y + 0.06, 1.12, 0.24, "#7fb59a", "gl", 1.1, 0.22, 0.9, 16).sph(0.62, y + 0.08, 1.35, 0.045, BRASS, "me").tor(0.34, y + 0.07, 1.13, 0.12, 0.028, "#7fb59a", 0, "gl");
    b.rod([0.82, y + 0.08, 1.06], [1.04, y + 0.08, 1.3], 0.036, "#7fb59a", "gl", 8);
    b.cyl(1.16, y + 0.1, 0.78, 0.13, 0.09, 0.16, "#ffffff", "gl", 14).tor(1.3, y + 0.1, 0.87, 0.045, 0.016, "#ffffff", 0, "gl");
    for (let i = 0; i < 3; i++) b.sph(1.1 + i * 0.06, y + 0.07, 1.04 + i * 0.09, 0.026, "#8a5a24", "m", 1, 0.4, 1, 6);
    planter(b, m, 0.74, y + 0.02, 1.4);
  });
  front(5.9, { w: 3.3, wall: "#7b4436", front: "#1c2438", awn: ["#b32636", "#16203a"], roof: "#39323f" }, (y) => {
    // A die and two cards over the door, edged with light.
    b.box(-0.42, y + 0.06, 2.3, 0.44, 0.3, 0.44, "#fff6e2", "gl", 0.06);
    for (const [u, v] of [[-0.11, -0.11], [0.11, 0.11], [0, 0], [-0.11, 0.11], [0.11, -0.11]]) b.sph(-0.2 + u, y + 0.362, 2.52 + v, 0.036, "#1c2438", "m", 1, 0.3, 1, 8);
    b.box(0.1, y + 0.1, 2.31, 0.3, 0.03, 0.42, "#ffffff", "m", 0.02).box(0.24, y + 0.15, 2.33, 0.3, 0.03, 0.42, "#ffffff", "m", 0.02).sph(0.39, y + 0.19, 2.54, 0.07, "#d9443f", "m", 1, 0.3, 1.2, 8);
    for (const s of [-1, 1]) b.rod([s * 1.35, y + 0.13, 0.3], [s * 1.35, y + 0.13, 1.86], 0.028, s < 0 ? "#ff5fa8" : "#58e0ff", "on", 6);
    b.rod([-1.35, y + 0.13, 1.88], [1.35, y + 0.13, 1.88], 0.028, "#ffcf5a", "on", 6);
  }, (y) => {
    // A hand of cards painted across the wall, a target, and the barrels of the cellar.
    shuttered(b, m, 0.98, y, 1.98, 0.56, 0.74, "#1c2438");
    shuttered(b, m, -0.98, y, 1.98, 0.56, 0.74, "#1c2438");
    const RED = "#d9443f",
      INK = "#1c2438";
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.27,
        [c, d] = [Math.cos(a), Math.sin(a)],
        at = (u, v) => [0.45 + u * c + v * d, y + 0.02 + i * 0.012, 0.32 + v * c - u * d],
        face = (u, v, W, H) => [at(u - W, v - H), at(u + W, v - H), at(u + W, v + H), at(u - W, v + H)];
      b.slab(face(0, 1.02, 0.27, 0.4), 0.02, i % 2 ? "#fff6e2" : "#ffffff", "m");
      const [p, , q] = [at(0, 1.02), 0, at(0, 1.3)],
        ink = i % 2 ? RED : INK;
      b.sph(p[0], p[1] + 0.02, p[2], 0.1, ink, "m", 1, 0.2, 1.15, 8).sph(q[0], q[1] + 0.02, q[2], 0.036, ink, "m", 1, 0.3, 1, 6);
    }
    for (const [r, c] of [[0.36, INK], [0.3, "#fff6e2"], [0.23, RED], [0.15, "#fff6e2"], [0.07, RED]])
      b.poly(Array.from({ length: 24 }, (_, i) => [-1.08 + Math.cos(-i * 0.2618) * r, y + 0.05 + (0.36 - r) * 0.12, 1.32 + Math.sin(-i * 0.2618) * r]), c);
    for (const [u, v, z] of [[-1.28, 0.28, 0.05], [-0.72, 0.28, 0.05]]) {
      b.cyl(u, y + v, z, 0.19, 0.19, 0.17, "#8a5a35", "wv", 14).cyl(u, y + v, z + 0.17, 0.235, 0.19, 0.17, "#9a6b3f", "wv", 14).cyl(u, y + v, z + 0.34, 0.19, 0.235, 0.17, "#8a5a35", "wv", 14);
      for (const k of [0.07, 0.42]) b.tor(u, y + v, z + k, 0.205, 0.018, "#5a5f6c", Math.PI / 2, "me");
      if (m.snow) b.cyl(u, y + v, z + 0.51, 0.17, 0.19, 0.05, "#ffffff", "sn", 12);
    }
    for (const s of [-1, 1]) b.rod([s * 1.5, y + 0.05, 0.3], [s * 1.5, y + 0.05, 2.9], 0.024, s < 0 ? "#58e0ff" : "#ff5fa8", "on", 6);
  });
  // The two terraces, a chair on either side of each table; and bulbs from post to post.
  const tone = { the: "#2f7a5f", bar: "#a83440" },
    shade2 = { the: "#7fb59a", bar: "#c9403a" };
  for (const s of SEATS) if (s.side < 0) table(b, m, s.tx - 21, s.ty - 21, tone[s.z], s.shaded && shade2[s.z]);
  const P = [[-4.05, 0.62], [-0.72, 0.62], [-4.05, 4.5], [-0.72, 4.5], [-4.05, 7.9], [-0.72, 7.9]],
    z = 2.72;
  P.forEach(([x, y]) => post(b, x, y));
  for (const [i, j, sag, n] of [[0, 1, 0.35, 10], [0, 2, 0.4, 11], [1, 3, 0.4, 11], [2, 3, 0.35, 10], [2, 4, 0.36, 10], [3, 5, 0.36, 10], [4, 5, 0.35, 10], [1, 2, 0.5, 14], [3, 4, 0.5, 14]]) garland(b, [...P[i], z], [...P[j], z], sag, n);
  // Two trees in their tubs on either side of the steps, lamps, a bench.
  for (const s of [-1, 1]) {
    const x = s * 3.35;
    b.box(x - 0.42, -1.9, 0.05, 0.84, 0.84, 0.42, STONE, "st").cyl(x, -1.48, 0.4, 0.07, 0.1, 0.7, "#7a5230", "m", 8);
    for (const [u, v, h, r] of [[0, 0, 1.45, 0.52], [0.26, 0.1, 1.25, 0.34], [-0.25, -0.08, 1.27, 0.35], [0.05, 0.26, 1.2, 0.32]]) b.sph(x + u, -1.48 + v, h, r, m.snow ? "#dfeaf0" : "#5fa757", "m", 1, 1, 0.92, 9);
  }
  for (const [x, y] of [[-2.4, -1.1], [2.4, -1.1], [6.6, 6.6]]) lampPost(b, x, y, m.lit);
  b.at(6.5, 5, 0, 1, 1, () => b.box(-0.7, -0.2, 0.36, 1.4, 0.42, 0.06, "#a8703f", "wv").box(-0.65, -0.24, 0.42, 1.3, 0.06, 0.36, "#a8703f", "wv").box(-0.6, -0.15, 0, 0.08, 0.3, 0.36, IRON).box(0.52, -0.15, 0, 0.08, 0.3, 0.36, IRON));
}
