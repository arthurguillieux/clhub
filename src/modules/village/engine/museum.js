import * as T from "three";
import { DOORS, frameSize, HALL, HOLDS, HOOKS } from "../domain/museum";
import { Batch, DG, shade } from "./bricks";
import { turkey } from "./creatures";
import { world } from "./state";
import { wayOut } from "./exit";
import { barrier, emptyRoom } from "./worksite";

/** The museum of the club: one room at a time, its frames on the two walls that stand, a door to the next and to the one before. */

const WALLS = ["#33506b", "#6b3440", "#3f6152", "#5b4a78", "#7a5a34"];
const FRAMES = [
  ["#c9973f", "#f3d58b"],
  ["#6b4226", "#a8703f"],
  ["#2b2b33", "#6d6d7a"],
  ["#e9e2d3", "#ffffff"],
];
const HIGH = 5;
const EYES = 2.5;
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
/** A door in the wall, through which one sees where it leads. `look`: how it is drawn (worksite.js). */
export function doorway(x, y, left, look, t, more = {}, w = 1.8, high = 3) {
  const b = new Batch(),
    // In front of whatever runs along the foot of the wall.
    o = 0.13;
  b.box(-w / 2 - 0.2, 0, 0, 0.24, o + 0.16, high + 0.1, "#f3e6c8", "m", 0.03)
    .box(w / 2 - 0.04, 0, 0, 0.24, o + 0.16, high + 0.1, "#f3e6c8", "m", 0.03)
    .box(-w / 2 - 0.32, 0, high + 0.05, w + 0.64, o + 0.22, 0.26, "#e2c068", "me", 0.03)
    .box(-w / 2, 0, 0, w, o + 0.12, 0.035, "#d9caa9", "m", 0.01);
  const g = b.group(),
    room = emptyRoom([[-w / 2, 0.03], [w / 2, 0.03], [w / 2, high + 0.08], [-w / 2, high + 0.08]], { look, w: 6, h: 4.4, d: 5, ...more });
  room.position.z = o;
  g.add(room);
  g.userData.t = t;
  return onWall(g, { x, y, left });
}

const toneOf = (n) => WALLS[n % WALLS.length];
const nameOf = (n) => world.rooms[n]?.name ?? "Les prochaines salles";
export const WORKS_ENTRY = [2, 7];
/** After the last room: a gallery of doorways, on rooms that are still empty. */
export function worksScene(i) {
  const [w, h] = [18, 10],
    b = new Batch(),
    G = [],
    acts = [],
    labs = [],
    c = "#3d4a63";
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.5, "#1c1729", "m", 48);
  b.box(0, 0, -0.35, w, h, 0.35, "#a87a4c", "pq", 0);
  b.box(-0.25, -0.25, -0.35, w + 0.25, 0.25, HIGH + 0.35, c, "pl", 0.01)
    .box(-0.25, 0, -0.35, 0.25, h, HIGH + 0.35, shade(c, 0.92), "pl", 0.01)
    .box(-0.3, -0.3, HIGH, w + 0.35, 0.42, 0.18, "#fff6e2")
    .box(-0.3, -0.3, HIGH, 0.42, h + 0.35, 0.18, "#fff6e2");
  // What protects the floor, up to the doorways.
  b.box(0.6, 3.1, 0, w - 1.4, 2.6, 0.02, "#d9cfba", "pl", 0.005);
  for (let q = 0; q < 26; q++) b.cyl(1 + ((q * 7.3) % (w - 2.4)), 3.3 + ((q * 3.7) % 2.2), 0.02, 0.05 + (q % 3) * 0.02, 0.05, 0.006, ["#c9563c", "#3c8f86", "#d9a432"][q % 3], "m", 10);
  const W = 2.9,
    high = 3.7;
  ["#c9563c", "#3c8f86", "#d9a432"].forEach((tone, n) => {
    const x = 4.3 + n * 5,
      q = new Batch(),
      outline = [[-W / 2, 0], [W / 2, 0], [W / 2, high], [-W / 2, high]];
    for (const s of [-1, 1]) q.box(s > 0 ? W / 2 - 0.04 : -W / 2 - 0.2, 0, 0, 0.24, 0.22, high + 0.1, "#f3e6c8", "m", 0.03);
    q.box(-W / 2 - 0.32, 0, high + 0.05, W + 0.64, 0.28, 0.26, "#e2c068", "me", 0.03);
    barrier(q, W - 0.3, tone);
    const g = q.group(),
      room = emptyRoom(outline, { tone, n: n + 5, w: 6.4, h: 4.8, d: 6.5 });
    room.position.z = 0.04;
    g.add(room);
    g.userData.t = "chantier:" + n;
    onWall(g, { x, y: 0 });
    G.push(g);
    b.pool(x - 1.6, 0.2, 0.05, 3.2, 2.6, "#ffcf8a");
    acts.push({ x: x - 0.5, y: 1.4, t: "chantier:" + n, n: "Regarder le chantier", rd: 1.7 });
  });
  G.push(doorway(0, 6.8, true, "ROOM", "salle:" + (i - 1), { tone: toneOf(i - 1) }));
  labs.push({ x: 0.1, y: 6.8, z: 3.5, n: nameOf(i - 1), t: "salle:" + (i - 1), c: "zn", col: "#ffe2a0", al: "Aller dans la salle « " + nameOf(i - 1) + " »" });
  acts.push({ x: 0.5, y: 6.3, t: "vers:" + (i - 1), n: `Passer dans « ${nameOf(i - 1)} »`, rd: 1.1, k: -0.4 });
  labs.push({ x: w / 2, y: 0.1, z: HIGH + 0.55, n: nameOf(i), c: "big" });
  G.push(b.group());
  G.push(wayOut("gallery", 8.5, h).group());
  return { w, h, G, bl: new Set(), acts, labs, items: [], LT: [[4.3, 2, 3.2, "#ffcf92"], [9.3, 2, 3.2, "#ffcf92"], [14.3, 2, 3.2, "#ffcf92"]], name: "Le musée", look: { a: 0.36, p: 0.34 }, exit: [8, 9], doors: [{ x: 0, y: 6.3, side: "w", t: "vers:" + (i - 1) }], ok: () => true, pass: () => true };
}

export function museumScene(i) {
  const { w, h } = HALL,
    rooms = world.rooms,
    room = rooms[i] ?? { name: "", works: [], place: "" },
    c = WALLS[i % WALLS.length],
    b = new Batch(),
    G = [],
    bl = new Set(),
    acts = [],
    labs = [],
    LT = [];
  // It is inside the Agora: the dark around it, no garden.
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.5, "#1c1729", "m", 48);
  b.box(0, 0, -0.35, w, h, 0.35, "#b9824f", "pq", 0);
  b.box(-0.25, -0.25, -0.35, w + 0.25, 0.25, HIGH + 0.35, c, "pl", 0.01)
    .box(-0.25, 0, -0.35, 0.25, h, HIGH + 0.35, shade(c, 0.92), "pl", 0.01)
    .box(-0.3, -0.3, HIGH, w + 0.35, 0.42, 0.18, "#fff6e2")
    .box(-0.3, -0.3, HIGH, 0.42, h + 0.35, 0.18, "#fff6e2")
    .box(0, 0, 0, w, 0.07, 0.62, shade(c, 0.72), "wv")
    .box(0, 0, 0, 0.07, h, 0.62, shade(c, 0.72), "wv")
    .box(0, 0, 0.62, w, 0.1, 0.07, "#e2c068", "me")
    .box(0, 0, 0.62, 0.1, h, 0.07, "#e2c068", "me");
  // A long carpet, benches to sit down in front of the pictures.
  b.box(4.2, 3.4, 0, 9.6, 4.6, 0.03, "#8c2f3b", "pl", 0.01).box(4.4, 3.6, 0.01, 9.2, 4.2, 0.03, "#a83d4b", "pl", 0);
  const bench = (x, y) => {
    b.box(x + 0.1, y + 0.2, 0.32, 2.8, 0.62, 0.16, "#3a2a4a", "pl", 0.05);
    for (const q of [0.25, 2.55]) b.box(x + q, y + 0.28, 0.02, 0.16, 0.46, 0.32, "#e2c068", "me", 0.02);
    for (let q = 0; q < 3; q++) bl.add(x + q + "," + y);
  };
  bench(5, 6);
  bench(10, 4);
  // The one nobody dares to laugh at.
  const bird = turkey();
  b.cyl(14.5, 8.5, 0, 0.62, 0.7, 0.2, "#efe6d6", "mb", 24).cyl(14.5, 8.5, 0.2, 0.5, 0.5, 0.85, "#f7f0e2", "mb", 24).cyl(14.5, 8.5, 1.05, 0.64, 0.56, 0.12, "#efe6d6", "mb", 24);
  bird.traverse((m) => {
    if (m.isMesh && m.material.visible) m.material = GOLD;
    m.raycast = () => {};
  });
  bird.position.set(14.5, 1.17, 8.5);
  bird.rotation.y = 0.7;
  bird.scale.setScalar(1.25);
  G.push(bird);
  bl.add("14,8");
  // Two plants against the walls, where nothing hangs.
  for (const [x, y] of [[16, 3], [0, 11]]) {
    b.cyl(x + 0.5, y + 0.5, 0, 0.3, 0.22, 0.45, "#e2c068", "me", 14);
    for (let q = 0; q < 7; q++) b.sph(x + 0.5 + Math.cos(q * 0.9) * 0.2, y + 0.5 + Math.sin(q * 0.9) * 0.2, 0.75 + (q % 3) * 0.24, 0.24, ["#3f8a55", "#54a566"][q % 2], "m", 1, 1, 1.4, 8);
  }
  room.works.forEach((work, n) => {
    const p = HOOKS[n];
    G.push(frame(work, p, n));
    labs.push({ x: p.left ? 0.1 : p.x, y: p.left ? p.y : 0.1, z: 0.5, n: work.title, t: "work:" + work.id, c: "plate", al: `Regarder « ${work.title} »` });
    acts.push({ x: (p.left ? 1.2 : p.x) - 0.5, y: (p.left ? p.y : 1.2) - 0.5, t: "work:" + work.id, n: `Regarder « ${work.title} »`, rd: 1.5 });
    b.pool((p.left ? 0.1 : p.x - 1.2), (p.left ? p.y - 1.2 : 0.1), 0.05, p.left ? 2 : 2.4, p.left ? 2.4 : 2, "#ffd9a0");
  });
  if (room.works.length <= HOLDS) {
    const p = HOOKS[room.works.length];
    G.push(empty(p));
    labs.push({ x: p.left ? 0.1 : p.x, y: p.left ? p.y : 0.1, z: 0.62, n: "Accrocher un souvenir", t: "hang", c: "plate more" });
    acts.push({ x: (p.left ? 1.2 : p.x) - 0.5, y: (p.left ? p.y : 1.2) - 0.5, t: "hang", n: "Accrocher un souvenir", rd: 1.4 });
  }
  const ways = [];
  const door = (n, x, y, left) => {
    ways.push({ x: left ? 0 : x - 0.5, y: left ? y - 0.5 : 0, side: left ? "w" : "n", t: "vers:" + n });
    G.push(rooms[n] ? doorway(x, y, left, "ROOM", "salle:" + n, { tone: toneOf(n) }) : doorway(x, y, left, null, "salle:" + n, { tone: "#3d4a63", n: 6 }));
    labs.push({ x: left ? 0.1 : x, y: left ? y : 0.1, z: 3.5, n: nameOf(n), t: "salle:" + n, c: "zn", col: "#ffe2a0", al: "Aller dans la salle « " + nameOf(n) + " »" });
    acts.push({ x: (left ? 1 : x) - 0.5, y: (left ? y : 1) - 0.5, t: "vers:" + n, n: `Passer dans « ${nameOf(n)} »`, rd: 1.1, k: -0.4 });
  };
  if (rooms.length) door(i + 1, DOORS.next + 0.4, 0, false);
  if (rooms[i - 1]) door(i - 1, 0, DOORS.before, true);
  labs.push({ x: 6.3, y: 0.1, z: HIGH + 0.55, n: room.name, c: "big" });
  G.push(b.group());
  LT.push([5, 2, 3.4, "#ffdfae"], [2, 5, 3.4, "#ffdfae"], [11, 3, 3.4, "#ffdfae"], [12, 8, 3, "#ffe8c4"]);
  G.push(wayOut("gallery", 8.5, h).group());
  return { w, h, G, bl, acts, labs, items: [], LT, name: "Le musée", exit: [8, 11], doors: ways, ok: () => true, pass: () => true };
}
const GOLD = new T.MeshStandardMaterial({ color: "#f0b93a", metalness: 0.55, roughness: 0.32 });
