import * as T from "three";
import { WINGS } from "../domain/wings";
import { Batch, DG, rand, shade } from "./bricks";
import { obelisks, wayOut } from "./exit";
import { ogive, WALLS } from "./greathall";
import { DARK, GOLD, manor } from "./manor";
import { world } from "./state";
import { blaze, brazier, canvas, glow, painted } from "./temple";
import { emptyRoom, worksite } from "./worksite";

/**
 * What waits for an idea, and can already be walked through: behind each founder's door a great temple with nothing in it,
 * and the rooms the museum doesn't use yet. They are scenes of the museum: -10 to -13 by the founder's seat, -20 and after.
 */
const [FIRST, ROOM] = [-10, -20];
export const shellOf = (seat) => FIRST - seat;
export const emptyRoomAt = (k) => ROOM - k;
const here = () => (world.scene.t == "musee" ? world.scene.i : 0);
/** The seat of the temple I am in, the number of the empty room I am in; or null. */
export const inShell = (i = here()) => (i <= FIRST && i > FIRST - 4 ? FIRST - i : null);
export const inEmptyRoom = (i = here()) => (i <= ROOM ? ROOM - i : null);
/** Whoever the signs let through, and the founder whose wing it is. */
export const mayPass = (seat) => world.builder || world.founders.some((f) => f.seat == seat && f.id == world.me?.id);

const [W, L, HIGH] = [22, 24, 7.6];
export const SHELL_ENTRY = [10, 20];
/** Pale stone, each in the light of its own colour. */
const STONES = ["#dfe5ef", "#e6e8d8", "#efe0bf", "#ecdcd2"];
const LIGHTS = ["#a9cdff", "#d6f3b4", "#ffd27a", "#ffb39a"];
const COLUMNS = [5.4, 9.9, 14.4, 18.9];
const FIRES = [[7.7, 5.8], [14.3, 5.8], [7.4, 21.4], [14.6, 21.4]];
const DOOR = { w: 2.8, high: 4.3 };

/** The outline of a window, its foot at `z`. */
const pointed = (g, x, z, w, s, t) => {
  g.beginPath();
  ogive(w, s, t).forEach(([u, v], i) => (i ? g.lineTo(x + u, -z - v) : g.moveTo(x + u, -z - v)));
  g.closePath();
};
/** A wall `l` long: courses of pale stone, its foot and its cornice in the colour of the wing, plain hangings; `windows`: [middle, width, height]. */
function wall(l, seat, windows, hangings) {
  const k = 64,
    [c, g] = canvas(Math.round(l * k), Math.round(HIGH * k)),
    { field } = WINGS.find((w) => w.seat == seat),
    row = (y, h, col) => ((g.fillStyle = col), g.fillRect(0, -y - h, l, h));
  world.seed = 40 + seat;
  g.setTransform(k, 0, 0, k, 0, HIGH * k);
  row(0, HIGH, shade(STONES[seat], 0.6));
  for (let j = 0; j < 11; j++)
    for (let x = -rand(); x < l; ) {
      const w = 1 + rand() * 0.9;
      g.fillStyle = shade(STONES[seat], 0.7 + rand() * 0.12);
      g.fillRect(x + 0.012, -(j + 1) * 0.7 + 0.012, w - 0.024, 0.676);
      x += w;
    }
  for (const [y, h, col] of [[0, 1.05, shade(field, 0.62)], [1.05, 0.07, GOLD], [1.2, 0.05, field], [6.15, 0.06, GOLD], [6.25, 1.35, shade(field, 0.62)], [6.4, 0.04, GOLD], [7.35, 0.06, GOLD]]) row(y, h, col);
  // Under the cornice, small arches one after the other, and nothing in them.
  for (let x = 0.4; x < l; x += 0.8) {
    pointed(g, x, 6.5, 0.56, 0.4, 0.74);
    g.fillStyle = shade(field, 0.4);
    g.fill();
    g.strokeStyle = GOLD;
    g.lineWidth = 0.025;
    g.stroke();
  }
  for (const x of hangings) {
    const cloth = (m, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x - 0.5 + m, -5.8 + m * 0.6);
      g.lineTo(x + 0.5 - m, -5.8 + m * 0.6);
      g.lineTo(x + 0.5 - m, -2.1 - m);
      g.lineTo(x, -1.7 - m * 1.4);
      g.lineTo(x - 0.5 + m, -2.1 - m);
      g.fill();
    };
    g.fillStyle = "rgba(20,12,24,.28)";
    g.fillRect(x - 0.42, -5.7, 1, 3.8);
    cloth(0, GOLD);
    cloth(0.05, field);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.13)";
      g.fillRect(x - 0.45 + i * 0.18, -5.76, 0.18, 3.68);
    }
    // Where the arms will be.
    g.strokeStyle = GOLD;
    g.lineWidth = 0.035;
    g.beginPath();
    g.arc(x, -4.3, 0.3, 0, 7);
    g.stroke();
  }
  // The embrasure of each window, and what its light does around it.
  for (const [x, w, t] of windows) {
    pointed(g, x, 1.5, w + 0.5, t * 0.6, t + 0.3);
    g.fillStyle = shade(STONES[seat], 1.08);
    g.fill();
    pointed(g, x, 1.62, w + 0.2, t * 0.6, t + 0.12);
    g.fillStyle = shade(field, 0.5);
    g.fill();
  }
  const q = g.createLinearGradient(0, -HIGH, 0, 0);
  for (const [t, a] of [[0, 0.62], [0.45, 0.1], [0.8, 0.12], [1, 0.5]]) q.addColorStop(t, `rgba(14,10,26,${a})`);
  g.fillStyle = q;
  g.fillRect(0, -HIGH, l, HIGH);
  g.globalCompositeOperation = "lighter";
  const rgb = [1, 3, 5].map((i) => parseInt(LIGHTS[seat].slice(i, i + 2), 16)).join();
  for (const [x, w, t] of windows) glow(g, x, -1.7 - t * 0.5, w + 2.2, rgb, 0.34);
  return sheetOf(c, l, HIGH);
}
/** On the unit square, for the picture to go with the scene (village.js, `discard`). */
const sheetOf = (c, w, h) => {
  const m = new T.Mesh(DG, painted(c, { side: T.FrontSide }));
  m.scale.set(w, h, 1);
  m.receiveShadow = true;
  return m;
};
/** Leaded glass, lit from behind, of one colour only: its picture is still to be found. */
function pane(seat, w, t) {
  const [c, g] = canvas(128, Math.round((128 * t) / w)),
    { field } = WINGS.find((q) => q.seat == seat),
    k = 128 / w;
  world.seed = 70 + seat;
  g.setTransform(k, 0, 0, k, 64, c.height);
  pointed(g, 0, 0, w, t * 0.6, t);
  g.clip();
  const tints = [LIGHTS[seat], shade(LIGHTS[seat], 0.9), shade(field, 1.5), shade(field, 1.2), "#fff4d8"];
  const s = w / 5;
  for (let y = 0, j = 0; y < t; y += s, j++)
    for (let i = -3; i <= 3; i++) {
      const x = (i + (j % 2) / 2) * s;
      g.fillStyle = tints[(rand() * tints.length) | 0];
      g.beginPath();
      g.moveTo(x, -y - s * 1.6);
      g.lineTo(x + s / 2, -y - s * 0.5);
      g.lineTo(x, -y + s * 0.6);
      g.lineTo(x - s / 2, -y - s * 0.5);
      g.closePath();
      g.fill();
      g.strokeStyle = "#2a2230";
      g.lineWidth = s * 0.09;
      g.stroke();
    }
  g.fillStyle = "#fff8e6";
  g.beginPath();
  g.arc(0, -t * 0.56, w * 0.27, 0, 7);
  g.fill();
  g.strokeStyle = GOLD;
  g.lineWidth = w * 0.05;
  g.stroke();
  const map = new T.CanvasTexture(c);
  map.encoding = T.sRGBEncoding;
  return new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, toneMapped: false, color: "#e9e4da" });
}
function ground(seat) {
  const k = 60,
    [c, g] = canvas(W * k, L * k),
    { field } = WINGS.find((w) => w.seat == seat);
  world.seed = 90 + seat;
  g.scale(k, k);
  for (let x = 0; x < W; x += 2)
    for (let y = 0; y < L; y += 2) {
      g.fillStyle = shade((x + y) % 4 ? STONES[seat] : field, ((x + y) % 4 ? 0.5 : 0.46) + rand() * 0.09);
      g.fillRect(x, y, 2, 2);
      // The veins of the marble.
      for (let i = 0; i < 4; i++) {
        g.strokeStyle = `rgba(${rand() < 0.6 ? "255,255,255" : "20,14,30"},${0.05 + rand() * 0.12})`;
        g.lineWidth = 0.01 + rand() * 0.025;
        g.beginPath();
        g.moveTo(x + rand() * 2, y);
        g.bezierCurveTo(x + rand() * 2, y + 0.6, x + rand() * 2, y + 1.3, x + rand() * 2, y + 2);
        g.stroke();
      }
      g.strokeStyle = shade(GOLD, 0.62);
      g.lineWidth = 0.03;
      g.strokeRect(x, y, 2, 2);
    }
  for (const [q, col] of [[1.75, GOLD], [1.66, shade(field, 0.5)], [1.42, GOLD], [1.36, field], [1, shade(field, 0.86)]]) {
    g.fillStyle = col;
    g.fillRect(W / 2 - q, 4.4, 2 * q, L - 4.4);
  }
  // A great medallion, empty.
  for (const [r, col] of [[3.7, GOLD], [3.6, shade(field, 0.5)], [3.2, GOLD], [3.12, shade(STONES[seat], 0.62)], [2.2, GOLD], [2.14, shade(field, 0.62)]]) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(W / 2, 14, r, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832;
    g.fillStyle = i % 2 ? GOLD : shade(field, 1.3);
    g.beginPath();
    g.arc(W / 2 + Math.cos(a) * 3.4, 14 + Math.sin(a) * 3.4, 0.09, 0, 7);
    g.fill();
  }
  for (const x of [6, 16]) for (const y of COLUMNS) glow(g, x, y, 1.5, "20,12,30", 0.6);
  const q = g.createRadialGradient(W / 2, 12, 6, W / 2, 12, 17);
  q.addColorStop(0, "rgba(10,6,18,0)");
  q.addColorStop(1, "rgba(10,6,18,.78)");
  g.fillStyle = q;
  g.fillRect(0, 0, W, L);
  g.globalCompositeOperation = "lighter";
  const rgb = [1, 3, 5].map((i) => parseInt(LIGHTS[seat].slice(i, i + 2), 16)).join();
  glow(g, W / 2, 3.4, 6, rgb, 0.3);
  for (const y of [3.6, 7.8, 16.2, 20.4]) for (const x of [1.6, W - 1.6]) glow(g, x, y, 3.4, rgb, 0.34);
  for (const [x, y] of FIRES) glow(g, x, y, 2.8, "255,140,50", 0.46);
  return sheetOf(c, W, L);
}
/** Round, square, in a bundle: each temple has its own. */
function column(b, x, y, seat, field) {
  const stone = STONES[seat],
    foot = shade(stone, 0.72),
    shaft = (r0, r1, z, h, col, kind = "m") => (seat % 3 == 1 ? b.box(x - r0, y - r0, z, 2 * r0, 2 * r0, h, col, kind, 0.05) : b.cyl(x, y, z, r1, r0, h, col, kind, 24));
  shaft(0.86, 0.82, 0, 0.24, foot);
  shaft(0.72, 0.7, 0.24, 0.12, GOLD, "me");
  shaft(0.52, 0.46, 0.36, 4.5, seat % 3 == 1 ? shade(field, 1.1) : stone);
  if (seat % 3 == 1) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.cyl(x + u * 0.5, y + v * 0.5, 0.36, 0.1, 0.1, 4.5, stone, "m", 12);
  else for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832,
      r = seat % 3 == 2 ? 0.53 : 0.5;
    // Straight, or winding around it.
    const n = seat % 3 == 2 ? 9 : 1,
      at = (t) => [x + Math.cos(a + (n > 1 ? t * 2.6 : 0)) * (r - t * 0.05), y + Math.sin(a + (n > 1 ? t * 2.6 : 0)) * (r - t * 0.05), 0.5 + t * 4.3];
    for (let j = 0; j < n; j++) b.rod(at(j / n), at((j + 1) / n), 0.06, i % 2 ? shade(stone, 0.8) : field, "m", 5);
  }
  for (const z of [0.5, 2.5, 4.62]) shaft(0.6, 0.58, z, 0.09, GOLD, "me");
  shaft(0.55, 0.95, 4.86, 0.7, shade(field, 0.9));
  shaft(0.98, 0.98, 5.56, 0.12, GOLD, "me");
  b.box(x - 0.8, y - 0.8, 5.68, 1.6, 1.6, 0.34, foot, "m", 0.05);
}
/** On the side: another room, whose door has no leaves yet. */
function bay(seat, field) {
  const b = new Batch(),
    arch = worksite(b, DOOR.w, DOOR.high, field),
    line = ogive(DOOR.w * 1.1, DOOR.high * 0.58, DOOR.high + 0.12, 12);
  for (let i = 0; i + 1 < line.length; i++) {
    const at = ([x, z], y) => [x, y, z];
    b.rod(at(line[i], 0.12), at(line[i + 1], 0.12), 0.22, shade(STONES[seat], 0.94), "m", 10).rod(at(line[i], 0.3), at(line[i + 1], 0.3), 0.07, GOLD, "me", 8);
  }
  const g = b.group(),
    room = emptyRoom(arch, { tone: field, n: seat + 3, w: 7, h: 5.4, d: 7 });
  room.position.z = 0.14;
  g.add(room);
  return g;
}
/** What the workers left: the plans on their trestles, a ladder, crates, pots of that colour. */
function tools(b, x, y, field) {
  for (const u of [0.25, 2.15]) for (const s of [-1, 1]) b.rod([x + u, y + 0.5 + s * 0.42, 0], [x + u, y + 0.5, 0.92], 0.05, "#8a5f34", "m", 6);
  b.box(x, y, 0.92, 2.4, 1, 0.07, "#c99a5f", "wv", 0.02).box(x + 0.3, y + 0.14, 0.99, 1.5, 0.72, 0.012, "#2f63b8", "m", 0);
  for (const [u, v, w, d] of [[0.42, 0.24, 1.26, 0.02], [0.42, 0.74, 1.26, 0.02], [0.42, 0.24, 0.02, 0.52], [1.66, 0.24, 0.02, 0.52], [0.95, 0.24, 0.02, 0.52]]) b.box(x + u, y + v, 1.003, w, d, 0.004, "#dbe8ff", "on", 0);
  b.cyl(x + 2.1, y + 0.3, 0.99, 0.09, 0.08, 0.2, "#f0e6d2", "m", 12).rod([x + 1.95, y + 0.7, 1.02], [x + 2.25, y + 0.6, 1.02], 0.02, "#e8a13a", "m", 6);
  b.cyl(x - 0.5, y + 0.4, 0, 0.2, 0.17, 0.32, "#8d97a6", "me", 14).cyl(x - 0.5, y + 0.4, 0.27, 0.18, 0.18, 0.03, field, "m", 14);
}
const crate = (b, x, y, z, s) => b.box(x, y, z, s, s, s, "#b98650", "wv", 0.02).box(x - 0.02, y + s * 0.42, z - 0.005, s + 0.04, s * 0.16, s + 0.02, "#8a5f34", "wv", 0.01);
const ladder = (b, [x0, y0], [x1, y1], high) => {
  for (const s of [-0.24, 0.24]) b.rod([x0 + s, y0, 0], [x1 + s * 0.8, y1, high], 0.045, "#8a5f34", "m", 6);
  for (let i = 1; i < high / 0.42; i++) {
    const t = (i * 0.42) / high;
    b.rod([x0 + (x1 - x0) * t - 0.24, y0 + (y1 - y0) * t, high * t], [x0 + (x1 - x0) * t + 0.24, y0 + (y1 - y0) * t, high * t], 0.03, "#b98650", "m", 5);
  }
};

export function shellScene(i) {
  const seat = inShell(i),
    wing = WINGS.find((w) => w.seat == seat),
    { field } = wing,
    b = new Batch(),
    G = [],
    bl = new Set(),
    walls = [];
  const shut = (x0, y0, x1, y1) => {
    for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) bl.add(x + "," + y);
  };
  b.cyl(W / 2, L / 2, -0.9, 90, 90, 0.5, shade(field, 0.16), "m", 48);
  const floor = ground(seat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(W / 2, 0, L / 2);
  G.push(floor);
  const small = pane(seat, 1.5, 4),
    great = pane(seat, 3.6, 4.9);
  // Three walls; one comes in from the south.
  for (const [x, y, a, l, windows, hangings, side] of [
    [W / 2, 0, 0, W, [[3.2, 1.5, 4], [W / 2, 3.6, 4.9], [W - 3.2, 1.5, 4]], [5.6, W - 5.6], false],
    [0, L / 2, Math.PI / 2, L, [3.6, 7.8, 16.2, 20.4].map((u) => [u, 1.5, 4]), [1.7, 5.7, 18.3, 22.3], true],
    [W, L / 2, -Math.PI / 2, L, [3.6, 7.8, 16.2, 20.4].map((u) => [u, 1.5, 4]), [1.7, 5.7, 18.3, 22.3], true],
  ]) {
    const g = new T.Group(),
      m = wall(l, seat, windows, hangings),
      q = new Batch();
    m.position.y = HIGH / 2;
    q.box(-l / 2 - 0.3, -0.4, -0.3, l + 0.6, 0.36, HIGH + 0.3, shade(field, 0.4), "m", 0.01).box(-l / 2, -0.4, HIGH, l, 0.75, 0.3, GOLD, "me", 0.05).box(-l / 2, -0.4, HIGH + 0.3, l, 0.9, 0.24, shade(STONES[seat], 0.8), "m", 0.05);
    g.add(m, q.group());
    for (const [u, w, t] of windows) {
      const p = new T.Mesh(DG, w > 2 ? great : small);
      p.scale.set(w, t, 1);
      p.position.set(u - l / 2, 1.7 + t / 2, 0.03);
      p.raycast = () => {};
      g.add(p);
    }
    if (side) g.add(bay(seat, field));
    g.position.set(x, 0, y);
    g.rotation.y = a;
    g.traverse((o) => (o.castShadow = false));
    G.push(g);
    walls.push({ x, y, n: [Math.sin(a), Math.cos(a)], parts: [g] });
  }
  for (const x of [6, 16])
    for (const y of COLUMNS) {
      column(b, x, y, seat, field);
      shut(x - 0.5, y - 0.5, x + 0.5, y + 0.5);
    }
  // Up three steps, a pedestal and nobody on it.
  for (let n = 0; n < 3; n++) {
    const q = 3.4 - n * 0.55;
    b.box(W / 2 - q, 0, n * 0.2, 2 * q, 4.4 - n * 0.6, 0.2, shade(STONES[seat], 0.8 + n * 0.1), "m", 0.02).box(W / 2 - q, 4.4 - n * 0.6 - 0.05, n * 0.2 + 0.13, 2 * q, 0.07, 0.07, GOLD, "me", 0.01);
  }
  b.cyl(W / 2, 1.9, 0.6, 1.02, 1.12, 0.2, shade(field, 0.7), "gl", 32).cyl(W / 2, 1.9, 0.8, 0.86, 0.9, 0.62, STONES[seat], "m", 32).cyl(W / 2, 1.9, 1.42, 1.02, 0.96, 0.12, GOLD, "me", 32).cyl(W / 2, 1.9, 1.54, 0.94, 0.94, 0.03, shade(field, 1.1), "pl", 32);
  b.halo(W / 2, 1.9, 2.6, 5, shade(LIGHTS[seat], 0.4)).pool(W / 2 - 3, 1, 0.05, 6, 6, LIGHTS[seat]);
  shut(7.6, 0, 14.4, 4);
  for (const [x, y] of FIRES) {
    brazier(b, x, y);
    shut(x - 0.4, y - 0.4, x + 0.4, y + 0.4);
    const f = blaze(0.55);
    f.position.set(x, 1.18, y);
    G.push(f);
  }
  tools(b, 2.1, 17.9, field);
  shut(2, 18, 5, 19);
  ladder(b, [17.1, 10.9], [16.6, 9.95], 4.6);
  crate(b, 18.6, 18.2, 0, 0.9);
  crate(b, 19.5, 18.5, 0, 0.7);
  crate(b, 18.8, 18.4, 0.9, 0.55);
  shut(18.5, 18, 20.5, 19);
  G.push(b.group());
  const out = new Batch();
  out.at(W / 2, L, 0, 0, 1, () => obelisks(out, STONES[seat], shade(field, 0.6), field, LIGHTS[seat]));
  G.push(out.group());
  const plans = { t: "plans:" + wing.id, n: "Regarder les plans" };
  return {
    w: W, h: L, G, bl, walls, items: [],
    acts: [
      { x: 2.8, y: 19, rd: 2, ...plans },
      { x: W / 2 - 0.5, y: L - 1.3, t: "ville", n: "Retourner à l'Agora", rd: 1.7 },
    ],
    labs: [{ x: 3.3, y: 18.4, z: 1.9, n: "Les plans", t: plans.t, c: "zn", col: wing.glow, al: plans.n }],
    LT: [[W / 2, 3.2, 4.2, LIGHTS[seat], 1.2], [3, 12, 3.6, LIGHTS[seat]], [W - 3, 12, 3.6, LIGHTS[seat]], [W / 2, 19, 4.4, "#ffc98a"]],
    mood: { sky: shade(LIGHTS[seat], 1.05), low: shade(field, 0.9), day: 0.4, sun: "#fff0d8", shine: 0.42, lamp: 2.1, far: 16, fog: shade(field, 0.16) },
    dark: shade(field, 0.16),
    eye: () => ({ a: 0, p: 0.42, u: 0, d: 18.5 * Math.min(1.3, Math.max(1, (1.3 * world.height) / world.width)) }),
    name: "Un temple vide", exit: [W / 2 - 0.5, L - 1.1], ok: () => true, pass: () => true,
  };
}
/** Back in the Agora, in front of that door. */
export function shellWayOut(seat) {
  const { x, y, a } = WALLS[WINGS.find((w) => w.seat == seat).side];
  return [{ t: "agora" }, [Math.floor(x + Math.sin(a) * 2.6), Math.floor(y + Math.cos(a) * 2.6)]];
}

const [RW, RH] = [17, 12];
export const EMPTY_ENTRY = [8, 9];
/** A room of the museum before anything hangs there: its walls, bare hooks, what is needed to paint it. */
export function emptyRoomScene(tone) {
  const b = new Batch(),
    G = [],
    bl = new Set(["3,8", "4,8", "13,2", "14,2", "13,3", "1,2"]);
  manor(b, RW, RH, { tone, runner: false });
  // Frames that wait against the wall, bare.
  for (const [x, w, h] of [[4.4, 1.7, 1.3], [6.6, 1.2, 1.6], [8.6, 1.5, 1.1]]) {
    const lean = (u, z) => [x + u, 0.62 - z * 0.24, z];
    for (const [p, q] of [[[0, 0.05], [w, 0.05]], [[0, h], [w, h]], [[0, 0.05], [0, h]], [[w, 0.05], [w, h]]]) b.rod(lean(...p), lean(...q), 0.075, GOLD, "me", 4);
  }
  for (const x of [3, 6, 9, 12]) b.sph(x, 0.07, 3.6, 0.05, GOLD, "me");
  // The carpet is still rolled up.
  b.rod([9.4, 6.2, 0.24], [13.8, 5.4, 0.24], 0.24, "#8c1f33", "pl", 16).rod([9.36, 6.21, 0.24], [9.42, 6.2, 0.24], 0.16, GOLD, "pl", 14);
  tools(b, 2.9, 7.9, tone);
  ladder(b, [2, 2.6], [1.2, 0.4], 4.2);
  crate(b, 13.2, 2.1, 0, 0.95);
  crate(b, 14.2, 2.3, 0, 0.75);
  crate(b, 13.4, 2.3, 0.95, 0.6);
  b.pool(4, 2, 0.05, 9, 8, "#ffcf8a");
  b.rod([8.5, 5, 7], [8.5, 5, 4.3], 0.02, "#3a3340", "m", 5).sph(8.5, 5, 4.2, 0.13, "#ffe9b8", "on").halo(8.5, 5, 4.2, 2.6, "#a8702c");
  G.push(b.group(), wayOut("gallery", 8.5, RH).group());
  return {
    w: RW, h: RH, G, bl, items: [],
    acts: [{ x: 3.6, y: 9, rd: 2, t: "chantier", n: "Regarder les plans" }],
    labs: [
      { x: 8.5, y: 0.1, z: 6.1, n: "Une salle vide", c: "big" },
      { x: 4.1, y: 8.4, z: 1.9, n: "Les plans", t: "chantier", c: "zn", col: "#ffe2a0", al: "Regarder les plans" },
    ],
    LT: [[8.5, 5, 4, "#ffdfae", 1.2], [3, 8, 3.4, "#ffdfae"], [13, 3, 3.4, "#ffdfae"]],
    name: "Le musée", dark: DARK, exit: [8, RH - 1.1], ok: () => true, pass: () => true,
  };
}
