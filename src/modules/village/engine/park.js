import * as T from "three";
import { BELL as B0, BENCHES, benchSeats, BIKES, ENTRANCE, FOUNTAIN, parkAt, parkBlocks, parkRise, RACK, SNOWMAN as S0, STAND, WISHES_SAID } from "../domain/park";
import { PLOT } from "../domain/lots";
import { dance, say } from "./actors";
import { Batch, clamp, now, pick, shade, still } from "./bricks";
import { bicycle } from "./centre";
import { burst } from "./dust";
import { string } from "./festive";
import { beside, hail } from "./friends";
import { lampPost } from "./nature";
import { playIce } from "./sound";
import { space } from "./space";
import { world } from "./state";
import { air } from "./sun";
import { inOnePiece } from "./weld";

/** The park (domain/park.ts): what stands there for good is drawn with the ground, the bicycles and the water apart. */
const STONE = "#e4d8c0";
const IRON = "#23483d";
const BRASS = "#d3a13f";
/** The bicycles of the club: sage, like its badge. */
export const SAGE = "#6fbf9b";

const at = () => parkAt(world.park);
const here = ([x, y]) => [at().x + x, at().y + y];
export const bellAt = () => here(B0);
export const snowmanAt = () => here(S0);
export const parkSeats = () => benchSeats(world.park);
export const parkWalls = () => parkBlocks(world.park);
/** How high the ground is there, in cells of the village. */
export const parkLift = (x, y) => parkRise(x + 0.5 - at().x, y + 0.5 - at().y);

/** Clipped like a cone, or like a ball on its trunk. */
function clipped(b, m, x, y, tall) {
  const c = m.snow ? "#4a7a5c" : m.dec == "hall" ? "#8a8f3f" : "#4f9a55";
  b.box(x - 0.36, y - 0.36, 0, 0.72, 0.72, 0.38, "#f4efe2", "wv", 0.03);
  if (!tall) return void b.cyl(x, y, 0.36, 0.06, 0.4, 1.25, c, "m", 10).sph(x, y, 1.64, 0.1, BRASS, "me");
  b.cyl(x, y, 0.3, 0.07, 0.09, 1.15, "#7a5230", "m", 8);
  for (const [u, v, z, r] of [[0, 0, 1.85, 0.62], [0.2, 0.12, 2.1, 0.42], [-0.22, 0.1, 1.72, 0.42]]) b.sph(x + u, y + v, z, r, shade(c, 0.96 + u * 0.3), "m", 1, 1, 0.92, 10);
  if (m.snow) b.sph(x, y, 2.28, 0.46, "#ffffff", "sn", 1, 1, 0.42, 10);
}

function hedges(b, m) {
  const c = m.snow ? "#3d6b52" : "#4f8a4a",
    [i, j] = [6, PLOT - 6];
  const run = (x, y, w, d) => {
    b.box(x, y, 0.02, w, d, 0.42, c, "sn", 0.08);
    if (m.snow) b.box(x + 0.02, y + 0.02, 0.42, w - 0.04, d - 0.04, 0.07, "#ffffff", "sn", 0.03);
  };
  for (const q of [0.12, PLOT - 0.5]) for (const [p, l] of [[0.12, i - 0.12], [j, PLOT - 0.12 - j]]) run(p, q, l, 0.38), run(q, p + (p < 1 ? 0.38 : 0), 0.38, l - 0.38);
  // A pillar and its ball of stone on either side of each way in.
  for (const n of [i, j]) for (const q of [0.31, PLOT - 0.31]) for (const [x, y] of [[n, q], [q, n]]) b.box(x - 0.24, y - 0.24, 0, 0.48, 0.48, 0.72, STONE, "st", 0.03).sph(x, y, 0.88, 0.2, STONE, "st", 1, 1, 1, 10);
}

function fountain(b, m) {
  const { x, y, r } = FOUNTAIN,
    water = m.snow ? "#cfe6f5" : "#5fb0d6";
  b.cyl(x, y, 0.02, r, r + 0.1, 0.42, STONE, "st", 36).cyl(x, y, 0.4, r + 0.06, r + 0.06, 0.08, shade(STONE, 1.06), "st", 36).cyl(x, y, 0.42, r - 0.24, r - 0.24, 0.075, water, "gl", 32);
  b.cyl(x, y, 0.4, 0.24, 0.42, 0.72, STONE, "st", 16).cyl(x, y, 1.08, 0.86, 0.3, 0.2, STONE, "st", 24).cyl(x, y, 1.22, 0.76, 0.76, 0.075, water, "gl", 24);
  b.cyl(x, y, 1.2, 0.12, 0.18, 0.5, STONE, "st", 12).cyl(x, y, 1.68, 0.42, 0.14, 0.13, STONE, "st", 18).cyl(x, y, 1.76, 0.35, 0.35, 0.065, water, "gl", 18).sph(x, y, 1.95, 0.13, BRASS, "me");
  // Frozen, it keeps its drops: small icicles all round the bowls.
  if (m.snow) for (const [n, R, z] of [[22, 0.84, 1.24], [12, 0.4, 1.74]]) for (let i = 0; i < n; i++) b.cyl(x + Math.cos((i / n) * 6.283) * R, y + Math.sin((i / n) * 6.283) * R, z - 0.16 - (i % 3) * 0.07, 0.035, 0.004, 0.18 + (i % 3) * 0.07, "#e6f4ff", "gl", 5);
  if (m.lit) b.halo(x, y, 0.8, 5, "#2f5f7a").pool(x - 2.6, y - 2.6, 0.075, 5.2, 5.2, "#2f5f7a");
}

function bandstand(b, m) {
  const { x, y, up } = STAND,
    roof = m.snow ? "#ffffff" : "#7fa39c";
  // Its steps, to the south and to the east.
  for (const [u, v, w, d] of [[-0.75, 1.75, 1.5, 0.75], [1.75, -0.75, 0.75, 1.5]]) b.box(x + u, y + v, 0, w, d, up / 2, STONE, "st", 0.02);
  b.at(x, y, 0, 0.25, 1, () => {
    b.cyl(0, 0, 0, 2.05, 2.12, up - 0.05, STONE, "st", 8).cyl(0, 0, up - 0.06, 2.0, 2.0, 0.055, "#a8703f", "m", 8);
    const post = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * 1.86, Math.sin((i * Math.PI) / 4) * 1.86]);
    post.forEach(([u, v], i) => {
      const [p, q] = post[(i + 1) % 8];
      b.cyl(u, v, up, 0.045, 0.06, 2.1, IRON, "me", 8).cyl(u, v, up, 0.09, 0.1, 0.16, IRON, "me", 8).sph(u, v, up + 2.0, 0.085, BRASS, "me");
      // A frieze under the roof; a railing, except where one comes up (south and east, seen from the park).
      b.rod([u, v, up + 2.06], [p, q, up + 2.06], 0.04, IRON, "me").rod([u, v, up + 1.86], [p, q, up + 1.86], 0.022, IRON, "me");
      for (let k = 1; k < 6; k++) {
        const t = k / 6;
        b.rod([u + (p - u) * t, v + (q - v) * t, up + 1.86], [u + (p - u) * t, v + (q - v) * t, up + 2.06], 0.014, IRON, "me", 4);
      }
      if (i == 7 || i == 1) return;
      for (const z of [0.2, 0.62]) b.rod([u, v, up + z], [p, q, up + z], 0.024, IRON, "me");
      for (let k = 1; k < 7; k++) {
        const t = k / 7;
        b.rod([u + (p - u) * t, v + (q - v) * t, up + 0.2], [u + (p - u) * t, v + (q - v) * t, up + 0.62], 0.013, IRON, "me", 4);
      }
    });
    b.cyl(0, 0, up + 2.1, 2.24, 2.24, 0.09, "#fffaf0", "m", 8).cyl(0, 0, up + 2.18, 0.62, 2.3, 0.66, roof, m.snow ? "sn" : "m", 8).cyl(0, 0, up + 2.82, 0.5, 0.56, 0.24, "#fffaf0", "m", 8).cyl(0, 0, up + 3.04, 0.04, 0.68, 0.5, roof, m.snow ? "sn" : "m", 8).cyl(0, 0, up + 3.5, 0.03, 0.05, 0.3, BRASS, "me", 6).sph(0, 0, up + 3.84, 0.08, BRASS, "me");
    // A lyre of brass hangs in the middle: this is where music is played.
    b.sph(0, 0, up + 1.82, 0.13, m.lit ? "#ffd98a" : "#fff3d0", m.lit ? "on" : "gl").rod([0, 0, up + 1.9], [0, 0, up + 2.12], 0.012, BRASS, "me", 5);
    if (m.lit) b.halo(0, 0, up + 1.7, 5, "#a8702c").pool(-1.8, -1.8, up + 0.02, 3.6, 3.6, "#b0702c");
    if (m.dec == "noel" || m.dec == "nye") post.forEach(([u, v], i) => string(b, [u * 1.2, v * 1.2, up + 2.12], [post[(i + 1) % 8][0] * 1.2, post[(i + 1) % 8][1] * 1.2, up + 2.12], 0.16, 6));
  });
}

const bench = (b, { x, y, to }) =>
  b.at(x, y, 0.06, -to, 1, () => {
    for (const u of [-0.8, 0.8]) b.rod([u, 0.18, 0], [u, 0.14, 0.4], 0.032, IRON, "me").rod([u, -0.2, 0], [u, -0.12, 0.4], 0.032, IRON, "me").rod([u, -0.12, 0.4], [u, -0.27, 0.86], 0.028, IRON, "me").tor(u, 0.02, 0.42, 0.13, 0.016, IRON, 0, "me", Math.PI);
    for (let i = 0; i < 4; i++) b.box(-0.96, -0.16 + i * 0.1, 0.39, 1.92, 0.08, 0.045, "#4f8f63", "m", 0.012);
    for (let i = 0; i < 3; i++) b.box(-0.96, -0.2 - i * 0.032, 0.52 + i * 0.13, 1.92, 0.035, 0.1, "#4f8f63", "m", 0.012);
  });

/** What bears the three bicycles: a kerb, a stop for each wheel, and the post that tells whose they are. */
function rack(b, m) {
  const [x0, y0] = RACK.cells[0];
  b.box(x0 - 0.05, y0 + 0.05, 0.02, BIKES + 0.1, 0.95, 0.07, "#cfc8ba", "st", 0.02);
  for (let i = 0; i < BIKES; i++) b.box(x0 + i + 0.36, y0 + 0.02, 0.08, 0.28, 0.2, 0.5, "#e9ece8", "m", 0.05).sph(x0 + i + 0.5, y0 + 0.23, 0.46, 0.04, m.lit ? "#7dffb8" : SAGE, m.lit ? "on" : "gl");
  const x = x0 + BIKES + 0.3,
    y = y0 + 0.5;
  b.box(x - 0.16, y - 0.1, 0.04, 0.32, 0.2, 1.35, "#e9ece8", "m", 0.05).cyl(x, y, 1.36, 0.035, 0.035, 0.42, "#e9ece8", "m", 8);
  b.box(x - 0.36, y - 0.05, 1.74, 0.72, 0.1, 0.6, SAGE, "m", 0.05).box(x - 0.11, y + 0.1, 0.92, 0.22, 0.015, 0.28, m.lit ? "#dff7ea" : "#33465a", m.lit ? "on" : "gl", 0.01);
  b.at(0, 0, 0, 0, 1, () => bicycle(b, "#ffffff", 0.5, x, y + 0.07, 1.9));
  if (m.lit) b.halo(x, y + 0.2, 1.9, 1.8, "#2c6a4c");
}

/** All that never moves, on its own plot. */
export function parkGround(b, m) {
  const gravel = m.snow ? "#dfe0ea" : "#e3cb9c",
    lawn = m.snow ? "#ffffff" : shade(m.lot, 1.03);
  b.box(0, 0, -0.02, PLOT, PLOT, 0.1, m.lot, "gr", 0);
  b.box(6.4, 0, 0, 3.2, PLOT, 0.105, gravel, "pv", 0).box(0, 6.4, 0, PLOT, 3.2, 0.104, gravel, "pv", 0).cyl(8, 8, 0, 4.1, 4.1, 0.1055, shade(gravel, 0.97), "m", 44);
  // Small ways to the bandstand and to the bicycles.
  b.box(4.2, 5.7, 0, 2.4, 1.1, 0.1025, gravel, "pv", 0).box(2.9, 5.6, 0, 1.4, 1.2, 0.102, gravel, "pv", 0).box(10.6, 9.4, 0, 3.6, 3.2, 0.102, gravel, "pv", 0);
  world.seed = 61;
  // Two beds of flowers cut like petals; under the snow, only their shape.
  const FLOWERS = [["#ff6f7d", "#ffd23f"], ["#b98bf0", "#ffffff"]];
  for (const [n, [x, y]] of [[12.5, 3.5], [3.5, 11.5]].entries()) {
    b.cyl(x, y, 0.02, 1.75, 1.85, 0.12, m.snow ? "#ffffff" : "#6fae58", m.snow ? "sn" : "m", 28).cyl(x, y, 0.02, 0.95, 0.95, 0.125, lawn, m.snow ? "sn" : "m", 22);
    if (m.snow) continue;
    for (let i = 0; i < 40; i++) {
      const a = i * 2.399,
        r = 1.12 + ((i * 7) % 10) * 0.055;
      b.sph(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.24, 0.095, m.dec == "hall" ? ["#e0802e", "#d9a92e"][i % 2] : FLOWERS[n][i % 2], "m", 1, 1, 0.75, 6);
    }
  }
  hedges(b, m);
  fountain(b, m);
  bandstand(b, m);
  BENCHES.forEach((o) => bench(b, o));
  rack(b, m);
  for (const [x, y] of [[0.75, 0.75], [10.6, 0.75], [15.25, 0.75], [0.75, 10.6], [0.75, 15.25]]) clipped(b, m, x, y, 1);
  for (const [x, y] of [[5.4, 15.25], [10.6, 15.25], [15.25, 5.4], [15.25, 10.6], [15.25, 15.25]]) clipped(b, m, x, y, 0);
  for (const [x, y] of [[10.6, 5.3], [5.4, 10.6], [10.6, 13.9], [5.6, 1.2]]) lampPost(b, x, y, m.lit);
}

/** What one does there, and what can be touched; `whole`: a plain box around something. */
export function parkActs(acts, labs, whole) {
  const [x, y] = here([0, 0]);
  if (!world.edit) labs.push({ x: x + STAND.x, y: y + STAND.y, z: 4.7, n: "Le parc", t: "walk:" + here(ENTRANCE), c: "far" });
  parkSeats().forEach((s, i) => {
    acts.push({ x: s.x, y: s.y, t: "banc:" + i, n: "M'asseoir sur le banc", rd: 1.45, k: 0.3 });
    whole(s.x + 0.5, s.y + 0.5, 1, 1, 0.9, "banc:" + i);
  });
  whole(x + FOUNTAIN.x, y + FOUNTAIN.y, 3.4, 3.4, 1.4, "voeu");
  whole(x + STAND.x, y + STAND.y, 3.8, 3.8, 3.2, "scene");
}

// ───────── The bicycles and the water ─────────

let bikes = [],
  drops = null,
  hung = [];
export const parkGroups = () => hung;
const riders = () => world.cast.filter((q) => q.bike).length;
const left = () => clamp(BIKES - riders(), 0, BIKES);
let shape = null;
const JETS = 10;
const EACH = 5;
export function dismissPark() {
  hung.forEach((g) => space.remove(g));
  bikes = hung = [];
  drops = null;
}
/** Set out again with the village; the models are kept. */
export function callPark() {
  dismissPark();
  if (world.scene.t != "village") return;
  const [x, y] = here([0, 0]);
  if (!shape) {
    const b = new Batch();
    bicycle(b, SAGE, 1.12);
    shape = inOnePiece(b.group());
  }
  bikes = RACK.cells.map(([u, v], i) => {
    const g = shape.clone();
    g.position.set(x + u + 0.5, 0.1, y + v + 0.72);
    g.rotation.y = Math.PI / 2;
    g.userData.t = "velo";
    g.visible = i < left();
    return g;
  });
  if (!air().snow) {
    const b = new Batch();
    b.sph(0, 0, 0, 0.055, "#dff3ff", "gl", 1, 1, 1.5, 5);
    const one = b.group().children.find((m) => m.isMesh);
    drops = new T.InstancedMesh(one.geometry, one.material, JETS * EACH);
    drops.frustumCulled = false;
    drops.raycast = () => {};
    drops.userData.x = x + FOUNTAIN.x;
    drops.userData.y = y + FOUNTAIN.y;
    pour(0);
  }
  hung = [...bikes, ...(drops ? [drops] : [])];
  space.add(...hung);
}
const put = new T.Matrix4();
/** The water falls from the great bowl into the basin, drop after drop. */
function pour(t) {
  for (let i = 0; i < JETS; i++)
    for (let k = 0; k < EACH; k++) {
      const u = (t * 0.0011 + k / EACH + (i % 2) * 0.1) % 1,
        a = (i / JETS) * Math.PI * 2,
        r = 0.82 + u * 0.55;
      drops.setMatrixAt(i * EACH + k, put.makeTranslation(drops.userData.x + Math.cos(a) * r, 1.3 + u * 0.35 - u * u * 1.15, drops.userData.y + Math.sin(a) * r));
    }
  drops.instanceMatrix.needsUpdate = true;
}
export function parkLife(t) {
  if (world.scene.t != "village" || !hung.length) return;
  const n = left();
  bikes.forEach((g, i) => (g.visible = i < n));
  const { me } = world;
  if (drops && !still && me && Math.hypot(me.x - drops.userData.x, me.y - drops.userData.y) < 26) pour(t);
}

/** What is within reach there. */
export function parkNear() {
  const { me } = world,
    [x, y] = here(RACK.at);
  let best = null;
  const see = (d, reach, t, n) => {
    if (d < reach && (!best || d < best.d)) best = { t, n, d };
  };
  see(Math.max(0, Math.abs(me.x - x) - 1) + Math.abs(me.y - y) * 0.9, 1.5, "velo", me.bike ? "Rendre le vélo" : left() ? "Prendre un vélo" : "Tous les vélos sont de sortie");
  if (parkLift(me.x, me.y) == STAND.up) see(0.2, 1, "numero", "Faire mon numéro");
  see(Math.hypot(me.x + 0.5 - at().x - FOUNTAIN.x, me.y + 0.5 - at().y - FOUNTAIN.y) - FOUNTAIN.r, 1.3, "voeu", "Faire un vœu");
  return best;
}
/** Something of the park was chosen; `ride`: gets on or off. False when it is none of it. */
export function meetPark(k, ride) {
  const { me } = world;
  const [x, y] = [at().x, at().y];
  if (k == "velo") {
    if (me.bike) return ride(false), true;
    beside({ x: clamp(me.x, x + RACK.cells[0][0], x + RACK.cells.at(-1)[0]), y: y + RACK.at[1] }, () => (left() ? ride(true) : say(me, "Tous de sortie ! Je repasse.")));
  } else if (k == "voeu") {
    const [cx, cy] = [x + FOUNTAIN.x - 0.5, y + FOUNTAIN.y - 0.5],
      far = Math.hypot(me.x - cx, me.y - cy) || 1,
      [u, v] = [(me.x - cx) / far, (me.y - cy) / far];
    beside({ x: cx + u * 1.75, y: cy + v * 1.75 }, () => {
      me.a = Math.atan2(cx - me.x, cy - me.y);
      me.pat = now() + 700;
      playIce("saut");
      burst(now(), x + FOUNTAIN.x + u * 1.1, y + FOUNTAIN.y + v * 1.1, 0.5, { n: 18, colors: ["#ffffff", "#bfe6fa", "#ffe26a"], from: 0.08, wide: 0.5, up: 1.6, fall: 4.5, life: 0.9, size: 0.12 });
      say(me, pick(WISHES_SAID), 3000);
    });
  } else if (k == "scene") beside({ x: x + 3, y: y + 3 }, () => {});
  else if (k == "numero") {
    me.path = null;
    dance(me, 4200);
    say(me, "Et maintenant, mesdames et messieurs…", 2200);
    const [cx, cy] = [me.x + 0.5, me.y + 0.5];
    [0, 900, 1800, 2700].forEach((ms) => setTimeout(() => world.scene.t == "village" && burst(now(), cx, cy, 1.4, { n: 14, colors: ["#ffd23f", "#ff8fb0", "#8ec5ff", "#8fe0b0"], from: 0.4, wide: 0.9, up: 1.5, fall: 1.6, life: 1.5, size: 0.14 }), ms));
    world.cast.filter((q) => q != me && !q.dog && !q.job?.on && Math.hypot(q.x - me.x, q.y - me.y) < 14).slice(0, 6).forEach((q, i) => setTimeout(() => world.cast.includes(q) && hail(q, pick(["Bravo !", "Une autre !", "👏", "Oh la classe !"])), 2600 + i * 260));
  } else return false;
  return true;
}
