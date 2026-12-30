import * as T from "three";
import { skate } from "./bag";
import { byTheIce, glide, iceAt, ontoIce, towards } from "../domain/ice";
import { bend, clamp, now, still } from "./bricks";
import { say, turnTo, walk } from "./actors";
import { burst } from "./dust";
import { upright } from "./shake";
import { show } from "./shown";
import { playIce } from "./sound";
import { space, target } from "./space";
import { world } from "./state";
import { air } from "./sun";

/**
 * The pond in the snow is a rink: skates on, one glides, turns, jumps, and leaves lines on the ice. Walking anywhere else
 * takes the skates off by itself. Nothing is counted; now and then one lands sitting down.
 */

let on = null; // { s: Skater, goal, trick, stroke, lean, against, off }
let coming = false;
let lines = null;
export const skating = () => !!on;

const FIGURES = [
  { t: "trick:saut", n: "Sauter", ms: 950 },
  { t: "trick:toupie", n: "Pirouette", ms: 2100 },
  { t: "trick:arabesque", n: "Arabesque", ms: 2500 },
];
const OFF = { t: "shoes", n: "Ranger les patins" };
/** What the ice offers from where I stand: skates, or figures once they are on. */
export function iceNear() {
  if (on) return [...FIGURES, OFF];
  const { me, scene, edit } = world;
  return scene.t == "village" && !edit && !coming && air().snow && byTheIce(me.x, me.y) ? [{ t: "skates", n: "Chausser les patins" }] : null;
}

const TALL = 0.075;
/** The villager may have been drawn again since: the skates go on the legs of today. */
function wear(q) {
  const { L } = q.g.userData;
  if (L[0].userData.skate) return;
  for (const l of L) l.add((l.userData.skate = skate()));
}
export function bare(q) {
  q.ice = null;
  for (const l of q.g?.userData.L ?? []) {
    const g = l.userData.skate;
    if (!g) continue;
    l.remove(g);
    g.traverse((m) => m.geometry?.dispose());
    delete l.userData.skate;
  }
  q.up = 0;
  if (q.g) upright(q);
}

/** To the edge, then on with them. */
export function lace() {
  const { me } = world;
  if (on || coming) return;
  coming = true;
  if (!iceAt(me.x, me.y)) walk(me, ...ontoIce(me.x, me.y), true);
}
export function unlace() {
  coming = false;
  if (!on) return;
  on = null;
  bare(world.me);
}
/** Another scene, another season: no trace left. */
export function clearIce() {
  unlace();
  if (!lines) return;
  space.remove(lines.m);
  lines.m.geometry.dispose();
  lines.m.material.dispose();
  lines = null;
}

/** Where one touched: on the ice, one glides there. False when it is elsewhere. */
export function skateTo(x, y) {
  if (!on || !iceAt(x, y)) return false;
  on.goal = [x, y];
  return true;
}
export function trick(k) {
  if (!on || on.trick) return;
  const f = FIGURES.find((g) => g.t == "trick:" + k),
    { s } = on,
    v = Math.hypot(s.vx, s.vy);
  // From a standstill, a little speed first.
  if (k != "toupie" && v < 0.0045) {
    s.vx += Math.sin(world.me.a) * 0.0045;
    s.vy += Math.cos(world.me.a) * 0.0045;
  }
  on.goal = null;
  on.trick = { k, t0: now(), ms: f.ms, a: world.me.a, down: k == "saut" && Math.random() < 0.13 };
  show(k);
  playIce(k);
}

/** The lines of the blades: a ring of them, the oldest rubbed out by the newest. */
const MOST = 420;
function mark(x, y, px, py) {
  if (!lines) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(MOST * 18), 3).setUsage(T.DynamicDrawUsage));
    const m = new T.Mesh(g, bend(new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, depthWrite: false, side: T.DoubleSide })));
    m.frustumCulled = false;
    m.raycast = () => {};
    space.add(m);
    lines = { m, i: 0 };
  }
  const l = Math.hypot(x - px, y - py);
  if (l < 0.001) return;
  const nx = -(y - py) / l,
    ny = (x - px) / l,
    p = lines.m.geometry.attributes.position;
  for (const side of [-0.09, 0.09]) {
    const q = [side - 0.014, side + 0.014],
      at = (u, v, o) => [u + 0.5 + nx * o, 0.075, v + 0.5 + ny * o];
    const [a, b, c, d] = [at(px, py, q[0]), at(px, py, q[1]), at(x, y, q[0]), at(x, y, q[1])];
    p.array.set([...a, ...c, ...b, ...b, ...c, ...d], lines.i * 18);
    lines.i = (lines.i + 1) % MOST;
  }
  p.needsUpdate = true;
}

const smooth = (k) => k * k * (3 - 2 * k);
function ended({ k, down }, t) {
  const { me } = world,
    { s } = on;
  if (k == "saut") {
    snow(me, t);
    playIce(down ? "chute" : "pose");
  }
  if (!down) return;
  s.vx *= 0.45;
  s.vy *= 0.45;
  on.trick = { k: "chute", t0: t, ms: 1700, a: me.a };
  show("chute");
  say(me, ["Oups !", "Même pas mal !", "La glace est froide…"][Math.floor(Math.random() * 3)], 1900);
}

/** One more moment on the ice, `push`: the way the arrows go. False when I am not skating. */
export function skateLife(t, dt, push) {
  const { me } = world;
  if (coming && !me.path) {
    coming = false;
    if (world.scene.t == "village" && !world.edit && air().snow) {
      if (!iceAt(me.x, me.y)) [me.x, me.y] = ontoIce(me.x, me.y);
      on = { s: { x: me.x, y: me.y, vx: Math.sin(me.a) * 0.002, vy: Math.cos(me.a) * 0.002 }, goal: null, trick: null, stroke: 0, lean: 0, against: 0 };
      target.follow = true;
      playIce("pas");
    }
  }
  if (!on) return false;
  // Anything that makes me walk takes me off the ice.
  if (me.path || world.edit || !me.g) {
    unlace();
    return false;
  }
  wear(me);
  const { s } = on,
    px = s.x,
    py = s.y;
  if (push) on.goal = null;
  const way = on.trick?.k == "chute" ? null : (push ?? (on.goal && towards(s, ...on.goal)));
  if (on.goal && !way) on.goal = null;
  if (on.trick?.k == "toupie") {
    s.vx *= Math.exp(-dt * 0.002);
    s.vy *= Math.exp(-dt * 0.002);
  }
  const bumped = glide(s, on.trick ? null : way, dt);
  me.x = s.x;
  me.y = s.y;
  // Pushing against the bank for a moment: one wants to leave.
  on.against = bumped && push && Math.hypot(s.vx, s.vy) < 0.004 ? on.against + dt : 0;
  if (on.against > 900) {
    unlace();
    return false;
  }
  target.follow = true;
  const v = Math.hypot(s.vx, s.vy),
    was = me.a;
  if (!on.trick && v > 0.0005) turnTo(me, Math.atan2(s.vx, s.vy), dt * 0.7);
  const done = carry(me, on, { v, way, was, t, dt, push: () => playIce("pas") });
  if (done) ended(done, t);
  if (!me.up && on.trick?.k != "chute" && Math.hypot(s.x - px, s.y - py) < 1) mark(s.x, s.y, px, py);
  return true;
}
/** Someone else does a figure, on their own page. */
export function figure(q, k) {
  const f = FIGURES.find((g) => g.t == "trick:" + k);
  iceOf(q).trick = { k, t0: now(), ms: f?.ms ?? 1700 };
}
const iceOf = (q) => (q.ice ??= { x: q.x, y: q.y, a: q.a, v: 0, stroke: 0, lean: 0, trick: null });
/** They glide where their own page has said (engine/live.js › shadow): only their body is seen to here. */
export function skatesToo(q, t, dt) {
  const o = iceOf(q),
    { x, y } = o,
    far = Math.hypot(q.x - x, q.y - y);
  wear(q);
  o.v += (Math.min(far / Math.max(dt, 1), 0.01) - o.v) * Math.min(1, dt * 0.01);
  const done = carry(q, o, { v: o.v, way: o.v > 0.0025, was: o.a, t, dt });
  if (done?.k == "saut") snow(q, t);
  if (!q.up && far < 1) mark(q.x, q.y, x, y);
  Object.assign(o, { x: q.x, y: q.y, a: q.a });
}
const snow = (q, t) => burst(t, q.x + 0.5, q.y + 0.5, 0.12, { n: 26, colors: ["#ffffff", "#d7ecfa"], from: 0.12, wide: 0.9, up: 0.5, fall: 3, life: 0.8, size: 0.1 });

/** How a body stands on its skates, or goes through its figure: that one is returned once it is over. `was`: where it looked a moment ago. */
function carry(me, on, { v, way, was, t, dt, push }) {
  const { I, L, A } = me.g.userData,
    d = on.trick;
  upright(me);
  I.position.y = TALL;
  if (d) {
    const p = clamp((t - d.t0) / d.ms, 0, 1),
      k = Math.sin(Math.PI * p),
      turn = still ? 0 : 1;
    me.up = 0;
    if (d.k == "saut") {
      const h = clamp((p - 0.18) / 0.64, 0, 1);
      me.up = 4 * h * (1 - h) * 1.05;
      I.rotation.y = -smooth(h) * Math.PI * 4 * turn;
      const crouch = p < 0.18 ? p / 0.18 : p > 0.82 ? (1 - p) / 0.18 : 0;
      I.rotation.x = 0.28 * crouch;
      L[0].rotation.x = -0.55 * crouch;
      L[1].rotation.x = 0.5 * crouch + 0.12 * k;
      A[0].rotation.set(-1.35 * k, 0, 0.55 * k - 0.6 * crouch);
      A[1].rotation.set(-1.35 * k, 0, -0.55 * k + 0.6 * crouch);
    } else if (d.k == "toupie") {
      const e = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2,
        up = clamp(k * 1.7, 0, 1);
      I.rotation.y = -e * Math.PI * 2 * 7 * turn;
      A[0].rotation.set(0, 0, -0.13 - up * 2.8);
      A[1].rotation.set(0, 0, 0.13 + up * 2.8);
      L[1].rotation.x = -1.15 * up;
    } else if (d.k == "arabesque") {
      const b = Math.min(1, k * 1.8) * 0.98;
      I.rotation.x = b;
      // The leg one stands on stays straight, its blade where it was.
      I.position.set(0, TALL + 0.52 * (1 - Math.cos(b)), -0.52 * Math.sin(b));
      L[0].rotation.x = -b;
      L[1].rotation.x = b * 0.55;
      A[0].rotation.set(0, 0, -0.13 - b * 1.5);
      A[1].rotation.set(0, 0, 0.13 + b * 1.5);
    } else {
      const down = Math.min(1, p * 9, (1 - p) * 5);
      I.position.y = TALL - 0.4 * down;
      I.rotation.x = -0.18 * down;
      L[0].rotation.set(-1.5 * down, 0, -0.25 * down);
      L[1].rotation.set(-1.5 * down, 0, 0.25 * down);
      A[0].rotation.x = A[1].rotation.x = 0.7 * down;
    }
    if (p >= 1) {
      on.trick = null;
      me.up = 0;
      return d;
    }
  } else {
    // One leans into the turn.
    let da = (me.a - was) % (Math.PI * 2);
    if (da > Math.PI) da -= Math.PI * 2;
    if (da < -Math.PI) da += Math.PI * 2;
    on.lean += (clamp((-da / Math.max(dt, 1)) * 130, -0.32, 0.32) * Math.min(1, v / 0.004) - on.lean) * Math.min(1, dt * 0.008);
    const fast = Math.min(1, v / 0.006);
    I.rotation.set((way ? 0.26 : 0.12) * fast, 0, on.lean);
    if (way) {
      const before = Math.sin(on.stroke);
      on.stroke += dt * 0.0062;
      const w = Math.sin(on.stroke);
      if (before < 0 != w < 0) push?.();
      // One leg pushes out and back while the other carries.
      [Math.max(0, w), Math.max(0, -w)].forEach((q, i) => {
        L[i].rotation.set(q * 0.75 - 0.12, 0, (i ? 1 : -1) * q * 0.42);
        A[i].rotation.set((i ? -1 : 1) * w * 0.85, 0, (i ? 1 : -1) * 0.4);
      });
    } else {
      A[0].rotation.z = -0.13 - 0.55 * fast;
      A[1].rotation.z = 0.13 + 0.55 * fast;
      L[0].rotation.x = -0.1 * fast;
      L[1].rotation.x = 0.14 * fast;
    }
  }
}
