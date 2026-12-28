import { PLACES_EACH } from "../domain/train";
import { Batch } from "./bricks";

/** The little train itself: a locomotive and its wagons, each from its back (x = 0) to its front, on a track whose middle is y = 0. */
export const IRON = "#2d3138",
  BRASS = "#e2b04a",
  GREEN = "#1f6f54",
  RED = "#c8433c",
  WOOD = "#9a6236",
  DARK = "#5f3d24",
  CREAM = "#fbf1dc";
const wheel = (b, x, y, r, hub = BRASS) => { b.rod([x, y - 0.06, r + 0.12], [x, y + 0.06, r + 0.12], r, IRON, "m", 18).rod([x, y + 0.05, r + 0.12], [x, y + 0.075, r + 0.12], r * 0.72, RED, "m", 16).rod([x, y + 0.07, r + 0.12], [x, y + 0.1, r + 0.12], r * 0.22, hub, "me", 10); };

function loco(b, lit) {
  b.box(0, -0.5, 0.42, 3.3, 1, 0.2, IRON, "m", 0.04);
  b.box(1.05, -0.66, 0.62, 2.1, 1.32, 0.07, RED, "m", 0.02);
  b.rod([1, 0, 1.18], [2.86, 0, 1.18], 0.5, GREEN, "m", 22).rod([2.82, 0, 1.18], [3.2, 0, 1.18], 0.53, IRON, "m", 22).rod([3.19, 0, 1.18], [3.24, 0, 1.18], 0.4, "#434a54", "m", 20);
  for (const u of [1.5, 2.15, 2.8]) b.rod([u, 0, 1.18], [u + 0.07, 0, 1.18], 0.52, BRASS, "me", 22);
  b.rod([3.22, 0, 1.52], [3.4, 0, 1.52], 0.17, BRASS, "me", 14).rod([3.39, 0, 1.52], [3.42, 0, 1.52], 0.13, "#fff3c0", "on", 14);
  // A smile, for the children.
  for (const s of [-1, 1]) b.sph(3.26, s * 0.17, 1.26, 0.055, "#ffffff", "m").sph(3.3, s * 0.17, 1.26, 0.03, "#222222", "m");
  b.tor(3.25, 0, 1.12, 0.17, 0.025, "#f3d9a0", 0, "m", Math.PI, Math.PI);
  b.cyl(2.98, 0, 1.62, 0.17, 0.13, 0.5, IRON, "m", 16).cyl(2.98, 0, 2.1, 0.26, 0.17, 0.2, BRASS, "me", 16);
  b.sph(2.4, 0, 1.66, 0.21, BRASS, "me", 1, 1, 0.95).cyl(1.82, 0, 1.64, 0.05, 0.07, 0.24, BRASS, "me", 10).sph(1.82, 0, 1.92, 0.08, BRASS, "me");
  // The cab, open so that one sees who drives.
  b.box(0, -0.64, 0.6, 1.05, 1.28, 0.62, GREEN, "m", 0.04).box(0.02, 0.62, 0.72, 1.01, 0.04, 0.1, BRASS, "me", 0.01);
  for (const [u, v] of [[0.03, -0.62], [0.95, -0.62], [0.03, 0.54], [0.95, 0.54]]) b.box(u, v, 1.2, 0.08, 0.08, 1.42, GREEN, "m", 0.01);
  b.box(-0.14, -0.76, 2.6, 1.34, 1.52, 0.1, RED, "m", 0.05).box(0, -0.5, 2.69, 1.06, 1, 0.09, RED, "m", 0.04);
  for (const s of [-1, 1]) { const y = s * 0.56; wheel(b, 0.5, y, 0.36); wheel(b, 1.32, y, 0.36); wheel(b, 2.14, y, 0.36); wheel(b, 2.92, y, 0.22); }
  b.rod([0.5, 0.7, 0.4], [2.14, 0.7, 0.4], 0.04, "#cfd5dc", "me", 8);
  for (let i = 0; i < 6; i++) b.rod([3.2, -0.5 + i * 0.2, 0.52], [3.62, -0.3 + i * 0.12, 0.14], 0.035, RED, "m", 6);
  b.rod([3.6, -0.4, 0.14], [3.6, 0.4, 0.14], 0.04, RED, "m", 6);
  if (lit) b.halo(3.5, 0, 1.52, 3.4, "#c08a3c");
}
function wagon(b, c) {
  b.box(0, -0.62, 0.42, 2.5, 1.24, 0.14, DARK, "m", 0.03).box(0.04, -0.58, 0.55, 2.42, 1.16, 0.05, WOOD, "m", 0.01);
  for (const s of [-0.66, 0.6]) { b.box(0, s, 0.5, 2.5, 0.07, 0.5, c, "m", 0.02).box(0, s - 0.01, 0.98, 2.5, 0.09, 0.06, BRASS, "me", 0.02).box(0.4, s - 0.01, 0.64, 1.7, 0.09, 0.2, CREAM, "m", 0.01); }
  for (const u of [0, 2.43]) b.box(u, -0.62, 0.5, 0.07, 1.24, 0.62, c, "m", 0.02);
  for (const u of [0.3, 1.4]) b.box(u, -0.56, 0.58, 0.5, 1.12, 0.24, WOOD, "m", 0.03).box(u - 0.08, -0.56, 0.6, 0.09, 1.12, 0.62, WOOD, "m", 0.03);
  for (const s of [-1, 1]) for (const u of [0.5, 2]) wheel(b, u, s * 0.56, 0.24);
  b.rod([2.5, 0, 0.5], [2.86, 0, 0.5], 0.05, IRON, "m", 6);
}


/** Where one sits in a wagon: how far forward, and which side. */
const SEATS = [[1.72, -0.31], [1.72, 0.31], [0.62, -0.31], [0.62, 0.31]];
export const seatAt = (seat) => [...SEATS[seat % PLACES_EACH], 0.5];
/** Where the professor drives from. */
export const DRIVER = [0.52, 0.05, 0.6];
export const LONG = { loco: 3.2, wagon: 2.5 };
const COLORS = ["#3f7fb0", "#d9803a", "#8a5fb0"];
const made = (draw) => {
  const b = new Batch();
  draw(b);
  const g = b.group();
  g.rotation.order = "YZX";
  g.traverse((o) => (o.castShadow = false));
  return g;
};
/** The locomotive, then its wagons. */
export const trainModel = (lit) => [made((b) => loco(b, lit)), ...COLORS.map((c) => made((b) => wagon(b, c)))];
