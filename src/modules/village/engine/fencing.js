import * as T from "three";
import { SWORD } from "../domain/woods";
import { turnTo } from "./actors";
import { clamp, now, still } from "./bricks";
import { burst } from "./dust";
import { playWoods } from "./sound";
import { show } from "./shown";
import { target } from "./space";
import { world } from "./state";
import { PLANTED, sword } from "./sword";

/**
 * The sword in the hands of a villager: taken out of its rock and held up high, facing whoever plays, as in the old
 * games seen from above; then carried on the back, and swung in a wide arc of light. Held down, it gathers its strength:
 * let go, it goes all the way round.
 */

const ease = (u) => ((v) => v * v * (3 - 2 * v))(clamp(u, 0, 1)),
  mix = (a, b, u) => a + (b - a) * u,
  part = (t, from, to) => clamp((t - from) / (to - from), 0, 1);

// ───────── Taken ─────────

/** One steps up, takes hold of it, pulls; three short notes to turn round, and up on the long one. */
const HOLD = 700,
  PULL = 1500,
  OUT = PULL + 550,
  UP = PULL + 1060,
  GRAND = PULL + 1570,
  END = PULL + 4800;
let taking = null;
export const takingSword = () => !!taking;
export const armed = () => world.scene.t == "bois" && world.found.has(SWORD) && !taking;

let box = null;
/** The words, as in an old game: white on black. */
function legend(text) {
  box?.remove();
  box = null;
  if (!text) return;
  box = document.createElement("p");
  box.className = "vg-legend";
  box.lang = "en";
  box.setAttribute("role", "status");
  box.textContent = text;
  world.me.e.parentElement.append(box);
}
export function takeSword() {
  const { me, stage } = world,
    rock = stage.planted.position,
    [dx, dy] = [me.x + 0.5 - rock.x, me.y + 0.5 - rock.z],
    d = Math.hypot(dx, dy) || 1;
  me.path = null;
  sheathe();
  stage.planted.visible = true;
  taking = { t0: now(), step: 0, was: { d: target.d, p: target.p, u: target.u }, from: [me.x, me.y], to: [rock.x - 0.5 + (dx / d) * 1.02, rock.z - 0.5 + (dy / d) * 1.02], a: Math.atan2(-dx, -dy) };
  Object.assign(target, { d: 11, p: 0.38, u: 0.75, follow: true });
  legend("It's dangerous to go alone! Take this.");
}
/** What happens around me meanwhile. */
export function takingLife(t) {
  if (!taking) return;
  const { me, stage } = world,
    s = t - taking.t0,
    due = (k, at) => taking.step == k && s >= at && ++taking.step;
  if (due(0, PULL)) playWoods("epee");
  if (stage.planted) stage.planted.position.y = PLANTED + 0.1 + part(s, PULL, OUT) ** 2 * 0.95;
  if (due(1, OUT)) {
    if (stage.planted) stage.planted.visible = false;
    taking.found = true;
  }
  const sparks = (n, wide) => burst(t, me.x + 0.5, me.y + 0.5, 2.5, { n, colors: ["#fff3c0", "#ffe26a", "#ffffff", "#8ff0c8"], from: 0.1, wide, up: 1.8, fall: 2.6, life: 2, size: 0.15 });
  if (due(2, UP)) sparks(18, 1.1);
  if (due(3, GRAND)) sparks(60, 2);
  if (s > END) {
    Object.assign(target, taking.was);
    legend(null);
    taking = null;
    loosen(me);
  }
}
/** Mine from now on: told once. */
export const justTaken = () => {
  if (!taking?.found) return false;
  taking.found = false;
  return true;
};
/** Another scene. */
export function leaveSword() {
  taking = null;
  legend(null);
  for (const q of [world.me, ...(world.people ?? [])]) sheathe(q);
}

// ───────── In the hand, on the back ─────────

const gearOf = (q) => q?.g?.userData.gear;
/** The blade, the light it leaves behind and the one it shines with. */
function draw(q) {
  const { I } = q.g.userData;
  let gear = gearOf(q);
  if (!gear) {
    gear = q.g.userData.gear = { blade: sword(), trail: trail(), rays: rays(), size: I.scale.clone(), ready: 0 };
    I.add(gear.blade, gear.trail, gear.rays);
  }
  return gear;
}
/** Back in the bag. */
export function sheathe(q = world.me) {
  const gear = gearOf(q);
  if (q) q.fence = null;
  if (!gear) return;
  loosen(q);
  for (const g of [gear.blade, gear.trail, gear.rays]) {
    g.parent?.remove(g);
    g.traverse((m) => m.geometry?.dispose());
  }
  gear.trail.material.dispose();
  gear.rays.material.dispose();
  delete q.g.userData.gear;
}
/** Everything back where the walk expects it. */
function loosen(q) {
  const { A, I, head, gear } = q.g.userData;
  A.forEach((a, i) => {
    a.rotation.set(a.rotation.x, 0, i ? 0.13 : -0.13);
    a.scale.y = 1;
  });
  head.rotation.set(0, 0, 0);
  I.position.x = I.position.z = 0;
  if (!gear) return;
  I.scale.copy(gear.size);
  gear.trail.visible = gear.rays.visible = false;
  gear.trail.scale.set(1, 1, 1);
}
const DOWN = new T.Vector3(0, -1, 0),
  way = new T.Vector3();
/** This hand goes there, seen from the feet; an arm may stretch a little, as in a drawing. */
function reach(q, i, x, y, z) {
  const { A, torso: C } = q.g.userData,
    a = A[i];
  way.set(x, y, z).divide(C.scale).sub(a.position);
  const far = way.length();
  a.quaternion.setFromUnitVectors(DOWN, way.divideScalar(far));
  a.scale.y = clamp(far / 0.44, 0.8, 2.3);
}
const squash = (q, k) => {
  const { I, gear } = q.g.userData;
  I.scale.set(gear.size.x / Math.sqrt(k), gear.size.y * k, gear.size.z / Math.sqrt(k));
};
const glow = () => new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });

/** Beams behind whoever holds it up. */
function rays() {
  const n = 12,
    at = [],
    col = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      r = i % 2 ? 1.5 : 2.1,
      w = i % 2 ? 0.07 : 0.11;
    at.push(0, 0, 0, Math.cos(a - w) * r, Math.sin(a - w) * r, 0, Math.cos(a + w) * r, Math.sin(a + w) * r, 0);
    col.push(1, 0.86, 0.5, 0.6, 1, 0.86, 0.5, 0, 1, 0.86, 0.5, 0);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 4));
  const m = new T.Mesh(g, glow());
  m.visible = false;
  return m;
}
const CUTS = 32;
/** The crescent of light that follows the blade. */
function trail() {
  const g = new T.BufferGeometry(),
    index = [];
  for (let i = 0; i < CUTS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute("position", new T.Float32BufferAttribute(new Float32Array((CUTS + 1) * 6), 3));
  g.setAttribute("color", new T.Float32BufferAttribute(new Float32Array((CUTS + 1) * 8), 4));
  g.setIndex(index);
  const m = new T.Mesh(g, glow());
  m.visible = m.frustumCulled = false;
  return m;
}
function sweep(m, from, to, light) {
  const { position: p, color: c } = m.geometry.attributes;
  for (let i = 0; i <= CUTS; i++) {
    const u = i / CUTS,
      a = mix(from, to, u),
      out = 1.72,
      into = out - 0.12 - 0.72 * Math.sin(u * Math.PI * 0.62),
      k = light * u ** 1.4;
    p.setXYZ(i * 2, Math.sin(a) * out, 0, Math.cos(a) * out);
    p.setXYZ(i * 2 + 1, Math.sin(a) * into, 0, Math.cos(a) * into);
    c.setXYZW(i * 2, 1, 1, 0.94, k * 0.85);
    c.setXYZW(i * 2 + 1, 0.35, 1, 0.82, k * 0.12);
  }
  p.needsUpdate = c.needsUpdate = true;
}

// ───────── Swung ─────────

/** Ready, across, held an instant, and back. */
const READY = 50,
  ACROSS = 190,
  HELD = 290,
  BACK = 430;
/** Held down this long, it is ready to go round. */
const FULL = 850,
  SPIN = 560,
  WIDE = 2.6;
/** Where each one is with theirs: mine by what I press, the others' by what their own page says of it. */
const fenceOf = (q) => (q.fence ??= { swung: -9999, side: 1, again: false, held: 0, full: false, spun: -9999, round: 0 });
/** The button, or the space bar: a stroke at once; kept down, the sword fills with light; let go then, all the way round. */
export function press(down) {
  const f = fenceOf(world.me);
  if (down) {
    if (!armed() || now() - f.spun < SPIN) return;
    swing();
    f.held = now();
    f.full = f.told = false;
    return;
  }
  const go = f.held && f.full && armed();
  if (f.held && f.told && !go) show("repos");
  f.held = 0;
  f.full = false;
  if (!go) return;
  spin(world.me);
  show("tour");
  playWoods("tour");
}
const spin = (q) => Object.assign(fenceOf(q), { spun: now(), round: 0, again: false, swung: -9999, held: 0, full: false });
/** Someone else, on their own page. */
export function strikes(q, k) {
  const f = fenceOf(q);
  if (k == "tour") return spin(q);
  f.held = k == "garde" ? now() - HELD : 0;
  f.full = false;
  if (k == "coup") swing(q);
}
function mow(c, t, n) {
  c.g.visible = false;
  burst(t, c.x + 0.5, c.y + 0.5, 0.35, { n, colors: ["#6fc070", "#8fdc80", "#4f9a54"], from: 0.15, wide: 1.1, up: 2.2, fall: 5, life: 0.9, size: 0.14 });
}
/** A stroke in front of me: the tall grass flies. Pressed again meanwhile, the next one goes the other way. */
export function swing(me = world.me) {
  const t = now(),
    f = fenceOf(me),
    mine = me == world.me;
  if ((mine && !armed()) || t - f.spun < SPIN) return;
  if (t - f.swung < HELD - 40) {
    f.again = true;
    return;
  }
  f.side = t - f.swung < BACK + 260 ? -f.side : 1;
  f.again = false;
  if (mine) {
    show("coup");
    playWoods("coup");
  }
  const { stage } = world;
  for (const c of stage.tufts) {
    const dx = c.x - me.x,
      dy = c.y - me.y,
      d = Math.hypot(dx, dy);
    if (!c.g.visible || d > 1.9 || (d > 0.7 && dx * Math.sin(me.a) + dy * Math.cos(me.a) < d * 0.1)) continue;
    mow(c, t, 16);
  }
  // Counted from here: the very first sound may take a while to come.
  f.swung = now();
}
let broken = false;
/** What I do of my arms, after the rest of the body has moved. A body it can't move never stops the village: the sword is mine all the same. */
export function swordArm(q, walking, t, dt) {
  if (broken) return;
  try {
    fences(q, walking, t, dt);
  } catch (e) {
    broken = true;
    console.error("village.sword:", e);
    const gear = gearOf(q);
    if (gear) gear.blade.visible = gear.trail.visible = gear.rays.visible = false;
  }
}
function fences(q, walking, t, dt) {
  if (q == world.me && taking) return takes(q, t, dt);
  if (q == world.me ? !armed() : q.gear != "epee") return;
  const f = fenceOf(q),
    { side } = f,
    gear = draw(q),
    { blade, trail: light } = gear,
    { I, L } = q.g.userData,
    s = t - f.swung;
  if (t - f.spun < SPIN) return turnsRound(q, t);
  if (s >= HELD && f.again) return swing(q);
  loosen(q);
  if (f.held && s >= HELD) return gathers(q, t);
  if (s >= BACK) {
    // On the back, the grip above the shoulder.
    blade.scale.setScalar(0.95);
    blade.position.set(0.36, 0.98, -0.33);
    blade.rotation.set(0.1, 0, 2.45);
    // Its light drawn once, invisible: the first stroke will not have to wait for it.
    light.visible = gear.ready++ < 2;
    return;
  }
  const cut = 1 - (1 - part(s, READY, ACROSS)) ** 3,
    home = ease(part(s, HELD, BACK)),
    from = 2 * side,
    a = mix(mix(from, -1.75 * side, cut), 0.9, home),
    far = mix(0.52, 0.42, home),
    high = mix(0.74, 0.95, home);
  reach(q, 1, Math.sin(a) * far, high, Math.cos(a) * far + 0.06);
  if (s < HELD) reach(q, 0, -0.42, 0.62, side > 0 ? -0.3 * cut : 0.1);
  blade.position.set(Math.sin(a) * far, high, Math.cos(a) * far + 0.06);
  // Laid flat, pointing outwards.
  blade.rotation.set(Math.PI / 2 - home * 0.9, a, 0, "YXZ");
  blade.scale.setScalar(mix(1.3, 0.95, home));
  // The whole body goes with it: a step forward, the shoulders round, the head less.
  const push = Math.sin(part(s, 0, BACK) * Math.PI);
  I.position.z = still ? 0 : push * 0.2;
  I.rotation.y = (0.55 - cut * 1.1) * side * (1 - home);
  I.rotation.x = push * 0.1;
  q.g.userData.head.rotation.y = -I.rotation.y * 0.7;
  squash(q, 1 - 0.07 * push);
  if (!walking) {
    L[0].rotation.x = -0.55 * push * side;
    L[1].rotation.x = 0.55 * push * side;
  }
  light.visible = s > READY;
  light.position.set(0, high, 0.06);
  if (light.visible) sweep(light, mix(from, a, clamp(part(s, READY + 70, BACK - 40), 0, 0.85)), a, 1 - ease(part(s, ACROSS, BACK - 40)));
}
/** Held back, low, at my side: it trembles, and light runs up the blade. */
function gathers(q, t) {
  const { gear } = q.g.userData,
    f = fenceOf(q),
    { blade, trail: light } = gear,
    u = part(t - f.held, HELD, FULL),
    shake = still ? 0 : Math.sin(t * 0.07) * 0.012 * (1 + u),
    [x, y, z] = [0.46, 0.7 + shake, -0.12];
  if (q == world.me && !f.told) f.told = !!show("garde");
  light.visible = false;
  reach(q, 1, x, y, z);
  blade.position.set(x, y, z);
  blade.rotation.set(Math.PI / 2 + 0.12, BEHIND + shake * 2, 0, "YXZ");
  blade.scale.setScalar(1.1 + 0.2 * u);
  squash(q, 1 - 0.07 * u);
  q.g.userData.I.rotation.x = 0.08 * u;
  const spark = (n, wide, up) => {
    const a = q.a + BEHIND,
      far = 0.5 + Math.random() * 1.1;
    burst(t, q.x + 0.5 + Math.sin(a) * far, q.y + 0.5 + Math.cos(a) * far, 0.75, { n, colors: ["#8ff0c8", "#fff3c0", "#ffffff"], from: 0.12, wide, up, fall: 0.6, life: 0.7, size: 0.13 });
  };
  if (!f.full && u == 1) {
    f.full = true;
    if (q == world.me) playWoods("pret");
    spark(26, 1.3, 1.2);
  } else if (t - (gear.spark ?? 0) > (f.full ? 90 : 170)) {
    gear.spark = t;
    spark(f.full ? 3 : 1, 0.4, 0.5);
  }
}
/** Where the blade points while it waits, seen from my own front. */
const BEHIND = 2.1;
/** All the way round, and a little more: whatever stands near is mown as the blade goes by. */
function turnsRound(q, t) {
  const { I, L, gear } = q.g.userData,
    { blade, trail: light } = gear,
    f = fenceOf(q),
    u = part(t - f.spun, 0, SPIN),
    turn = (1 - (1 - u) ** 2.4) * Math.PI * 2,
    // Without movement asked for, only the blade goes round.
    a = still ? BEHIND + turn : BEHIND,
    high = 0.8;
  loosen(q);
  I.rotation.y = still ? 0 : turn;
  I.rotation.x = 0;
  I.position.y += still ? 0 : Math.sin(u * Math.PI) * 0.16;
  reach(q, 1, Math.sin(a) * 0.55, high, Math.cos(a) * 0.55);
  reach(q, 0, -0.5, 0.8, 0.1);
  blade.position.set(Math.sin(a) * 0.55, high, Math.cos(a) * 0.55);
  blade.rotation.set(Math.PI / 2, a, 0, "YXZ");
  blade.scale.setScalar(1.45);
  squash(q, 1 + 0.06 * Math.sin(u * Math.PI));
  L[0].rotation.x = -0.35;
  L[1].rotation.x = 0.35;
  light.visible = true;
  light.scale.set(1.25, 1, 1.25);
  light.position.set(0, high, 0);
  sweep(light, a - Math.min(turn, Math.PI * 1.9), a, 1 - ease(part(u, 0.72, 1)));
  for (const c of world.stage.tufts) {
    const dx = c.x - q.x,
      dy = c.y - q.y;
    if (!c.g.visible || Math.hypot(dx, dy) > WIDE) continue;
    const at = (((Math.atan2(dx, dy) - q.a - BEHIND) % 6.2832) + 6.2832) % 6.2832;
    if (at <= turn) mow(c, t, 10);
  }
  if (!f.round++) burst(t, q.x + 0.5, q.y + 0.5, 0.8, { n: 34, colors: ["#8ff0c8", "#ffffff", "#fff3c0"], from: 1.5, wide: 1.6, up: 0.6, fall: 1.4, life: 0.8, size: 0.15 });
}
function takes(q, t, dt) {
  const s = t - taking.t0,
    { I, L, head } = q.g.userData,
    gear = draw(q),
    { blade, rays: beams } = gear,
    near = ease(part(s, 0, HOLD - 150));
  loosen(q);
  q.x = mix(taking.from[0], taking.to[0], near);
  q.y = mix(taking.from[1], taking.to[1], near);
  turnTo(q, s < OUT - 60 ? taking.a : target.a, dt * 1.6);
  blade.visible = s >= OUT;
  if (near < 1) for (const i of [0, 1]) L[i].rotation.x = Math.sin(s * 0.02 + i * Math.PI) * 0.5 * Math.hypot(taking.to[0] - taking.from[0], taking.to[1] - taking.from[1]);
  if (s < OUT) {
    // Both hands on the grip; it holds fast, then gives way.
    const hold = ease(part(s, HOLD - 200, HOLD + 150)),
      pull = part(s, HOLD + 200, PULL),
      out = part(s, PULL, OUT) ** 2,
      y = mix(0.7, 1.18 + out * 0.6, hold);
    for (const i of [0, 1]) reach(q, i, (i ? 0.05 : -0.05) + (i ? 0.25 : -0.25) * (1 - hold), y, mix(0.15, 0.72, hold));
    I.rotation.x = -0.16 * pull * (1 - out);
    I.position.x = still || out ? 0 : Math.sin(s * 0.09) * 0.012 * pull;
    squash(q, 1 - 0.09 * pull + 0.13 * out);
    return;
  }
  // Round to whoever plays, knees bent; then all of a sudden, up.
  const turn = ease(part(s, OUT, UP - 60)),
    up = part(s, UP - 60, UP + 90),
    pop = up ? Math.exp(-(s - UP + 60) / 130) * Math.cos((s - UP + 60) / 55) : 0,
    lift = up ? 1 - pop * 0.35 : 0,
    [x, y, z] = [mix(mix(0, 0.5, turn), 0.3, lift), mix(mix(1.5, 0.75, turn), HIGH, lift), mix(0.6, 0.18, Math.max(turn * 0.5, lift))];
  blade.position.set(x, y, z);
  blade.rotation.set(0, 0, mix(Math.PI, 0.55, turn) * (1 - lift) - 0.04 * lift);
  blade.scale.setScalar(mix(1, 1.35, lift));
  reach(q, 1, x, y - 0.06, z);
  // The other fist on the hip.
  reach(q, 0, mix(-0.3, -0.34, turn), mix(0.8, 0.42, turn), 0.16);
  head.rotation.set(-0.1 * lift, 0, 0.09 * lift);
  I.position.y += still ? 0 : Math.max(0, Math.sin(part(s, UP - 60, UP + 200) * Math.PI)) * 0.22;
  squash(q, 1 - 0.16 * turn * (1 - lift) + 0.05 * lift);
  L[0].rotation.x = L[1].rotation.x = 0;
  const shine = ease(part(s, UP, GRAND)) * (1 - ease(part(s, END - 500, END)));
  beams.visible = shine > 0;
  beams.position.set(0.3, HIGH + 0.75, -0.25);
  beams.rotation.z = still ? 0 : s * 0.0006;
  beams.scale.setScalar(0.4 + shine * (s > GRAND ? 0.85 : 0.6));
  beams.material.opacity = shine;
}
/** Above the head, whatever is worn on it. */
const HIGH = 1.92;
