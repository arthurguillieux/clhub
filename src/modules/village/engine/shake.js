import { Batch, now, still } from "./bricks";
import { dress, enter, layer, leaveStage, reached, say, stand } from "./actors";
import { turkey } from "./creatures";
import { burst } from "./dust";
import { getUp } from "./life";
import { clubLife, clubbing, closeClub, openClub } from "./nightclub";
import { BEAT, DANCE, DROP, playShake, stopShake } from "./sound";
import { isPhone, lens, space, target, view } from "./space";
import { world } from "./state";
import { MID, spread } from "../domain/hall";

/**
 * The code everyone tries one day, done in the Agora: I dance alone among people who notice nothing; then, all at once,
 * the whole village is there, and each has their own idea of dancing. Then nothing happened.
 */

let show = null; // { t0, dropped, extras, guest, was, cut }
export const shaking = () => !!show;

const S = BEAT * 1000;
/** Arms (left, right), legs and body for each way of dancing; `b`: beats since it began, `n`: whose it is. */
export const DANCES = [
  // The arms of a windmill.
  ({ I, L, A }, b) => {
    A[0].rotation.x = b * 6.28;
    A[1].rotation.x = b * 6.28 + 3.14;
    I.position.y = Math.abs(Math.sin(b * 3.14)) * 0.15;
    L[0].rotation.x = Math.sin(b * 3.14) * 0.5;
    L[1].rotation.x = -Math.sin(b * 3.14) * 0.5;
  },
  // On its head, pedalling.
  ({ I, L, A }, b) => {
    I.rotation.x = Math.PI;
    I.position.y = 1.72;
    I.rotation.y = b * 0.8;
    L[0].rotation.x = Math.sin(b * 6.28) * 1.1;
    L[1].rotation.x = -Math.sin(b * 6.28) * 1.1;
    A[0].rotation.x = A[1].rotation.x = -2.9;
  },
  // The worm.
  ({ I, L, A }, b) => {
    I.rotation.x = 1.45 + Math.sin(b * 6.28) * 0.24;
    I.position.y = 0.22 + Math.max(0, Math.sin(b * 6.28 + 1)) * 0.3;
    I.position.z = -0.8 + Math.sin(b * 3.14) * 0.25;
    A[0].rotation.x = A[1].rotation.x = -2.8 + Math.sin(b * 6.28) * 0.5;
    L[0].rotation.x = L[1].rotation.x = Math.sin(b * 6.28 + 2) * 0.55;
  },
  // The robot.
  ({ I, L, A }, b) => {
    const n = Math.floor(b * 2);
    I.rotation.y = [0, 0.8, 0.8, -0.6][n % 4];
    I.rotation.z = [0, 0.16, -0.16, 0][n % 4];
    A[0].rotation.x = [-1.57, 0, -3.1, -1.57][n % 4];
    A[1].rotation.x = [0, -1.57, -1.57, -3.1][(n + 1) % 4];
    L[0].rotation.x = n % 2 ? -0.6 : 0;
    L[1].rotation.x = 0;
  },
  // A rider without a horse, arm in the air.
  ({ I, L, A }, b) => {
    const s = Math.sin(b * 6.28);
    I.position.y = Math.abs(s) * 0.24;
    I.rotation.x = 0.25 + s * 0.14;
    I.rotation.y = Math.sin(b * 0.78) * 1.2;
    A[0].rotation.x = -1.35 + s * 0.25;
    A[1].rotation.x = -2.9;
    A[1].rotation.z = Math.sin(b * 12.56) * 0.7;
    L[0].rotation.x = -0.7;
    L[1].rotation.x = 0.5;
  },
  // The chicken.
  ({ I, L, A, head }, b) => {
    const s = Math.sin(b * 12.56);
    A[0].rotation.z = -0.9 - s * 0.6;
    A[1].rotation.z = 0.9 + s * 0.6;
    A[0].rotation.x = A[1].rotation.x = 0;
    I.rotation.x = 0.42;
    head.position.z = Math.max(0, Math.sin(b * 6.28)) * 0.2;
    L[0].rotation.x = Math.sin(b * 6.28) * 0.7;
    L[1].rotation.x = -Math.sin(b * 6.28) * 0.7;
  },
  // Head first, hair or no hair.
  ({ I, L, A }, b) => {
    I.rotation.x = 0.25 + Math.max(-0.3, Math.sin(b * 6.28)) * 0.75;
    A[0].rotation.x = -1.2;
    A[1].rotation.x = -0.9 + Math.sin(b * 25) * 0.25;
    L[0].rotation.x = -0.35;
    L[1].rotation.x = 0.35;
  },
  // A spinning top, on its back.
  ({ I, L, A }, b) => {
    I.rotation.set(-1.4, 0, b * 5, "YXZ");
    I.position.y = 0.3;
    A[0].rotation.x = A[1].rotation.x = -2.2;
    L[0].rotation.x = -1.1 + Math.sin(b * 6.28) * 0.6;
    L[1].rotation.x = -1.1 - Math.sin(b * 6.28) * 0.6;
  },
  // Star jumps.
  ({ I, L, A }, b) => {
    const s = Math.abs(Math.sin(b * 3.14));
    I.position.y = s * 0.55;
    A[0].rotation.z = -0.13 - s * 2.5;
    A[1].rotation.z = 0.13 + s * 2.5;
    A[0].rotation.x = A[1].rotation.x = 0;
    L[0].rotation.z = -s * 0.6;
    L[1].rotation.z = s * 0.6;
    I.rotation.y = Math.floor(b) * 1.57;
  },
  // Hips, and nothing but hips.
  ({ I, L, A }, b) => {
    const s = Math.sin(b * 6.28);
    I.rotation.x = -0.22 + s * 0.24;
    I.position.z = s * 0.14;
    A[0].rotation.x = A[1].rotation.x = -0.7 - s * 0.5;
    L[0].rotation.x = L[1].rotation.x = -s * 0.2;
  },
  // The one who swims.
  ({ I, L, A }, b) => {
    I.rotation.x = 1.5;
    I.position.y = 0.75 + Math.sin(b * 3.14) * 0.1;
    I.position.z = -0.7;
    A[0].rotation.x = -b * 3.14;
    A[1].rotation.x = -b * 3.14 + 3.14;
    L[0].rotation.x = Math.sin(b * 12.56) * 0.4;
    L[1].rotation.x = -Math.sin(b * 12.56) * 0.4;
  },
];
const ALONE = 9;
/** Who begins it is never recognised: a motorcycle helmet, its visor down and black. */
function putHelmetOn(g) {
  const { I, head, eye } = g.userData,
    b = new Batch();
  b.sph(0, 0, 0, 0.52, "#f4f5f8", "m", 0.97, 1, 1, 26)
    .sph(0, 0.07, -0.2, 0.44, "#f4f5f8", "m", 0.94, 1.1, 0.72, 22)
    .sph(0, -0.01, 0.01, 0.525, "#d8323c", "m", 0.2, 1, 1, 22)
    .sph(0, 0.12, 0.03, 0.465, "#08090c", "gl", 1, 1, 0.66, 26);
  for (const s of [-1, 1]) b.rod([s * 0.44, 0.02, 0.05], [s * 0.525, 0.02, 0.05], 0.075, "#2b2e36", "m", 14);
  const helmet = b.group();
  helmet.position.set(0, eye[1] - 0.03, 0);
  // Hair, ears and hat would show through.
  head.scale.setScalar(0.001);
  I.add(helmet);
  return () => {
    I.remove(helmet);
    head.scale.setScalar(1);
    helmet.traverse((m) => m.geometry?.dispose());
  };
}
/** How far to stand for so many cells to fit across, on this screen; a phone held upright sees fewer of them. */
const wide = (w) => Math.min(46, (isPhone() ? Math.min(w, 13) : w) / (2 * Math.tan((lens.fov * Math.PI) / 360) * Math.min(2, world.width / world.height)));
/** The dogs: on two legs, or after their tail. */
export function dogDance({ I, L, C, Q }, b, n) {
  if (n % 2) {
    I.rotation.x = -1.15;
    I.position.y = 0.35 + Math.abs(Math.sin(b * 3.14)) * 0.2;
    I.rotation.y = b * 1.57;
  } else {
    I.position.y = Math.abs(Math.sin(b * 6.28)) * 0.35;
    I.rotation.y = b * 4;
  }
  L.forEach((l, i) => (l.rotation.x = Math.sin(b * 12.56 + i * 1.6) * 0.8));
  C.rotation.z = Math.sin(b * 6.28) * 0.5;
  Q.rotation.z = Math.sin(b * 25) * 1;
}
export const upright = (q) => {
  const { I, L, A, head, C, Q } = q.g.userData;
  I.rotation.set(0, 0, 0, "XYZ");
  I.position.set(0, 0, 0);
  L.forEach((l) => l.rotation.set(0, 0, 0));
  A?.forEach((a, i) => a.rotation.set(0, 0, i ? 0.13 : -0.13));
  if (head) head.position.z = 0;
  if (C) C.rotation.z = Q.rotation.z = 0;
};

/** Everyone of the village who isn't here, wherever they are; as many as this device can draw. */
function crowd(most) {
  const here = new Set(world.cast);
  return [...world.people, ...world.homes.flatMap((h) => [...h.kids.filter((k) => !k.baby), ...h.dogs])].filter((q) => !here.has(q)).slice(0, Math.max(0, most - world.cast.length));
}
/** The carpet in front of the tree: where one sees me. */
const CENTRE = [13, 18];
export function startShake(most) {
  // On New Year's Eve the hall is a night club already.
  if (show || clubbing() || world.scene.t != "agora") return false;
  const { me } = world;
  me.path = me.there = null;
  if (me.job) getUp(me);
  me.sayT = 1;
  const spot = [CENTRE, [12, 18], [14, 19], [13, 20], [12, 20]].find(reached) ?? [Math.round(me.x), Math.round(me.y)];
  Object.assign(me, { x: spot[0], y: spot[1], a: 0, up: 0 });
  show = { t0: now() + 60, last: now(), u: 0, dropped: false, extras: [], waiting: crowd(most), was: { ...target }, cut: -1, spot, bare: putHelmetOn(me.g) };
  playShake();
  target.follow = false;
  if (!still) Object.assign(target, { x: spot[0] + 0.5, y: spot[1] + 0.5, d: 13, a: 0, p: 0.4, u: 0 });
  labels(true);
  // Behind the scenes, while I dance alone: nothing shows before the drop.
  openClub();
  return true;
}
const labels = (yes) => layer.el.classList.toggle("vg-party", yes);

/** Places all over the hall, but mine. */
const places = (n) => spread([...(world.stage.reach ?? [])].map((c) => c.split(",").map(Number)), n, [show.spot]);
function drop(t) {
  show.dropped = true;
  const all = world.cast.filter((q) => q != world.me);
  const at = places(all.length + 2);
  all.forEach((q, i) => {
    // Where they were, to go back to it when nothing has happened.
    if (!show.extras.includes(q)) q.before = [q.x, q.y, q.a, q.up || 0];
    const [x, y] = at[i] ?? show.spot;
    Object.assign(q, { x, y, up: 0, a: (i % 5) * 0.3 - 0.6 });
    q.g.visible = true;
  });
  const free = at[all.length] ?? [show.spot[0] + 2, show.spot[1]];
  show.guest = turkey();
  show.guest.position.set(free[0] + 0.5, 0.02, free[1] + 0.5);
  space.add(show.guest);
  burst(t, show.spot[0] + 0.5, show.spot[1] + 0.5, 1.5, { n: 90, colors: ["#ff5fbd", "#ffe26a", "#39ffb0", "#8ec5ff", "#ffffff"], from: 2, wide: 3.4, up: 5, fall: 3.6, life: 3, size: 0.2 });
}
/** One moment of it. 1 while I dance alone, 2 once all do; `lights`: { daylight, sun } of the scene. */
export function shakeLife(t, lights) {
  if (!show) return false;
  const s = (t - show.t0) / 1000,
    dt = t - show.last;
  show.last = t;
  // They arrive one by one behind the scenes: making them all at once would be felt.
  if (!show.dropped && show.waiting.length && s > 0.4) {
    const q = show.waiting.shift(),
      [x, y] = show.spot;
    enter(q, x, y);
    q.g.visible = false;
    show.extras.push(q);
  }
  if (s >= DROP && !show.dropped) drop(t);
  if (s >= DANCE) return end();
  // The last bar, as through honey.
  const slow = s > DANCE - 4 * BEAT ? 0.32 : 1;
  show.u += (dt / S) * slow;
  const { me } = world;
  upright(me);
  DANCES[ALONE](me.g.userData, show.u);
  me.a = 0.75 + (show.dropped ? Math.sin(show.u * 0.8) * 0.5 : 0);
  stand(me);
  if (!show.dropped) return 1;
  world.cast.forEach((q, i) => {
    if (q == me || !q.g) return;
    upright(q);
    const b = show.u + (i % 4) * 0.25;
    if (q.dog) dogDance(q.g.userData, b, i);
    else DANCES[(i * 7 + 3) % DANCES.length](q.g.userData, b, i);
    stand(q);
  });
  const g = show.guest.userData;
  show.guest.rotation.y = show.u * 2.2;
  g.I.position.y = Math.abs(Math.sin(show.u * 6.28)) * 0.3;
  g.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.7 + Math.sin(show.u * 12.56) * 0.6)));
  g.legs.forEach((l, i) => (l.rotation.x = Math.sin(show.u * 6.28 + i * 3.14)));
  // Lights out, and the hall is a night club.
  clubLife(show.u, 1, lights);
  // Another angle at each bar.
  const cut = Math.floor((s - DROP) / (4 * BEAT));
  if (!still && cut != show.cut) {
    show.cut = cut;
    const [x, y] = show.spot;
    // The whole hall, then me, then the hall from another side, then the crowd from the floor.
    Object.assign(target, [{ x: MID, y: MID + 1, d: wide(27), a: 0, p: 0.46 }, { x: x + 0.5, y: y + 0.5, d: 14, a: -0.43, p: 0.26 }, { x: MID, y: MID, d: wide(24), a: 0.42, p: 0.55 }, { x: MID, y: MID + 2, d: wide(17), a: -0.1, p: 0.16 }][cut % 4]);
    for (const k of ["x", "y", "d", "a", "p"]) view[k] = target[k];
  }
  if (!still) view.d = target.d - Math.max(0, Math.sin(show.u * 6.28)) * 0.5;
  return 2;
}
/** As if nothing had happened; at once when one leaves (`gone`). */
export function end(gone) {
  if (!show) return false;
  const { extras, guest, was, spot, bare } = show;
  show = null;
  bare();
  stopShake();
  labels(false);
  closeClub();
  if (guest) {
    space.remove(guest);
    guest.traverse((m) => m.geometry?.dispose());
  }
  extras.forEach((q) => {
    if (q.g) upright(q);
    if (q.g) q.g.visible = true;
    leaveStage(q);
  });
  world.cast = world.cast.filter((q) => !extras.includes(q));
  world.cast.forEach((q) => {
    if (q.g) upright(q);
    if (q.before) [q.x, q.y, q.a, q.up] = q.before;
    delete q.before;
  });
  if (gone) return false;
  Object.assign(target, was, { x: spot[0] + 0.5, y: spot[1] + 0.5 });
  world.cast.forEach((q) => dress(q));
  setTimeout(() => say(world.me, "… Quoi ? Rien. 😇", 3200), 900);
  return false;
}
