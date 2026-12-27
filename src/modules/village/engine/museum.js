import * as T from "three";
import { DOORS, frameSize, HALL, hallOf, HOLDS, HOOKS } from "../domain/museum";
import { Batch, DG } from "./bricks";
import { founderInBlocks, signboard } from "./halls";
import { DARK, doorway, GOLD, HIGH, manor } from "./manor";
import { world } from "./state";
import { wayOut } from "./exit";

/** The museum of the club: one room at a time, its frames on the two walls that stand, a door to the next and to the one before. */

const FRAMES = [
  ["#d9a441", "#f3d58b"],
  ["#5a3517", "#d9a441"],
  ["#b98032", "#f0cd7c"],
  ["#2b1a10", "#c9973f"],
];
/** Above the panelling, whatever their shape. */
const EYES = 2.9;
export const MUSEUM_ENTRY = [7, 9];

const loader = new T.TextureLoader();
/** The pictures already fetched: going from room to room shows them at once. */
const seen = new Map();
/** The frames whose picture is on its way. */
const canvases = new Map();
function pictureOf(id) {
  if (seen.has(id)) return seen.get(id);
  const map = loader.load(`/api/village/musee/${id}?mini=1`, () => {
    // Until then, bare canvas.
    const m = canvases.get(id);
    if (!m) return;
    canvases.delete(id);
    Object.assign(m, { map, needsUpdate: true }).color.set("#ffffff");
  });
  map.encoding = T.sRGBEncoding;
  map.anisotropy = 4;
  if (seen.size > 60) {
    const [old] = seen.keys();
    seen.get(old).dispose();
    seen.delete(old);
  }
  seen.set(id, map);
  return map;
}

/** Something of the wall: drawn as if on the back one, turned for the left one. */
const onWall = (g, h, z = 0) => {
  g.position.set(h.left ? 0 : h.x, z, h.left ? h.y : 0);
  g.rotation.y = h.left ? Math.PI / 2 : 0;
  return g;
};

function frame(work, h, i) {
  const [w, t] = frameSize(work.ratio),
    [wood, gilt] = FRAMES[[...work.id].reduce((n, c) => n + c.charCodeAt(0), i) % FRAMES.length],
    b = new Batch(),
    e = 0.13;
  const [x0, z0] = [-w / 2, EYES - t / 2];
  b.box(x0 - e, 0.02, z0 - e, w + 2 * e, 0.09, e, wood, "m", 0.03)
    .box(x0 - e, 0.02, z0 + t, w + 2 * e, 0.09, e, wood, "m", 0.03)
    .box(x0 - e, 0.02, z0, e, 0.09, t, wood, "m", 0.03)
    .box(x0 + w, 0.02, z0, e, 0.09, t, wood, "m", 0.03)
    .box(x0 - 0.035, 0.03, z0 - 0.035, w + 0.07, 0.05, t + 0.07, gilt, "me", 0.01);
  // Its little lamp, and what it lights of the wall.
  b.box(-0.32, 0.05, z0 + t + e + 0.16, 0.64, 0.2, 0.07, "#d9b25a", "me", 0.02).box(-0.27, 0.1, z0 + t + e + 0.14, 0.54, 0.12, 0.03, "#fff3cf", "on", 0);
  b.box(-0.03, 0.02, z0 + t + e, 0.06, 0.06, 0.2, "#d9b25a", "me", 0.01);
  // The plate under it.
  b.box(-0.34, 0.02, z0 - e - 0.26, 0.68, 0.03, 0.15, "#e2c068", "me", 0.01);
  const g = b.group();
  const map = pictureOf(work.id),
    here = !!map.image;
  const m = new T.Mesh(DG, new T.MeshBasicMaterial({ map: here ? map : null, color: here ? "#ffffff" : "#efe6d3", toneMapped: false }));
  if (!here) canvases.set(work.id, m.material);
  m.scale.set(w, t, 1);
  m.position.set(0, EYES, 0.1);
  g.add(m);
  g.userData.t = "work:" + work.id;
  return onWall(g, h);
}
/** Room for one more. */
function empty(h) {
  const b = new Batch(),
    [w, t, e] = [1.7, 1.5, 0.11],
    [x0, z0] = [-w / 2, EYES - t / 2],
    c = "#e8d9b8";
  b.box(x0 - e, 0.02, z0 - e, w + 2 * e, 0.07, e, c, "wv", 0.02)
    .box(x0 - e, 0.02, z0 + t, w + 2 * e, 0.07, e, c, "wv", 0.02)
    .box(x0 - e, 0.02, z0, e, 0.07, t, c, "wv", 0.02)
    .box(x0 + w, 0.02, z0, e, 0.07, t, c, "wv", 0.02)
    .box(x0, 0.01, z0, w, 0.03, t, "#fff8e8", "m", 0)
    .box(-0.24, 0.04, EYES - 0.04, 0.48, 0.03, 0.08, "#c98f3c", "m", 0)
    .box(-0.04, 0.04, EYES - 0.24, 0.08, 0.03, 0.48, "#c98f3c", "m", 0);
  const g = b.group();
  g.userData.t = "hang";
  return onWall(g, h);
}
/** One room of a hall: the walls of the manor in its own colour, its frames, its little sign; a door to the next room and to the one before when the hall has several. */
export function museumScene(i) {
  const { w, h } = HALL,
    rooms = world.rooms,
    room = rooms[i],
    hall = hallOf(room.hall),
    b = new Batch(),
    G = [],
    bl = new Set(),
    acts = [],
    labs = [],
    doors = [];
  const [next, before] = [i + 1, i - 1].map((n) => (rooms[n]?.hall == room.hall ? n : -1)),
    gap = (at) => [at - 1.4, at + 1.4];
  manor(b, w, h, { tone: hall.tone, north: next < 0 ? [] : [gap(DOORS.next + 0.4)], west: before < 0 ? [] : [gap(DOORS.before)], runner: false });
  // A long carpet, benches to sit down in front of the pictures.
  b.box(4, 3.2, 0, 9.6, 5, 0.03, GOLD, "pl", 0.01).box(4.12, 3.32, 0.005, 9.36, 4.76, 0.03, "#6d1424", "pl", 0.01).box(4.45, 3.65, 0.01, 8.7, 4.1, 0.03, "#8c1f33", "pl", 0.01);
  if (room.place == "minecraft" && before < 0) {
    G.push(founderInBlocks(b, 8.8, 5.7));
    for (const q of ["8,5", "9,5", "8,6", "9,6"]) bl.add(q);
    labs.push({ x: 8.8, y: 6.5, z: 0.2, n: "Un fondateur, à l'époque", c: "plate" });
  } else {
    const bench = (x, y) => {
      b.box(x + 0.1, y + 0.2, 0.32, 2.8, 0.62, 0.16, "#7c1a2c", "pl", 0.05);
      for (const q of [0.25, 2.55]) b.box(x + q, y + 0.28, 0.02, 0.16, 0.46, 0.32, GOLD, "me", 0.02);
      for (let q = 0; q < 3; q++) bl.add(x + q + "," + y);
    };
    bench(5, 6);
    bench(9, 4);
  }
  // What one is invited to hang here.
  const [u, v] = [13.6, 7.4],
    board = new Batch();
  signboard(board, u, v);
  G.push(board.group());
  G[G.length - 1].userData.t = "ecriteau:" + hall.id;
  bl.add(Math.floor(u) + "," + Math.floor(v));
  labs.push({ x: u, y: v + 0.4, z: 0.55, n: hall.sign, t: "ecriteau:" + hall.id, c: "plate more", al: `Lire l'écriteau : ${hall.sign}` });
  acts.push({ x: u - 0.5, y: v + 0.6, t: "ecriteau:" + hall.id, n: "Lire l'écriteau", rd: 1.5 });
  // Two candlesticks in the corners, where nothing hangs.
  for (const [x, y] of [[0.6, 0.6], [16.4, 3.2]]) {
    b.cyl(x, y, 0, 0.26, 0.32, 0.08, GOLD, "me", 18).cyl(x, y, 0.08, 0.04, 0.05, 1.5, GOLD, "me", 10).sph(x, y, 0.9, 0.08, GOLD, "me").cyl(x, y, 1.58, 0.13, 0.06, 0.07, GOLD, "me", 14).cyl(x, y, 1.64, 0.05, 0.05, 0.34, "#f7efdc", "m", 10).sph(x, y, 2.05, 0.045, "#ffd37a", "on", 0.8, 0.8, 2, 8).halo(x, y, 2.05, 0.8, "#a8601f");
    bl.add(Math.floor(x) + "," + Math.floor(y));
  }
  room.works.forEach((work, n) => {
    const p = HOOKS[n];
    G.push(frame(work, p, n));
    labs.push({ x: p.left ? 0.1 : p.x, y: p.left ? p.y : 0.1, z: 0.62, n: work.title, t: "work:" + work.id, c: "plate", al: `Regarder « ${work.title} »` });
    acts.push({ x: (p.left ? 1.2 : p.x) - 0.5, y: (p.left ? p.y : 1.2) - 0.5, t: "work:" + work.id, n: `Regarder « ${work.title} »`, rd: 1.5 });
    b.pool((p.left ? 0.1 : p.x - 1.2), (p.left ? p.y - 1.2 : 0.1), 0.05, p.left ? 2 : 2.4, p.left ? 2.4 : 2, "#ffd9a0");
  });
  if (room.works.length <= HOLDS) {
    const p = HOOKS[room.works.length];
    G.push(empty(p));
    labs.push({ x: p.left ? 0.1 : p.x, y: p.left ? p.y : 0.1, z: 0.62, n: hall.hang, t: "hang", c: "plate more" });
    acts.push({ x: (p.left ? 1.2 : p.x) - 0.5, y: (p.left ? p.y : 1.2) - 0.5, t: "hang", n: hall.hang, rd: 1.4 });
  }
  const door = (n, x, y, left) => {
    if (n < 0) return;
    const { name } = rooms[n];
    doors.push({ x: left ? 0 : x - 0.5, y: left ? y - 0.5 : 0, side: left ? "w" : "n", t: "vers:" + n });
    G.push(doorway(x, y, left, "ROOM", "salle:" + n, { tone: hall.tone }));
    labs.push({ x: left ? 0.1 : x, y: left ? y : 0.1, z: 3.5, n: name, t: "salle:" + n, c: "zn", col: "#ffe2a0", al: "Aller dans la salle « " + name + " »" });
    acts.push({ x: (left ? 1 : x) - 0.5, y: (left ? y : 1) - 0.5, t: "vers:" + n, n: `Passer dans « ${name} »`, rd: 1.1, k: -0.4 });
  };
  door(next, DOORS.next + 0.4, 0, false);
  door(before, 0, DOORS.before, true);
  labs.push({ x: 6.3, y: 0.1, z: HIGH + 0.5, n: room.name, c: "big" });
  G.push(b.group());
  G.push(wayOut("gallery", 8.5, h).group());
  return { w, h, G, bl, acts, labs, doors, items: [], LT: [[4.5, 2, 4, "#ffdfae"], [2, 5.5, 4, "#ffdfae"], [11, 2.6, 4, "#ffdfae"], [12, 8, 3.2, "#ffe8c4"]], name: "Le musée", dark: DARK, exit: [8, 11], ok: () => true, pass: () => true };
}
