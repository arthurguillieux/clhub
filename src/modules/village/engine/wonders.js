import { letterboxOf } from "../domain/path";
import * as T from "three";
import { FOOTSTEPS, catHome, lying } from "../domain/souvenirs";
import { JETTY, along, rise } from "../domain/wild";
import { Batch, MAT, clamp, now, pick, still, uO } from "./bricks";
import { reached, say } from "./actors";
import { pigeon, turkey } from "./creatures";
import { burst } from "./dust";
import { beside, hail } from "./friends";
import { pieceModel } from "./furniture";
import { lyingThing } from "./keepsakes";
import { ring } from "./sound";
import { space } from "./space";
import { nameOf, together, world } from "./state";
import { air } from "./sun";
import { shout } from "./wildlife";

/**
 * The small surprises: what lies about, what answers when it is touched, who only passes by. None of it is needed, none
 * of it is announced: one comes across it.
 */

let props = [];
/** `on`: { found(k), build(step) }, set by village.js. */
let tell = {};
export const hearWonders = (on) => (tell = on);
export const wonderGroups = () => props.map((p) => p.g);
const find = (k) => props.find((p) => p.k == k);

const put = (k, g, x, y, z = 0, more = {}) => {
  g.position.set(x, z, y);
  g.traverse((m) => (m.castShadow = false));
  const p = { k, g, x: x - 0.5, y: y - 0.5, z, ...more };
  if (more.t) g.userData.t = more.t;
  props.push(p);
  space.add(g);
  return p;
};
const remove = (p) => {
  if (!p) return;
  space.remove(p.g);
  p.g.traverse((m) => m.geometry?.dispose());
  props = props.filter((q) => q != p);
};
export function dismissWonders() {
  [...props].forEach(remove);
}
const act = (x, y, t, n, more) => world.stage.acts.push({ x: x - 0.5, y: y - 0.5, t, n, ...more });

/** Where the bell hangs, and where the snowman grows: on either side of the square of the Agora. */
export const BELL = [23, 27];
export const SNOWMAN = [25, 25];
const PARTS = ["Rouler une grosse boule de neige", "Rouler la deuxième boule", "Rouler la tête", "Lui faire un visage", "Lui trouver un chapeau"];

function bell() {
  const post = new Batch(),
    b = new Batch();
  for (const x of [-0.42, 0.42]) post.box(x - 0.05, -0.05, 0, 0.1, 0.1, 1.6, "#7a5535", "wh", 0.02);
  post.box(-0.55, -0.06, 1.55, 1.1, 0.12, 0.1, "#8a6244", "wh", 0.02).slab([[-0.62, 0.2, 1.68], [0.62, 0.2, 1.68], [0.62, 0, 1.9], [-0.62, 0, 1.9]], 0.05, "#b5402e").slab([[0.62, -0.2, 1.68], [-0.62, -0.2, 1.68], [-0.62, 0, 1.9], [0.62, 0, 1.9]], 0.05, "#b5402e");
  b.cyl(0, 0, -0.52, 0.13, 0.24, 0.36, "#e0ac3a", "me", 18).sph(0, 0, -0.17, 0.135, "#e0ac3a", "me", 1, 1, 0.8, 14).tor(0, 0, -0.51, 0.235, 0.03, "#c08a24", Math.PI / 2, "me").sph(0, 0, -0.56, 0.055, "#5a4326", "m", 1, 1, 1, 8).cyl(0, 0, -0.1, 0.02, 0.02, 0.12, "#5a4326", "m", 6).cyl(0.02, 0.02, -0.95, 0.012, 0.012, 0.4, "#d9cbb0", "m", 5);
  const G = new T.Group(),
    hung = b.group();
  hung.position.y = 1.55;
  G.add(post.group(), hung);
  return [G, hung];
}
/** A cell of the way that leads to the letterbox, and three balloons tied to it. */
function balloons(i) {
  const b = new Batch();
  [["#ff5f7a", -0.24, 0, 1.75], ["#ffcc4a", 0.2, 0.1, 2.02], ["#5fb0ff", 0.02, -0.14, 2.3]].forEach(([c, x, y, z], j) => {
    b.sph(x, y, z, 0.2, c, "gl", 1, 1, 1.18, 14).cyl(x, y, z - 0.28, 0.03, 0.01, 0.05, c, "gl", 6).sph(x - 0.07, y + 0.13, z + 0.09, 0.035, "#ffffff", "on", 1, 0.5, 1.5, 6);
    b.slab([[x - 0.008, y, z - 0.27], [x + 0.008, y, z - 0.27], [0.008, 0, 0.9 - j * 0.05], [-0.008, 0, 0.9 - j * 0.05]], 0.012, "#f4ead8");
  });
  const [ox, oy] = world.lots[i],
    [x, y] = letterboxOf(world.gates[i]);
  return put("balloons", b.group(), ox + x, oy + y, 0);
}
function snowman(n) {
  const b = new Batch();
  b.sph(0, 0, 0.36, 0.44, "#ffffff", "sn", 1, 1, 0.9, 16);
  if (n > 1) b.sph(0, 0, 0.98, 0.32, "#ffffff", "sn", 1, 1, 0.95, 15);
  if (n > 2) b.sph(0, 0, 1.46, 0.235, "#ffffff", "sn", 1, 1, 1, 14);
  if (n > 3) {
    for (const s of [-1, 1]) b.sph(s * 0.08, 0.215, 1.52, 0.03, "#1b1826", "gl", 1, 1, 1, 7).slab([[s * 0.28, 0, 1.12], [s * 0.28, 0.04, 1.08], [s * 0.72, 0.1, 1.34], [s * 0.72, 0.08, 1.38]], 0.035, "#6d4a30");
    for (let i = 0; i < 5; i++) b.sph((i - 2) * 0.045, 0.222 - Math.abs(i - 2) * 0.008, 1.385 + Math.abs(i - 2) * 0.014, 0.014, "#1b1826", "m", 1, 1, 1, 5);
    for (const z of [0.86, 1.02]) b.sph(0, 0.31, z, 0.03, "#1b1826", "m", 1, 0.6, 1, 6);
    b.mat(new T.Matrix4().compose(new T.Vector3(0, 1.45, 0.34), new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), new T.Vector3(1, 1, 1)), () => b.cyl(0, 0, -0.14, 0, 0.045, 0.28, "#ff7a29", "m", 9));
    b.tor(0, 0, 1.24, 0.22, 0.055, "#39a96b").box(0.1, 0.2, 0.92, 0.1, 0.05, 0.32, "#39a96b", "pl", 0.02);
  }
  if (n > 4) b.cyl(0, 0, 1.64, 0.29, 0.29, 0.035, "#2b2b3a", "m", 18).cyl(0, 0, 1.65, 0.18, 0.17, 0.28, "#2b2b3a", "m", 18).cyl(0, 0, 1.67, 0.183, 0.18, 0.06, "#d9343f", "m", 18);
  return b.group();
}
function footprints() {
  const b = new Batch(),
    way = along(FOOTSTEPS);
  way.forEach(([x, y], i) => {
    if (i % 2) return;
    const [u, v] = way[Math.min(i + 1, way.length - 1)],
      a = Math.atan2(u - x, v - y),
      s = i % 4 ? 1 : -1,
      [X, Y] = [x + Math.cos(a) * 0.15 * s, y - Math.sin(a) * 0.15 * s];
    b.at(X, Y, 0.075, (-a * 2) / Math.PI, 1, () => b.sph(0, 0.06, 0, 0.1, "#8fa0c8", "m", 0.8, 1.25, 0.12, 8).sph(0, -0.12, 0, 0.075, "#8fa0c8", "m", 0.8, 0.9, 0.12, 7));
  });
  return b.group();
}
/** Homes in an order that is the same on everybody's screen. */
const sleepsAt = () => {
  const ids = world.homes.filter((h) => h.up).map((h) => h.id).sort(),
    n = catHome(Date.now(), new Date().getHours(), ids.length);
  return n == null ? -1 : world.homes.findIndex((h) => h.id == ids[n]);
};
export const catIsOut = () => sleepsAt() >= 0;

let grown = 0;
/** Sets out what there is to come across in this scene, at this hour. */
export function callWonders() {
  const runner = find("turkey");
  props = props.filter((p) => p != runner);
  dismissWonders();
  const { t, i } = world.scene,
    m = air();
  if (runner) {
    props.push(runner);
    if (t != "village" || world.edit) remove(runner);
  }
  // The houses are kept from one drawing to the next: none stays on its head.
  for (const g of world.stage.G)
    if (g.userData.flips) {
      g.rotation.z = 0;
      delete g.userData.flips;
    }
  if (t == "band" || world.edit) return;
  for (const s of lying(t, world.found, !!m.lit, !!m.snow)) {
    const [x, y] = s.lies.at,
      wood = JETTY.some((c) => c[0] == x && c[1] == y);
    if (!reached([x, y])) continue;
    put("keep:" + s.k, lyingThing(s.k), x + 0.5, y + 0.5, (t == "village" ? 0.08 : 0.02) + (t != "village" ? 0 : wood ? 0.16 : rise(x + 0.5, y + 0.5)), { t: "keep:" + s.k, a0: x * 1.3 });
    act(x + 0.5, y + 0.5, "keep:" + s.k, "Ramasser", { k: -0.6, rd: 1.6 });
  }
  if (t == "home" && sleepsAt() == i) {
    const spots = [...(world.stage.reach ?? [])].map((c) => c.split(",").map(Number)).filter(([x, y]) => Math.hypot(x - world.me.x, y - world.me.y) > 1.5).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const at = spots[Math.floor(spots.length * 0.4)];
    if (at) {
      put("cat", pieceModel({ k: "chat", x: 0, y: 0, c: 3, r: 0 }), at[0], at[1], 0.01, { t: "cat" });
      act(at[0] + 0.5, at[1] + 0.5, "cat", "Caresser le chat", { k: -0.4, rd: 1.6 });
    }
  }
  if (t != "village") return;
  const [g, hung] = bell();
  put("bell", g, BELL[0] + 0.5, BELL[1] + 0.5, 0.08, { t: "bell", hung });
  world.stage.soft.add(BELL + "");
  act(BELL[0] + 0.5, BELL[1] + 0.5, "bell", "Sonner la cloche", { rd: 1.7 });
  if (m.snow) {
    const n = world.snowman.length;
    const old = grown;
    grown = n;
    if (n) {
      put("snowman", snowman(n), SNOWMAN[0] + 0.5, SNOWMAN[1] + 0.5, 0.06, { t: "snow", from: n > old && old >= 0 ? now() : 0 });
      world.stage.soft.add(SNOWMAN + "");
    }
    act(SNOWMAN[0] + 0.5, SNOWMAN[1] + 0.5, "snow", n < PARTS.length ? PARTS[n] : "Admirer le bonhomme de neige", { rd: 1.7 });
    if (!world.found.has("moufle")) put("steps", footprints(), 0, 0, 0);
  }
  world.homes.forEach((h, j) => h.up && h.who.some((id) => world.birthdays.includes(id)) && balloons(j));
  if (!m.night) roost(true);
}
/** The first look at the snowman of the day: it doesn't pop up, it was there. */
export const settleSnowman = () => (grown = world.snowman.length);

// ───────── The pigeon ─────────

const down = new T.Raycaster();
/** The top of this house, to stand on: [x, y, z]. */
function roofOf(i) {
  const g = world.stage.G.find((q) => q.userData.t == "house:" + i);
  if (!g) return null;
  g.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(g),
    c = box.getCenter(new T.Vector3());
  let best = null;
  for (const [dx, dz] of [[0, 0], [0.7, 0.3], [-0.6, -0.4], [0.2, 0.9]]) {
    down.set(new T.Vector3(c.x + dx, 40, c.z + dz), new T.Vector3(0, -1, 0));
    const hit = down.intersectObject(g, true)[0];
    if (hit && (!best || hit.point.y > best[2])) best = [c.x + dx, c.z + dz, hit.point.y];
  }
  return best;
}
/** It chooses the roof one is the most likely to walk by. `first`: it is there already. */
function roost(first) {
  if (!world.homes.some((h) => h.up)) return;
  let p = find("pigeon");
  const { me } = world;
  const far = (i) => Math.hypot(world.lots[i][0] + 8 - me.x, world.lots[i][1] + 8 - me.y);
  const homes = world.homes.map((_, i) => i).filter((i) => world.homes[i].up && i != p?.home && far(i) > 9).sort((a, b) => far(a) - far(b));
  const home = pick(homes.slice(0, 3)) ?? world.homes.findIndex((h) => h.up),
    to = roofOf(home);
  if (!to) return;
  if (!p) p = put("pigeon", pigeon(), to[0], to[1], to[2], { t: "pigeon" });
  Object.assign(p, first ? { home, x: to[0], y: to[1], z: to[2], fly: null } : { home, fly: { from: [p.x, p.y, p.z], to, t: now() } });
}
function pigeonLife(p, t, k) {
  const { I, head, wings } = p.g.userData,
    { me } = world;
  if (p.fly) {
    const { from, to, t: t0 } = p.fly,
      l = Math.hypot(to[0] - from[0], to[1] - from[1]),
      u = still ? 1 : clamp((t - t0) / (900 + l * 95), 0, 1),
      e = u * u * (3 - 2 * u);
    [p.x, p.y] = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
    p.z = from[2] + (to[2] - from[2]) * e + Math.sin(u * Math.PI) * (2.5 + l * 0.12);
    p.g.rotation.y = Math.atan2(to[0] - from[0], to[1] - from[1]);
    wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(t * 0.032) * 0.95));
    I.rotation.x = -0.15;
    if (u == 1) p.fly = null;
  } else {
    wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * 1.35));
    I.rotation.x = 0;
    // A look around, and a peck.
    head.rotation.y = Math.round(Math.sin(t * 0.0011) * 2) * 0.55 * k;
    head.position.y = 0.4 - ((t * 0.0004) % 1 > 0.86 ? 0.13 : 0) * k;
    if (Math.hypot(p.x - me.x - 0.5, p.y - me.y - 0.5) < 6.2) scare(p);
  }
  p.g.position.set(p.x, p.z, p.y);
}
function scare(p) {
  if (p.fly) return;
  shout({ x: p.x - 0.5, y: p.y - 0.5, up: p.z }, "Rrrou !", 1100);
  burst(now(), p.x, p.y, p.z + 0.2, { n: 7, colors: ["#aab4c8", "#e6ebf4"], wide: 0.7, up: 0.8, fall: 1, life: 1.8, size: 0.1 });
  roost();
}

// ───────── The turkey on the run ─────────

let nextRun = 0;
/** It crosses the village by one of its roads, without looking back. */
export function runTurkey() {
  remove(find("turkey"));
  const { x0, x1 } = world.bounds,
    { me } = world,
    road = [...world.roads].sort((a, b) => Math.abs(a - me.y) - Math.abs(b - me.y))[0] ?? 12,
    way = Math.random() < 0.5 ? 1 : -1;
  // It appears at the edge of what one sees.
  const from = clamp(me.x - way * 17, x0, x1),
    to = clamp(me.x + way * 30, x0 - 4, x1 + 4);
  put("turkey", turkey(), from, road + 1, 0.08, { t: "turkey", way, to, road: road + 1, v: 0.0062, from: now() });
}
function turkeyLife(p, t, dt, k) {
  const { I, head, legs, wings } = p.g.userData,
    s = Math.sin(t * (p.fast ? 0.034 : 0.024)) * k;
  p.g.scale.setScalar(clamp((t - p.from) / 350, 0.01, 1));
  if (still) p.x = p.to;
  p.x += p.way * p.v * (p.fast ? 1.7 : 1) * dt;
  p.g.position.set(p.x, 0.08 + Math.abs(s) * 0.1, p.road + Math.sin(p.x * 0.7) * 0.35);
  p.y = p.g.position.z;
  p.g.rotation.y = (p.way * Math.PI) / 2 - Math.cos(p.x * 0.7) * 0.2 * p.way;
  legs.forEach((l, i) => (l.rotation.x = (i ? s : -s) * 0.95));
  wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (p.fast ? 0.7 + Math.abs(s) * 0.8 : 0.12 + Math.abs(s) * 0.15)));
  I.rotation.z = s * 0.1;
  head.rotation.x = 0.12 + s * 0.12;
  // Right through it: that's touching it too.
  if (!p.fast && Math.hypot(p.x - world.me.x - 0.5, p.y - world.me.y - 0.5) < 0.8) caught(p);
  if (p.way * (p.to - p.x) < 0) remove(p);
}
function caught(p) {
  if (p.fast) return;
  p.fast = true;
  p.to += p.way * 14;
  shout({ get x() { return p.x - 0.5; }, get y() { return p.y - 0.5; }, up: 0.3 }, pick(["GLOUGLOU !!!", "Glou ! Jamais !", "Glouglou, pas aujourd'hui !"]), 1700);
  burst(now(), p.x, p.y, 0.6, { n: 16, colors: ["#7a4a2c", "#b8743a", "#f2d9a8"], wide: 1, up: 1.7, fall: 1.6, life: 2.2, size: 0.14 });
  tell.found("plume");
}

// ───────── One day, one hour ─────────

/** 1 April: for a few seconds, the houses stand on their heads. */
let flip = 0;
export function turnOver(asked) {
  const d = new Date();
  flip = !still && (asked || (d.getMonth() == 3 && d.getDate() == 1)) ? now() : 0;
}
const UP = 4200,
  BACK = 1100;
function flipLife(t) {
  if (!flip) return false;
  const s = t - flip,
    u = clamp((s - UP) / BACK, 0, 1),
    a = Math.PI * (1 - u * u * (3 - 2 * u));
  for (const g of world.stage.G) {
    if (!g.userData.t?.startsWith("house:")) continue;
    if (!g.userData.flips) {
      const box = new T.Box3().setFromObject(g),
        c = box.getCenter(new T.Vector3());
      g.userData.flips = [c.x - g.position.x, c.y];
      g.userData.home = [g.position.x, g.position.y];
    }
    const [cx, cy] = g.userData.flips,
      [x, y] = g.userData.home;
    g.rotation.z = a;
    g.position.x = x + cx - (Math.cos(a) * cx - Math.sin(a) * cy);
    g.position.y = y + cy - (Math.sin(a) * cx + Math.cos(a) * cy) + Math.sin(u * Math.PI) * 0.8;
    if (u < 1) continue;
    g.rotation.z = 0;
    g.position.x = x;
    g.position.y = y;
    delete g.userData.flips;
  }
  if (u < 1) return true;
  flip = 0;
  say(world.me, "… Poisson d'avril ! 🐟", 3000);
  return true;
}

/** Midnight: every light goes out, once, and comes back. */
let asked = 0;
let dark = false;
export const strikeMidnight = () => (asked = now());
function midnight(t) {
  const d = new Date(),
    s = asked ? t - asked : d.getHours() || d.getMinutes() || d.getSeconds() > 3 ? 1e9 : d.getSeconds() * 1000 + d.getMilliseconds();
  if (asked && s > 3000) asked = 0;
  const out = s > 250 && s < 1150 && !!air().lit && world.scene.t == "village";
  if (out) {
    uO.value = 0;
    for (const k of ["wi", "tw", "tw2", "on"]) MAT[k].color.setScalar(0.07);
    MAT.po.visible = false;
  } else if (dark) {
    uO.value = air().glow;
    for (const k of ["wi", "tw", "tw2", "on"]) MAT[k].color.setScalar(1);
    MAT.po.visible = true;
    say(world.me, "Minuit ! 🌙", 2800);
  }
  dark = out;
}

// ───────── The trees of the square ─────────

let shaken = null;
/** What falls from them: snow, leaves, petals. */
function shakeTree(n) {
  const g = world.stage.G.find((q) => q.userData.t == "shake:" + n);
  if (!g) return;
  const m = air(),
    [x, y] = [g.position.x, g.position.z],
    tall = g.userData.tall;
  beside({ x: x - 0.5, y: y - 0.5 }, () => {
    const t = now();
    world.me.pat = t + 900;
    shaken = { g, t };
    burst(t, x, y, tall * 0.75, {
      n: 46,
      colors: m.snow ? ["#ffffff", "#eef2ff"] : m.dec == "hall" ? ["#e8863c", "#d25a3a", "#e8b23c"] : ["#7cc862", "#ffd0e4", "#ffffff"],
      from: tall * 0.28,
      wide: 0.35,
      up: 0.7,
      fall: m.snow ? 2.6 : 1.5,
      life: m.snow ? 1.9 : 2.6,
      size: m.snow ? 0.26 : 0.17,
    });
    setTimeout(() => say(world.me, m.snow ? pick(["Brrr ! Dans le cou !", "Ouh, c'est froid !", "Il neige !"]) : pick(["Atchoum !", "Il pleut des feuilles !", "Hihi !"]), 1900), still ? 0 : 700);
  });
}

// ───────── Every moment, and every touch ─────────

export function wondersLife(t, dt) {
  midnight(t);
  const k = still ? 0 : 1,
    { scene } = world;
  if (shaken) {
    const s = (t - shaken.t) / 1100;
    shaken.g.rotation.x = s < 1 ? Math.sin(s * 34) * 0.085 * (1 - s) * k : 0;
    shaken.g.rotation.z = s < 1 ? Math.cos(s * 29) * 0.07 * (1 - s) * k : 0;
    if (s >= 1) shaken = null;
  }
  for (const p of [...props]) {
    if (p.k == "turkey") turkeyLife(p, t, dt, k);
    else if (p.k == "pigeon") pigeonLife(p, t, k);
    else if (p.k == "balloons") p.g.rotation.set(Math.sin(t * 0.0011 + p.x) * 0.06 * k, 0, Math.sin(t * 0.0016 + p.y) * 0.09 * k);
    else if (p.k == "bell") p.hung.rotation.x = p.rung ? Math.sin((t - p.rung) * 0.0085) * 0.75 * Math.max(0, 1 - (t - p.rung) / 3400) * k : 0;
    else if (p.k == "cat") p.g.scale.y = 1 + Math.sin(t * 0.0017) * 0.025 * k;
    else if (p.k == "snowman" && p.from) {
      const u = clamp((t - p.from) / 420, 0, 1),
        w = u - 1;
      p.g.scale.y = still ? 1 : 0.8 + 0.2 * (1 + 2.7 * w * w * w + 1.7 * w * w);
      if (u == 1) p.from = 0;
    } else if (p.a0 != null) p.g.children.at(-2).position.y = Math.sin(t * 0.002 + p.a0) * 0.06 * k;
  }
  if (scene.t != "village" || world.edit) return void (nextRun = 0);
  if (!nextRun) nextRun = t + 45_000 + Math.random() * 60_000;
  if (t > nextRun && !still) {
    nextRun = t + 210_000 + Math.random() * 180_000;
    if (world.me.y > -4) runTurkey();
  }
  return flipLife(t);
}

/** What can be done with what moves; what stays put is among the scene's own acts. */
export function wonderNear() {
  const p = find("turkey"),
    d = p ? Math.hypot(p.x - 0.5 - world.me.x, p.y - 0.5 - world.me.y) : 99;
  return p && !p.fast && d < 3.4 ? { t: "turkey", n: "Attraper le dindon" } : null;
}

/** Something was touched, or chosen beside it. False when it is none of these. */
export function meetWonder(k, a) {
  if (k == "keep") {
    const p = find("keep:" + a);
    if (!p) return true;
    beside({ x: p.x, y: p.y }, () => {
      if (!props.includes(p)) return;
      world.me.pat = now() + 700;
      burst(now(), p.x + 0.5, p.y + 0.5, p.z + 0.3, { n: 24, colors: ["#ffe26a", "#fff6cf", "#39ffb0"], wide: 1.1, up: 2.2, fall: 3.4, size: 0.11 });
      remove(p);
      if (a == "moufle") remove(find("steps"));
      world.stage.acts = world.stage.acts.filter((q) => q.t != "keep:" + a);
      tell.found(a);
    });
  } else if (k == "shake") shakeTree(+a);
  else if (k == "bell")
    beside({ x: BELL[0], y: BELL[1] }, () => {
      const p = find("bell");
      if (!p) return;
      ring();
      p.rung = now();
      world.me.pat = p.rung + 900;
      shout({ x: BELL[0], y: BELL[1], up: 1.5 }, "🔔 Ding ! Dong !", 2600);
      // Those who are out look up, and wave.
      world.cast.filter((q) => q != world.me && !q.dog && !q.job?.on).slice(0, 8).forEach((q, i) =>
        setTimeout(() => {
          if (!world.cast.includes(q)) return;
          q.path = null;
          q.a = Math.atan2(BELL[0] - q.x, BELL[1] - q.y);
          hail(q, pick(["Ohé !", "Coucou !", "J'arrive !", "À table ?"]));
        }, 500 + i * 230),
      );
    });
  else if (k == "snow")
    beside({ x: SNOWMAN[0], y: SNOWMAN[1] }, () => {
      const n = world.snowman.length,
        [x, y] = [SNOWMAN[0] + 0.5, SNOWMAN[1] + 0.5];
      if (n >= PARTS.length) {
        const by = [...new Set(world.snowman)].map((id) => (id == world.me.id ? "toi" : nameOf(id)));
        shout({ x: SNOWMAN[0], y: SNOWMAN[1], up: 1.2 }, `⛄ Bâti par ${together(by)}`, 4200);
        return tell.found("carotte");
      }
      world.me.pat = now() + 1100;
      burst(now(), x, y, 0.3 + n * 0.3, { n: 30, colors: ["#ffffff", "#e6eeff"], wide: 0.9, up: 1.5, fall: 4, size: 0.17 });
      tell.build(n + 1);
    });
  else if (k == "cat")
    beside({ x: find("cat")?.x + 0.5, y: find("cat")?.y + 0.5 }, () => {
      const p = find("cat");
      if (!p) return;
      world.me.pat = now() + 2200;
      shout({ x: p.x + 0.5, y: p.y + 0.5, up: -0.2 }, pick(["Rrrr… rrrr…", "Mrrr ? 💤", "Rrrr… ❤️"]), 2600);
    });
  else if (k == "turkey" || k == "pigeon") {
    const p = find(k);
    if (p) (k == "turkey" ? caught : scare)(p);
  } else return false;
  return true;
}
