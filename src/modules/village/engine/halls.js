import * as T from "three";
import { HALLS, roomOfHall } from "../domain/museum";
import { facing, statue } from "./blocks";
import { Batch, bend, shade } from "./bricks";
import { turkey } from "./creatures";
import { emptyRoomAt } from "./shells";
import { world } from "./state";
import { barrier, emptyRoom } from "./worksite";
import { armour, armourAct } from "./armour";
import { candles, DARK, doorway, GOLD, manor, plaque, SILL, WOOD } from "./manor";
import { glimpse } from "./wing";

/** The second corridor of the museum, behind the founders' wing: its halls open side by side on the wall one sees, each with its name on a golden plate, and one sees into all of them. */

export const HALLWAY = -6;
const [W, H] = [33.6, 8];
/** Each doorway: this far from the one before, this wide, this high. */
const [FIRST, STEP, WIDE, TALL] = [4.5, 4.9, 3, 3.6];
const spot = (n) => FIRST + n * STEP;
/** Those that wait for an idea: the colour of their walls. */
export const TO_COME = ["#c9563c", "#3c8f86"];
/** Where one stands coming from the founders' wing; or from a hall, in front of its door. */
export const HALLWAY_ENTRY = [1, 4];
export const hallwayFrom = (room, empty = null) => {
  const n = empty != null ? HALLS.length + empty : HALLS.findIndex((h) => h.id == world.rooms[room]?.hall);
  return n < 0 ? HALLWAY_ENTRY : [Math.round(spot(n) - 0.5), 2];
};

/** What hangs in a hall, small: the last three, or bare canvases. One strip each, painted again when something is hung. */
const strips = new Map();
const CELL = [256, 194];
function stripOf(hall) {
  const works = world.rooms.filter((r) => r.place == hall).flatMap((r) => r.works).slice(-3),
    key = works.map((w) => w.id).join();
  let s = strips.get(hall);
  if (s?.key == key) return s;
  const c = s?.map.image ?? document.createElement("canvas"),
    [w, h] = CELL;
  c.width = w * 3;
  c.height = h;
  const g = c.getContext("2d");
  for (let i = 0; i < 3; i++) {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, "#d9cdb2");
    q.addColorStop(1, "#b9a985");
    g.fillStyle = q;
    g.fillRect(i * w, 0, w, h);
  }
  const map = s?.map ?? new T.CanvasTexture(c);
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  s = { key, map, n: 3 };
  strips.set(hall, s);
  // A single one takes the middle.
  works.forEach(({ id }, i) => {
    const img = new Image();
    img.onload = () => {
      if (strips.get(hall) != s) return;
      const k = Math.max(w / img.width, h / img.height),
        x = (works.length == 1 ? 1 : i) * w;
      g.save();
      g.beginPath();
      g.rect(x, 0, w, h);
      g.clip();
      g.drawImage(img, x + (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
      g.restore();
      map.needsUpdate = true;
    };
    img.src = `/api/village/musee/${id}?mini=1`;
  });
  return s;
}

/** A doorway of the corridor: dark wood edged with gold, its pediment, its plate, and behind it the hall as it is. */
function gateway(n, name, t, fill, more) {
  const b = new Batch(),
    o = 0.17,
    dark = shade(WOOD, 0.8);
  for (const s of [-1, 1]) {
    const x = s * (WIDE / 2 + 0.17);
    b.box(x - 0.23, 0, 0, 0.46, o + 0.18, 0.34, dark, "wv", 0.03)
      .box(x - 0.17, 0, 0.34, 0.34, o + 0.1, TALL - 0.34, WOOD, "wv", 0.03)
      .box(x - 0.035, o + 0.1, 0.5, 0.07, 0.03, TALL - 0.8, GOLD, "me", 0.01)
      .box(x - 0.22, 0, TALL - 0.16, 0.44, o + 0.16, 0.14, GOLD, "me", 0.03);
  }
  b.box(-WIDE / 2 - 0.44, 0, TALL - 0.02, WIDE + 0.88, o + 0.16, 0.2, WOOD, "wv", 0.03)
    .box(-WIDE / 2 - 0.52, 0, TALL + 0.16, WIDE + 1.04, o + 0.24, 0.1, GOLD, "me", 0.03)
    .box(-WIDE / 2, 0, 0, WIDE, o + 0.12, 0.035, dark, "wv", 0.01);
  // The plate, held by two scrolls under a shell.
  b.box(-1.16, 0.02, TALL + 0.4, 2.32, 0.1, 0.62, shade(GOLD, 0.72), "me", 0.04).box(-1.08, 0.08, TALL + 0.47, 2.16, 0.07, 0.48, "#e6c56c", "me", 0.03);
  for (const s of [-1, 1]) b.tor(s * 1.26, 0.1, TALL + 0.5, 0.13, 0.045, GOLD, 0, "me").sph(s * 1.26, 0.1, TALL + 0.5, 0.06, GOLD, "me");
  for (let i = -2; i <= 2; i++) b.sph(i * 0.12, 0.1, TALL + 1.08 - Math.abs(i) * 0.04, 0.11 - Math.abs(i) * 0.015, shade(GOLD, 1.08), "me", 0.8, 0.5, 1.2, 8);
  more?.(b);
  const g = b.group(),
    [w, h] = [WIDE / 2, TALL - 0.02],
    room = emptyRoom([[-w, 0.03], [w, 0.03], [w, h], [-w, h]], fill);
  const plate = plaque({ n: name }, [2.16, 0.48]);
  plate.position.set(0, TALL + 0.71, 0.16);
  room.position.z = o;
  g.add(room, plate);
  g.position.set(spot(n), 0, 0);
  g.userData.t = t;
  return g;
}

/** What a hall looks like through its doorway. */
const seenIn = (hall) => ({ look: "GALLERY", salon: true, tone: hall.tone, w: 6.2, h: 4.3, d: 3.3, pics: stripOf(hall.id), ...(hall.id == "minecraft" && { guest: facing() }) });

export function hallwayScene() {
  const b = new Batch(),
    G = [],
    acts = [],
    labs = [],
    doors = [],
    bl = new Set();
  const gaps = Array.from({ length: HALLS.length + TO_COME.length }, (_, n) => [spot(n) - WIDE / 2 - 0.35, spot(n) + WIDE / 2 + 0.35]);
  manor(b, W, H, { north: gaps, west: [[SILL - 1.4, SILL + 1.4]] });
  const plate = (n, name, t, al) => labs.push({ x: spot(n), y: 0.2, z: TALL + 0.7, n: name, t, c: "plate cut", al });
  HALLS.forEach((hall, n) => {
    const to = roomOfHall(world.rooms, hall.id);
    G.push(gateway(n, hall.name, "salle:" + to, seenIn(hall)));
    plate(n, hall.name, "salle:" + to, `Entrer dans la salle « ${hall.name} »`);
    acts.push({ x: spot(n) - 0.5, y: 0.6, t: "vers:" + to, n: `Entrer dans « ${hall.name} »`, rd: 1.7, k: -0.4 });
    doors.push({ x: spot(n) - 0.5, y: 0, side: "n", t: "vers:" + to, wide: WIDE / 2 });
    b.pool(spot(n) - 1.7, 0.2, 0.05, 3.4, 2.8, "#ffcf8a");
  });
  TO_COME.forEach((tone, k) => {
    const n = HALLS.length + k;
    // The sign lets the admins through.
    const t = (world.builder ? "salle:" + emptyRoomAt(k) : "chantier:" + k),
      go = "vers:" + emptyRoomAt(k),
      read = { t: "chantier:" + k, n: "Lire le panneau" };
    G.push(gateway(n, "En construction", t, { tone, n: k + 5, w: 6.4, h: 4.8, d: 6.5 }, (q) => barrier(q, WIDE - 0.3, tone)));
    plate(n, "En construction", t, world.builder ? "Passer derrière le panneau" : "Lire le panneau");
    if (world.builder) {
      acts.push({ x: spot(n) - 0.5, y: 0.6, t: go, n: "Passer derrière le panneau", all: [{ t: go, n: "Passer derrière le panneau" }, read], rd: 1.7, k: -0.4 });
      doors.push({ x: spot(n) - 0.5, y: 0, side: "n", t: go, wide: WIDE / 2 });
    } else {
      acts.push({ x: spot(n) - 0.5, y: 1.4, ...read, rd: 1.7 });
      for (let x = -2; x < 2; x++) bl.add(Math.floor(spot(n) + x) + ",0");
    }
    b.pool(spot(n) - 1.6, 0.2, 0.05, 3.2, 2.6, "#ffcf8a");
  });
  for (let n = 0; n <= gaps.length; n++) candles(b, spot(n) - STEP / 2);
  // Back to the founders, whose portraits one sees from here.
  G.push(world.founders.length ? doorway(0, SILL, true, "GALLERY", "dehors", { tone: "#1b4a36", w: 3.1, h: 5, d: 18, along: -1, pics: glimpse() }) : doorway(0, SILL, true, "HALL", "dehors"));
  // At the very end, the one nobody dares to laugh at, between two knights.
  const bird = turkey(),
    [x, y] = [W - 1.6, SILL];
  b.cyl(x, y, 0, 0.72, 0.8, 0.2, "#2b1a10", "wv", 24).cyl(x, y, 0.2, 0.56, 0.56, 0.85, WOOD, "wv", 24).tor(x, y, 0.24, 0.6, 0.04, GOLD, Math.PI / 2, "me").cyl(x, y, 1.05, 0.7, 0.6, 0.12, GOLD, "me", 24);
  bird.traverse((m) => {
    if (m.isMesh && m.material.visible) m.material = GILT;
    m.raycast = () => {};
  });
  bird.position.set(x, 1.17, y);
  bird.rotation.y = -Math.PI / 2 + 0.3;
  bird.scale.setScalar(1.3);
  G.push(bird);
  G.push(armour(W - 0.9, 1, 0));
  acts.push(armourAct(W - 0.9, 1, 0));
  for (const [u, v] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) bl.add(Math.floor(x + u + 0.5) + "," + Math.floor(y + v + 0.5));
  b.pool(x - 1.8, y - 1.8, 0.05, 3.6, 3.6, "#ffcf8a");
  labs.push({ x: 1.8, y: 0.1, z: 6.1, n: "Le musée", c: "big" });
  G.push(b.group());
  return {
    w: W, h: H, G, bl, acts, labs, doors, items: [],
    LT: [0.5, 2, 3.5, 5].map((n) => [spot(n), 2.4, 3.8, "#ffcf92"]),
    name: "Le musée", look: { a: 0.2, p: 0.3 }, along: [25, 23], dark: DARK, exit: [0, SILL - 0.5], side: "w", ok: () => true, pass: () => true,
  };
}
const GILT = bend(new T.MeshStandardMaterial({ color: "#f0b93a", metalness: 0.55, roughness: 0.32 }));

/** At the entrance of a hall, on its brass foot: what one is invited to hang there. */
export function signboard(b, x, y) {
  b.cyl(x, y, 0, 0.3, 0.34, 0.07, shade(GOLD, 0.8), "me", 20).cyl(x, y, 0.07, 0.035, 0.035, 1.05, GOLD, "me", 10).sph(x, y, 1.12, 0.07, GOLD, "me");
  b.at(x, y, 0, 0, 1, () => {
    const lean = (u, v, z) => [u, v - 0.62 * (z - 1.1), z];
    b.poly([lean(-0.62, 0.1, 1.08), lean(0.62, 0.1, 1.08), lean(0.62, 0.1, 1.92), lean(-0.62, 0.1, 1.92)], GOLD, "me").poly([lean(-0.55, 0.125, 1.14), lean(0.55, 0.125, 1.14), lean(0.55, 0.125, 1.86), lean(-0.55, 0.125, 1.86)], "#fbf1d8");
    for (let i = 0; i < 4; i++) {
      const z = 1.72 - i * 0.14,
        w = i ? 0.4 - (i == 3 ? 0.14 : 0) : 0.26;
      b.poly([lean(-w, 0.14, z), lean(w, 0.14, z), lean(w, 0.14, z + (i ? 0.03 : 0.06)), lean(-w, 0.14, z + (i ? 0.03 : 0.06))], i ? "#8a745a" : "#7c1a2c");
    }
  });
}
/** In the middle of the Minecraft room: him, as he was, on a block of grass. */
export function founderInBlocks(b, x, y) {
  b.box(x - 0.6, y - 0.6, 0, 1.2, 1.2, 0.5, "#6d4a2f", "m", 0.01).box(x - 0.605, y - 0.605, 0.44, 1.21, 1.21, 0.18, "#5c9a3c", "m", 0.01);
  // A few squares of another shade, as such a block has.
  for (let i = 0; i < 14; i++) b.box(x - 0.6 + ((i * 5) % 8) * 0.15, y + 0.6, 0.02 + ((i * 3) % 3) * 0.14, 0.15, 0.012, 0.14, i % 2 ? "#5b3c25" : "#83603f", "m", 0);
  for (let i = 0; i < 8; i += 2) b.box(x - 0.6 + i * 0.15, y + 0.6, 0.36, 0.15, 0.012, 0.1, "#5c9a3c", "m", 0);
  const g = statue(0.072);
  g.position.set(x, 0.62, y);
  g.rotation.y = 0.55;
  g.traverse((m) => (m.castShadow = m.isMesh));
  return g;
}
