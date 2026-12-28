import * as T from "three";
import { BITES_MS, CAST, CATCHES, catchOf, PLACES, waitFor } from "../domain/fishing";
import { POND } from "../domain/wild";
import { say, walk } from "./actors";
import { Batch, now, still } from "./bricks";
import { playPond } from "./sound";
import { space, target } from "./space";
import { world } from "./state";
import { air } from "./sun";

/**
 * Sitting on the jetty with a rod (domain/fishing.ts). Everyone sees who fishes and what hangs at the end of their line; only
 * my own page knows when it bites. What comes up goes back into the water.
 */

/** What the pond asks of the village: to speak, to open a bottle. */
let on = null;
export const hearPond = (tools) => (on = tools);

// ───────── What it is made of ─────────

const mk = (f) => {
  const b = new Batch();
  f(b);
  const g = b.group();
  g.traverse((o) => (o.castShadow = false));
  return g;
};
const TIP = [0.02, 1.5, 1.42];
const RODS = {
  // The origin is where they sit; ahead is where the line goes.
  rod: () =>
    mk((b) => {
      const p = [[0.2, 0.12, 0.42], [0.16, 0.6, 0.82], [0.08, 1.1, 1.18], TIP];
      for (let i = 0; i < 3; i++) b.rod(p[i], p[i + 1], [0.028, 0.02, 0.012][i], i ? "#c79a55" : "#7a4a2c", "m", 6);
      b.cyl(0.21, 0.2, 0.42, 0.05, 0.05, 0.05, "#3c4048", "me", 8);
    }),
  line: () => mk((b) => b.rod(TIP, [0, CAST, 0.1], 0.006, "#ffffff", "m", 4)),
  short: () => mk((b) => b.rod(TIP, [TIP[0], TIP[1], 1.02], 0.006, "#ffffff", "m", 4)),
  float: () => mk((b) => b.sph(0, 0, 0.05, 0.085, "#e4483c", "gl", 1, 1, 1, 12).sph(0, 0, 0.005, 0.083, "#ffffff", "gl", 1, 1, 0.8, 12).cyl(0, 0, 0.1, 0.012, 0.012, 0.12, "#e4483c", "m", 6)),
  ring: () => mk((b) => b.tor(0, 0, 0, 0.2, 0.014, "#ffffff", Math.PI / 2, "m")),
  // The ice one breaks: a long bar with a tip of steel, what runs through the ice at each stroke, and what flies off.
  bar: () => mk((b) => b.cyl(0, 0, 0, 0.045, 0.012, 0.2, "#c9ced8", "me", 6).cyl(0, 0, 0.18, 0.035, 0.035, 0.5, "#6a7180", "me", 8).cyl(0, 0, 0.66, 0.036, 0.036, 1.6, "#a8703f", "wv", 8).cyl(0, 0, 2.24, 0.055, 0.045, 0.07, "#d8503f", "m", 10)),
  crack0: () => mk((b) => cracks(b, 4, 0.34)),
  crack1: () => mk((b) => cracks(b, 6, 0.6)),
  crack2: () => mk((b) => cracks(b, 9, 0.86, 0.38)),
  chip: () => mk((b) => b.box(-0.09, -0.06, 0, 0.18, 0.12, 0.09, "#e6f5ff", "gl", 0.03).box(-0.02, -0.09, 0.02, 0.1, 0.1, 0.09, "#cfe9fb", "gl", 0.03)),
  hole: () => mk((b) => b.cyl(0, 0, 0, 0.36, 0.36, 0.012, "#2c6a92", "gl", 20).tor(0, 0, 0.012, 0.37, 0.04, "#f4faff", Math.PI / 2, "m")),
  bottle: () =>
    mk((b) => {
      b.sph(-0.25, 0, 0.051, 0.1, "#79c79a", "gl", 0.5, 1, 1, 14).rod([-0.26, 0, 0.05], [0.1, 0, 0.08], 0.1, "#79c79a", "gl", 14).rod([0.1, 0, 0.08], [0.2, 0, 0.09], 0.055, "#79c79a", "gl", 10).rod([0.2, 0, 0.09], [0.32, 0, 0.1], 0.042, "#79c79a", "gl", 10).rod([0.31, 0, 0.1], [0.37, 0, 0.104], 0.04, "#b98a59", "m", 8);
      b.rod([-0.18, 0, 0.1], [0.08, 0, 0.12], 0.075, "#fff3d6", "m", 10).tor(-0.05, 0, 0.11, 0.078, 0.014, "#d8503f", 0, "m");
    }),
};
/** So many cracks from one point, or from around a hole `from` wide; each that long or so, never straight. */
function cracks(b, n, long, from = 0) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 3) * 0.23,
      l = long * (0.72 + ((i * 5) % 7) / 14),
      at = (k, off) => [Math.cos(a + off) * (from + (l - from) * k), Math.sin(a + off) * (from + (l - from) * k), 0],
      p = [at(0, 0), at(0.36, 0.2), at(0.68, -0.1), at(1, 0.08)];
    for (let j = 0; j < 3; j++) b.rod(p[j], p[j + 1], 0.017 - j * 0.004, "#5b97c0", "m", 4);
    if (i % 2) b.rod(p[2], at(0.92, 0.36), 0.008, "#5b97c0", "m", 4);
  }
}
/** Head up, hung by the mouth: the origin is the hook. */
function fish(b, { c, b: belly, l, h, more }) {
  const m = -0.06 - l / 2,
    w = h * 0.3;
  b.sph(0, 0, m, 0.5, c, "gl", w / 0.5, h / 0.5 / 1.6, l, 18).sph(0, h * 0.24, m, 0.5, belly, "gl", (w * 0.9) / 0.5, (h * 0.45) / 0.5, l * 0.86, 18);
  // How far its sides are, that far from its middle.
  const f = (z) => Math.sqrt(1 - (z / (l / 2)) ** 2);
  // Its tail, and its fins.
  const t = -0.06 - l * 0.97;
  b.slab([[-0.012, 0, t + 0.06], [-0.012, -h * 0.5, t - 0.13], [-0.012, 0, t - 0.06], [-0.012, h * 0.5, t - 0.13]].map(([x, y, z]) => [x, y, z]), 0, c, "m");
  b.poly([[0, -h * 0.28, m + l * 0.18], [0, -h * 0.62, m - l * 0.04], [0, -h * 0.26, m - l * 0.2]], c, "m");
  for (const s of [-1, 1]) {
    b.poly([[s * w * 0.55, 0.02, m + l * 0.16], [s * (w * 0.6 + 0.09), 0.07, m - l * 0.02], [s * w * 0.5, 0.04, m]], c, "m");
    b.sph(s * w * 0.42, 0.02, -0.06 - l * 0.16, 0.036, "#ffffff", "gl", 0.7, 1, 1, 10).sph(s * (w * 0.42 + 0.018), 0.02, -0.055 - l * 0.16, 0.02, "#1c1c22", "gl", 0.7, 1, 1, 8);
    if (more == "moustaches") b.rod([s * 0.02, 0.03, -0.07], [s * 0.12, 0.09, -0.17], 0.008, c, "m", 4);
    if (more == "taches") for (let i = 0; i < 6; i++) b.sph(s * w * 0.95 * f(l * (0.24 - i * 0.1)), -0.03 + (i % 2) * 0.04, m + l * (0.24 - i * 0.1), 0.018, "#d8503f", "m", 0.6, 1, 1, 8);
    if (more == "dents") for (let i = 0; i < 3; i++) b.sph(s * 0.02, 0.01 + i * 0.012, -0.075 - i * 0.02, 0.011, "#ffffff", "m", 1, 1, 1.6, 5);
  }
  if (more == "raies") for (const z of [0.2, 0.06, -0.08, -0.22]) b.sph(0, -h * 0.12, m + l * z, 0.5, "#4c5f2c", "m", (w * 1.12 * f(l * z)) / 0.5, (h * 0.55 * f(l * z)) / 0.5, 0.04, 14);
  if (more == "echarpe") b.tor(0, 0, -0.06 - l * 0.3, h * 0.36, 0.035, "#d8503f", Math.PI / 2, "m").box(0.02, h * 0.3, -0.06 - l * 0.3 - 0.2, 0.07, 0.03, 0.2, "#d8503f", "m", 0.01);
  if (more == "lumiere") b.halo(0, 0, m, 1.5, "#7f9bdc");
}
const THINGS = {
  botte: (b) => b.cyl(0, 0, -0.42, 0.11, 0.1, 0.36, "#3f7a5a", "gl", 12).sph(0, 0.1, -0.42, 0.11, "#3f7a5a", "gl", 0.95, 1.5, 0.75, 12).box(-0.1, -0.1, -0.52, 0.2, 0.36, 0.04, "#2a2f33", "m", 0.02).tor(0, 0, -0.06, 0.11, 0.018, "#2f5f46", Math.PI / 2, "m"),
  theiere: (b) => b.sph(0, 0, -0.3, 0.19, "#e8eef5", "gl", 1, 1, 0.85, 18).sph(0, 0, -0.14, 0.05, "#4f86c6", "gl", 1, 1, 1, 10).rod([0.16, 0, -0.33], [0.32, 0, -0.17], 0.035, "#e8eef5", "gl", 8).at(-0.2, 0, -0.29, 0, 1, () => b.tor(0, 0, 0, 0.09, 0.02, "#4f86c6", 0, "gl")).tor(0, 0, -0.29, 0.188, 0.012, "#4f86c6", Math.PI / 2, "gl"),
  canard: (b) => b.sph(0, 0, -0.32, 0.16, "#ffd23c", "gl", 1.25, 0.9, 0.8, 16).sph(0.1, 0, -0.14, 0.11, "#ffd23c", "gl", 1, 1, 1, 14).sph(0.21, 0, -0.15, 0.05, "#f28b3c", "gl", 1.2, 1, 0.5, 8).sph(0.15, 0.08, -0.11, 0.018, "#1c1c22", "gl", 1, 1, 1, 6).sph(0.15, -0.08, -0.11, 0.018, "#1c1c22", "gl", 1, 1, 1, 6),
  chaussette: (b) => {
    for (let i = 0; i < 5; i++) b.cyl(0, 0, -0.12 - i * 0.07, 0.07, 0.07, 0.07, i % 2 ? "#ffffff" : "#d8503f", "m", 10);
    b.sph(0, 0.07, -0.42, 0.075, "#d8503f", "m", 1, 1.7, 0.9, 10);
  },
  ecaille: (b) => b.sph(0, 0, -0.2, 0.15, "#7dffcf", "on", 0.9, 0.16, 1.15, 14).sph(0, 0.012, -0.22, 0.1, "#d6fff0", "on", 0.8, 0.16, 1.1, 12).halo(0, 0, -0.2, 1.7, "#2fae86"),
  bouteille: (b) => b.cyl(0, 0, -0.5, 0.1, 0.1, 0.32, "#79c79a", "gl", 14).cyl(0, 0, -0.18, 0.04, 0.09, 0.08, "#79c79a", "gl", 12).cyl(0, 0, -0.1, 0.038, 0.038, 0.08, "#79c79a", "gl", 10).cyl(0, 0, -0.03, 0.034, 0.034, 0.05, "#b98a59", "m", 8).cyl(0, 0, -0.45, 0.104, 0.104, 0.2, "#fff3d6", "m", 14).tor(0, 0, -0.35, 0.106, 0.014, "#d8503f", Math.PI / 2, "m"),
};
const kept = new Map();
const model = (k) => {
  if (!kept.has(k)) kept.set(k, RODS[k] ? RODS[k]() : mk((b) => (THINGS[k] ? THINGS[k](b) : fish(b, CATCHES.find((c) => c.k == k).look))));
  return kept.get(k).clone();
};

// ───────── Those who fish ─────────

const sets = new Map();
let drifting = null;
export const pondGroups = () => (drifting?.visible ? [drifting] : []);
export function clearPond() {
  since = 0;
  for (const q of world.cast) q.lift = 0;
  for (const s of sets.values()) space.remove(s.g);
  sets.clear();
  if (drifting) space.remove(drifting);
  drifting = null;
}
/** The village is closed: what was made for it goes. */
export function dismissPond() {
  clearPond();
  for (const g of kept.values()) g.traverse((o) => o.geometry?.dispose());
  kept.clear();
  mine = null;
  wanted = false;
}
const poseOf = (q) => (q.job?.on && (q.job.how.pose == "peche" || q.job.how.pose == "prise") ? q.job.how.pose : null);
const WATER = 0.08;

// ───────── Through the ice ─────────

/** Three strokes, so far apart; and when the line goes out, in ms. */
const STROKE = 760;
const OPEN = STROKE * 3 + 520;
/** Since when I have been looking at the pond: who was fishing before has already broken the ice. */
let since = 0;
let joked = false;
const icy = () => !!air().snow;
/** Those that fly off: at which stroke, which way, how far, how high. */
const CHIPS = [[1, 0.6, 0.42, 0.3], [2, 3.6, 0.5, 0.36], [2, 5.2, 0.44, 0.3], [3, 0.2, 0.85, 0.7], [3, 1.5, 0.7, 0.9], [3, 2.7, 0.95, 0.62], [3, 4.1, 0.74, 0.85], [3, 5.6, 0.9, 0.7]];
const HANDS = new T.Vector3(0.02, 0.66, 0.42);
const UPRIGHT = new T.Vector3(0, 1, 0);
/** One moment of it, `u` ms after they sat down. True as long as there is no hole. */
function breaking(q, s, u, low) {
  const done = Math.min(3, Math.floor(u / STROKE)),
    on = u < OPEN,
    f = (u % STROKE) / STROKE;
  // Slowly up, down at once; after the last one, it is taken back.
  q.lift = done == 3 ? (on ? Math.min(1, (u - 3 * STROKE) / 400) * 0.5 : 0) : f < 0.78 ? Math.sin((f / 0.78) * Math.PI * 0.5) : 1 - ((f - 0.78) / 0.22) ** 2;
  s.bar.visible = on;
  if (on) {
    const tip = new T.Vector3(0, low - 0.02, CAST),
      way = HANDS.clone().sub(tip).normalize();
    s.bar.quaternion.setFromUnitVectors(UPRIGHT, way);
    s.bar.position.copy(tip).addScaledVector(way, q.lift * 0.62);
  }
  [0, 1, 2].forEach((i) => {
    s["crack" + i].visible = done == i + 1;
    s["crack" + i].position.set(0, low - 0.004, CAST);
  });
  s.chips.forEach((c, i) => {
    const [n, a, far, high] = CHIPS[i],
      v = Math.min(1, (u - n * STROKE) / (380 + high * 240));
    c.visible = v >= 0;
    if (v < 0) return;
    const r = (n == 3 ? 0.2 : 0.05) + far * v;
    c.position.set(Math.cos(a) * r, low + Math.sin(v * Math.PI) * high, CAST + Math.sin(a) * r);
    c.rotation.set(v * a * 2, a + v * 3, v < 1 ? v * 4 : 0);
    c.scale.setScalar(n == 3 ? 0.8 + (i % 3) * 0.22 : 0.45);
  });
  if (done != s.done && q == world.me && done) playPond(done == 3 ? "brise" : "coup");
  s.done = done;
  if (q == world.me && done == 3 && !joked) {
    joked = true;
    say(q, "Voilà, la glace est brisée.", 2600);
  }
  // The hole opens at once, water and all.
  s.hole.visible = done == 3;
  s.hole.scale.setScalar(Math.min(1, 0.4 + (u - 3 * STROKE) / 200));
  return on;
}
function rodOf(q) {
  if (sets.has(q.id)) return sets.get(q.id);
  const g = new T.Group(),
    s = { g, held: null, k: null };
  for (const k of ["rod", "line", "short", "float", "ring", "hole"]) g.add((s[k] = model(k)));
  s.ring.visible = false;
  if (icy()) {
    for (const k of ["bar", "crack0", "crack1", "crack2"]) g.add((s[k] = model(k)));
    s.chips = CHIPS.map(() => model("chip"));
    g.add(...s.chips);
    // Already there when I came, or less movement was asked for: the hole is made.
    const t = now();
    s.born = still || (q != world.me && t - since < 3000) ? t - OPEN : t;
  }
  space.add(g);
  sets.set(q.id, s);
  return s;
}
/** A guess for the others, the same from one moment to the next: their page doesn't say what they hold. */
const theirs = (q) => CATCHES[[...String(q.id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, Math.floor(now() / 60_000)) % 8].k;

function draw(q, s, t) {
  const { g } = s,
    up = poseOf(q) == "prise",
    bite = q == world.me && mine?.bite && t > mine.bite;
  // From the boards, whatever their size.
  const deck = q.g.position.y + 0.42 * 0.84;
  g.position.set(q.g.position.x, deck - 0.42, q.g.position.z);
  g.rotation.y = q.a;
  const low = WATER - g.position.y;
  const shut = !!s.chips && breaking(q, s, t - s.born, low);
  s.rod.visible = !shut;
  s.line.visible = s.float.visible = !up && !shut;
  if (!s.chips) s.hole.visible = false;
  s.short.visible = up;
  const breath = still ? 0 : Math.sin(t * 0.0021 + g.position.z) * 0.012,
    dip = bite ? -0.13 + (still ? 0 : Math.sin(t * 0.03) * 0.05) : q == world.me && mine?.nibble > t ? -0.045 : 0;
  s.float.position.set(0, low + breath + dip, CAST);
  s.hole.position.set(0, low - 0.012, CAST);
  s.rod.rotation.x = bite ? 0.03 : 0;
  const u = bite || (q == world.me && mine?.plop <= t && mine.plop > t - 900) ? ((t - (bite ? mine.bite : mine.plop)) % 900) / 900 : null;
  s.ring.visible = u != null;
  if (u != null) {
    s.ring.position.set(0, low + 0.02, CAST);
    s.ring.scale.setScalar(0.4 + u * 1.8);
  }
  const k = up ? (q == world.me ? mine?.held : theirs(q)) : null;
  if (k != s.k) {
    if (s.held) g.remove(s.held);
    s.held = k ? model(k) : null;
    if (s.held) g.add(s.held);
    s.k = k;
  }
  if (!s.held) return;
  s.held.position.set(TIP[0], 1.04, TIP[1]);
  s.held.rotation.set(0, Math.PI / 2 + (still ? 0 : Math.sin(t * 0.0016) * 0.5), still ? 0 : Math.sin(t * 0.004) * 0.09);
  // Going back: from the hook to the water.
  if (q == world.me && mine?.back) {
    const v = Math.min(1, (t - mine.back) / 520);
    s.held.position.set(TIP[0], 1.04 + Math.sin(v * Math.PI) * 0.35 - v * (1.04 - low), TIP[1] + v * (CAST - TIP[1]));
    s.held.rotation.z = v * 2.4;
  }
}

// ───────── My line ─────────

/** { next: when it bites, nibble, bite, held, back, plop, tries, last } */
let mine = null;
let wanted = false;
const cast = (t) => Object.assign(mine, { next: t + waitFor(Math.random()), nibble: 0, bite: 0, held: null, back: 0, plop: t + 200 });

/** To a free place of the jetty, and sit there. `bottle`: it is what I saw floating that I am after. */
export function goFishing(bottle) {
  const { me } = world;
  if (bottle) wanted = true;
  if (poseOf(me)) return;
  const free = PLACES.filter((p) => !world.cast.some((q) => q != me && Math.hypot(q.x - p.seat[0], q.y - p.seat[1]) < 0.6));
  if (!free.length) return say(me, "🎣 Plus une place sur le ponton !", 2600);
  const far = (p) => Math.hypot(p.cell[0] - me.x, p.cell[1] - me.y),
    p = free.sort((a, b) => far(a) - far(b))[0];
  walk(me, ...p.cell, true);
  // Already there, but at the edge of the cell: the last step all the same.
  if (!me.path && far(p) > 0.05 && far(p) < 1) me.path = [[...p.cell]];
  me.job = { o: { k: "ponton" }, how: { pose: "peche", seat: 0.16, stay: true }, cell: p.cell, a: p.a, seat: p.seat, on: false };
  // From the side, a little ahead: who fishes, their rod and what comes up; from whichever side is nearer. On a phone held up, more from the front.
  const turn = Math.PI * 2,
    tall = innerHeight > innerWidth,
    aside = tall ? 0.4 : 1.15,
    sides = [p.a + aside, p.a - aside].map((a) => target.a + ((((a - target.a) % turn) + turn * 1.5) % turn) - turn / 2);
  Object.assign(target, { d: tall ? 11 : Math.min(target.d, 9), p: 0.34, a: sides.sort((a, b) => Math.abs(a - target.a) - Math.abs(b - target.a))[0], follow: true });
}
/** On the jetty: a rod waits there, and the bottles. */
export function pondNear() {
  const { me } = world,
    d = Math.min(...PLACES.map((p) => Math.hypot(p.cell[0] - me.x, p.cell[1] - me.y)));
  if (d > 1.1) return null;
  const all = [{ t: "peche", n: "Pêcher" }, { t: "bouteilles", n: "Les bouteilles à la mer" }];
  return { ...all[0], d, all };
}
/** What can be done with a rod in hand; null: I have none. */
export function pondChoices() {
  if (!poseOf(world.me) || !mine) return null;
  if (mine.held || mine.back) return [];
  if (mine.opens > now()) return [{ t: "peche:range", n: "Ranger la canne" }];
  return [{ t: "peche:tire", n: mine.bite && now() > mine.bite ? "Ferrer !" : "Remonter la ligne" }, { t: "peche:range", n: "Ranger la canne" }];
}
/** « peche… » and « bouteille… »; false when it is none of that. `rise`: gets up. */
export function meetPond(k, a, rise) {
  if (k == "bouteilles") return (on.bottles(), true);
  if (k == "bouteille") return (goFishing(true), true);
  if (k != "peche") return false;
  if (a == k) return (goFishing(), true);
  if (a == "range") return (rise(), true);
  if (!mine || mine.held) return true;
  const t = now();
  if (!mine.bite || t < mine.bite) {
    say(world.me, mine.tries++ % 2 ? "Rien. Juste un ver qui bâille." : "Trop tôt ! Rien au bout.", 2200);
    return (cast(t), true);
  }
  playPond("prise");
  const bottle = world.bottles && (wanted || mine.caught >= 2 || Math.random() < 0.45);
  mine.caught++;
  hold(bottle ? "bouteille" : (mine.what = catchOf(Math.random(), Math.random(), { night: !!air().lit, ice: !!air().snow, last: mine.last })).k);
  if (bottle) {
    wanted = false;
    mine.caught = 0;
    on.open();
  } else {
    const { n, text, kiss, k: what } = mine.what;
    mine.last = what;
    on.talk({ name: n, text, choices: kiss ? [{ t: "peche:relache", n: "Le remettre à l'eau" }, { t: "peche:bisou", n: "Lui faire un bisou d'abord" }] : [{ t: "peche:relache", n: "Rendre ça à la mare" }] });
  }
  return true;
}
function hold(k) {
  Object.assign(mine, { held: k, bite: 0, next: Infinity });
  world.me.job.how = { ...world.me.job.how, pose: "prise" };
}
/** What I answered to what hangs there. False: it wasn't about that. */
export function answerPond(c) {
  if (!c.startsWith("peche:")) return false;
  if (!mine?.held) return (on.talk(null), true);
  if (c == "peche:bisou") on.talk({ name: mine.what.n, text: mine.what.kiss, choices: [{ t: "peche:relache", n: "Le remettre à l'eau" }] });
  else throwBack();
  return true;
}
/** Back into the water, and the line with it. */
export function throwBack() {
  on.talk(null);
  if (!mine?.held || mine.back) return;
  mine.back = now();
}

/** Every picture, in the village. */
export function pondLife(t) {
  if (world.scene.t != "village") {
    if (sets.size || drifting) clearPond();
    if (mine) stop();
    return;
  }
  since ||= t;
  const { me } = world,
    pose = me && !world.edit ? poseOf(me) : null;
  if (pose && !mine) {
    mine = { tries: 0, caught: 0, last: null, opens: icy() && !still ? t + OPEN : t };
    // Through the ice, there is a hole to make first.
    cast(mine.opens);
  } else if (!pose && mine) stop();
  if (mine) {
    if (!mine.out && t >= mine.opens) {
      mine.out = true;
      playPond("lance");
    }
    if (mine.back && t > mine.back + 520) {
      playPond("plouf");
      me.job.how = { ...me.job.how, pose: "peche" };
      cast(t);
      mine.plop = t;
    }
    // It tastes first; then it takes, and it doesn't wait for ever.
    if (t > mine.next - 1600 && t < mine.next - 1300) mine.nibble = mine.next - 1150;
    if (!mine.bite && t > mine.next) {
      mine.bite = t;
      playPond("touche");
    }
    if (mine.bite && t > mine.bite + BITES_MS) {
      say(me, "Il a mangé l'appât, et il a dit merci.", 2600);
      cast(t);
    }
  }
  const fishers = world.cast.filter((q) => q.g && poseOf(q));
  for (const [id, s] of sets)
    if (!fishers.some((q) => q.id == id)) {
      const gone = world.cast.find((q) => q.id == id);
      if (gone) gone.lift = 0;
      space.remove(s.g);
      sets.delete(id);
    }
  for (const q of fishers) draw(q, rodOf(q), t);
  float(t);
}
function stop() {
  if (mine?.held) on.talk(null);
  mine = null;
}
/** A bottle I haven't read is there to be seen: it drifts, or it is caught in the ice. */
function float(t) {
  if (!drifting) {
    drifting = model("bottle");
    drifting.userData.t = "bouteille";
    drifting.scale.setScalar(1.1);
    space.add(drifting);
  }
  drifting.visible = !!world.bottles && !world.edit && mine?.held != "bouteille";
  if (!drifting.visible) return;
  const ice = !!air().snow,
    u = ice || still ? 1.2 : t * 0.00004;
  drifting.position.set(POND.x - 3.6 + Math.sin(u) * 1.6, ice ? 0.05 : 0.01 + Math.sin(t * 0.0018) * 0.015, POND.y + 1.4 + Math.cos(u * 1.3) * 1.5);
  drifting.rotation.set(ice || still ? 0 : Math.sin(t * 0.0015) * 0.12, u * 2, 0.1);
}
