import * as T from "three";
import { concertAt, lengthOf, playingAt, programme, weekOf } from "../domain/concert";
import { parkAt, STAND } from "../domain/park";
import { say } from "./actors";
import { Batch, clamp, still } from "./bricks";
import { duck, fox, hedgehog, owl } from "./creatures";
import { knit, unravel } from "./knit";
import { bandLevel, hushBand, playBand, playClaps } from "./sound";
import { space, target } from "./space";
import { world } from "./state";
import { air } from "./sun";
import { callWild, shout } from "./wildlife";

/**
 * On Saturday evenings, the band of the forest in the bandstand (domain/concert.ts). Every page plays the same bar at the
 * same moment, by the clock; the music only comes to who asked for it, and fades as one walks away.
 */
let on = null;
export const hearBand = (tools) => (on = tools);

/** The evening under way: when it began and its tunes. `trial`: for an admin, on any day, on their page only. */
let evening = null,
  trial = null,
  checked = 0,
  sounds = false;
export const concertOn = () => !!evening;
function check(t) {
  if (t - checked < 1000) return;
  checked = t;
  const start = trial ?? concertAt(Date.now());
  if (start == evening?.start || (start == null && !evening)) return;
  evening = start == null ? null : { start, tunes: programme(weekOf(Date.now())), i: -1 };
  if (!evening) silence();
  if (world.scene.t != "village") return;
  callConcert();
  callWild(); // they can't be in the woods too
}
export function tryConcert() {
  trial = Date.now();
  checked = 0;
}
function silence() {
  hushBand();
  if (evening) evening.next = null;
}

// ───────── What it is made of ─────────

const mk = (f) => {
  const b = new Batch();
  f(b);
  const g = b.group();
  g.traverse((o) => (o.castShadow = false));
  return g;
};
const WOOD = "#b5672f",
  DARK = "#2a2026",
  BRASS = "#d9ab45",
  RED = "#c93a3f";
const stump = (h, r) => mk((b) => b.cyl(0, 0, 0, r, r * 1.12, h, "#8a5f3f", "m", 12).cyl(0, 0, h, r * 0.9, r * 0.9, 0.02, "#e0bd8c", "m", 12));
const bow = (b, y, z, s = 1) => b.poly([[0, y, z], [-0.09 * s, y, z + 0.05 * s], [-0.09 * s, y, z - 0.05 * s]], RED).poly([[0, y, z], [0.09 * s, y, z - 0.05 * s], [0.09 * s, y, z + 0.05 * s]], RED).sph(0, y + 0.008, z, 0.02 * s, "#8f2329", "m", 1, 1, 1, 6);

/** Each sits facing +y: a place, an animal, what it holds, and how it plays: `u`, beats since its last note; `v`, how hard it still rings. */
const BAND = {
  fox: () => {
    const g = fox(),
      { I, head, legs, tail } = g.userData;
    I.rotation.x = -1.2;
    I.position.set(0, 0.35, 0.39);
    head.rotation.x = 1.2;
    tail.rotation.x = 0.95;
    head.add(mk((b) => b.cyl(0, -0.02, 0.1, 0.17, 0.17, 0.018, DARK, "m", 16).cyl(0, -0.02, 0.11, 0.1, 0.105, 0.11, DARK, "m", 14).cyl(0, -0.02, 0.118, 0.108, 0.108, 0.03, RED, "m", 14)));
    g.scale.setScalar(1.5);
    g.position.set(0, 0.12, -0.14);
    const bass = mk((b) => {
      b.sph(0, 0, 0.42, 0.33, WOOD, "m", 1, 0.34, 0.95, 18).sph(0, 0, 0.83, 0.25, WOOD, "m", 1, 0.4, 0.95, 16).cyl(0, 0, 0, 0.012, 0.012, 0.14, "#9aa0a8", "m", 5);
      b.rod([0, 0.09, 0.95], [0, 0.05, 1.68], 0.034, DARK, "m", 8).sph(0, 0.03, 1.74, 0.055, WOOD, "m", 0.8, 1.2, 1, 10).box(-0.07, 0.1, 0.5, 0.14, 0.03, 0.03, "#e8cfa0", "m", 0.005);
      for (const s of [-1.5, -0.5, 0.5, 1.5]) b.rod([s * 0.028, 0.135, 0.5], [s * 0.014, 0.085, 1.66], 0.004, "#f2ead8", "m", 3);
      for (const s of [-1, 1]) b.rod([s * 0.12, 0.1, 0.52], [s * 0.1, 0.105, 0.68], 0.012, DARK, "m", 5).cyl(s * 0.07, 0.03, 1.66, 0.012, 0.012, 0.05, BRASS, "m", 5);
    });
    bass.position.set(0.3, 0, 0.42);
    return [[stump(0.24, 0.24), g, bass], (u, v, t) => {
      legs[0].rotation.set(-0.1 - v * 0.5, 0, 0.5 - v * 0.2);
      legs[1].rotation.set(-0.75 + Math.sin(t * 0.0012) * 0.2, 0, 0.35);
      head.rotation.z = Math.sin(t * 0.002) * 0.14;
      head.position.y = 0.62 + v * 0.012;
      tail.rotation.y = Math.sin(t * 0.003) * 0.35;
      bass.rotation.z = -0.1 + Math.sin(t * 0.002) * 0.035;
    }];
  },
  hedgehog: () => {
    const g = hedgehog(),
      { I, head } = g.userData;
    I.rotation.x = -0.85;
    I.position.set(0, 0.03, 0.1);
    head.rotation.x = 0.8;
    head.add(mk((b) => b.sph(0.02, -0.03, 0.09, 0.09, "#35507a", "m", 1.15, 1.1, 0.42, 12).cyl(0.02, -0.03, 0.12, 0.008, 0.008, 0.03, "#35507a", "m", 5)));
    g.scale.setScalar(2.2);
    g.position.y = 0.26;
    const ends = [-1, 1].map((s) => mk((b) => {
      b.box(s < 0 ? -0.1 : 0, -0.09, -0.17, 0.1, 0.18, 0.34, RED, "m", 0.02);
      for (let i = 0; i < 6; i++) b.box(s < 0 ? -0.09 : 0.01, 0.088, -0.145 + i * 0.05, 0.08, 0.02, 0.04, i % 3 == 1 ? DARK : "#fffaf0", "m", 0.004);
      b.box(s < 0 ? -0.104 : 0.095, -0.05, -0.15, 0.01, 0.1, 0.3, BRASS, "m", 0.002);
    }));
    const folds = mk((b) => {
      for (let i = 0; i < 9; i++) b.box(-0.5 + i / 9, -0.08 + (i % 2) * 0.012, -0.155 + (i % 2) * 0.012, 1 / 9, 0.16 - (i % 2) * 0.024, 0.31 - (i % 2) * 0.024, i % 2 ? "#3a2230" : "#f3e2c4", "m", 0);
    });
    const box = new T.Group();
    box.add(folds, ...ends);
    box.position.set(0, 0.56, 0.5);
    let wide = 0.3;
    return [[stump(0.26, 0.26), g, box], (u, v, t, beat) => {
      // In for a bar, out for a bar.
      wide += ((0.24 + (0.5 + 0.5 * Math.sin((beat * Math.PI) / 4)) * 0.24 + v * 0.02) - wide) * 0.2;
      folds.scale.x = wide;
      ends[0].position.x = -wide / 2;
      ends[1].position.x = wide / 2;
      box.rotation.z = Math.sin((beat * Math.PI) / 4) * 0.06;
      head.rotation.z = Math.sin((beat * Math.PI) / 4) * 0.22;
      I.rotation.z = Math.sin((beat * Math.PI) / 4) * 0.05;
    }];
  },
  owl: () => {
    const g = owl(),
      { I, head, lids } = g.userData;
    g.add(mk((b) => bow(b, 0.16, 0.42)));
    g.scale.setScalar(1.55);
    g.position.y = 0.36;
    const horn = mk((b) => {
      b.rod([0, 0, 0], [0, 0.4, -0.36], 0.026, DARK, "m", 10).rod([0, 0.4, -0.36], [0, 0.47, -0.425], 0.045, DARK, "m", 12);
      for (const k of [0.12, 0.5, 0.78]) b.rod([0, 0.4 * k, -0.36 * k], [0, 0.4 * k + 0.018, -0.36 * k - 0.016], 0.032, "#d5d9e0", "m", 10);
      for (let i = 0; i < 5; i++) b.sph(0.0, 0.14 + i * 0.045, -0.085 - i * 0.04, 0.013, "#d5d9e0", "m", 1, 1, 1, 6);
    });
    horn.position.set(0, 1.14, 0.27);
    return [[stump(0.36, 0.24), g, horn], (u, v, t, beat, note) => {
      const up = note ? clamp((note.n - 72) / 16, -0.4, 1) : 0;
      horn.rotation.x += (-0.12 - up * 0.42 - horn.rotation.x) * 0.12;
      head.rotation.x = -0.05 - up * 0.12;
      I.rotation.z = Math.sin(t * 0.0016) * 0.09;
      horn.rotation.z = I.rotation.z;
      // The long notes are played with the eyes shut.
      lids.scale.setScalar(note && note.last > 1.7 && u < note.last ? 1 : 1e-4);
    }];
  },
  duck: () => {
    const g = duck(0),
      { I, head } = g.userData;
    I.rotation.x = -0.35;
    g.scale.setScalar(1.7);
    g.position.y = 0.42;
    const y0 = head.position.y;
    const kit = mk((b) => {
      b.rod([0, 0.5, 0.31], [0, 0.78, 0.31], 0.3, RED, "m", 24).rod([0, 0.775, 0.31], [0, 0.79, 0.31], 0.27, "#fff6e4", "m", 24);
      for (const y of [0.51, 0.77]) b.at(0, y, 0.31, 0, 1, () => b.tor(0, 0, 0, 0.3, 0.018, BRASS, 0, "m"));
      // Its name on the drum: a leaf of the forest.
      b.sph(0, 0.793, 0.34, 0.1, "#4f8f63", "m", 0.75, 0.06, 1.1, 12).rod([0, 0.797, 0.18], [0, 0.797, 0.3], 0.01, "#4f8f63", "m", 5);
      b.cyl(-0.42, 0.42, 0.56, 0.17, 0.17, 0.13, "#3f7fb0", "m", 18).cyl(-0.42, 0.42, 0.69, 0.165, 0.165, 0.012, "#fff6e4", "m", 18);
      for (const a of [0, 2.1, 4.2]) b.rod([-0.42 + Math.cos(a) * 0.05, 0.42 + Math.sin(a) * 0.05, 0.56], [-0.42 + Math.cos(a) * 0.19, 0.42 + Math.sin(a) * 0.19, 0], 0.012, "#c9ced6", "m", 5);
      b.rod([0.46, 0.42, 0], [0.46, 0.42, 0.86], 0.014, "#c9ced6", "m", 6);
    });
    const plate = mk((b) => b.cyl(0, 0, -0.012, 0.03, 0.23, 0.03, BRASS, "m", 22).sph(0, 0, 0.018, 0.025, "#c9ced6", "m", 1, 1, 0.8, 8));
    plate.position.set(0.46, 0.86, 0.42);
    const arms = [-1, 1].map((s) => {
      const a = mk((b) => b.sph(s * 0.02, 0.05, -0.02, 0.1, "#b3aca0", "m", 0.5, 1.5, 0.9, 10).rod([s * 0.02, 0.12, 0], [s * 0.05, 0.4, 0.04], 0.012, "#e8cfa0", "m", 5).sph(s * 0.05, 0.4, 0.04, 0.022, "#e8cfa0", "m", 1, 1, 1, 6));
      a.position.set(s * 0.26, 0.74, 0.04);
      a.rotation.y = s * 0.55;
      return a;
    });
    let left = 0,
      right = 0;
    return [[stump(0.42, 0.24), g, kit, plate, ...arms], (u, v, t, beat, note) => {
      if (note?.n == 1 && u < 0.12) left = 1;
      else if (note?.n && u < 0.12) right = 1;
      left *= 0.86;
      right *= 0.86;
      arms[0].rotation.x = -0.35 + left * 0.45;
      arms[1].rotation.x = -0.45 + right * 0.4;
      plate.rotation.set(right * 0.12 * Math.sin(t * 0.03), 0, right * 0.1);
      head.position.y = y0 + Math.abs(Math.sin(beat * Math.PI)) * 0.03;
      head.rotation.x = Math.sin(beat * Math.PI * 2) * 0.12;
    }];
  },
};
/** In an arc at the back, looking at the square: from the middle of the bandstand, in cells. */
const SEATS = { fox: [-0.95, 0.72], hedgehog: [-1.05, -0.38], owl: [-0.38, -1.05], duck: [0.75, -0.95] };
const FACING = Math.PI / 4;
const POSTER = [2.2, 6.2];
const NOTES = 7;

let band = null,
  poster = null,
  airs = [];
const middle = () => {
  const { x, y } = parkAt(world.park);
  return [x + STAND.x, y + STAND.y];
};
export const bandGroups = () => [...(band ? [band.g] : []), ...(poster ? [poster] : [])];
const drop = (g) => {
  g.traverse(unravel);
  space.remove(g);
  g.traverse((o) => o.geometry?.dispose());
};
export function dismissBand() {
  if (band) drop(band.g);
  if (poster) drop(poster);
  band = poster = null;
  airs = [];
}
/** Set out again with the village. */
export function callConcert() {
  dismissBand();
  if (world.scene.t != "village" || world.edit) return;
  const { x, y } = parkAt(world.park),
    lit = air().lit;
  poster = mk((b) => {
    for (const s of [-1, 1]) b.rod([s * 0.36, -0.1, 0], [s * 0.26, 0, 1.5], 0.028, "#7a4a2c", "m", 6);
    b.rod([0, -0.45, 0], [0, 0, 1.4], 0.024, "#7a4a2c", "m", 6).box(-0.42, 0.0, 0.45, 0.84, 0.04, 1.06, "#7a4a2c", "m", 0.02).box(-0.36, 0.035, 0.51, 0.72, 0.015, 0.94, "#1f3b4d", "m", 0.01);
    // A moon, two notes, and three lines nobody can read from there.
    b.sph(0.17, 0.05, 1.27, 0.085, "#ffe6a3", lit ? "on" : "m", 1, 0.1, 1, 14);
    for (const [u, v] of [[-0.16, 0.98], [0.02, 1.04]]) b.sph(u, 0.055, v, 0.055, "#f2a93b", "m", 1.2, 0.2, 0.9, 10).rod([u + 0.055, 0.055, v], [u + 0.055, 0.055, v + 0.24], 0.011, "#f2a93b", "m", 5);
    b.rod([-0.105, 0.055, 1.22], [0.075, 0.055, 1.28], 0.02, "#f2a93b", "m", 5);
    for (const [i, w] of [0.5, 0.4, 0.46].entries()) b.box(-w / 2, 0.05, 0.78 - i * 0.1, w, 0.008, 0.035, "#fff6e4", "m", 0);
  });
  poster.position.set(x + POSTER[0], 0.08, y + POSTER[1]);
  poster.rotation.y = FACING;
  poster.userData.t = "affiche";
  world.stage.bl.add([Math.floor(x + POSTER[0]), Math.floor(y + POSTER[1])] + "");
  space.add(poster);
  if (!evening) return;
  const g = new T.Group(),
    [cx, cy] = middle(),
    seats = new T.Group(),
    players = {};
  seats.position.set(cx, STAND.up + 0.02, cy);
  g.add(seats);
  for (const [who, [u, v]] of Object.entries(SEATS)) {
    const [parts, play] = BAND[who](),
      one = new T.Group();
    one.add(...parts);
    one.position.set(u, 0, v);
    // Each turns a little towards the others.
    one.rotation.y = FACING - Math.atan2(u - v, 6) * 1.6;
    seats.add(one);
    players[who] = { play, one, at: 0, note: null };
    const cell = [Math.floor(cx + u), Math.floor(cy + v)];
    world.stage.bl.add(cell + "");
    if (world.me && Math.round(world.me.x) == cell[0] && Math.round(world.me.y) == cell[1]) Object.assign(world.me, { x: Math.floor(cx), y: Math.floor(cy), path: null });
  }
  // The four of them and all they hold, in one stroke: drawn piece by piece, they halved the pace of a slow phone.
  seats.traverse((o) => {
    const { lids } = o.userData;
    if (lids) Object.assign(lids, { visible: true }).scale.setScalar(1e-4);
  });
  knit(seats);
  if (lit)
    g.add(
      mk((b) => {
        for (const [i, a] of [0.2, 0.5, 0.79, 1.08, 1.37].entries()) b.sph(cx + Math.cos(a) * 1.82, cy + Math.sin(a) * 1.82, STAND.up + 0.07, 0.06, ["#ffb84d", "#ff8f6b", "#ffe08a", "#ff8f6b", "#ffb84d"][i], "on", 1, 1, 0.8, 8).halo(cx + Math.cos(a) * 1.82, cy + Math.sin(a) * 1.82, STAND.up + 0.1, 0.9, "#a8622c");
      }),
    );
  // Notes that rise from who plays.
  const one = mk((b) => b.sph(0, 0, 0, 0.07, "#ffe08a", "on", 1.25, 0.6, 0.9, 10).rod([0.075, 0, 0], [0.075, 0, 0.3], 0.013, "#ffe08a", "on", 5).rod([0.075, 0, 0.3], [0.17, 0, 0.21], 0.016, "#ffe08a", "on", 5));
  airs = Array.from({ length: NOTES }, () => {
    const n = one.clone();
    n.visible = false;
    n.userData = { from: -1e9 };
    g.add(n);
    return n;
  });
  g.userData.t = "orchestre";
  band = { g, players };
  evening.i = -1;
  space.add(g);
}

// ───────── The evening goes on ─────────

const away = () => {
  const [x, y] = middle();
  return world.me ? Math.hypot(world.me.x + 0.5 - x, world.me.y + 0.5 - y) : 1e9;
};
const LEADS = 700;
export function concertLife(t) {
  check(t);
  if (!band || world.scene.t != "village") return void (evening?.next != null && silence());
  const d = away();
  band.g.visible = d < 60;
  const since = Date.now() - evening.start,
    { i, into } = playingAt(evening.tunes, since),
    tune = evening.tunes[i],
    beat = (into * tune.bpm) / 60_000,
    over = into >= lengthOf(tune);
  if (i != evening.i) {
    evening.i = i;
    evening.next = null;
    evening.clapped = false;
    for (const p of Object.values(band.players)) Object.assign(p, { at: 0, note: null });
    const [x, y] = middle();
    if (!over && into < 4000 && d < 24) shout({ x: x - 0.5, y: y - 0.5, up: 3.6 }, `🎵 « ${tune.title} »`, 5000);
  }
  if (over && !evening.clapped) {
    evening.clapped = true;
    // Whoever is there claps, on every page.
    const there = world.cast.filter((q) => !q.dog && q.g && Math.hypot(q.x + 0.5 - middle()[0], q.y + 0.5 - middle()[1]) < 10);
    if (into < lengthOf(tune) + 3000) {
      there.forEach((q, n) => setTimeout(() => world.cast.includes(q) && say(q, ["👏 👏 👏", "👏 Bravo !", "👏 Encore !"][n % 3], 3200), 200 + n * 260));
      if (sounds && d < 24) playClaps(there.length);
    }
  }
  listen(tune, into, over, d);
  if (!band.g.visible) return;
  for (const [who, p] of Object.entries(band.players)) {
    // Its own last note, among those of all.
    while (p.at < tune.notes.length && tune.notes[p.at].at <= beat) {
      const n = tune.notes[p.at++];
      if (n.who != who) continue;
      p.note = n;
      if (who != "duck" && n.last > 0.8 && beat - n.at < 0.5 && !still) rise(p.one, t);
    }
    const u = p.note ? beat - p.note.at : 9,
      v = p.note && !over ? Math.exp(-u * 3) * p.note.v : 0;
    if (!still) p.play(u, v, t, over ? 0 : beat, over ? null : p.note);
  }
  for (const n of airs) {
    const u = (t - n.userData.from) / 2600;
    n.visible = u < 1;
    if (!n.visible) continue;
    const { x, z, a } = n.userData;
    n.position.set(x + Math.sin(a) * u * 0.9 + Math.sin(u * 7 + a) * 0.14, STAND.up + 1.5 + u * 1.9, z + Math.cos(a) * u * 0.9);
    n.scale.setScalar(0.85 * Math.min(1, u * 6, (1 - u) * 3));
    n.rotation.y = FACING;
  }
}
let last = 0;
function rise(from, t) {
  if (t - last < 420) return;
  last = t;
  const n = airs.find((q) => !q.visible);
  if (n) n.userData = { from: t, x: middle()[0] + from.position.x, z: middle()[1] + from.position.z, a: Math.random() * 1.6 };
}
/** The next moments of the tune are handed to the sound a little ahead: it keeps better time than the pictures. */
function listen(tune, into, over, d) {
  const level = sounds ? clamp(1.15 - d / 22, 0, 1) : 0;
  bandLevel(level);
  if (!level || over) return void (evening.next = null);
  const ms = 60_000 / tune.bpm;
  evening.next ??= Math.max(0, tune.notes.findIndex((n) => n.at * ms >= into + 60));
  while (evening.next < tune.notes.length) {
    const n = tune.notes[evening.next],
      wait = n.at * ms - into;
    if (wait > LEADS) break;
    // Too late already, the page was held up: that one is skipped.
    if (wait > -40) playBand(n, Math.max(0, wait) / 1000, (n.last * ms) / 1000);
    evening.next++;
  }
}

// ───────── What one does there ─────────

const LISTEN = () => ({ t: "ecoute", n: sounds ? "Couper la musique" : "Écouter le concert" });
const READ = () => ({ t: "affiche", n: "Lire l'affiche du concert" });
/** What there is to do near the band, or before its poster; or null. */
export function bandNear() {
  const { me } = world;
  if (!poster || !me) return null;
  const all = [];
  if (evening && away() < 8) all.push(LISTEN());
  if (Math.hypot(me.x + 0.5 - poster.position.x, me.y + 0.5 - poster.position.z) < 2) all.push(READ());
  return all.length ? all : null;
}
const list = (a) => a.map((t) => `« ${t.title} »`).join(", ").replace(/, (?=[^,]*$)/, " et ");
export function meetBand(k) {
  if (k == "ecoute" || (k == "orchestre" && evening)) {
    sounds = k == "orchestre" ? true : !sounds;
    if (!sounds) silence();
    // Seen between the fountain and the lamp post.
    else if (away() < 8) Object.assign(target, { a: Math.round((target.a - 0.6) / (Math.PI * 2)) * Math.PI * 2 + 0.6, p: 0.32, d: innerHeight > innerWidth ? 11 : Math.min(target.d, 10), follow: true });
    return true;
  }
  if (k != "affiche") return false;
  const tunes = programme(weekOf(Date.now()));
  on.talk({
    name: "L'affiche du kiosque",
    text: `${evening ? "Ce soir, jusqu'à minuit" : "Samedi, de 18 h à minuit"} : l'orchestre de la forêt joue ${list(tunes)}. Le programme change chaque semaine.`,
    choices: [{ t: "affiche:lue", n: evening ? "Je reste écouter" : "J'y serai !" }],
  });
  return true;
}
export function answerBand(c) {
  if (c != "affiche:lue") return false;
  on.talk(null);
  return true;
}
