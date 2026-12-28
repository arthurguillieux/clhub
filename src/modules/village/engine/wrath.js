import * as T from "three";
import { SEKHMET } from "../domain/look";
import { say, turnTo } from "./actors";
import { bend, still } from "./bricks";
import { inFire } from "./fury";
import { flames } from "./molten";
import { playWrath } from "./sound";
import { space } from "./space";
import { world } from "./state";

/** What the wing of Sekhmet does to whoever takes liberties: her throne is hers alone, and her fire catches. It only ever tickles. */

const { sin, cos, PI, min, max, random } = Math;
const clamp = (v) => min(1, max(0, v));
const ease = (v) => v * v * (3 - 2 * v);

// ───────── The throne ─────────

const SEAT = [10.5, 1.2, 0.98];
const FALLS = [10.5, 8.6];
/** When, in seconds: sitting, the bolt, the ground, back on one's feet, clean again. */
const SAT = 1.35,
  BOLT = 2.75,
  DOWN = 3.75,
  UP = 5.1,
  STAND = 5.7,
  CLEAN = 9.5;
const LINES = ["Message reçu.", "Ah. C'était pris.", "Ça sent le roussi, non ?", "Debout, c'est très bien aussi.", "Je voulais juste essayer…"];
let line = 0;
let show = null;
/** Is she busy with me? Nothing else then: neither steps nor doors. */
export const punished = () => !!show && show.s < STAND;

const glowOf = (rgb) => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"),
    q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, `rgba(${rgb},1)`);
  q.addColorStop(0.4, `rgba(${rgb},.45)`);
  q.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
};
/** A bolt, from the vault to the seat, broken wherever it likes. */
function bolt() {
  const p = [];
  for (let i = 0; i <= 11; i++) {
    const k = i / 11,
      wild = i && i < 11 ? 1 : 0;
    p.push(new T.Vector3(11 + (random() - 0.5) * 1.5 * wild, 13 - k * 11, 1.5 + (random() - 0.5) * 0.7 * wild));
  }
  const g = new T.Group();
  for (const [r, c, o] of [[0.055, "#ffffff", 1], [0.17, "#ffc93a", 0.45]]) {
    const path = new T.CurvePath();
    for (let i = 0; i < 11; i++) path.add(new T.LineCurve3(p[i], p[i + 1]));
    g.add(new T.Mesh(new T.TubeGeometry(path, 44, r, 5), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })));
  }
  g.visible = false;
  return g;
}
const black = (o) => bend(new T.MeshStandardMaterial({ color: "#070505", roughness: 1, ...o }));
const soot = black(),
  sootKnit = black({ skinning: true });
/** All black, but for the eyes. */
function blacken(q) {
  const was = [];
  q.g.traverse((o) => {
    if (!o.isMesh || o.material.transparent || !o.material.visible) return;
    was.push([o, o.material]);
    o.material = o.isSkinnedMesh ? sootKnit : soot;
  });
  const eyes = new T.Group();
  for (const s of [-1, 1]) {
    const white = new T.Mesh(ball, plain("#ffffff")),
      black = new T.Mesh(ball, plain("#17120f"));
    white.position.set(s * 0.1, 0, 0);
    white.scale.set(0.085, 0.1, 0.055);
    black.position.set(s * 0.1, 0, 0.052);
    black.scale.set(0.026, 0.032, 0.02);
    eyes.add(white, black);
  }
  return { was, eyes };
}
const ball = new T.SphereGeometry(1, 12, 9);
const plains = new Map();
const plain = (c) => plains.get(c) ?? plains.set(c, bend(new T.MeshBasicMaterial({ color: c, toneMapped: false }))).get(c);

/** Somebody else than her wants to sit there. */
export function dare() {
  const { me } = world;
  if (show) finish();
  me.path = me.job = null;
  const G = new T.Group(),
    smoke = [];
  const flash = new T.Sprite(new T.SpriteMaterial({ map: glowOf("255,226,150"), transparent: true, opacity: 0.001, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  flash.position.set(11, 2.2, 2.2);
  flash.scale.setScalar(16);
  const grey = glowOf("58,52,54");
  for (let i = 0; i < 9; i++) {
    const p = new T.Sprite(new T.SpriteMaterial({ map: grey, transparent: true, opacity: 0.001, depthWrite: false }));
    p.position.set(11, 1, 2);
    p.scale.setScalar(0.01);
    smoke.push(p);
  }
  // Shown at once, too small to be seen: what draws the soot is ready before the bolt falls.
  const first = new T.Mesh(ball, soot);
  first.scale.setScalar(0.002);
  first.position.set(11, 1, 1);
  const bolts = [bolt(), bolt(), bolt()];
  G.add(flash, first, ...bolts, ...smoke);
  space.add(G);
  show = { s: 0, G, flash, smoke, bolts, from: [me.x, me.y], arms: me.g.userData.A.map((a) => a.rotation.z), black: null, said: 0 };
  // No somersault for whoever asked for less movement.
  if (still) show.s = DOWN;
}
function clean() {
  if (!show?.black) return;
  for (const [o, m] of show.black.was) if (o.material == soot || o.material == sootKnit) o.material = m;
  show.black.eyes.parent?.remove(show.black.eyes);
  show.black = null;
}
function finish() {
  if (!show) return;
  clean();
  const { I, L, A } = world.me?.g?.userData ?? {};
  I?.rotation.set(0, 0, 0);
  I?.position.set(0, 0, 0);
  L?.forEach((l) => (l.rotation.x = 0));
  A?.forEach((a, i) => (a.rotation.z = show.arms[i]));
  if (world.me && show.s < STAND) world.me.up = 0;
  space.remove(show.G);
  show.G.traverse((o) => {
    if (o.geometry && o.isMesh && o.geometry != ball) o.geometry.dispose();
    if (o.material && o.material != soot) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
  show = null;
}
/** The body turned by `r`, its middle kept at `high`. */
function tumble(I, r, high) {
  I.rotation.x = r;
  I.position.y = high - 0.8 * cos(r);
  I.position.z = -0.8 * sin(r);
}
const steps = (y) => (y > 4.3 ? 0 : y > 3.7 ? 0.2 : y > 3.1 ? 0.4 : 0.6);

/** One moment of it. True as long as she holds me. */
export function wrathLife(t, dt) {
  if (!show) return false;
  const q = world.me;
  if (world.scene.t != "musee" || world.scene.i != -2 || !q?.g) return finish(), false;
  const before = show.s,
    s = (show.s += min(0.05, dt / 1000)),
    { I, L, A } = q.g.userData,
    past = (x) => before < x && s >= x;
  const tell = (n, text, ms) => {
    if (show.said >= n) return;
    show.said = n;
    say(q, text, ms);
  };
  // Dressed again meanwhile: the soot went with the clothes.
  if (show.black && !show.black.was[0]?.[0].parent) show.black = null;

  if (s < SAT) {
    // Up the steps, a little hop, and there.
    const k = clamp(s / 0.95),
      j = clamp((s - 0.95) / 0.4);
    const x = show.from[0] + (SEAT[0] - show.from[0]) * ease(clamp(k * 1.6)),
      y = show.from[1] + (2.5 - show.from[1]) * k;
    q.x = x;
    q.y = y + (SEAT[1] - y) * ease(j);
    q.up = steps(q.y) * (1 - j) + SEAT[2] * j + sin(j * PI) * 0.45;
    turnTo(q, j > 0 ? 0 : PI, dt * (j > 0 ? 2.4 : 1));
    L.forEach((l, i) => (l.rotation.x = j > 0 ? -1.45 * ease(j) : sin(s * 13 + i * PI) * 0.6));
  } else if (s < BOLT) {
    Object.assign(q, { x: SEAT[0], y: SEAT[1], up: SEAT[2] });
    // Comfortable… then something growls.
    const uneasy = clamp((s - 2) / 0.5);
    q.a = sin(s * 9) * 0.5 * uneasy;
    L.forEach((l, i) => (l.rotation.x = -1.45 + sin(s * 6 + i * PI) * 0.16));
    I.position.x = uneasy ? sin(s * 70) * 0.012 * uneasy : 0;
    if (s > SAT + 0.05) tell(1, "😌", 700);
    if (past(1.95)) playWrath("gronde");
    if (s > 2.1) tell(2, "😳", 650);
  }
  if (past(BOLT) || (still && !show.black && s < CLEAN)) {
    if (!still) playWrath("foudre");
    q.a = 0;
    I.position.x = 0;
    show.black = blacken(q);
    I.add(show.black.eyes);
    show.black.eyes.position.set(0, 1.33, 0.36);
  }
  if (s >= BOLT && s < DOWN) {
    const k = (s - BOLT) / (DOWN - BOLT);
    q.x = SEAT[0] + (FALLS[0] - SEAT[0]) * k;
    q.y = SEAT[1] + (FALLS[1] - SEAT[1]) * k;
    q.up = SEAT[2] * (1 - k) + sin(k * PI) * 3.1;
    tumble(I, -PI * 2.5 * k, 0.8 - 0.55 * k);
    L.forEach((l, i) => (l.rotation.x = sin(s * 24 + i * PI) * 0.9));
    A.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (2.2 + sin(s * 26 + i) * 0.5)));
  } else if (s >= DOWN && s < UP) {
    const k = s - DOWN;
    Object.assign(q, { x: FALLS[0], y: FALLS[1] + ease(clamp(k / 0.4)) * 0.8, a: 0, up: max(0, sin(clamp(k / 0.28) * PI) * 0.4) });
    tumble(I, -PI / 2, 0.25);
    L.forEach((l, i) => (l.rotation.x = -0.5 * clamp(1 - k * 2) + sin(s * 2 + i) * 0.03));
    if (past(DOWN) && !still) playWrath("chute");
    if (k > 0.35) tell(3, "💫", 1000);
  } else if (s >= UP && s < STAND) {
    const k = ease((s - UP) / (STAND - UP));
    q.up = 0;
    tumble(I, (-PI / 2) * (1 - k), 0.25 + 0.55 * k);
    L.forEach((l) => (l.rotation.x *= 0.8));
  }
  if (past(STAND)) {
    I.rotation.x = 0;
    I.position.set(0, 0, 0);
    A.forEach((a, i) => (a.rotation.z = show.arms[i]));
    q.up = 0;
    tell(4, LINES[line++ % LINES.length], 3400);
  }
  if (show.black) {
    // The eyes, wide open; they blink.
    show.black.eyes.scale.y = s > DOWN && s < UP ? 0.25 : s % 1.7 < 0.12 ? 0.1 : 1;
    show.black.eyes.children.forEach((e, i) => i % 2 && (e.position.x = (i > 1 ? 0.1 : -0.1) + (s > STAND ? sin(s * 3) * 0.02 : 0)));
  }

  // The bolt, its light, and the smoke that stays.
  const after = s - BOLT;
  show.bolts.forEach((o, i) => (o.visible = !still && after >= 0 && after < 0.42 && Math.floor(after / 0.07) % 3 == i));
  show.flash.material.opacity = still || after < 0 ? 0.001 : max(0.001, (1 - after / 0.7) * (0.75 + 0.25 * sin(after * 60)));
  show.smoke.forEach((p, i) => {
    const age = ((s + i * 0.21) % 1.9) / 1.9,
      on = after > 0.05 && s < CLEAN - 0.4 ? 1 : 0,
      lying = s > DOWN && s < UP;
    if (!on) return void (p.material.opacity = max(0.001, p.material.opacity * 0.9));
    if (age < 0.06 || !p.userData.at) p.userData.at = [q.x + 0.5 + (random() - 0.5) * 0.5, (q.up || 0) + (lying ? 0.4 : 1.55), q.y + 0.5 + (random() - 0.5) * 0.4];
    const [x, z, y] = p.userData.at;
    p.position.set(x + sin(age * 5 + i) * 0.14, z + age * 1.5, y);
    p.scale.setScalar(0.3 + age * 0.9);
    p.material.opacity = 0.8 * sin(age * PI);
  });
  if (s >= CLEAN) finish();
  return s < STAND;
}

// ───────── The fire ─────────

/** Where the little flames take: across, forward, up; how wide, how high. */
const TONGUES = [
  [-0.34, 0, 0.92, 0.52, 0.72],
  [0.35, 0, 0.9, 0.54, 0.8],
  [0.04, 0, 1.5, 0.6, 0.86],
  [-0.22, 0, 1.36, 0.4, 0.56],
  [0.27, 0, 1.38, 0.42, 0.6],
  [-0.16, 0, 0.44, 0.42, 0.52],
  [0.17, 0, 0.32, 0.4, 0.5],
];
/** They go on for a moment once one is out of it. */
const LASTS = 3800;
let sang = false;
/** Whoever walks in the fire of the Fury carries some of it away: it costs nothing, it is only funny. */
export function ablaze(q, t, dt) {
  const inside = world.scene.t == "musee" && world.scene.i == -3;
  if (inside && inFire(q.x + 0.5, q.y + 0.5)) {
    if (!(q.fireT > t) && q == world.me && !sang) {
      sang = true;
      playWrath("flamme");
      if (q.o.es != SEKHMET) say(q, "Même pas mal !", 2200);
    }
    q.fireT = t + LASTS;
  }
  const lit = inside && q.fireT > t;
  if (!lit && !q.burning) return;
  if (!inside) {
    q.burning.parent?.remove(q.burning);
    q.burning.geometry.dispose();
    q.burning.material.dispose();
    q.burning = null;
    q.fireT = 0;
    sang = false;
    return;
  }
  if (!q.burning) {
    q.burning = flames(TONGUES, { near: 0.5 });
    q.burning.material.uniforms.hot = { value: -0.88 };
  }
  // They are worn: another outfit, and they are put on again.
  if (q.burning.parent != q.g) q.g.add(q.burning);
  const { hot } = q.burning.material.uniforms;
  hot.value += ((lit ? min(0.1, (q.fireT - t) / 900 - 0.9) : -0.88) - hot.value) * min(1, dt * 0.006);
  q.burning.visible = hot.value > -0.64;
}
