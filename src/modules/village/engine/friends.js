import { biscuitModel } from "./bag";
import { now, pick, still } from "./bricks";
import { dance, reached, say, somewhere, turnTo, walk } from "./actors";
import { getUp, obey } from "./life";
import { partOf } from "./pretend";
import { space } from "./space";
import { world } from "./state";

/**
 * Meeting someone: waving at a neighbour, stroking a dog or giving it a treat, saying hello to a child. I go beside
 * them first, whatever it is; they answer in their own way, and may follow me for a while.
 */

const FOLLOWS = 16_000;
const asleep = (q) => q.mode == "dodo";
const onStage = (q) => world.cast.includes(q);

/** What can be done beside them: one button each. */
export function meet(q) {
  // My own dog, out for a walk, also comes along or stays.
  const mine = q.dog && world.scene.t == "village" && isMine(q);
  const name = q.n + (mine ? (told() ? "?" : "!") : "");
  if (q.meet?.n == name) return q.meet;
  const all = q.dog
    ? [
        { t: "pet:" + q.id, n: "Caresser " + (q.n || (q.cat ? "le chat" : "le chien")) },
        { t: "treat:" + q.id, n: "Offrir une friandise" },
        ...(mine ? [{ t: "heel:" + q.id, n: told() ? "On va se balader ?" : "Lui dire de rester" }] : []),
      ]
    : [{ t: (q.kid ? "hello:" : "wave:") + q.id, n: q.kid && !q.named ? "Faire coucou" : `Faire coucou à ${q.n}` }];
  return (q.meet = { n: name, t: all[0].t, all });
}

const AROUND = [1, 2].flatMap((r) => [[r, 0], [0, r], [-r, 0], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]);
/** Goes beside them; `from` nearest first. */
function goBeside(q, other) {
  const far = (c) => Math.hypot(c[0] - q.x, c[1] - q.y) + 2 * Math.hypot(c[0] - other.x, c[1] - other.y);
  const cells = AROUND.map(([i, j]) => [Math.round(other.x) + i, Math.round(other.y) + j]).filter(reached);
  if (cells.length) walk(q, ...cells.sort((a, b) => far(a) - far(b))[0]);
}
/** I go beside them, then do it; where I stand when they aren't here. */
export function beside(q, then) {
  const { me } = world;
  obey();
  getUp(me);
  me.path = null;
  me.there = { q, then };
  if (q && Math.hypot(q.x - me.x, q.y - me.y) > 1.6) goBeside(me, q);
}
/** They stop and look at me coming. */
export function wait(q, ms = 7000) {
  if (q.job) getUp(q);
  Object.assign(q, { path: null, but: null, till: now() + ms, rest: now() + ms });
  if (!asleep(q)) q.a = Math.atan2(world.me.x - q.x, world.me.y - q.y);
}

/** An arm up, waving. */
export function hail(q, text = "Coucou !") {
  q.hail = now() + 2600;
  say(q, text, 2600);
}
export const waveTo = (q) => beside(q, () => hail(world.me));

// ───────── The dogs ─────────

const glad = (q, how, ms) => {
  q.joy = now() + ms;
  q.glee = how;
  say(q, q.cat ? pick(["Ronron…", "❤️", "Prrrr…"]) : "❤️", ms);
};
export function stroke(q) {
  wait(q);
  beside(q, () => {
    world.me.pat = now() + 2400;
    wait(q, 3600);
    glad(q, 1, 3000);
  });
}
let biscuit = null;
export function treat(q) {
  wait(q);
  beside(q, () => {
    const { me } = world;
    me.pat = now() + 700;
    wait(q, 3600);
    // It gets up for a treat.
    q.mode = "";
    drop();
    biscuit = { g: biscuitModel(), q, me, from: now(), ms: still ? 0 : 620 };
    space.add(biscuit.g);
  });
}
function drop() {
  if (!biscuit) return;
  space.remove(biscuit.g);
  biscuit.g.traverse((m) => m.geometry?.dispose());
  biscuit = null;
}
/** The treat on its way, from my hand to its mouth. */
export function flying(t) {
  if (!biscuit) return;
  const { g, q, me, from, ms } = biscuit;
  const k = ms ? (t - from) / ms : 1;
  if (!onStage(q) || !onStage(me)) return drop();
  if (k >= 1) {
    drop();
    glad(q, 2, 2400);
    q.spin = t + 620;
    q.tag = t + FOLLOWS;
    q.vif = 1.6;
    return;
  }
  const at = (a, b) => a + (b - a) * k;
  g.position.set(at(me.x, q.x) + 0.5, at(0.8, 0.7) + Math.sin(k * Math.PI) * 0.7, at(me.y, q.y) + 0.5);
  g.rotation.set(k * 9, k * 4, 0);
}

// ───────── A walk with one's dog ─────────

const STAYS = "clhub-chien-reste";
let stays = null;
/** Was my dog told to stay? This device remembers. */
function told() {
  try {
    stays ??= localStorage.getItem(STAYS) == "1";
  } catch {
    stays = false;
  }
  return stays;
}
const homeOf = (q) => world.homes.find((h) => h.dogs.includes(q));
const isMine = (q) => !!homeOf(q)?.who.includes(world.me.id);
/** It comes along, or stays; the other way round from now. */
export function tellDog(q) {
  stays = !told();
  try {
    localStorage.setItem(STAYS, stays ? "1" : "0");
  } catch {}
  q.meet = null;
  if (!stays) return glad(q, 2, 1700);
  Object.assign(q, { path: null, mode: "assis", till: now() + 9000 });
  say(q, "🐾", 1700);
}
/** Whom a dog follows in the village: me when it is mine, otherwise one of its people out there. */
export function masterOf(q) {
  const { me, scene, edit, cast } = world;
  if (!q.dog || scene.t != "village" || edit) return null;
  const who = homeOf(q)?.who;
  if (!who) return null;
  if (who.includes(me.id)) return told() ? null : me;
  return cast.find((p) => !p.dog && !p.kid && !p.off && who.includes(p.id)) ?? null;
}
/** At their heels: a trot, a dash when left behind, and it sits down when they stop. */
export function heel(q, master, t, dt) {
  // It plays with a friend, as long as I stay around.
  if (q.play > t) {
    if (master != world.me || Math.hypot(master.x - q.x, master.y - q.y) < 9) return;
    q.play = 0;
  }
  if (!master) {
    if (q.heels) q.heels = q.pace = 0;
    return;
  }
  q.heels = true;
  // Someone is seeing to it.
  if (q.joy > t || q.rest > t || q.tag > t) return;
  const d = Math.hypot(q.x - master.x, q.y - master.y);
  q.pace = d > 6 ? 0.0095 : d > 2.8 ? 0.0068 : 0.0048;
  if (d > 1.9) {
    q.mode = "";
    q.sits = 0;
    const [x, y] = q.after ?? [];
    if (t < (q.again || 0) || (q.path && Math.hypot(master.x - x, master.y - y) < 1)) return;
    q.again = t + 260;
    q.after = [master.x, master.y];
    return goBeside(q, master);
  }
  if (q.path) return;
  turnTo(q, Math.atan2(master.x - q.x, master.y - q.y), dt * 0.4);
  q.sits ||= t + 2200;
  if (t > q.sits) q.mode = "assis";
}

// ───────── The children ─────────

export function hello(q) {
  wait(q);
  beside(q, () => {
    hail(world.me);
    wait(q, 2400);
    setTimeout(() => answer(q), still ? 0 : 900);
  });
}
function answer(q) {
  if (!onStage(q)) return;
  // One may sulk, but never twice in a row.
  if (!q.sulked && Math.random() < 0.35) {
    q.sulked = true;
    q.tag = 0;
    say(q, pick(["😤 Je boude !", "😤 Hmpf !", "😤 Même pas envie !"]), 2600);
    q.a = Math.atan2(q.x - world.me.x, q.y - world.me.y);
    const away = Array.from({ length: 24 }, somewhere)
      .map((c) => [c, Math.hypot(c[0] - q.x, c[1] - q.y), Math.hypot(c[0] - world.me.x, c[1] - world.me.y)])
      .filter(([, d, me]) => d < 9 && me > 2.5)
      .sort((a, b) => b[2] - a[2])[0];
    if (away) setTimeout(() => onStage(q) && walk(q, ...away[0]), still ? 0 : 800);
    q.rest = now() + 6000;
    return;
  }
  q.sulked = false;
  dance(q, 1500);
  const part = partOf(q);
  say(q, pick(part ? part.hello : ["Coucou ! 😄", "Ouiii ! 😄", "On joue ? 😄"]), part ? 3200 : 2300);
  q.tag = now() + FOLLOWS;
}

/** Someone who follows me about. */
export function tagAlong(q, dt) {
  const { me } = world;
  if (Math.hypot(q.x - me.x, q.y - me.y) > 2.1) goBeside(q, me);
  else turnTo(q, Math.atan2(me.x - q.x, me.y - q.y), dt * 0.5);
}

/** What my arrival sets off, and the gestures made over one's stillness. */
export function gestures(q, walking, t) {
  if (q.there && !walking) {
    const { q: other, then } = q.there;
    q.there = null;
    if (other) q.a = Math.atan2(other.x - q.x, other.y - q.y);
    then();
  }
  const { I, A } = q.g.userData,
    k = still ? 0 : 1;
  if (q.hail > t) A[1].rotation.x = -2.75 + Math.sin(t * 0.014) * 0.35 * k;
  if (q.pat > t && !walking) {
    A[1].rotation.x = -0.95 + Math.sin(t * 0.011) * 0.24 * k;
    I.rotation.x = 0.2;
  }
}
