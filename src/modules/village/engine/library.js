import * as T from "three";
import { organTaken } from "../domain/organ";
import { shelves, H, lin, misty } from "./books";
import { BLOCKS, DOOR, DOOR_Z, FLOOR, HS, X, Z, hall } from "./bookhall";
import { C, SIDE, doorAt, ground, inBooks, maze } from "./bookmaze";
import { clamp, now, still, uB } from "./bricks";
import { isLed } from "./live";
import { organ } from "./pipes";
import { coarse } from "./scenes";
import { isPhone, lens, shift, space, target, view } from "./space";
import { world } from "./state";
import { LASTS, between, eyeAt } from "./vertigo";

/**
 * The wing of the Bear: a library without end. A hall of four storeys with its organ, and behind the golden doors the labyrinth of
 * its stacks, worked out as one walks. It is the scene « livres », `maze` for the labyrinth. Its middle is the origin; one goes up
 * and down there: how high someone stands is their `h`.
 */

/** The mist of each: its colour, where it begins and ends; then the light from above, from below, how much of it, and of the sun. */
const AIR = {
  hall: { mist: "#8a5426", near: 6, far: 120, sky: "#d8c0a4", low: "#6b4426", day: 0.38, shine: 0.28 },
  maze: { mist: "#74400f", near: 3, far: 34, sky: "#e0b080", low: "#6b4426", day: 0.46, shine: 0.18 },
};
const airHere = () => (world.scene.maze ? AIR.maze : AIR.hall);
/** What one sees between two shelves, here and there: the village outside. */
export const VIEWS = 4;
const viewAt = (i) => `/village/livres/vue${i}.webp`;

let made = null;
function make(renderer) {
  const root = new T.Group(),
    room = hall(),
    pipes = organ(),
    stacks = maze(
      Array.from({ length: VIEWS }, (_, i) => {
        // Given to the card as soon as it is there: at the bend of an aisle, it would stop everything for half a second.
        const t = new T.TextureLoader().load(viewAt(i), () => made && renderer.initTexture(t));
        t.encoding = T.sRGBEncoding;
        return t;
      }),
    ),
    shelf = shelves(renderer, coarse ? 26 : 72, 6800, misty);
  room.add(pipes);
  root.add(shelf, room, stacks);
  root.traverse((o) => {
    o.castShadow = o.receiveShadow = false;
    // Nothing here is touched with the finger, and a search through all these books would take for ever.
    o.raycast = () => {};
  });
  root.userData.kept = true;
  return { root, room, pipes, stacks, shelf };
}
/** The wing is left: what it took goes back to the device. */
export function leaveLibrary() {
  if (!made) return;
  playing = false;
  flight = null;
  made.root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) {
      m?.map?.dispose();
      m?.matcap?.dispose();
      m?.dispose();
    }
    if (o.isInstancedMesh) o.dispose();
  });
  made = null;
}

export function libraryScene(renderer) {
  made ??= make(renderer);
  const { maze: lost } = world.scene,
    { mist, sky, low, day, shine } = airHere();
  made.room.visible = !lost;
  made.stacks.visible = !!lost;
  return {
    w: 1,
    h: 1,
    G: [made.root],
    bl: new Set(),
    acts: [],
    labs: [],
    items: [],
    // The glow of the organ, and that of the way in, for whoever walks there.
    LT: lost ? [] : [[0, -8, 9, "#ffb45a"], [0, 6, 5, "#ffca80"]],
    name: "La bibliothèque",
    back: lin(mist),
    mood: { sky, low, day, sun: "#ffe0b0", shine, fog: mist, lamp: 1.5, far: 28 },
    lift,
    eye: () => ({ a: target.a, p: target.p, d: target.d, u: 0 }),
    ok: () => true,
    pass: () => true,
  };
}

// ───────── Where one can stand ─────────

const { sin, cos, PI, abs, hypot, round } = Math;
/** How high the floor is there, for someone at `y`; null where one can't go. */
function floorOf(x, z, y) {
  if (world.scene.maze) return ground(x, z, y);
  if (abs(y) < 1 && BLOCKS.some(([a, b, c, d]) => x > a - 0.3 && x < b + 0.3 && z > c - 0.3 && z < d + 0.3)) return null;
  let best = null;
  for (const f of FLOOR) {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
    const h = f.y + (f.y1 - f.y) * ((z - f.z0) / (f.z1 - f.z0));
    if (abs(h - y) < 0.8 && (best == null || abs(h - y) < abs(best - y))) best = h;
  }
  return best;
}
/** How high they are: me where I walk, the others where their own page last said, and along the stairs in between. */
function lift(x, y, q) {
  if (!q) return 0;
  if (!isLed(q)) return q.h ?? 0;
  // Seated, their page says it all.
  if (q.job?.on) return 0;
  const said = world.spots.get(q.id).up;
  if (q.h == null || (abs(said - q.h) > 1 && !q.trail?.length)) q.h = said;
  q.h = floorOf(x + 0.5, y + 0.5, q.h) ?? q.h;
  return q.h - (q.up || 0);
}

/** The storey one comes back to from the labyrinth: never the one before. */
let last = 0;
/** Since when I am in the labyrinth: whoever has walked long enough is shown a way out, wherever they are. */
let lostAt = 0;
const LOST_MS = 30_000;
/** I come in: from the Agora, or through one of the golden doors. */
export function arrive(me) {
  let [x, y, z, a] = [0, 0, 11.4, PI];
  if (world.scene.maze) {
    const [u, v] = SIDE[doorAt(0, 0, 0) ?? 0];
    [x, z, a] = [u * 0.4, v * 0.4, Math.atan2(-u, -v)];
  } else if (world.scene.by) {
    last = (last + 1 + ((Math.random() * 3) | 0)) % 4;
    [x, y, z] = [DOOR(last) * 10.9, last * HS, DOOR_Z];
  }
  playing = false;
  lostAt = now();
  Object.assign(me, { x: x - 0.5, y: z - 0.5, h: y, a, goal: y, path: null, job: null, up: 0, rest: undefined, off: false });
  Object.assign(target, { a: a + PI, p: 0.18, d: 7, u: 0, follow: false });
  if (abs(target.a) > PI) target.a -= 2 * PI;
  near = 7;
  flight = null;
  laid = null;
  lay();
}
/** Which storey that is, said on coming back from the labyrinth. */
export const storey = () => (world.scene.by ? ["Me revoilà en bas.", "Me revoilà, au premier étage.", "Me revoilà, au deuxième étage.", "Me revoilà, au troisième étage."][last] : null);

/** I walk that way (in the space, not on the screen), at that pace; true when something moved. */
export function stride(dx, dz, v) {
  const { me } = world,
    again = now() - pushed > 250;
  pushed = now();
  // Whoever was still walking when it began watches; whoever sets off again comes back at once.
  if (flight) return again && land(), false;
  let moved = false;
  for (const [a, b] of [[dx * v, dz * v], [dx * v, 0], [0, dz * v]]) {
    const f = floorOf(me.x + 0.5 + a, me.y + 0.5 + b, me.goal);
    if (f == null) continue;
    me.x += a;
    me.y += b;
    me.goal = f;
    moved = abs(a) + abs(b) > v * 0.2;
    break;
  }
  if (moved) lay();
  return moved;
}

// ───────── The books: the nearest are real, the others a picture ─────────

let laid = null;
function lay() {
  const { me } = world,
    [x, y, z] = [me.x + 0.5, me.goal, me.y + 0.5],
    changed = world.scene.maze && made.stacks.around(x, y, z);
  // The aisles, then the books at the next step: both at once would be felt.
  if (laid && changed) {
    laid = [Infinity, 0, 0];
    return;
  }
  if (laid && hypot(x - laid[0], y - laid[1], z - laid[2]) < 1.6) return;
  laid = [x, y, z];
  made.shelf.lay(world.scene.maze ? made.stacks.list : made.room.userData.list, x - sin(target.a) * 2, y, z - cos(target.a) * 2);
}

// ───────── The bear on the floor ─────────

const BEAR_Z = 2.5;
/** Since when the eye flies; from where it comes back, since when. */
let flight = null,
  pushed = 0;
const land = () => void (flight.back ??= { t: now(), from: flight.eye ?? null });
/** « Vertige »: for whoever stands on it and asks. */
export const fly = () => void (flight ??= { t: now(), a: target.a, p: target.p, d: target.d });
const onBear = () => hypot(world.me.x + 0.5, world.me.y + 0.5 - BEAR_Z) < 2.1 && world.me.goal < 0.5;

/** The eye while it flies; `home`: where it would be otherwise. Null once it is back. */
function flying(home) {
  const t = (now() - flight.t) / 1000,
    { a, p, d } = flight;
  // Looking around, zooming: one wants one's own eyes back.
  if (abs(target.a - a) + abs(target.p - p) > 0.3 || abs(target.d - d) > 0.5) land();
  if (t > LASTS || !world.scene.t) return (flight = null);
  flight.eye = eyeAt(t, home);
  if (!flight.back) return flight.eye;
  const k = (now() - flight.back.t) / 900;
  if (k >= 1) return (flight = null);
  return between(flight.back.from ?? home, home, k * k * (3 - 2 * k));
}

// ───────── The organ ─────────

/** I am at its keyboards. */
let playing = false;
export const atOrgan = () => playing;
const BENCH = [0, -12.55, 0.12];
export function sitAtOrgan() {
  const { me } = world;
  playing = true;
  const [x, z, up] = BENCH;
  Object.assign(me, { x: x - 0.5, y: z - 0.5, h: 0, goal: 0, up, a: PI, path: null, job: { o: { k: "" }, how: { pose: "orgue", stay: true }, on: true, cell: [0, -13], a: PI, until: Infinity } });
}
export function leaveOrgan() {
  if (!playing) return;
  playing = false;
  for (let n = 24; n < 100; n++) made?.pipes.userData.light(n, false);
  Object.assign(world.me, { y: -11.7, up: 0, job: null, a: 0 });
  Object.assign(target, { a: 0, p: 0.2 });
}
/** Whoever sits there, if it isn't me. */
const player = () => world.cast.find((q) => q != world.me && isLed(q) && organTaken(world.spots.get(q.id)));
/** A pipe sounds, or stops: it glows, and whoever plays moves that hand. */
export function pipe(n, on) {
  if (!made || world.scene.maze) return;
  made.pipes.userData.light(n, on);
  const q = playing ? world.me : player();
  if (on && q) (q.keys ??= [0, 0])[n > 65 ? 0 : 1] = 1;
}

// ───────── What one may do here ─────────

/** « Se lever » is on the keyboard's own panel: nothing is offered while one plays. */
export function choices() {
  const { me } = world,
    [x, y, z] = [me.x + 0.5, me.goal, me.y + 0.5];
  if (playing || flight) return [];
  if (world.scene.maze) {
    const [i, j, k] = [round(x / C), round(z / C), round(y / H)],
      d = doorAt(i, j, k);
    if (d != null && hypot(x - i * C - SIDE[d][0] * 1.2, z - j * C - SIDE[d][1] * 1.2) < 1.15 && abs(y - k * H) < 0.3) return [{ t: "rayons", n: "Passer la porte dorée" }];
    const v = made.stacks.views().find((q) => hypot(q[0] - x, q[2] - z) < 2.3 && abs(q[1] - y) < 1.2);
    return [...(v ? [{ t: "entre:" + v[3], n: "Regarder entre les livres" }] : []), ...(now() - lostAt > LOST_MS ? [{ t: "rayons", n: "Retrouver la sortie" }] : [])];
  }
  if (y < 1 && z > 14.6 && abs(x) < 2.6) return [{ t: "ville", n: "Retourner à l'Agora" }];
  if (y < 1 && abs(x) < 2.6 && z < -9.6) return player() ? [] : [{ t: "orgue", n: "Jouer de l'orgue" }];
  if (onBear()) return [{ t: "vertige", n: "Vertige" }];
  const k = round(y / HS);
  return abs(y - k * HS) < 0.3 && DOOR(k) * x > 10.6 && abs(z - DOOR_Z) < 1.7 ? [{ t: "dedale", n: "Entrer dans le labyrinthe" }] : [];
}

// ───────── The eye ─────────

/** How far it is from me now: a wall behind me brings it closer. */
let near = 7;
const E = new T.Vector3(),
  A = new T.Vector3(),
  aim_ = new T.Vector3();
/** Is there something in the way, there? `y`: the floor I am on. */
function blocked(x, h, z, y) {
  if (world.scene.maze) return inBooks(x, z) || (h < y + 1.8 && hypot(abs(x - round(x / C) * C) - 1.62, abs(z - round(z / C) * C) - 1.62) < 0.42);
  if (abs(x) > X - 0.6 || abs(z) > Z - 0.8) return true;
  // Over the middle, nothing stands between two storeys.
  if (abs(x) < 9.4 && abs(z) < 14.4) return false;
  const k = Math.floor(y / HS + 0.2);
  return h < k * HS + 0.25 || (k < 3 && h > (k + 1) * HS - 0.7);
}
/** Every picture: where I am, what the lamps do, and where one looks from. `e`: how much of the way the eye goes. */
export function libraryLife(t, dt, e) {
  const { me } = world,
    s = dt / 1000;
  me.h += (me.goal - me.h) * Math.min(1, s * 14);
  for (const q of world.cast) {
    if (!q.keys || !q.g) continue;
    q.g.userData.A.forEach((a, i) => {
      q.keys[i] *= 1 - Math.min(1, s * 7);
      if (q.job?.on) a.rotation.x = -1.25 + q.keys[i] * 0.28;
    });
  }
  made.pipes.userData.tick(s);
  target.p = clamp(target.p, -1.05, 1.2);
  target.d = clamp(target.d, 2.6, world.scene.maze ? 7 : 13);
  for (const k of ["a", "p", "d"]) view[k] += (target[k] - view[k]) * e;
  const [ox, oy] = shift();
  view.ox += (ox - view.ox) * e;
  view.oy += (oy - view.oy) * e;
  const x = me.x + 0.5,
    z = me.y + 0.5,
    y = me.h;
  if (playing) {
    const tall = world.width / world.height < 0.8;
    // Whoever plays stays above the keyboard shown at the bottom.
    E.set(tall ? 0 : 3 + (still ? 0 : sin(t / 6000) * 0.8), tall ? 6 : 5, tall ? 11 : 6.5);
    A.set(0, tall ? -2 : 1.2, -15);
    const k = still ? 1 : Math.min(1, s * 2.2);
    lens.position.lerp(E, k);
    aim_.lerp(A, k);
  } else {
    const [c, u] = [cos(view.p), sin(view.p)];
    let d = 0.9;
    while (d < view.d && !blocked(x + sin(view.a) * c * (d + 0.2), y + 1.75 + u * (d + 0.2), z + cos(view.a) * c * (d + 0.2), y)) d += 0.2;
    near += (d - near) * (d < near ? 0.35 : 0.06);
    E.set(x + sin(view.a) * c * near, Math.max(y + 0.75, y + 1.75 + u * near), z + cos(view.a) * c * near);
    A.set(E.x - sin(view.a) * c * 8, E.y - u * 8 + 0.3, E.z - cos(view.a) * c * 8);
    // Getting up from the organ, one comes back down gently.
    const far = lens.position.distanceTo(E),
      k = far > 5 && far < 40 && !still && seated > now() ? Math.min(1, s * 3) : 1;
    lens.position.lerp(E, k);
    aim_.lerp(A, k);
    // As near to the bear as it can be: a whole number of turns away.
    const turns = round(view.a / (2 * PI)) * 2 * PI,
      eye = flight && flying({ x: E.x, y: E.y, z: E.z, a: view.a - turns, p: view.p, w: 0 });
    lens.fov = wide() + (eye?.w ?? 0);
    if (eye) {
      const flat = cos(eye.p);
      lens.position.set(eye.x, eye.y, eye.z);
      aim_.set(eye.x - sin(eye.a) * flat * 8, eye.y - sin(eye.p) * 8 + 0.3 * (1 - Math.min(1, eye.w / 4)), eye.z - cos(eye.a) * flat * 8);
    }
  }
  if (playing) seated = now() + 1600;
  me.g.visible = playing || !!flight || near > 1.5;
  lens.lookAt(aim_);
  lens.setViewOffset(world.width, world.height, view.ox, view.oy, world.width, world.height);
  lens.updateMatrixWorld();
  if (world.scene.maze) made.stacks.behind(lens.position);
  uB.value.set(5000, 0);
  const { near: from, far: to } = airHere();
  space.fog.color.copy(space.background);
  Object.assign(space.fog, { near: from, far: to });
}
let seated = 0;
/** Wide enough to see the storeys above; on a phone held upright, more. */
export const wide = () => (isPhone() || world.width / world.height < 0.8 ? 70 : 56);
