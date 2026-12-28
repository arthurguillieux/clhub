import * as T from "three";
import { DOORSTEP, LEAVES_MS, PITCH, PLACES_EACH, SCALE, TRACK, lociAt, phaseAt, speedAt, tripMs } from "../domain/train";
import { dogLife, dress, fold, leaveStage, say } from "./actors";
import { Batch, bas, blank, clamp, now, radial, still, tex } from "./bricks";
import { knit, unravel } from "./knit";
import { pose } from "./life";
import { dogModel, professor } from "./people";
import { RIDE_SCALE, at, buildRide, dropRide, moodAt, rideReady, rideStage, shotAt, showLife, thrillAt, way } from "./ride";
import { playTrain } from "./sound";
import { isPhone, space, target, view } from "./space";
import { world } from "./state";
import { board, stationLife } from "./station";
import { DRIVER, LONG, seatAt, trainModel } from "./trainset";

/**
 * The little train, wherever it is: at its platform, on its way out of the village or back, and along its ride. What the club
 * says of it (`hearTrain`) is enough: every page works out the rest from the moment it leaves. Those who are aboard sit in it
 * for everyone; my own page follows them through the tunnel.
 */

/** What the village lends it: to change scene, and to give shapes back. */
let lend = null;
export const lendTrain = (tools) => (lend = tools);

/** The ride as the club tells it, `at`: when it leaves on this page's clock. */
let ride = null;
let sounds = false;
export const trainSound = (yes) => (sounds = yes);
export const aboard = () => world.me?.aboard != null || changing;
const since = (t) => (ride ? t - ride.at : -1);
const phase = (t) => (ride ? phaseAt(since(t), ride.route) : "home");
/** Seconds into the ride itself. */
const into = (t) => (since(t) - LEAVES_MS) / 1000;

export function hearTrain(told) {
  if (told && now() - told.at >= tripMs(told.route)) told = null;
  if (told && ride?.seed != told.seed) heard.clear();
  ride = told;
}
const mySeat = () => ride?.seats[world.me?.id];

// ───────── What it is made of ─────────

let cars = null,
  lit = null,
  driver = null,
  puffs = [],
  shades = [];
const PUFFS = 8;
/** What is painted on the wagons, from the first to the last. */
const NAMES = ["L'INTRÉPIDE", "LE PRUDENT", "LE REGRET"];
const SHADE = bas({ vertexColors: false, color: "#17142c", map: tex(radial, 1, 128), transparent: true, opacity: 0.6, depthWrite: false });
function takeDown() {
  if (!cars) return;
  for (const g of [...cars, ...puffs, ...shades, driver]) {
    space.remove(g);
    unravel(g);
    g.traverse((o) => o.geometry?.dispose());
  }
  cars = driver = null;
  puffs = [];
  shades = [];
  dogs.forEach((d) => space.remove(d.g));
}
function setUp(on) {
  if (cars && lit == on) return;
  takeDown();
  lit = on;
  cars = trainModel(on);
  cars.forEach((g, i) => {
    g.userData.t = "gare:quai";
    if (!i) return;
    const s = board(1.62, 0.18, [[NAMES[i - 1], 0.13]], "#fdf3d6", "#5b2f22");
    s.position.set(1.25, 0.74, 0.69);
    g.add(s);
  });
  driver = knit(professor());
  driver.traverse((o) => (o.castShadow = false));
  puffs = Array.from({ length: PUFFS }, () => {
    const g = new Batch().sph(0, 0, 0, 0.5, "#ffffff", "m", 1.1, 1, 0.9, 10).group();
    g.traverse((o) => (o.castShadow = false));
    return g;
  });
  shades = cars.map((_, i) => {
    const m = new T.Mesh(blank(new T.PlaneGeometry(i ? 3.6 : 5, 2.6)), SHADE);
    m.rotation.x = -Math.PI / 2;
    return m;
  });
  space.add(...cars, driver, ...puffs, ...shades);
}

const v3 = new T.Vector3(),
  TURN = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);
/** Someone in one of its cars, turned to where it goes. */
function sit(g, car, [u, v, h]) {
  car.updateMatrix();
  g.position.copy(v3.set(u, h, v).applyMatrix4(car.matrix));
  g.quaternion.copy(car.quaternion).multiply(TURN);
}
/** Where a car is, by its back and its front. */
function lay(car, [x, y, z], [u, v, w], k) {
  car.position.set(x, z, y);
  car.rotation.set(0, -Math.atan2(v - y, u - x), Math.atan2(w - z, Math.hypot(u - x, v - y)));
  car.scale.setScalar(k);
}
/** Smoke stays where it left the chimney, rises, and is gone. */
const EACH_MS = 1500;
function smoke(t, chimney, k, strong) {
  puffs.forEach((g, i) => {
    const u = ((still ? 0 : t) / EACH_MS + i / PUFFS) % 1,
      p = chimney(t - u * EACH_MS);
    g.visible = !!p;
    if (!p) return;
    g.position.set(p[0] - u * 0.3, p[2] + u * 2.6 * k, p[1] - u * 0.4);
    g.scale.setScalar(Math.max(0.001, k * strong * (0.3 + u * 1.1) * (u > 0.7 ? (1 - u) / 0.3 : 1)));
  });
}

// ───────── Those aboard ─────────

const SITS = () => ({ o: { k: "" }, how: { pose: "sit", stay: true }, on: true, cell: [0, 0], a: 0, until: Infinity });
function takeSeats(here) {
  for (const q of world.people) {
    const seat = here ? ride?.seats[q.id] : undefined;
    if (seat == null) {
      if (q.aboard != null) stepOff(q);
      continue;
    }
    if (q.aboard === seat && world.cast.includes(q)) continue;
    if (q == world.me) lend.ride(false);
    Object.assign(q, { aboard: seat, path: null, trail: [], job: SITS(), off: false, rode: 1, up: 0, base: 0, dance: 0, joy: 0 });
    if (!world.cast.includes(q)) {
      world.cast.push(q);
      dress(q);
    }
  }
}
/** Another scene: everyone finds their seat again there, if they still have one. */
export function clearSeats() {
  for (const q of world.people) {
    if (q.aboard == null) continue;
    Object.assign(q, { aboard: null, job: null, rode: 0, high: 0 });
    q.g?.rotation.set(0, 0, 0);
  }
}
function stepOff(q) {
  const [x, y] = DOORSTEP(q.aboard);
  Object.assign(q, { aboard: null, job: null, rode: 0, high: 0, x, y, a: 0, trail: [], facing: 0 });
  q.g?.rotation.set(0, 0, 0);
  if (q == world.me) return void (world.scene.t == "village" && (forget(), Object.assign(target, { u: 0, follow: true, a: 0.42, p: 0.52 })));
  // Their own page says where they go now.
  leaveStage(q);
  world.cast = world.cast.filter((z) => z != q);
}
function people(t, dt, thrill) {
  for (const q of world.cast) {
    if (q.aboard == null || !q.g) continue;
    fold(q);
    sit(q.g, cars[1 + Math.floor(q.aboard / PLACES_EACH)], seatAt(q.aboard));
    [q.x, q.y, q.high] = [q.g.position.x - 0.5, q.g.position.z - 0.5, q.g.position.y];
    q.rode = 1;
    pose(q, t, dt, still ? 0 : 1);
    // Arms up, well apart: from behind, heads would hide them.
    q.g.userData.A.forEach((a, i) => {
      const wave = still ? 0 : Math.sin(t * 0.016 + i * 2 + q.aboard) * 0.2;
      if (thrill) a.rotation.x += (-2.9 - a.rotation.x) * thrill;
      a.rotation.z = (i ? 1 : -1) * (0.75 + wave) * thrill;
    });
    if (q.sayT && q.sayT < t) {
      q.sayT = 0;
      q.b.hidden = true;
    }
  }
  sit(driver, cars[0], DRIVER);
}

// ───────── The dogs: they don't get on, they run behind ─────────

let dogs = [];
function callDogs() {
  const homes = world.homes.filter((h) => h.dogs.length),
    theirs = homes.filter((h) => h.who.some((id) => ride.seats[id] != null));
  dogs = (theirs.length ? theirs : homes.filter((h) => h.who.some((id) => world.people.find((p) => p.id == id)?.on)))
    .flatMap((h) => h.dogs)
    .slice(0, 3)
    .map((d, i) => {
      const g = knit(dogModel(d.o.coat));
      g.traverse((o) => (o.castShadow = false));
      return { id: d.id, g, dog: 1, vif: 2, n: d.n, i, late: 0, mode: "assis", heels: true };
    });
}
function letDogsGo() {
  for (const d of dogs) {
    space.remove(d.g);
    unravel(d.g);
    d.g.traverse((o) => o.geometry?.dispose());
    const real = world.cast.find((q) => q.id == d.id);
    if (real?.g) real.g.visible = true;
  }
  dogs = [];
}
/** Behind the last wagon: always a little late when it goes fast, and never giving up. `along(s)`: where that is. */
function dogsRun(t, dt, tail, speed, k, along) {
  for (const d of dogs) {
    if (!d.g.parent) space.add(d.g);
    d.late = clamp(d.late + ((speed - 7.5 * k) * dt) / 1000, 0, 9 * k);
    const [x, y, z, a] = along(tail - (1.1 + d.i * 1.15) * k - d.late, (d.i % 2 ? 0.45 : -0.35) * k);
    d.g.position.set(x, z, y);
    d.g.rotation.y = a;
    d.g.scale.setScalar(0.7 * k);
    d.g.visible = true;
    dogLife(d, speed > 0.8, t, still ? 0 : 1, dt);
    const real = world.cast.find((q) => q.id == d.id);
    if (real?.g) real.g.visible = false;
  }
}

// ───────── Its sounds, for those who want them ─────────

const heard = new Set();
let puffed = 0;
const once = (k, when, f) => when && !heard.has(k) && (heard.add(k), sounds && f());
function listen(t, speed) {
  const s = since(t),
    r = into(t);
  once("depart", s > -900 && s < 4000, () => playTrain("siffle"));
  once("lanternes", r > 14 && r < 17, () => playTrain("craque"));
  once("pont", r > 37.4 && r < 40, () => playTrain("craque"));
  once("bouh", r > 52.8 && r < 54, () => playTrain("surprise"));
  once("descente", r > 67.3 && r < 69, () => (playTrain("siffle"), playTrain("vent")));
  once("retour", s > tripMs(ride.route) - 7500 && s < tripMs(ride.route) - 5000, () => playTrain("siffle"));
  if (!sounds || speed < 0.4 || t - puffed < 1000 / clamp(speed * 0.75, 1.5, 11)) return;
  puffed = t;
  playTrain("tchou", speed > 14 ? 0.6 : 1);
}

// ───────── From the platform to the tunnel, along the ride, and back ─────────

/** Through the tunnel: the time of a blink, in the dark. */
let changing = false;
function through(there) {
  if (changing) return;
  changing = true;
  lend.dim(() => {
    changing = false;
    const seat = mySeat();
    if (there == "train" ? seat == null : false) return;
    lend.go(there == "train" ? { t: "train" } : { t: "village" }, there == "train" ? [0, 0] : DOORSTEP(seat ?? left ?? 0));
    fresh = true;
    forget();
  });
}
let fresh = false;
/** The seat I had, for the place where I step off. */
let left = null;
/** What I turned or pulled the eye by, over what the ride chooses; it fades. */
const mine = { a: 0, p: 0, d: 1 };
let looked = -1e9;
let last = null;
function lookFrom(t, dt, [a, p, d], x, y, u) {
  if (last) {
    mine.a += target.a - last.a;
    mine.p += target.p - last.p;
    mine.d *= target.d / last.d;
  }
  // One looks where one likes, for a good while; then the ride shows what it had prepared.
  if (lend.holding()) looked = t;
  const e = t - looked < 9000 ? 1 : Math.exp(-dt / 2500);
  mine.a *= e;
  mine.p *= e;
  mine.d **= e;
  Object.assign(target, { x, y, u, a: a + mine.a, p: clamp(p + mine.p, 0.06, 1.2), d: clamp(d * mine.d, 7, 40), follow: false });
  last = { a: target.a, p: target.p, d: target.d };
  // As fast as the train: the eye goes with it, not after it.
  Object.assign(view, { x, y, u });
  if (fresh) Object.assign(view, last);
  fresh = false;
}
const forget = () => {
  last = null;
  Object.assign(mine, { a: 0, p: 0, d: 1 });
};

/** Every picture. `lights`: those of the scene, the ride has its own. */
export function trainLife(t, dt, { daylight, sun, lamps, sky }) {
  const where = world.scene.t;
  if (ride && since(t) >= tripMs(ride.route)) ride = null;
  const now_ = phase(t),
    seat = mySeat();
  if (seat != null) left = seat;
  // My page goes where my seat goes.
  if (world.me && lend && !changing && where != "band") {
    const there = seat == null ? (where == "train" ? "village" : null) : now_ == "rides" ? "train" : now_ == "home" ? null : "village";
    if (there && there != where) through(there);
  }
  if (seat != null && (now_ == "boards" || now_ == "leaves") && t > nextPiece) {
    nextPiece = t + 220;
    buildRide();
  }
  if (!ride && where != "train" && rideReady()) dropRide(lend.discard);
  if (where != "village" && where != "train") {
    if (cars?.[0].parent) [...cars, driver, ...puffs, ...shades].forEach((g) => space.remove(g));
    if (dogs.length) letDogsGo();
    if (world.people.some((q) => q.aboard != null)) takeSeats(false);
    return forget();
  }
  setUp(where == "train" || !!lend.lit());
  if (!cars[0].parent) space.add(...cars, driver, ...puffs, ...shades);
  if (where == "village") {
    stationLife(dt);
    inVillage(t, dt, now_);
  } else along(t, dt, daylight, sun, lamps, sky);
}
let nextPiece = 0;

function inVillage(t, dt, now_) {
  const s = since(t),
    x = ride ? lociAt(s, ride.route) : TRACK.stop,
    seen = x != null,
    before = ride && seen ? lociAt(s - 60, ride.route) : null,
    speed = before == null || now_ == "boards" ? 0 : Math.max(0, (x - before) / 0.06);
  [...cars, driver, ...shades].forEach((g) => (g.visible = seen));
  if (seen) {
    const bob = still ? 0 : Math.sin(t * 0.009) * 0.012 * (1 + Math.min(3, speed));
    cars.forEach((g, i) => {
      const u = x - i * PITCH * SCALE;
      lay(g, [u, TRACK.y, 0.13 + (i % 2 ? bob : -bob)], [u + 1, TRACK.y, 0.13 + (i % 2 ? bob : -bob)], SCALE);
      shades[i].position.set(u + (i ? 1.45 : 1.9), 0.2, TRACK.y);
      // In the rock, nothing on the ground.
      shades[i].visible = u > TRACK.x0 + 1 && u < TRACK.x1 - 7;
    });
  }
  smoke(t, (e) => {
    const u = ride ? lociAt(e - ride.at, ride.route) : TRACK.stop,
      n = u == null ? null : u + 2.98 * SCALE;
    return n == null || n < TRACK.x0 + 2 || n > TRACK.x1 - 4 ? null : [n, TRACK.y, 2.75];
  }, SCALE, speed > 0.3 ? 0.9 : ride ? 0.55 : 0.3);
  takeSeats(seen);
  if (seen) people(t, dt, 0);
  if (!ride) letDogsGo();
  else if (now_ == "leaves" || now_ == "returns") {
    if (!dogs.length) callDogs();
    const tail = (x ?? 0) - 3 * PITCH * SCALE;
    dogsRun(t, dt, tail, speed, 1, (u, side) => [clamp(u, now_ == "returns" ? TRACK.x0 - 3 : -99, 99), TRACK.y + side, 0.2, Math.PI / 2]);
    // Out of sight in the rock.
    for (const d of dogs) d.g.visible = d.g.position.x > TRACK.x0 + 1 && d.g.position.x < TRACK.x1 - 3;
    makeWay(x, speed);
  }
  if (mySeat() == null || !seen || changing) return void (last && forget());
  listen(t, speed);
  const { x: u } = cars[1].position;
  lookFrom(t, dt, isPhone() ? [0.5, 0.42, 29] : [0.42, 0.36, 19], clamp(u + 1, TRACK.x0 + 6, TRACK.x1 - 8), TRACK.y - 0.4, 0.4);
}
/** Whoever dawdles on the track is out of its way before it comes. */
function makeWay(x, speed) {
  const { me } = world;
  if (me.aboard != null || speed < 0.5 || Math.abs(me.y + 0.5 - TRACK.y) > 1.3 || me.x < x - 13 || me.x > x + 9) return;
  Object.assign(me, { y: me.y + 0.5 > TRACK.y ? TRACK.y + 1 : TRACK.y - 2, path: null });
  say(me, "😱 Tchou tchou !", 1800);
}

function along(t, dt, daylight, sun, lamps, sky) {
  const s = clamp(into(t), 0, 80),
    k = RIDE_SCALE,
    speed = ride ? speedAt(ride.route, s) : 0,
    thrill = thrillAt(s),
    head = at(s);
  const shake = still ? 0 : (Math.sin(t * 0.021) + Math.sin(t * 0.033)) * 0.006 * Math.min(4, speed / 5);
  cars.forEach((g, i) => {
    const x = head - i * PITCH * k,
      u = x + (i ? LONG.wagon : LONG.loco) * k,
      [y, z] = way(x),
      [v, w] = way(u);
    lay(g, [x, y, z + 0.1 + (i % 2 ? shake : -shake)], [u, v, w + 0.1 + (i % 2 ? shake : -shake)], k);
    g.visible = true;
    shades[i].visible = false;
  });
  driver.visible = true;
  smoke(t, (e) => {
    const x = at(into(e)) + 2.98 * k,
      [y, z] = way(x);
    return [x, y, z + 2.35 * k];
  }, k, 0.75 - thrill * 0.5);
  takeSeats(true);
  people(t, dt, thrill);
  if (!dogs.length && ride) callDogs();
  dogsRun(t, dt, head - 3 * PITCH * k, speed, 1.19, (x, side) => {
    const [y, z] = way(x),
      [v] = way(x + 1);
    return [x, y + side, z + 0.12, Math.atan2(1, v - y)];
  });
  showLife(s);
  if (ride) listen(t, speed);
  // Its own hours: dark, evening, night, whatever the village's.
  const [r, g, b, a1, a2, a3, day, s1, s2, s3, shine, near, far] = moodAt(s);
  sky.setRGB(r, g, b);
  space.fog.color.setRGB(r, g, b);
  haze = [near, far];
  daylight.color.setRGB(a1, a2, a3);
  daylight.groundColor.setRGB(a1 * 0.5, a2 * 0.5, a3 * 0.6);
  daylight.intensity = day;
  sun.color.setRGB(s1, s2, s3);
  sun.intensity = shine;
  const front = cars[0].position;
  lamps.forEach((l, i) => {
    l.intensity = i > 1 ? 0 : i ? 0.9 : 1.7;
    l.distance = i ? 11 : 22;
    l.color.set(i ? "#ffcf95" : "#ffe2ad");
    l.position.set(front.x + (i ? -5 : 7.5), front.y + (i ? 4.2 : 2.4), front.z + (i ? 1.5 : 0.8));
  });
  const x = head - 1.1 * PITCH * k,
    [y, z] = way(x);
  lookFrom(t, dt, shotAt(s, isPhone()), x + 2.5, y, z + 0.9);
}
let haze = [40, 120];
/** Once the eye is in place: how far one sees, on the ride. */
export function thickAir(fog, d) {
  fog.near = d + haze[0];
  fog.far = d + haze[1];
}
/** The stage of the ride: nothing to walk on, everything to look at. */
export const trainScene = () => ({
  w: 1,
  h: 1,
  G: rideStage(),
  bl: new Set(),
  acts: [],
  labs: [],
  seats: [],
  name: "Le petit train",
  dark: "#ffffff",
  eye: () => ({ d: 15, a: -1.1, p: 0.3 }),
  ok: () => true,
  pass: () => true,
});

// ───────── On the platform ─────────

export const trainGroups = () => (cars?.[0].parent && world.scene.t == "village" ? cars : []);
/** What can be done where I stand. */
export function trainNear() {
  const { me } = world;
  if (me.x < -1.5 || me.x > 17 || me.y > -40 || me.y < -42.5) return null;
  const now_ = phase(now()),
    d = 0.9;
  if (now_ == "home" || now_ == "boards") return { t: "train", n: "Monter dans le petit train", d };
  const wait = Math.ceil((tripMs(ride.route) - since(now())) / 10_000) * 10;
  return { t: "gare:attend", n: `Le train revient dans ${wait} s`, d };
}
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
/** « gare:… »: the platform, the professor's door, the round window of the shed. False when it is none of that. */
export function meetStation(k, a, walk) {
  if (k != "gare") return false;
  const { me } = world;
  if (a == "quai") walk(me, 6, -41, true);
  if (a == "attend") say(me, pickOne(["⏳ On l'entend au loin…", "⏳ Il va bien finir par revenir.", "⏳ Quelqu'un a crié, dans le tunnel."]), 2600);
  if (a == "porte") return lend.go({ t: "salle", i: "labo" }), true;
  if (a == "hublot") say(me, pickOne(["👀 Deux oreilles ! … Non. Plus rien.", "👀 Quelque chose brille, là-dedans.", "👀 Ça ronfle. Un placard, ça ne ronfle pas."]), 3200);
  return true;
}
export const dismissTrain = () => {
  takeDown();
  letDogsGo();
  if (rideReady() && lend) dropRide(lend.discard);
};
