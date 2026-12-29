import { DENS, POND, rise } from "../domain/wild";
import { clamp, now, pick, still } from "./bricks";
import { follow, layer, reached, turnTo, walk } from "./actors";
import { duck, fox, hedgehog, owl } from "./creatures";
import { playing, playTogether } from "./cats";
import { concertOn } from "./concert";
import { beside } from "./friends";
import { knit, unravel } from "./knit";
import { space } from "./space";
import { world } from "./state";
import { air } from "./sun";

/**
 * The wild animals. They keep their distance: who hurries scares them off, who walks softly may come near, and who
 * stays still sees them come by themselves. Nobody owns them, and nothing is lost when they leave.
 */

let beasts = [];
const find = (k) => beasts.find((z) => z.k == k);
/** On stage, or taken off it. */
const add = (k, g, x, y, more) => {
  const z = { k, g, x, y, a: 0, mode: "", till: 0, up: 0, n: k, ...more };
  g.userData.t = "beast:" + k;
  knit(g);
  beasts.push(z);
  space.add(g);
  return z;
};
const clear = () => {
  for (const { g } of beasts) {
    space.remove(g);
    unravel(g);
    g.traverse((m) => m.geometry?.dispose());
  }
  beasts = [];
  hush();
};
export const beastGroups = () => beasts.map((z) => z.g);

let made = "";
/** Who is out at this hour and in this season; those who still are keep doing what they did. */
export function callWild() {
  const m = air();
  const key = world.scene.t == "village" && !world.edit ? [!!m.snow, m.lit, m.night, concertOn()] + "" : "";
  if (key == made) return;
  made = key;
  clear();
  world.soft = false;
  if (!key) return;
  if (!m.snow) for (let i = concertOn() ? 1 : 0; i < 3; i++) add("duck", duck(i), POND.x + 2 + i, POND.y, { mode: "swim", i });
  // On Saturday evenings the others are at the bandstand, playing (concert.js).
  if (concertOn()) return;
  add("fox", fox(), ...DENS.fox, { pace: 0.0016, shy: 3.4 });
  // From the first snow to spring, it sleeps under its leaves.
  add("hedgehog", hedgehog(), ...DENS.hedgehog, m.snow ? { mode: "sleep", y: DENS.hedgehog[1] - 0.45 } : { pace: 0.0007, shy: 2.2 });
  if (m.lit) add("owl", owl(), DENS.owl[0] + 0.75, DENS.owl[1] + 0.05, { up: 2.27, a: 0.8, mode: "perch" });
}
export const dismissWild = () => {
  made = "";
  clear();
};

// ───────── What they say ─────────

let cry = null;
const hush = () => {
  cry?.e.remove();
  cry = null;
};
export function shout(z, text, ms = 2000) {
  hush();
  const e = document.createElement("span");
  e.className = "vg-lb vg-bub" + (text == "❤️" ? " vg-heart" : text.length > 60 ? " vg-tale" : "");
  e.textContent = text;
  layer.el.append(e);
  cry = { e, z, till: now() + ms };
}
export function pinCry(pin) {
  if (cry) pin(cry.e, cry.z.x + 0.5, cry.z.y + 0.5, 0.95 + (cry.z.up || 0), " translateY(-16px)");
}

// ───────── How they live ─────────

/** How fast I go, in cells a millisecond, and since when I have been still. */
const mine = { x: 0, y: 0, v: 0, since: 0 };
const HURRY = 0.0033;
function watchMe(t, dt) {
  const { me } = world,
    d = Math.hypot(me.x - mine.x, me.y - mine.y);
  Object.assign(mine, { x: me.x, y: me.y });
  // Taken elsewhere at once: that's not running.
  mine.v = d > 1 ? 0 : mine.v * 0.8 + (d / dt) * 0.2;
  if (mine.v > 0.0004) mine.since = t;
}
const cellNear = (x, y, r) => {
  for (let i = 0; i < 24; i++) {
    const c = [Math.round(x + (Math.random() * 2 - 1) * r), Math.round(y + (Math.random() * 2 - 1) * r)];
    if (c[1] < -11 && reached(c)) return c;
  }
  return null;
};
function flee(z, t) {
  const { me } = world,
    l = Math.hypot(z.x - me.x, z.y - me.y) || 1;
  const c = cellNear(z.x + ((z.x - me.x) / l) * 8, z.y + ((z.y - me.y) / l) * 8, 3.5) ?? cellNear(...DENS[z.k], 3);
  z.mode = "flee";
  z.till = t + 7000;
  z.trust = false;
  z.pace = z.k == "fox" ? 0.0075 : 0.001;
  shout(z, "❗", 900);
  if (c) walk(z, ...c);
}

function live(z, t) {
  const { me } = world,
    d = Math.hypot(z.x - me.x, z.y - me.y),
    calm = z.k == "fox" ? 0.0016 : 0.0007;
  if (playing(z)) return;
  // It isn't afraid of a dog, whoever comes with it: they play for a while.
  if (z.k == "fox" && z.mode != "flee") {
    const dog = world.cast.find((q) => q.dog && !q.cat && q.mode != "dodo" && !(q.joy > t) && !(q.tag > t) && Math.hypot(q.x - z.x, q.y - z.y) < 6);
    const over = () => (Object.assign(z, { pace: calm, mode: "glad", till: now() + 2500 }), shout(z, "❤️", 2000));
    if (dog && playTogether(z, dog, t, over)) return void shout(z, "❗", 700);
  }
  if (z.mode == "ball") {
    if (d > 4 || (mine.v < 0.0004 && t - mine.since > 2600)) z.mode = "";
    return;
  }
  if (z.mode == "flee") {
    if (z.path || t < z.till) return;
    z.mode = "";
    z.pace = calm;
  }
  if (z.mode == "glad" && t < z.till) return;
  // Hurried steps: it freezes, then it goes, or rolls itself up.
  if (mine.v > HURRY && d < z.shy * 2.1) {
    if (d > z.shy) {
      z.path = null;
      z.mode = "alert";
      z.till = t + 1600;
      return;
    }
    z.path = null;
    if (z.k == "hedgehog") return void ((z.mode = "ball"), shout(z, "❗", 900));
    return flee(z, t);
  }
  if (z.mode == "alert" && t < z.till) return;
  // Someone quiet: it comes to see, a few steps at a time.
  if (d < 9 && t - mine.since > 1300) {
    if (d < 1.75) {
      z.path = null;
      z.mode = "sit";
      z.trust = true;
      z.till = t + 3000;
      return;
    }
    if (!z.path && t > z.till) {
      z.mode = "come";
      z.pace = calm;
      const k = Math.min(1, 1.2 / d);
      walk(z, Math.round(me.x + (z.x - me.x) * k), Math.round(me.y + (z.y - me.y) * k));
      if (z.path?.length > 1 && d > 4) z.path.length = Math.max(1, Math.ceil(z.path.length / 2));
      z.till = t + 2600;
    }
    return;
  }
  if (d < 3.4 && (z.trust || mine.v > 0)) {
    // Softly, softly: it stays where it is, and watches.
    z.path = null;
    z.mode = "sit";
    z.till = t + 1500;
    return;
  }
  if (z.path || t < z.till) return;
  z.mode = Math.random() < 0.4 ? "sit" : "";
  z.till = t + 3500 + Math.random() * 6000;
  const c = z.mode ? null : cellNear(...DENS[z.k], z.k == "fox" ? 6 : 2.5);
  if (c) walk(z, ...c);
}

function move(z, walking, t, dt, k) {
  const { I, head, legs, tail, lids } = z.g.userData,
    e = Math.min(1, dt * 0.01),
    to = (o, p, v) => {
      o[p] += (v - o[p]) * e;
    },
    { me } = world,
    looks = Math.hypot(z.x - me.x, z.y - me.y) < 9;
  if (z.k == "duck") {
    const u = t * 0.00009 * (z.i % 2 ? 1 : 0.8) + z.i * 2.1,
      r = 0.52 + Math.sin(u * 1.7 + z.i) * 0.2;
    const [x, y] = [POND.x + Math.cos(u) * POND.rx * r + 0.6, POND.y + Math.sin(u) * POND.ry * r - 0.9];
    if (!still || !z.x0) {
      turnTo(z, Math.atan2(x - z.x || 0.01, y - z.y), dt * 0.4);
      Object.assign(z, { x, y, x0: 1 });
    }
    z.g.position.set(x, 0.05 + Math.sin(t * 0.002 + z.i) * 0.012 * k, y);
    z.g.rotation.y = z.a;
    // Now and then, the head under water.
    const dive = (t * 0.00012 + z.i * 0.37) % 1 > 0.93;
    to(I.rotation, "x", dive ? 1.15 : 0);
    head.rotation.x = Math.sin(t * 0.003 + z.i) * 0.08 * k;
    return;
  }
  if (z.k == "owl") {
    const want = looks ? Math.atan2(me.x - z.x, me.y - z.y) - z.a : Math.sin(t * 0.00035) * 1.4;
    head.rotation.y += (clamp(want, -1.9, 1.9) - head.rotation.y) * Math.min(1, dt * 0.004);
    head.rotation.z = Math.sin(t * 0.0007) * 0.16 * k;
    lids.visible = (t * 0.001) % 4.7 < 0.16 || z.till > t;
    I.position.y = Math.sin(t * 0.002) * 0.006 * k;
    if (t > (z.next ?? (z.next = t + 6000))) {
      z.next = t + 14_000 + Math.random() * 16_000;
      if (Math.hypot(z.x - me.x, z.y - me.y) < 16) shout(z, "Hou… hou…", 2400);
    }
    return;
  }
  const s = Math.sin(t * (z.mode == "flee" ? 0.024 : z.k == "fox" ? 0.011 : 0.016)) * k;
  if (z.k == "hedgehog") {
    const ball = z.mode == "ball" || z.mode == "sleep";
    to(head.position, "z", ball ? 0.04 : 0.2);
    head.visible = head.position.z > 0.09;
    legs.forEach((l, i) => ((l.visible = !ball), (l.rotation.x = walking ? (i % 3 ? s : -s) * 0.6 : 0)));
    to(I.position, "y", ball ? 0.02 : 0.02);
    I.scale.setScalar(z.mode == "sleep" ? 1 + Math.sin(t * 0.0016) * 0.035 * k : 1);
    head.rotation.x = walking ? 0.15 + s * 0.08 : Math.sin(t * 0.006) * 0.1 * k;
    if (z.mode == "sleep" && t > (z.next ?? 0) && Math.hypot(z.x - me.x, z.y - me.y) < 7) {
      z.next = t + 6500;
      shout(z, "💤", 2600);
    }
    return;
  }
  const sits = z.mode == "sit" && !walking;
  legs.forEach((l, i) => (walking ? (l.rotation.x = (i % 3 ? s : -s) * (z.mode == "flee" ? 0.95 : 0.55)) : to(l.rotation, "x", sits ? (i < 2 ? 0.5 : -0.75) : 0)));
  to(I.rotation, "x", sits ? -0.5 : z.mode == "flee" ? 0.06 : 0);
  to(I.position, "y", sits ? -0.02 : walking ? Math.abs(s) * 0.04 : 0);
  to(I.position, "z", sits ? 0.24 : 0);
  to(head.rotation, "x", (sits ? 0.5 : 0) + (z.mode == "alert" ? -0.18 : walking && z.mode != "flee" ? 0.22 : 0));
  head.rotation.z = z.mode == "glad" ? Math.sin(t * 0.005) * 0.3 * k : Math.sin(t * 0.0011) * 0.08 * k;
  tail.rotation.y = Math.sin(t * (z.mode == "glad" ? 0.016 : 0.004)) * (z.mode == "glad" ? 0.6 : 0.22) * k;
  to(tail.rotation, "x", walking ? 0.1 : sits ? 0.6 : -0.35);
}

/** One moment of the wild. Far from it, nobody is there to see: only the ducks go on. */
export function wildLife(t, dt) {
  if (cry && cry.till < t) hush();
  if (!beasts.length) return;
  watchMe(t, dt);
  const k = still ? 0 : 1,
    { me } = world,
    near = me.y < -4;
  for (const z of beasts) {
    if (!near && z.k != "duck") continue;
    const roams = z.k == "fox" || (z.k == "hedgehog" && z.mode != "sleep");
    const walking = roams && follow(z, dt);
    if (roams) live(z, t);
    if (roams && !walking && /alert|sit|glad/.test(z.mode)) turnTo(z, Math.atan2(me.x - z.x, me.y - z.y), dt * 0.5);
    move(z, walking, t, dt, k);
    if (z.k == "duck") continue;
    z.g.position.set(z.x + 0.5, 0.03 + (z.up || rise(z.x + 0.5, z.y + 0.5)), z.y + 0.5);
    z.g.rotation.y = z.a;
  }
  // Nobody left to be careful of.
  if (world.soft && !beasts.some((z) => z.shy && Math.hypot(z.x - me.x, z.y - me.y) < 11)) world.soft = false;
}

// ───────── Meeting them ─────────

const NAMES = { fox: "au renard", hedgehog: "au hérisson" };
/** What can be done with the nearest of them: { t, n, d }, or null. */
export function beastNear() {
  const { me } = world;
  let best = null;
  for (const z of beasts) {
    const d = Math.hypot(z.x - me.x, z.y - me.y);
    const act =
      z.mode == "swim"
        ? null
        : z.mode == "perch"
          ? d < 3.6 && { t: "beast:owl", n: "Écouter la chouette" }
          : z.mode == "sleep"
            ? d < 1.9 && { t: "beast:hedgehog", n: "Regarder dormir le hérisson" }
            : z.mode == "ball" || z.mode == "flee"
              ? null
              : d < 1.95
                ? { t: "beast:" + z.k, n: "Tendre la main " + NAMES[z.k] }
                : d < 8 && !world.soft && { t: "soft", n: "Avancer à pas de loup" };
    if (act && (!best || d < best.d)) best = { ...act, d };
  }
  return best;
}
/** Touched, or chosen beside it. `found`: something for the album. */
export function meetBeast(k, found) {
  const z = find(k);
  if (!z || z.k == "duck") return z && shout(z, "Coin coin !", 1500);
  const { me } = world,
    d = Math.hypot(z.x - me.x, z.y - me.y);
  if (k == "owl") {
    z.till = now() + 500;
    return shout(z, pick(["Hou… hou…", "Hou ?", "Hou hou hou…"]), 2400);
  }
  if (z.mode == "sleep") return shout(z, "💤 Jusqu'au printemps…", 3200);
  // From afar: I go there softly.
  if (d > 1.95) {
    world.soft = true;
    const to = [Math.round(me.x + (z.x - me.x) * (1 - 1.5 / d)), Math.round(me.y + (z.y - me.y) * (1 - 1.5 / d))];
    return walk(me, ...to, true);
  }
  z.path = null;
  beside(null, () => {
    me.a = Math.atan2(z.x - me.x, z.y - me.y);
    me.pat = now() + 2200;
    z.mode = "glad";
    z.till = now() + 3600;
    shout(z, "❤️", 2600);
    found(k == "fox" ? "renard" : "herisson");
  });
}
