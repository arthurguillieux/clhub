import * as T from "three";
import { CROSSING, SCALE, TRACK } from "../domain/train";
import { Batch, bend, blank, clamp, still } from "./bricks";
import { lampPost } from "./nature";
import { SHY } from "./southroad";
import { world } from "./state";
import { BRASS, CREAM, DARK, GREEN, IRON, RED, WOOD } from "./trainset";

/**
 * The station north of the pond: its platform, the professor's house over the hall, the clock, and a shed one doesn't open.
 * What doesn't move is drawn here; the train is in train.js.
 */
const C = TRACK.y,
  ROOF = "#2f6f73",
  STONE = "#b9b4aa";
const tilt = (b, x, y, z, a, f) => b.mat(new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), a), new T.Vector3(1, 1, 1)), f);

/** Words painted on a board; each is painted once. */
const painted = new Map();
export function board(w, h, lines, bg, fg, border) {
  const key = lines.join();
  if (!painted.has(key)) {
    const c = document.createElement("canvas");
    c.width = 160 * w;
    c.height = 160 * h;
    const g = c.getContext("2d");
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
    if (border) {
      g.strokeStyle = border;
      g.lineWidth = 9;
      g.strokeRect(9, 9, c.width - 18, c.height - 18);
    }
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach(([s, k], i) => {
      g.font = `700 ${k * 160}px Georgia, serif`;
      g.fillText(s, c.width / 2, (c.height * (i + 0.5)) / lines.length + 3);
    });
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.anisotropy = 8;
    painted.set(key, bend(new T.MeshBasicMaterial({ map })));
  }
  return new T.Mesh(blank(new T.PlaneGeometry(w, h)), painted.get(key));
}

function tunnel(b, side, snow) {
  const R = side < 0 ? TRACK.x0 + 1.4 : TRACK.x1 - 3.3,
    rock = snow ? ["#e9eef6", "#cfd6e2", "#ffffff"] : ["#8b8f8a", "#7b807c", "#9a9d96"],
    k = SCALE;
  for (const [i, [x, y, z, r]] of [[2, 0, 1.7, 2.8], [1.4, -2.6, 0.8, 1.9], [1.6, 2.4, 0.5, 1.6], [3.2, -1.4, 2.6, 2.1], [3, 1.5, 1.6, 1.9], [1, -1.6, 2.5, 1.1], [1, 1.5, 2.2, 0.9]].entries())
    b.sph(R + side * x, C + y, z, r, rock[i % 3], "m", 1, 1, 1, 7);
  b.rod([R + side, C, 1.25], [R - side * 0.02, C, 1.25], 1.35 * k, "#101216", "m", 24);
  for (let i = 0; i <= 10; i++) {
    const a = -0.25 + (i / 10) * (Math.PI + 0.5);
    b.box(R - 0.25, C + Math.cos(a) * 1.5 * k - 0.28, 1.25 + Math.sin(a) * 1.5 * k - 0.25, 0.5, 0.56, 0.5, i == 5 ? BRASS : i % 2 ? STONE : "#a7a197", "m", 0.06);
  }
}

/** The stuff of the awning, that one can see through while under it. */
const thin = new Map();
let clear = 0;
export function stationLife(dt) {
  if (!thin.size) return;
  const { x, y } = world.me,
    near = x > 0 && x < 13 && y < -39.5 && y > -44;
  clear = clamp(clear + ((near ? 1 : 0) - clear) * (still ? 1 : Math.min(1, dt * 0.006)), 0, 1);
  if (clear < 0.01) clear = 0;
  for (const s of thin.values()) Object.assign(s, { transparent: clear > 0, depthWrite: !clear, opacity: 1 - clear * 0.9 });
}

export function station(m) {
  const { lit, snow } = m,
    b = new Batch(),
    G = new T.Group(),
    roof = snow ? "#f4f7fc" : ROOF,
    on = lit ? "on" : "gl",
    glow = lit ? "#ffd98a" : "#a9cfe6",
    far = TRACK.x1 - TRACK.x0;
  // The track, from one tunnel to the other.
  b.box(TRACK.x0, C - 1.1, 0, far, 2.2, 0.13, snow ? "#dfe5ee" : "#a59a89", "m", 0);
  for (let x = TRACK.x0 + 0.2; x < TRACK.x1; x += 0.7) b.box(x, C - 0.92, 0.1, 0.26, 1.84, 0.08, DARK, "m", 0);
  for (const s of [-0.56 * SCALE, 0.56 * SCALE]) b.box(TRACK.x0, C + s - 0.04, 0.17, far, 0.08, 0.08, "#aeb6c0", "me", 0);
  tunnel(b, -1, snow);
  tunnel(b, 1, snow);
  // Boards to cross it.
  for (let i = 0; i < 8; i++) b.box(CROSSING.x0 + 0.1 + i * 0.36, C - 1.2, 0.12, 0.33, 2.5, 0.11, WOOD, "m", 0.02);
  // The platform.
  b.box(-1.5, -41.9, 0, 19, 2, 0.3, STONE, "m", 0.03).box(-1.5, -40.16, 0.29, 19, 0.26, 0.04, "#f4d35e", "m", 0.01);
  for (let x = -1.5; x < 17.4; x += 0.95) b.box(x + 0.02, -41.86, 0.29, 0.91, 1.68, 0.02, x % 1.9 < 0.95 ? "#cfc9bd" : "#c4bdb0", "m", 0.01);
  // Two steps, from the crossing.
  b.box(-2.1, -41.7, 0, 0.62, 1.7, 0.15, STONE, "m", 0.02);
  // The house of the professor, over the hall.
  const [X, Y, W, D, H] = [2, -45.2, 8.4, 3.3, 3.9];
  b.box(X, Y, 0, W, D, 0.5, "#9c8f80", "m", 0.03).box(X + 0.05, Y + 0.05, 0.5, W - 0.1, D - 0.1, H - 0.5, CREAM, "m", 0.02).box(X - 0.03, Y - 0.03, 2.15, W + 0.06, D + 0.06, 0.14, RED, "m", 0.02);
  for (const x of [X, X + W - 0.22]) b.box(x, Y + D - 0.22, 0.4, 0.24, 0.26, H - 0.4, "#c96a4a", "m", 0.02);
  const S = Y + D;
  b.box(X + 3.5, S - 0.04, 0.3, 1.4, 0.1, 1.65, DARK, "m", 0.02); for (const u of [3.58, 4.23]) b.box(X + u, S + 0.02, 0.36, 0.59, 0.06, 1.5, "#2a7f73", "m", 0.02).pane(X + u + 0.1, S + 0.09, 1.0, 0.39, 0.7, on, glow);
  const win = (x, z, w = 0.95, h = 1.05) => b.box(x - 0.08, S - 0.02, z - 0.08, w + 0.16, 0.08, h + 0.16, "#fffaf0", "m", 0.02).pane(x, S + 0.07, z, w / 2 - 0.03, h, on, glow).pane(x + w / 2 + 0.03, S + 0.07, z, w / 2 - 0.03, h, on, glow).box(x - 0.14, S, z - 0.16, w + 0.28, 0.2, 0.08, WOOD, "m", 0.01);
  win(X + 0.7, 0.75); win(X + 2.1, 0.75); win(X + 5.4, 0.75); win(X + 6.8, 0.75);
  for (const [i, u] of [0.7, 2.6, 4.9, 6.8].entries()) { win(X + u, 2.65, 0.9, 0.8); for (let k = 0; k < 5; k++) b.leaf(X + u + 0.06 + k * 0.2, S + 0.12, 2.62, 0.12, ["#e2574c", "#f4d35e", "#ff8fb0"][(i + k) % 3]); }
  // The roof, its two slopes and its gables.
  const slope = 0.62, len = (D / 2 + 0.45) / Math.cos(slope), rh = (D / 2 + 0.45) * Math.tan(slope);
  for (const s of [1, -1]) tilt(b, X - 0.4, Y + D / 2, H + rh - 0.28, s * slope, () => b.box(0, s > 0 ? 0 : -len, 0, W + 0.8, len, 0.16, roof, snow ? "sn" : "m", 0.03));
  for (const x of [X + 0.05, X + W - 0.05]) b.poly([[x, Y + 0.05, H], [x, Y + D - 0.05, H], [x, Y + D / 2, H + (D / 2) * Math.tan(slope)]], CREAM, "m").poly([[x, Y + D - 0.05, H], [x, Y + 0.05, H], [x, Y + D / 2, H + (D / 2) * Math.tan(slope)]], CREAM, "m");
  b.box(X + 1, Y + 0.7, H + 0.5, 0.6, 0.6, 1.7, "#c96a4a", "m", 0.03).box(X + 0.92, Y + 0.62, H + 2.15, 0.76, 0.76, 0.14, "#8d4a34", "m", 0.02);
  // His laboratory is behind the hall: what boils there glows in the windows, and there are tracks up to its door.
  const boils = ["#7fe0a0", "#ff9ec6", "#ffcf5a", "#7d6bc4"];
  for (const [i, u] of [5.4, 6.8].entries()) for (let k = 0; k < 3; k++) {
    const c = boils[(i * 2 + k) % 4], fx = X + u + 0.18 + k * 0.29;
    b.cyl(fx, S + 0.16, 0.76, 0.035, 0.11, 0.17, c, on, 10).cyl(fx, S + 0.16, 0.93, 0.03, 0.03, 0.1, "#eaf7f8", "gl", 8);
  }
  if (lit) for (const u of [5.9, 7.3]) b.halo(X + u, S + 0.3, 1.1, 2.2, "#1d7a48");
  for (let i = 0; i < 9; i++) {
    const fy = S + 1.9 - i * 0.22, fx = X + 4.2 + (i % 2 ? 0.13 : -0.13) + Math.sin(i) * 0.05;
    b.cyl(fx, fy, 0.315, 0.06, 0.06, 0.006, "#5fae4c", "m", 9);
    for (const k of [-1, 0, 1]) b.cyl(fx + k * 0.065, fy - 0.1, 0.315, 0.026, 0.026, 0.006, "#5fae4c", "m", 7);
  }
  // The great flask that serves as a shop sign, on its bracket, and its bubbles.
  const [fx, fy] = [X + 5.12, S + 1.45];
  b.rod([X + 5.12, S, 3.35], [fx, fy + 0.1, 3.35], 0.045, IRON, "me", 8).rod([X + 5.12, S, 2.95], [fx, S + 0.8, 3.33], 0.03, IRON, "me", 6).rod([fx, fy, 3.35], [fx, fy, 3.22], 0.02, IRON, "me", 6);
  b.cyl(fx, fy, 2.42, 0.1, 0.36, 0.5, "#38cf7c", on, 20).cyl(fx, fy, 2.42, 0.09, 0.4, 0.56, "#eafff2", "gs", 20).cyl(fx, fy, 2.92, 0.09, 0.09, 0.28, "#eafff2", "gl", 14).tor(fx, fy, 3.2, 0.1, 0.022, "#eafff2", Math.PI / 2, "gl");
  for (const [u, z, r] of [[-0.12, 2.52, 0.045], [0.08, 2.6, 0.06], [0, 2.74, 0.035]]) b.sph(fx + u, fy + 0.2, z, r, "#eafff2", "on", 1, 1, 1, 8);
  b.halo(fx, fy, 2.6, lit ? 3 : 1.4, lit ? "#1d8a50" : "#0f3a24");
  // Its board, standing on the edge of the roof: the three of them look over it.
  b.box(X + 1.93, S + 0.56, 3.86, 4.54, 0.08, 1.12, "#2f7d74", "m", 0.03);
  for (const u of [2.4, 4.2, 6]) b.rod([X + u, S + 0.55, 4.7], [X + u, S - 0.35, 4.35], 0.035, IRON, "me", 6);
  for (const [i, u] of [2.75, 4.2, 5.65].entries()) b.at(X + u, S + 0.42, 4.93, 0, 1.15, () => SHY[i](b));
  // By the door: a crate held up by a stick, a biscuit under it. It is trial number 12.
  b.box(X + 5.75, S + 0.45, 0.3, 0.7, 0.55, 0.03, "#d9c08a", "m", 0.01).rod([X + 6.1, S + 0.92, 0.3], [X + 6.1, S + 0.9, 0.62], 0.02, WOOD);
  tilt(b, X + 5.77, S + 0.44, 0.34, -0.5, () => { for (let i = 0; i < 4; i++) b.box(i * 0.165, 0, 0.26, 0.15, 0.6, 0.04, "#c79a63", "m", 0.01); b.box(0, 0, 0, 0.66, 0.05, 0.28, "#c79a63", "m", 0.01).box(0, 0, 0, 0.05, 0.6, 0.28, "#b98a58", "m", 0.01).box(0.61, 0, 0, 0.05, 0.6, 0.28, "#b98a58", "m", 0.01); });
  b.cyl(X + 6.1, S + 0.72, 0.33, 0.07, 0.07, 0.02, "#e0a95a", "m", 10);
  // The clock tower.
  const [tx, ty] = [X + W, Y + 0.5];
  b.box(tx, ty, 0, 2.2, 2.2, 6.1, CREAM, "m", 0.03).box(tx - 0.08, ty - 0.08, 0, 2.36, 2.36, 0.5, "#9c8f80", "m", 0.03).box(tx - 0.08, ty - 0.08, 4, 2.36, 2.36, 0.14, RED, "m", 0.02).box(tx - 0.12, ty - 0.12, 6.05, 2.44, 2.44, 0.18, "#c96a4a", "m", 0.03);
  b.cyl(tx + 1.1, ty + 1.1, 6.2, 0, 1.85, 1.9, roof, snow ? "sn" : "m", 4).cyl(tx + 1.1, ty + 1.1, 8, 0.03, 0.03, 0.6, BRASS, "me", 6);
  b.rod([tx + 1.1, ty + 2.18, 5.1], [tx + 1.1, ty + 2.3, 5.1], 0.72, BRASS, "me", 26).rod([tx + 1.1, ty + 2.29, 5.1], [tx + 1.1, ty + 2.33, 5.1], 0.62, lit ? "#fff0b8" : "#fffdf5", lit ? "on" : "m", 26);
  b.rod([tx + 1.1, ty + 2.36, 5.1], [tx + 1.38, ty + 2.36, 5.42], 0.035, IRON).rod([tx + 1.1, ty + 2.36, 5.1], [tx + 0.72, ty + 2.36, 4.86], 0.045, IRON);
  for (let i = 0; i < 12; i++) b.sph(tx + 1.1 + Math.cos((i * Math.PI) / 6) * 0.52, ty + 2.34, 5.1 + Math.sin((i * Math.PI) / 6) * 0.52, 0.035, IRON);
  b.rod([tx + 2.18, ty + 1.1, 5.1], [tx + 2.3, ty + 1.1, 5.1], 0.72, BRASS, "me", 26).rod([tx + 2.29, ty + 1.1, 5.1], [tx + 2.33, ty + 1.1, 5.1], 0.62, lit ? "#fff0b8" : "#fffdf5", lit ? "on" : "m", 26);
  // The « cupboard »: a shed with a glow under its door.
  const L = tx + 2.5, g = "#8dffb0";
  b.box(L, Y + 0.7, 0, 3.4, 2.5, 2.1, "#7a8b92", "m", 0.03); for (let i = 0; i < 9; i++) b.box(L + i * 0.38, Y + 3.18, 0, 0.35, 0.06, 2.1, i % 2 ? "#6d7d84" : "#7a8b92", "m", 0.01);
  tilt(b, L - 0.2, Y + 0.5, 2.55, 0.17, () => b.box(0, 0, 0, 3.8, 3.1, 0.12, snow ? "#f4f7fc" : "#4b5a61", "m", 0.02));
  b.box(L + 0.45, S, 0.02, 1.05, 0.08, 1.6, "#39484f", "m", 0.02).box(L + 0.42, S + 0.03, 0.02, 1.1, 0.1, 0.05, g, "on", 0).box(L + 1.18, S + 0.07, 0.75, 0.2, 0.08, 0.22, BRASS, "me", 0.02).tor(L + 1.28, S + 0.1, 1.0, 0.075, 0.02, "#dfe5ea", 0, "me");
  b.rod([L + 2.45, S - 0.02, 1.25], [L + 2.45, S + 0.1, 1.25], 0.4, "#39484f", "m", 20).rod([L + 2.45, S + 0.09, 1.25], [L + 2.45, S + 0.12, 1.25], 0.3, g, "on", 20);
  b.halo(L + 2.45, S + 0.3, 1.25, 2, "#1d7a48").halo(L + 0.95, S + 0.3, 0.1, 1.8, "#1d7a48");
  // Two ears behind the round window: something is in there.
  b.rod([L + 2.3, S + 0.125, 1.2], [L + 2.26, S + 0.125, 1.42], 0.05, "#1c3b2c").rod([L + 2.52, S + 0.125, 1.2], [L + 2.58, S + 0.125, 1.42], 0.05, "#1c3b2c").sph(L + 2.42, S + 0.12, 1.12, 0.17, "#1c3b2c", "m", 1, 0.15, 0.9);
  // Over it, the dome from which he watches the southern road.
  b.cyl(L + 1.35, Y + 1.85, 2.2, 1.08, 1.12, 0.42, CREAM, "m", 26).cap(L + 1.35, Y + 1.85, 2.62, 1.05, snow ? "#f4f7fc" : "#7fb8a6", 0.5, 0, "gl").tor(L + 1.35, Y + 1.85, 2.62, 1.06, 0.045, BRASS, Math.PI / 2, "me");
  b.rod([L + 1.45, Y + 2.35, 3.05], [L + 1.7, Y + 3.45, 3.75], 0.17, BRASS, "me", 14).rod([L + 1.68, Y + 3.36, 3.7], [L + 1.72, Y + 3.54, 3.81], 0.22, DARK, "m", 14);
  b.rod([L + 3.05, Y + 2, 2.2], [L + 3.05, Y + 2, 3.3], 0.09, IRON, "m", 10).sph(L + 3.1, Y + 2, 3.6, 0.2, "#bfffd2", "m").sph(L + 3.35, Y + 1.9, 4.05, 0.3, "#d6ffe2", "m");
  // Life on the platform.
  for (const x of [-0.8, 16.9]) lampPost(b, x, -41, lit);
  for (const x of [1.6 + 1.1, 11.4]) { for (const u of [0, 0.42]) b.box(x, S + 0.45 + u * 0.8, 0.68, 1.7, 0.28, 0.06, WOOD, "m", 0.02); b.box(x, S + 0.36, 0.9, 1.7, 0.06, 0.4, WOOD, "m", 0.02); for (const u of [0.15, 1.5]) b.box(x + u, S + 0.45, 0.3, 0.07, 0.55, 0.4, IRON, "m", 0.01); }
  b.box(13.6, -41.2, 0.3, 0.75, 0.42, 0.5, "#b5542f", "m", 0.05).box(13.75, -41.12, 0.8, 0.5, 0.32, 0.34, "#3f7fb0", "m", 0.05).box(14.45, -41.15, 0.3, 0.4, 0.3, 0.55, "#d9a441", "m", 0.05);
  for (let i = 0; i < 5; i++) b.cyl(X + 0.1 + i * 2.05, S + 1.35, 0.3, 0.06, 0.07, 1.68, GREEN, "m", 10);
  // The signal, and the cross of the crossing.
  b.cyl(18.4, C - 1.6, 0, 0.06, 0.08, 3, "#f3f3f0", "m", 8).box(18.4, C - 1.63, 2.6, 0.95, 0.07, 0.2, RED, "m", 0.02).sph(18.3, C - 1.5, 2.45, 0.1, "#5dff9d", "on");
  b.cyl(-0.6, C + 1.6, 0, 0.05, 0.06, 1.9, "#f3f3f0", "m", 8).rod([-1, C + 1.67, 1.55], [-0.2, C + 1.67, 2.15], 0.07, "#ffffff").rod([-0.2, C + 1.67, 1.55], [-1, C + 1.67, 2.15], 0.07, RED);
  G.add(b.group());
  // Under its awning, one must see who is there.
  const shade = new Batch();
  tilt(shade, X - 0.3, S, 2.2, 0.16, () => { for (let i = 0; i < 15; i++) shade.box(i * 0.6, 0, 0, 0.6, 1.55, 0.07, snow ? "#ffffff" : i % 2 ? CREAM : ROOF, "m", 0.01); });
  const over = shade.group();
  over.traverse((o) => {
    if (!o.isMesh) return;
    if (!thin.has(o.material)) {
      const { onBeforeCompile, customProgramCacheKey } = o.material;
      thin.set(o.material, Object.assign(o.material.clone(), { onBeforeCompile, customProgramCacheKey }));
    }
    o.material = thin.get(o.material);
  });
  G.add(over);
  const sign = (w, h, x, y, z, ...a) => {
    const s = board(w, h, ...a);
    s.position.set(x, z, y);
    G.add(s);
  };
  sign(4.6, 0.66, X + 4.2, S + 1.62, 2.22, [["GARE D'ILLUMIS", 0.36]], "#17443a", "#fdf3d6", BRASS);
  sign(4.4, 1, X + 4.2, S + 0.66, 4.42, [["LABORATOIRE", 0.42], ["des bestioles de la route du sud", 0.2]], "#eafff2", "#1f5a50", "#2f7d74");
  sign(0.5, 0.36, X + 4.53, S + 0.12, 1.45, [["Entrez.", 0.1], ["Doucement.", 0.075]], "#fffaf0", "#5b2f22");
  sign(1.5, 0.5, L + 1, S + 0.16, 1.36, [["PRIVÉ", 0.19], ["(c'est un placard)", 0.15]], "#f6ecd2", "#5b2f22");
  return G;
}
