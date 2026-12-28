import * as T from "three";
import { PLOT } from "../domain/lots";
import { MOTTO } from "../domain/pets";
import { BY_THEMSELVES, GAMES, glideOf, isUpThere, placesOf, playAt, PORTRAIT, rockOf, SEESAW, SEESAW_LIE, SPIN, SPRING_WAY, SPRINGS, SWINGS, swingAt, swingOf, tiltOf, turnOf, WIRE, WIRE_FROM, wireAt } from "../domain/playground";
import { enter, reached, say, stand, walk } from "./actors";
import { bas, Batch, blank, now, pick, shade, still } from "./bricks";
import { beside } from "./friends";
import { space } from "./space";
import { world } from "./state";

/** What moves in the children's park (domain/playground.ts): the swings, the seesaw, the roundabout, the animals on their springs, and the handle of the wire. */
const REDS = "#ef6a5b";
const SUN = "#f7c948";
const SEA = "#3fb8af";
const SKY = "#6fb7e8";
const GRAPE = "#a784d6";
const ROPE = "#6b5a48";
const mk = (f) => {
  const b = new Batch();
  f(b);
  return b.group();
};

const models = {
  // Hung from its beam: the origin is up there.
  swing: (i) =>
    mk((b) => {
      const d = -SWINGS.h + 0.52;
      for (const s of [-0.24, 0.24]) b.rod([s, 0, 0], [s, 0, d], 0.018, ROPE, "m", 5);
      // The last one is for the little ones: it holds them all round.
      if (i == 2) b.box(-0.27, -0.2, d - 0.02, 0.54, 0.4, 0.07, SUN, "m", 0.03).box(-0.27, 0.16, d + 0.05, 0.54, 0.06, 0.26, SUN, "m", 0.03).box(-0.27, -0.2, d + 0.05, 0.54, 0.06, 0.34, SUN, "m", 0.03).box(-0.27, -0.2, d + 0.05, 0.05, 0.4, 0.26, SUN, "m", 0.02).box(0.22, -0.2, d + 0.05, 0.05, 0.4, 0.26, SUN, "m", 0.02);
      else b.box(-0.31, -0.14, d - 0.03, 0.62, 0.28, 0.07, i ? REDS : SEA, "m", 0.03);
    }),
  seesaw: () =>
    mk((b) => {
      const l = SEESAW.long;
      b.box(-l, -0.14, -0.04, l * 2, 0.28, 0.09, SUN, "m", 0.04);
      for (const s of [-1, 1]) {
        b.box(s * (l - 0.24) - 0.21, -0.2, 0.05, 0.42, 0.4, 0.07, s < 0 ? REDS : SKY, "m", 0.03);
        b.rod([s * (l - 0.62), 0, 0.02], [s * (l - 0.62), 0, 0.46], 0.03, GRAPE, "m", 6).rod([s * (l - 0.62), -0.2, 0.44], [s * (l - 0.62), 0.2, 0.44], 0.032, GRAPE, "m", 6);
      }
    }),
  foot: () => mk((b) => b.cyl(0, 0, 0, 0.12, 0.3, 0.44, SEA, "m", 12).sph(0, 0, 0.46, 0.12, SEA, "m")),
  spin: () =>
    mk((b) => {
      const { r } = SPIN;
      for (let i = 0; i < 8; i++) {
        const [a, c] = [(i / 8) * 6.2832, ((i + 1) / 8) * 6.2832];
        b.slab([[0, 0], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(c) * r, Math.sin(c) * r]].map(([x, y]) => [x, y, 0.12]), 0.09, [REDS, SUN, SEA, SKY][i % 4]);
      }
      b.cyl(0, 0, 0, 0.16, 0.2, 0.14, "#5a6270", "me", 12).cyl(0, 0, 0.2, 0.06, 0.06, 0.62, "#e9ece8", "me", 10).cyl(0, 0, 0.8, 0.3, 0.3, 0.05, SUN, "m", 18);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * 6.2832 + 0.39,
          at = (k, z) => [Math.cos(a) * k, Math.sin(a) * k, z];
        b.rod(at(r * 0.88, 0.2), at(r * 0.88, 0.72), 0.03, "#e9ece8", "me", 7).rod(at(r * 0.88, 0.72), at(0.1, 0.76), 0.028, "#e9ece8", "me", 7);
      }
    }),
  // The foot of the spring stays, the animal rocks on it.
  coil: () => mk((b) => { for (let i = 0; i < 5; i++) b.tor(0, 0, 0.06 + i * 0.065, 0.13, 0.026, "#5a6270", Math.PI / 2, "me"); }),
  duck: () =>
    mk((b) => {
      b.sph(0, 0, 0.26, 0.3, SUN, "m", 0.8, 1.35, 0.82, 16).sph(0, 0.4, 0.56, 0.19, SUN, "m", 1, 1, 1, 16).cyl(0, 0.33, 0.3, 0.1, 0.15, 0.2, SUN, "m", 12);
      b.sph(0, 0.6, 0.53, 0.085, "#f28b3c", "m", 1.1, 1, 0.5, 10).poly([[-0.1, -0.36, 0.32], [0.1, -0.36, 0.32], [0, -0.56, 0.52]], SUN, "m").poly([[0.1, -0.36, 0.32], [-0.1, -0.36, 0.32], [0, -0.56, 0.52]], SUN, "m");
      for (const s of [-1, 1]) b.sph(s * 0.12, 0.53, 0.62, 0.032, "#1c1c22", "gl", 1, 1, 1, 8).rod([0, 0.24, 0.46], [s * 0.24, 0.24, 0.46], 0.026, REDS, "m", 6).sph(s * 0.23, -0.02, 0.3, 0.13, shade(SUN, 0.93), "m", 0.4, 1.3, 0.8, 10);
      b.box(-0.17, -0.2, 0.46, 0.34, 0.34, 0.06, REDS, "m", 0.03);
    }),
  snail: () =>
    mk((b) => {
      b.sph(0, 0.06, 0.1, 0.17, GRAPE, "m", 0.95, 2.6, 0.7, 14).cyl(0, 0.42, 0.1, 0.09, 0.13, 0.4, GRAPE, "m", 12).sph(0, 0.45, 0.55, 0.13, GRAPE, "m", 1, 1, 1, 12);
      b.sph(0, -0.1, 0.32, 0.25, SKY, "m", 0.62, 1, 1, 18);
      for (const s of [-1, 1]) {
        for (const [r, c] of [[0.2, "#ffffff"], [0.12, REDS]]) b.at(s * 0.12, -0.1, 0.32, Math.PI / 2, 1, () => b.tor(0, 0, 0, r, 0.022, c, 0, "m"));
        b.rod([s * 0.05, 0.47, 0.64], [s * 0.09, 0.52, 0.82], 0.018, GRAPE, "m", 5).sph(s * 0.09, 0.52, 0.84, 0.035, "#1c1c22", "gl", 1, 1, 1, 8).rod([0, 0.36, 0.46], [s * 0.22, 0.36, 0.46], 0.026, SUN, "m", 6);
      }
      b.box(-0.15, -0.24, 0.55, 0.3, 0.3, 0.06, REDS, "m", 0.03);
    }),
  handle: () => mk((b) => b.box(-0.07, -0.06, -0.03, 0.14, 0.12, 0.1, "#3c4048", "me", 0.02).rod([0, 0, -0.02], [0, 0, -0.62], 0.02, ROPE, "m", 5).rod([0, -0.26, -0.62], [0, 0.26, -0.62], 0.03, REDS, "m", 7)),
};
const kept = new Map();
/** Made once, then set out again. */
const model = (k, i = 0) => {
  if (!kept.has(k + i)) kept.set(k + i, models[k](i));
  return kept.get(k + i).clone();
};

let set = null;
export const playGroups = () => (set ? set.all : []);
export function dismissPlay() {
  playGroups().forEach((g) => space.remove(g));
  set = null;
}
/** Set out again with the village. */
let painted = null;
const oils = () => {
  painted ??= bas({ toneMapped: false, color: "#3a2a1c" });
  if (!painted.map) new T.TextureLoader().load("/village/parc/mme-la-maire.webp", (map) => {
    map.encoding = T.sRGBEncoding;
    map.anisotropy = 4;
    Object.assign(painted, { map, needsUpdate: true }).color.setScalar(world.sun > 1 ? 0.95 : 0.72);
  });
  else painted.color.setScalar(world.sun > 1 ? 0.95 : 0.72);
  return painted;
};
/** Before her portrait: one stands beside it, not to hide it, and she has something to say if she is around. */
export function admire(look) {
  const o = playAt(world.play),
    { me } = world,
    [x, y] = [o.x + 5, o.y + 8];
  beside(null, () => {
    me.a = Math.atan2(o.x + PORTRAIT.x - x - 0.5, o.y + PORTRAIT.y - y - 0.5);
    look({ x: o.x + PORTRAIT.x, y: o.y + PORTRAIT.y, z: 0.72, a: PORTRAIT.a });
    const her = world.strays?.[0];
    if (her && world.cast.includes(her) && Math.hypot(her.x - x, her.y - y) < 12) say(her, pick([MOTTO, "Très rechemblant."]), 5000);
  });
  if (Math.hypot(me.x - x, me.y - y) > 0.5) walk(me, x, y);
}
export function callPlay() {
  dismissPlay();
  if (world.scene.t != "village") return;
  const { x, y } = playAt(world.play),
    all = [];
  const put = (k, u, v, z, t, i) => {
    const g = model(k, i);
    g.position.set(x + u, 0.12 + z, y + v);
    g.userData.t = t;
    all.push(g);
    return g;
  };
  set = {
    all,
    swings: [0, 1, 2].map((i) => put("swing", swingAt(i), SWINGS.y, SWINGS.h - 0.1, "jeu:swing" + i, i)),
    seesaw: put("seesaw", SEESAW.x, SEESAW.y, 0.5, "jeu:seesaw"),
    foot: put("foot", SEESAW.x, SEESAW.y, 0, "jeu:seesaw"),
    spin: put("spin", SPIN.x, SPIN.y, 0, "jeu:spin"),
    springs: SPRINGS.map((s) => (put("coil", s.x, s.y, 0, "jeu:spring" + s.k), put(s.k ? "snail" : "duck", s.x, s.y, 0.36, "jeu:spring" + s.k))),
    handle: put("handle", ...WIRE.from, "jeu:wire"),
  };
  // Her portrait, in its frame (playground.js); by night, by the light of its lamp.
  const picture = new T.Mesh(blank(new T.PlaneGeometry(1.16, 1.74)), oils());
  picture.position.set(x + PORTRAIT.x + Math.sin(PORTRAIT.a) * 0.01, 0.08 + 1.31, y + PORTRAIT.y + Math.cos(PORTRAIT.a) * 0.01);
  picture.rotation.y = PORTRAIT.a;
  picture.userData.t = "maire";
  all.push(picture);
  set.seesaw.rotation.set(0, SEESAW_LIE, 0.2, "YXZ");
  set.foot.rotation.y = SEESAW_LIE;
  set.springs.forEach((g, i) => (g.rotation.y = SPRING_WAY[i]));
  space.add(...all);
}

// ───────── Playing ─────────

/** What someone is playing at. */
export const gameOf = (q) => (q.job?.on ? (q.job.how.game ?? null) : null);
/** On something that ends by itself: nothing stops them before. */
export const rushing = (q) => {
  const g = GAMES[gameOf(q)];
  return !!g?.lasts && now() - q.job.how.since < g.lasts;
};
/** How high one's seat is above one's feet (life.js): a child sits lower. */
const seatOf = (q) => (q.kid ? 0.29 : 0.42);
const here = (g) => {
  const o = playAt(world.play);
  return [o.x + g[0], o.y + g[1]];
};
/** Set where their game takes them; false when they aren't playing. */
export function rideOn(q) {
  const k = world.scene.t == "village" ? gameOf(q) : null;
  if (!k) {
    if (q.rode) {
      q.rode = q.high = 0;
      q.g.rotation.set(0, q.a, 0);
    }
    return false;
  }
  const { how } = q.job,
    s = GAMES[k].step(now() - how.since, seatOf(q)),
    o = playAt(world.play),
    // From where they stood to their place, in one light step.
    u = GAMES[k].lasts ? 1 : Math.min(1, (now() - how.since) / 380),
    from = how.from ?? [q.x + 0.5, q.y + 0.5];
  how.pose = s.pose;
  q.a = q.job.a = s.a;
  q.rode = 1;
  q.high = s.z;
  q.g.rotation.set(s.tilt ?? 0, s.a, 0, "YXZ");
  q.g.position.set(from[0] + (o.x + s.x - from[0]) * u, 0.1 + s.z * u + Math.sin(u * Math.PI) * 0.25, from[1] + (o.y + s.y - from[1]) * u);
  return true;
}
/** Where they are seen: their cell, or wherever their game takes them. */
export const seenAt = (q) => (q.rode && q.g ? [q.g.position.x, q.g.position.z, q.high] : [q.x + 0.5, q.y + 0.5, 0]);

const taken = (g, but) => world.cast.some((q) => q != but && (gameOf(q) == g || q.toPlay == g));
/** Begins, there and then. */
function start(q, g) {
  const [x, y] = here(GAMES[g].at);
  Object.assign(q, { path: null, toPlay: null, up: 0, dance: 0, job: { o: { k: "" }, how: { pose: "look", game: g, since: now(), from: [q.x + 0.5, q.y + 0.5], stay: true, lines: GAMES[g].lines }, cell: [x, y], a: q.a, on: true, until: Infinity } });
  [q.x, q.y] = [x, y];
}
/** « jeu:swing0 », « jeu:wire »: I go there and play. False when it is none of that. */
export function meetPlay(k, a, look) {
  if (k == "maire") return admire(look), true;
  if (k != "jeu") return false;
  const { me } = world;
  // Up in the hut, one is there already.
  if (isUpThere(gameOf(me)) && (a == "wire" || a == "down")) return start(me, a == "wire" ? "jump" : "down"), true;
  if (gameOf(me)) return true;
  const all = placesOf(a.replace(/\d$/, "")),
    g = [a, ...all].find((n) => GAMES[n] && !taken(n, me));
  if (!g) return beside(null, () => {}), say(me, pick(["À qui le tour ?", "J'attends mon tour."])), true;
  const [x, y] = here(GAMES[g].at);
  beside({ x, y }, () => (taken(g, me) ? say(me, "À qui le tour ?") : start(me, g)));
  return true;
}
/** Off what I am playing at: down the ladder when I am up there. True when it takes its time. */
export function leavePlay() {
  const { me } = world,
    g = gameOf(me);
  if (!g) return false;
  if (rushing(me)) return true;
  if (isUpThere(g)) return start(me, "down"), true;
  return false;
}
/** What can be done while playing. */
export function playChoices() {
  const g = gameOf(world.me);
  if (!g || rushing(world.me)) return g ? [] : null;
  return isUpThere(g) ? [{ t: "jeu:wire", n: GAMES.jump.n }, { t: "jeu:down", n: GAMES.down.n }] : [{ t: "debout", n: "Descendre" }];
}

/** A child on their own: old enough, awake, and nobody to follow. */
const alone = (q) => q.kid && q.alone && !q.off && !(q.tag > now());
/** They go and play at something; false when everything is taken. */
export function goPlay(q, there) {
  if (!alone(q) || world.scene.t != "village") return false;
  const g = pick(BY_THEMSELVES.filter((n) => n != q.was_ && !taken(n, q)));
  if (!g) return false;
  const at = here(GAMES[g].at);
  if (!reached(at)) return false;
  if (there) enter(q, ...at);
  else walk(q, ...at);
  q.toPlay = g;
  return true;
}
const DOWN = 0.0016;
let thinner = 0,
  higher = 0;
/** One moment of the park: who plays, and what moves under them. */
export function playLife(t, dt) {
  if (!set) return;
  for (const q of world.cast) {
    const g = gameOf(q);
    if (g) {
      const game = GAMES[g],
        gone = t - q.job.how.since;
      if (game.lasts && gone > game.lasts) {
        [q.x, q.y] = here(game.ends);
        q.job = null;
        q.was_ = g;
        if (q.kid) q.rest = t + 600;
        stand(q);
      } else if (alone(q) && !game.lasts && gone > (q.job.how.enough ??= 9000 + Math.random() * 12_000)) {
        q.was_ = g;
        if (isUpThere(g)) start(q, Math.random() < 0.75 ? "jump" : "down");
        else Object.assign(q, { job: null, rest: t + 900 + Math.random() * 2500 });
      }
    } else if (alone(q) && !q.path && !q.toPlay && !q.job && q.was_ && t > (q.rest ?? 0)) {
      // Children don't stop at one game.
      q.rest = t + 4000;
      if (Math.random() < 0.8) goPlay(q);
    } else if (q.toPlay && !q.path) {
      const [x, y] = here(GAMES[q.toPlay].at);
      if (Math.hypot(q.x - x, q.y - y) < 1 && !world.cast.some((z) => z != q && gameOf(z) == q.toPlay)) start(q, q.toPlay);
      else q.toPlay = null;
    }
  }
  const { x, y } = playAt(world.play),
    { me } = world;
  crownLife(dt, x, y);
  if (Math.hypot(me.x - x - PLOT / 2, me.y - y - PLOT / 2) > 30) return;
  const by = new Map(world.cast.filter(gameOf).map((q) => [gameOf(q), q])),
    since = (g) => (by.has(g) ? t - by.get(g).job.how.since : null),
    // Left to itself, everything comes back to rest.
    ease = (o, k, to) => (o.rotation[k] += (to - o.rotation[k]) * Math.min(1, dt * DOWN));
  set.swings.forEach((g, i) => {
    const n = since("swing" + i);
    if (n != null) g.rotation.x = -swingOf(n, i);
    else ease(g, "x", still ? 0 : Math.sin(t * 0.0012 + i) * 0.03);
  });
  const see = [since("seesaw0"), since("seesaw1")].filter((n) => n != null);
  if (see.length) set.seesaw.rotation.z = tiltOf(Math.max(...see));
  else ease(set.seesaw, "z", 0.2);
  set.springs.forEach((g, i) => {
    const n = since("spring" + i);
    if (n != null) g.rotation.set(rockOf(n), SPRING_WAY[i], 0, "YXZ");
    else ease(g, "x", 0);
  });
  // One turns round for all of them; it slows down once empty.
  const round = [0, 1, 2, 3].map((i) => since("spin" + i)).filter((n) => n != null);
  if (round.length) set.spin.rotation.y = turnOf(Math.max(...round));
  const wired = ["wire", "jump"].map((g) => [g, since(g)]).find(([, n]) => n != null),
    run = wired ? Math.max(0, wired[1] - (wired[0] == "wire" ? WIRE_FROM : 700)) : null,
    [u, v, w] = wireAt(run != null ? glideOf(run) : (set.back = Math.max(0, (set.back ?? 0) - dt * 0.0006)));
  if (run != null) set.back = glideOf(run);
  set.handle.position.set(x + u, 0.12 + w, y + v);
}

/** The leaves thin out over whoever is up there, and the whole hut over whoever is behind it. */
function seeThrough(g) {
  if (g.userData.thin) return g.userData.thin;
  const mine = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const { onBeforeCompile, customProgramCacheKey } = o.material,
      m = Object.assign(o.material.clone(), { onBeforeCompile, customProgramCacheKey });
    o.material = m;
    mine.push(m);
  });
  return (g.userData.thin = mine);
}
function crownLife(dt, x, y) {
  const { me } = world,
    up = gameOf(me) && (isUpThere(gameOf(me)) || ["wire", "jump", "down"].includes(gameOf(me))),
    [u, v] = [me.x + 0.5 - x, me.y + 0.5 - y],
    behind = u > -5 && u < 8 && v > -7 && v < 3;
  const go = (is, to) => {
    const n = is + (to - is) * (still ? 1 : Math.min(1, dt * 0.005));
    return Math.abs(n - to) < 0.01 ? to : n;
  };
  thinner = go(thinner, up || behind ? 1 : 0);
  higher = go(higher, behind && !up ? 1 : 0);
  const { crown, loft } = world.stage.tree ?? {};
  for (const [g, k] of [[crown, thinner], [loft, higher]]) {
    if (!g || g.userData.k == k) continue;
    g.userData.k = k;
    for (const m of seeThrough(g)) Object.assign(m, { transparent: k > 0, depthWrite: !k, opacity: 1 - k * 0.86 });
  }
}
