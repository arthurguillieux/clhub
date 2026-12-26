import * as T from "three";
import { GATHER_MS } from "../domain/midnight";
import { animate, follow, layer, reached, say, stand, turnTo, walk } from "./actors";
import { Batch, now, still } from "./bricks";
import { burst } from "./dust";
import { flyFireworks, launch, lightFuse, putOut } from "./fireworks";
import { hail } from "./friends";
import { getUp } from "./life";
import { DANCES, dogDance, upright } from "./shake";
import { PARTY_BEAT, hushParty, playCount, playNewYear } from "./sound";
import { isPhone, space, target, view } from "./space";
import { world } from "./state";

/**
 * New Year's Eve in the Agora. From half past eleven the whole club is there; for the last minute they gather around the
 * tree while a ball comes down on it; at midnight the figure turns, the sky lights up and everyone dances for three minutes.
 * All of it runs on this device: nothing is asked of the network once it has begun.
 */

/** How long they dance, in ms. */
const DANCING = 180_000;
/** Those who are there; `most`: as many as this device can draw. */
let party = null; // { zero, year, tv, most, rich, sound, … }
export const partying = () => !!party;
const left = () => party.zero - now();
/** Nothing heavy may happen now: the scenery isn't built again. */
export const busyParty = () => !!party && world.scene.t == "agora";
export const guestsMost = () => party.most - 1;

/** `left`: ms before midnight; `tv`: shown to a whole room, the camera moves by itself. */
export function startParty({ left: ms, year, tv = false, sound = false }, { most, rich }) {
  endParty();
  party = { zero: now() + ms, year, tv, sound, most: tv ? Math.max(most, 28) : most, rich, seen: new Set(world.people.filter((q) => q.on).map((q) => q.id)), shot: -1, next: 0, last: now() };
}
export function endParty() {
  if (!party) return;
  release();
  strikeParty();
  hushParty();
  party = null;
}
export function partySound(yes) {
  if (!party) return;
  party.sound = yes;
  party.counting = party.playing = false;
  hushParty();
}

// ───────── The ball and the year ─────────

const FIGURES = { 0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e", 4: "02060a121f0202", 5: "1f101e0101110e", 6: "0608101e11110e", 7: "1f010204080808", 8: "0e11110e11110e", 9: "0e11110f01020c" };
const STEP = 0.44;
/** A figure of light bulbs, seen from the front. */
function figure(k, x) {
  const b = new Batch();
  for (let row = 0; row < 7; row++) {
    const bits = parseInt(FIGURES[k].slice(row * 2, row * 2 + 2), 16);
    for (let c = 0; c < 5; c++) if (bits & (16 >> c)) b.sph(x + c * STEP, 0, (6 - row) * STEP, 0.17, "#fff3c0", "on", 1, 1, 1, 8).halo(x + c * STEP, 0.1, (6 - row) * STEP, 1.15, "#c98a1e");
  }
  return b.group();
}
/** What there is only that night. Its own group: the Agora can be built again without it. */
function props() {
  const G = new T.Group(),
    sign = new T.Group(),
    wide = 5 * STEP + 0.55,
    [was, is] = [party.year - 1, party.year].map(String);
  const back = new Batch();
  back.box(-0.55, -0.32, -0.5, 4 * wide + 0.35, 0.16, 7 * STEP + 0.65, "#1a1f4d", "m", 0.05).box(-0.55, -0.34, -0.6, 4 * wide + 0.35, 0.2, 0.1, "#ffcc4a", "me").box(-0.55, -0.34, 7 * STEP + 0.1, 4 * wide + 0.35, 0.2, 0.1, "#ffcc4a", "me");
  for (const x of [1, 4 * wide - 2]) back.box(x, -0.3, -3.2, 0.2, 0.14, 2.8, "#ffcc4a", "me");
  sign.add(back.group());
  const before = new T.Group(),
    after = new T.Group();
  for (let i = 0; i < 4; i++) {
    if (was[i] == is[i]) sign.add(figure(is[i], i * wide));
    else {
      before.add(figure(was[i], i * wide));
      after.add(figure(is[i], i * wide));
    }
  }
  sign.add(before, after);
  // In the corner of the two walls, turned towards who is looking.
  const half = (4 * wide - 0.55) / 2;
  sign.rotation.y = Math.PI / 4;
  sign.position.set(1.2 - half * 0.707, 6.5, 1.2 + half * 0.707);
  G.add(sign);
  const b = new Batch();
  b.sph(0, 0, 0, 0.92, "#aeb6cc", "me", 1, 1, 1, 20);
  for (let i = 0; i < 110; i++) {
    const z = 1 - (2 * (i + 0.5)) / 110,
      q = Math.sqrt(1 - z * z),
      a = i * 2.4;
    b.box(Math.cos(a) * q * 0.9 - 0.08, Math.sin(a) * q * 0.9 - 0.08, z * 0.9 - 0.08, 0.16, 0.16, 0.16, ["#ff5fbd", "#ffe26a", "#39ffb0", "#8ec5ff", "#ffffff"][i % 5], i % 2 ? "tw" : "tw2", 0.02);
  }
  b.halo(0, 0, 0, 9, "#8a78d8");
  const ball = b.group();
  ball.position.set(10, 13, 8.7);
  G.add(ball);
  Object.assign(party, { G, ball, before, after });
  after.visible = false;
  space.add(G);
}
/** The Agora is on stage: what belongs to that night comes with it. */
export function dressParty() {
  strikeParty();
  if (!party) return;
  if (world.scene.t == "agora") props();
  if (world.scene.t == "agora" || world.scene.t == "village") lightFuse(party.rich ? 3200 : 1300);
}
export function strikeParty() {
  putOut();
  if (!party?.G) return;
  space.remove(party.G);
  party.G.traverse((o) => o.geometry?.dispose());
  party.G = party.ball = null;
}

// ───────── The crowd ─────────

/** Before the tree, the closest first, a step apart. */
function places(n) {
  const all = [...(world.stage.reach ?? [])].map((c) => c.split(",").map(Number)).filter(([x, y]) => (x + y) % 2 == 0 && reached([x, y]));
  const far = ([x, y]) => Math.hypot(x - 10.6, y - 12) + (x + y < 19 ? 4 : 0);
  return all.sort((a, b) => far(a) - far(b)).slice(0, n);
}
function gather() {
  const spots = places(world.cast.length);
  party.crowd = true;
  // I'm in front.
  const all = [world.me, ...world.cast.filter((q) => q != world.me)];
  all.forEach((q, i) => {
    if (q.job) getUp(q);
    q.up = q.dance = q.joy = q.tag = 0;
    q.there = null;
    const [x, y] = spots[i] ?? [q.x, q.y];
    if (left() > 20_000 && !still) walk(q, x, y);
    else Object.assign(q, { x, y, path: null });
    if (q.dog) q.mode = "";
    q.turn = 0.78 + ((i * 7) % 5) * 0.16 - 0.32;
  });
  target.follow = false;
  layer.el.classList.add("vg-fete");
}
/** They get their legs back. */
function release() {
  if (!party?.crowd) return;
  party.crowd = false;
  layer.el?.classList.remove("vg-fete", "vg-party");
  for (const q of world.cast) if (q.g) upright(q);
}
/** Leaving the Agora: whoever was only there for tonight goes home. */
export function leaveParty() {
  if (!party) return;
  release();
  strikeParty();
}

const HOORAYS = ["Bonne année !", "🎉", "Bonne année à tous !", "🥂", "Youhou !", "❤️", "Meilleurs vœux !"];
/** Those who have just opened the village: they say so. */
function welcomeThem() {
  for (const q of world.people)
    if (q.on && !party.seen.has(q.id)) {
      party.seen.add(q.id);
      if (q == world.me || !world.cast.includes(q)) continue;
      if (!party.crowd) hail(q);
      say(q, "Me voilà !", 3500);
    }
}
function moveCrowd(t, dt, ms) {
  const beat = -ms / 1000 / PARTY_BEAT,
    k = still ? 0 : 1;
  world.cast.forEach((q, i) => {
    if (!q.g) return;
    const walking = follow(q, dt);
    if (walking || ms > 10_000 || !k) {
      if (!walking) turnTo(q, q.turn, dt);
      // Now and then one can't wait.
      if (!walking && !q.dog && !(q.dance > t) && Math.random() < dt * 0.00008) q.dance = t + 2600;
      if (q.dog) {
        const { L, C } = q.g.userData;
        L.forEach((l, j) => (l.rotation.x = walking ? Math.sin(t * 0.014 + (j % 3 ? 3.14 : 0)) * 0.6 : 0));
        C.rotation.z = Math.sin(t * 0.012) * 0.4;
      } else animate(q, walking, t, k, dt);
    } else if (ms > 0) {
      // Ten jumps, all together, higher and higher.
      upright(q);
      const u = 1 - ((ms / 1000) % 1),
        { I, A } = q.g.userData;
      I.position.y = Math.sin(u * Math.PI) * (0.18 + (10 - ms / 1000) * 0.035);
      if (!q.dog) {
        A[0].rotation.z = -2.6 + Math.sin(u * 3.14) * 0.4;
        A[1].rotation.z = 2.6 - Math.sin(u * 3.14) * 0.4;
      }
      turnTo(q, q.turn, dt);
    } else {
      upright(q);
      const b = beat + (i % 4) * 0.25;
      if (q.dog) dogDance(q.g.userData, b, i);
      // Another dance every four bars.
      else DANCES[STANDING[(i * 5 + Math.floor(beat / 16) * 3) % STANDING.length]](q.g.userData, b * 0.5, i);
      q.a = q.turn + Math.sin(b * 0.4) * 0.35;
    }
    stand(q);
    if (q.sayT && q.sayT < t) {
      q.sayT = 0;
      q.b.hidden = true;
    }
  });
}
/** Those of the dances one does on one's feet, mostly: there are people all around. */
const STANDING = [8, 0, 4, 9, 5, 3, 8, 6, 4, 7];

// ───────── The camera ─────────

const SHOTS = [
  { a: 0.78, p: 0.2, w: 28, u: 4.1, dx: 1, spin: 0.006 },
  { a: 0.55, p: 0.16, w: 13, u: 0.9, dx: 1.7, spin: 0.03 },
  { a: 1.05, p: 0.34, w: 18, u: 1.2, dx: 1.5, spin: -0.03 },
  { a: 0.78, p: 0.1, w: 30, u: 6, dx: 1, spin: 0 },
];
const WANDER = [
  { x: 10, y: 9, w: 24, p: 0.5 },
  { x: 3, y: 3.5, w: 11, p: 0.42 },
  { x: 10, y: 3.5, w: 12, p: 0.42 },
  { x: 15.5, y: 10, w: 12, p: 0.42 },
  { x: 10, y: 9, w: 19, p: 0.28 },
  { x: 4, y: 12, w: 11, p: 0.45 },
  { x: 16, y: 3.5, w: 12, p: 0.42 },
];
/** How far to stand for so many cells to fit across. */
const farFor = (w) => Math.min(isPhone() ? 46 : 60, w / (2 * Math.tan((28 * Math.PI) / 360) * Math.min(2, world.width / world.height)));
function film(t, ms) {
  if (still) return;
  if (!party.crowd) {
    if (!party.tv) return;
    // From one corner to the next, unhurried.
    const n = Math.floor(t / 14_000) % WANDER.length,
      s = WANDER[n],
      u = (t % 14_000) / 14_000;
    Object.assign(target, { x: s.x, y: s.y, d: farFor(s.w) * (1.06 - u * 0.12), a: 0.62 + u * 0.32, p: s.p, u: 0.4, follow: false });
    if (party.shot != n) {
      party.shot = n;
      Object.assign(view, target);
    }
    return;
  }
  if (ms > 0) {
    // Slowly closer, the ball and the year in the picture.
    const k = 1 - Math.min(1, ms / 60_000);
    const w = isPhone() ? 12 : 31 - k * 3;
    return void Object.assign(target, { x: 10.5, y: 10.5, d: farFor(w), a: 0.78 + Math.sin(t * 0.00012) * 0.06, p: 0.28 - k * 0.08, u: 3.4 + k * 0.7 + (isPhone() ? 1.4 : 0) });
  }
  // A phone keeps one point of view; the television changes every eight bars, never on a flash.
  const n = isPhone() ? 0 : Math.floor(-ms / 1000 / PARTY_BEAT / 32) % SHOTS.length,
    s = SHOTS[n],
    e = (-ms / 1000) % (32 * PARTY_BEAT);
  Object.assign(target, { x: 9.5 + s.dx, y: 9.5 + s.dx, d: farFor(isPhone() ? 12 : s.w), a: s.a + (isPhone() ? Math.sin(t * 0.00015) * 0.05 : e * s.spin), p: s.p, u: s.u });
  if (party.shot != n) {
    party.shot = n;
    if (ms < -2000) Object.assign(view, target);
  }
}

// ───────── The sky ─────────

function shoot(t, ms) {
  if (still || t < party.next) return;
  const s = -ms / 1000,
    village = world.scene.t == "village";
  if (s < 0) return;
  // A storm of them, then fewer and fewer, and a last great one when the song ends.
  const song = 128 * PARTY_BEAT,
    grand = s < 10 || (s > song - 6 && s < song);
  party.next = t + (grand ? 330 : s < 70 ? 900 : s < 180 ? 2200 : 9000) * (0.7 + Math.random() * 0.6) * (party.rich ? 1 : 1.5);
  const along = (Math.random() - 0.5) * 26,
    behind = village ? 21 : -7 - Math.random() * 7,
    dice = Math.random();
  launch(t, behind + along * 0.707, behind - along * 0.707, 9 + Math.random() * 7, {
    shape: dice < 0.1 ? "heart" : dice < 0.24 ? "ring" : "ball",
    willow: dice > 0.8,
    n: party.rich ? 140 : 70,
    wide: 7 + Math.random() * 5,
  });
}
const PAPER = ["#ff5fbd", "#ffe26a", "#39ffb0", "#8ec5ff", "#ffffff", "#c78bff"];
const throwPaper = (t, x = 10, y = 10, n = 120) => burst(t, x, y, 4.5, { n: party.rich ? n : n / 2, colors: PAPER, from: 4, wide: 1.4, up: 3.4, fall: 1.5, life: 4.4, size: 0.17 });

// ───────── One moment of it ─────────

/** 1 when it moves everyone itself. `lights`: { sun, daylight, light() } of the scene. */
export function partyLife(t, dt, lights) {
  if (!party) return 0;
  const ms = left();
  flyFireworks(t);
  if (world.scene.t == "agora" || world.scene.t == "village") shoot(t, ms);
  if (world.scene.t != "agora") return 0;
  welcomeThem();
  if (ms < GATHER_MS && ms > -DANCING && !party.crowd) gather();
  if (ms <= -DANCING && party.crowd) {
    release();
    lights.light();
    lights.sky.setScalar(0.7);
    for (const q of world.cast) q.rest = t + Math.random() * 5000;
    if (!party.tv) Object.assign(target, { u: 0, a: 0.78, p: 0.5, x: 10, y: 9 });
  }
  if (party.sound && ms < 10_400 && ms > 0 && !party.counting) {
    party.counting = true;
    playCount(ms / 1000);
  }
  if (party.sound && ms <= 0 && ms > -110_000 && !party.playing) {
    party.playing = true;
    playNewYear(-ms / 1000);
  }
  film(t, ms);
  if (party.ball) {
    const k = Math.max(0, Math.min(1, ms / GATHER_MS));
    party.ball.position.y = 5.6 + k * 7.4;
    party.ball.rotation.y = still ? 0 : t * (ms < 0 ? 0.0016 : 0.0006);
    party.ball.scale.setScalar(ms < 0 ? 1.15 + (still ? 0 : Math.sin((-ms / 1000 / PARTY_BEAT) * 3.14) ** 2 * 0.12) : 1);
    party.before.visible = ms > 0;
    party.after.visible = ms <= 0;
  }
  if (!party.crowd) return 0;
  if (ms <= 0 && !party.struck) {
    party.struck = true;
    if (ms > -3000) world.cast.filter((q) => !q.dog).forEach((q, i) => i % 3 == 0 && setTimeout(() => say(q, HOORAYS[(i / 3) % HOORAYS.length], 4000), 400 + i * 130));
    party.paper = 0;
  }
  if (ms <= 0 && -ms > party.paper && -ms < 60_000) {
    party.paper += 4200;
    throwPaper(t);
  }
  layer.el.classList.toggle("vg-party", ms <= 0 && ms > -400);
  moveCrowd(t, dt, ms);
  const { sun, daylight, sky } = lights;
  // A darker sky, for what is going to light it up.
  sky.setScalar(1 - 0.6 * Math.min(1, (GATHER_MS - ms) / 40_000));
  if (ms > 0) {
    // The room goes dark, little by little, over the last ten seconds.
    if (ms < 10_000) {
      party.lamp ??= [sun.intensity, daylight.intensity];
      const k = 0.3 + 0.7 * (ms / 10_000);
      sun.intensity = party.lamp[0] * k;
      daylight.intensity = party.lamp[1] * k;
    }
  } else {
    if (party.lamp) {
      [sun.intensity, daylight.intensity] = party.lamp;
      party.lamp = null;
    }
    // The colours turn, one every other bar: never a flash.
    const n = -ms / 1000 / PARTY_BEAT / 8,
      hue = (0.12 + Math.floor(n) * 0.31 + Math.min(1, (n % 1) * 4) * 0.31) % 1;
    sun.color.setHSL(hue, 0.6, 0.7);
    daylight.color.setHSL((hue + 0.45) % 1, 0.5, 0.72);
  }
  return 1;
}
/** Someone throws confetti: from where they stand. */
export function partyThrow(q) {
  if (!party || world.scene.t != "agora" || !world.cast.includes(q)) return;
  throwPaper(now(), q.x + 0.5, q.y + 0.5, 60);
  say(q, "🎉", 1600);
}
