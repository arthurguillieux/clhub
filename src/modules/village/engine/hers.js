import * as T from "three";
import { SEKHMET } from "../domain/look";
import { hanging } from "../domain/pictures";
import { DG, DM, MAT, still } from "./bricks";
import { album, corridorScene, LONG, spotOf } from "./corridor";
import { dress, stand, turnTo } from "./actors";
import { CAULDRON, furyScene, GRIMOIRE } from "./fury";
import { WALLS } from "./greathall";
import { wayOut } from "./exit";
import { afloat, float } from "./afloat";
import { bannerLabels, banners, inTheRing } from "./circle";
import { fireClock, fireHeat } from "./molten";
import { ablaze, dare, wrathLife } from "./wrath";
import { NEST, POOL, springScene } from "./spring";
import { space } from "./space";
import { wings } from "./portals";
import { world } from "./state";
import { templeScene } from "./temple";

/**
 * The wing of Sekhmet: four rooms, which are the scenes -2 to -5 of the museum. How each is made, where one comes in and
 * goes out, what can be done there, and what lives in it: the fire, the mist, whoever sits down.
 */
export const TEMPLE = -2,
  FURY = -3,
  CORRIDOR = -4,
  SPRING = -5;
export const isHers = () => world.scene.t == "musee" && world.scene.i <= TEMPLE && world.scene.i >= SPRING;

const [cx, cy] = CAULDRON,
  [gx, gy] = GRIMOIRE;
/** Where one is, seated or lying: [x, y, facing, height, leaning back], and where one gets up. */
const RESTS = {
  throne: { at: [10.5, 0.98, 0], out: [10, 5], hers: true },
  bath: { at: [POOL[0] - 0.5, POOL[1] + 1.1, 0.2, -0.32, 0], out: [12, 16] },
  lie: { at: [NEST[0] - 0.5, NEST[1] + 0.35, 0, 0.46, 1.02], out: [19, 16] },
  lie2: { at: [4.9, 13.95, 0, 0.46, 1.02], out: [6, 16] },
};
const act = (x, y, rd, t, n, k) => ({ x: x - 0.5, y: y - 0.5, rd, t, n, k });
/** All around the pool, wherever one comes near it: one goes in, or leaves a light on it. */
export const atTheWater = () => {
  const all = [{ t: "pose:bath", n: "Entrer dans l'eau" }, { t: "lumiere", n: "Déposer une lumière" }, ...(world.lights.length ? [{ t: "lumieres", n: "Voir les lumières" }] : [])];
  return [-20, 10, 40, 70, 90, 110, 140, 170, 200].map((d) => {
    const a = (d * Math.PI) / 180;
    return { ...act(POOL[0] + Math.cos(a) * (POOL[2] + 1), POOL[1] + Math.sin(a) * (POOL[2] + 1), 1.9, "pose:bath", all.map((c) => c.n).join()), all };
  });
};
const ROOMS = {
  [TEMPLE]: {
    make: templeScene,
    from: { [FURY]: [3, 12], [SPRING]: [18, 12] },
    in: [11, 21],
    exit: [10.5, 22.9],
    acts: () => [
      act(11, 4, 2.4, "pose:throne", "M'asseoir sur le trône"),
      act(1.4, 12, 2.4, "hers:" + FURY, "Entrer dans la Fureur"),
      act(20.6, 12, 2.4, "hers:" + SPRING, "Entrer dans la Source"),
      inTheRing(),
      { ...act(11, 23.2, 1.7, "ville"), n: "Retourner à l'Agora" },
    ],
    labs: { "La Fureur": "porte:" + FURY, "La Source": "porte:" + SPRING, "Le Cercle": "cercle" },
  },
  [FURY]: {
    make: () => furyScene(album(hanging(world.corridor.unveiled))),
    from: { [CORRIDOR]: [14, 4] },
    in: [15, 23],
    exit: [14.5, 26.9],
    acts: () => [
      act(gx, gy + 0.6, 2.2, "grimoire", "Ouvrir le grimoire"),
      act(15, 2.6, 2.6, "hers:" + CORRIDOR, "Entrer dans le couloir"),
      { ...act(15, 27, 2, "ville"), n: "Retourner au temple" },
    ],
    labs: { "Le grimoire": "grimoire", "Le couloir": "porte:" + CORRIDOR },
    more: [
      { x: gx, y: gy, z: 2.5, n: "Le grimoire", c: "zn", col: "#ffd27a" },
      { x: 15, y: 0.6, z: 6.4, n: "Le couloir", c: "zn", col: "#d9a4ff" },
    ],
    eye: 21,
  },
  [CORRIDOR]: {
    make: () => corridorScene(hanging(world.corridor.unveiled), world.corridor.women.map((id) => ({ big: `/api/village/aile/${id}`, small: `/api/village/aile/${id}?mini` })), Math.max(0, world.corridor.women.indexOf(world.corridor.shown))),
    in: [5, 46],
    exit: [5, 48],
    acts: () => [
      ...hanging(world.corridor.unveiled).map((p, i) => {
        const s = spotOf(i);
        return act(LONG.w / 2 + s.side * 3, s.y, 2.6, "tableau:" + p.id, p.src ? `Regarder « ${p.name} »` : "Regarder le tableau voilé");
      }),
      act(LONG.w / 2, 2.6, 2.8, "tableau:dernier", "Regarder le dernier cadre"),
      { ...act(5.5, 48.2, 1.7, "ville"), n: "Retourner dans la Fureur" },
    ],
  },
  [SPRING]: {
    make: () => springScene(),
    in: [12, 18],
    exit: [12.5, 20.9],
    acts: () => [
      ...atTheWater(),
      act(20.6, 15.4, 2.4, "pose:lie", "M'allonger"),
      act(5.4, 15.4, 2.4, "pose:lie2", "M'allonger"),
      { ...act(13, 21, 1.6, "ville"), n: "Retourner au temple" },
    ],
  },
};
/** Where one stands, coming from there. */
export const herEntry = (i, from) => ROOMS[i].from?.[from] ?? ROOMS[i].in;
/** The way back: towards the Agora, one room at a time. */
export function herWayOut(i) {
  if (i == CORRIDOR) return [{ t: "musee", i: FURY }, herEntry(FURY, CORRIDOR)];
  if (i != TEMPLE) return [{ t: "musee", i: TEMPLE }, herEntry(TEMPLE, i)];
  // In front of its door, on the side of the Agora.
  const door = wings().find((w) => w.hers),
    { x, y, a } = WALLS[door?.side ?? "e"];
  return [{ t: "agora" }, [Math.floor(x + Math.sin(a) * 2.6), Math.floor(y + Math.cos(a) * 2.6)]];
}
/** How one looks at her rooms: straight ahead, from a little above. */
export const herEye = () => {
  const d = ROOMS[world.scene.i].eye ?? 15;
  return { a: 0, p: 0.42, u: 0, d: d * Math.min(1.35, Math.max(1, (1.3 * world.height) / world.width)) };
};

/** Painted by hand, these rooms are long to make: each is kept until one leaves the wing. */
const made = new Map();
export function herScene(i) {
  if (!made.has(i)) {
    const s = ROOMS[i].make();
    s.G.push(wayOut(i == SPRING ? "spring" : "temple", ROOMS[i].exit[0] + 0.5, s.h).group());
    for (const g of s.G) g.userData.kept = true;
    made.set(i, s);
  }
  const s = made.get(i),
    { exit, acts, labs, more } = ROOMS[i];
  return { ...s, G: i == SPRING ? [...s.G, afloat()] : i == TEMPLE ? [...s.G, banners()] : s.G, exit, acts: acts(), eye: herEye, labs: [...(more ?? []), ...s.labs].flatMap((l) => (labs?.[l.n] ? [{ ...l, t: labs[l.n], al: labs[l.n] == "cercle" ? "Lancer un défi" : labs[l.n] == "grimoire" ? "Ouvrir le grimoire" : "Aller vers " + l.n }] : [])).concat(i == TEMPLE ? bannerLabels() : []) };
}
const shared = new Set([...Object.values(MAT), ...Object.values(DM)]);
export function leaveHers() {
  for (const i of [...made.keys()]) forget(i);
}
/** What hangs in the corridor has changed: it is made again, and the door through which one sees it. True when I am in one of the two. */
export function rehang() {
  const here = isHers() && [CORRIDOR, FURY].includes(world.scene.i);
  forget(CORRIDOR);
  forget(FURY);
  return here;
}
function forget(i) {
  const s = made.get(i);
  if (!s) return;
  made.delete(i);
  s.last?.drop();
  for (const g of s.G)
    g.traverse((o) => {
      if (o.geometry && o.geometry != DG) o.geometry.dispose();
      for (const m of [o.material].flat()) {
        if (!m || shared.has(m)) continue;
        m.map?.dispose();
        m.emissiveMap?.dispose();
        m.dispose();
      }
    });
}

// ───────── To sit, to bathe, to lie down ─────────

let rest = null;
export const inPose = () => rest;
const flare = (k) => (heat = Math.max(heat, k));
export function settle(name) {
  const r = RESTS[name];
  if (!r) return;
  // Her throne is hers alone.
  if (r.hers && world.me.o.es != SEKHMET) return dare();
  rest = name;
  world.me.path = world.me.job = null;
  if (r.hers) flare(1.6);
}
/** On one's feet again; `there`: beside it, otherwise wherever one goes next. */
export function getUpAgain(there = true) {
  if (!rest) return;
  const { me } = world,
    [x, y] = RESTS[rest].out;
  rest = null;
  if (there) Object.assign(me, { x, y });
  me.up = 0;
  if (me.o.pose) me.o = { ...me.o, pose: undefined };
  if (!me.g) return;
  me.g.userData.I.rotation.x = 0;
  dress(me);
}
/** One moment of whoever is seated or lying. */
function atRest(q, t, dt) {
  const [x, y, a, up = 0, lean = 0] = RESTS[rest].at,
    k = still ? 1 : Math.min(1, dt * 0.006);
  if (q.o.es == SEKHMET && q.o.pose != rest.replace("2", "")) {
    // She has poses of her own (sekhmet.js).
    q.o = { ...q.o, pose: rest.replace("2", "") };
    dress(q);
  }
  q.x += (x - q.x) * k;
  q.y += (y - q.y) * k;
  turnTo(q, a, still ? 1e4 : dt);
  const { I, L, A } = q.g.userData;
  if (q.o.es == SEKHMET) q.up = 0;
  else {
    q.up = (q.up || 0) + (up - (q.up || 0)) * k;
    I.rotation.x += (-lean - I.rotation.x) * k;
    for (const l of L) l.rotation.x *= 1 - k;
    A.forEach((o, i) => (o.rotation.z += ((i ? 1 : -1) * (lean ? 0.35 : 0.75) - o.rotation.z) * k));
  }
  I.position.y = still ? 0 : Math.sin(t * 0.0016) * 0.012;
  stand(q);
}

// ───────── What lives there ─────────

let heat = 0;
let seen = null;
let licks = [];
let moving = [];
let paper = null;
/** Every moment, wherever there is some of her fire: her rooms, and her door in the Agora. True when it takes care of me. */
export function herLife(t, dt) {
  const { stage, me } = world;
  if (stage != seen) {
    seen = stage;
    licks = [];
    moving = [];
    for (const g of stage.G ?? [])
      g.traverse((o) => {
        const u = o.userData;
        if (u.lick) licks.push(o);
        else if (u.embers || u.mist || u.ripple) moving.push(o);
      });
  }
  const s = Math.min(0.1, dt / 1000);
  paper?.(s);
  if (!still && (licks.length || moving.length || isHers())) burn(t / 1000, s);
  if (world.scene.t == "musee" && world.scene.i == SPRING) float(still ? 0 : t / 1000, s);
  if (me?.g) ablaze(me, t, dt);
  if (wrathLife(t, dt)) return true;
  if (!rest) return false;
  if (!isHers() || !me?.g) return getUpAgain(false), false;
  atRest(me, t, dt);
  return true;
}
function burn(t, s) {
  // Behind the cauldron, the fire bows so that one is still seen.
  const calm = world.scene.i == FURY && isHers() && world.me?.y < cy ? -0.72 : rest == "throne" ? 0.5 : 0;
  heat += (calm - heat) * Math.min(1, s * 0.9);
  fireClock.value += s;
  fireHeat.value = heat;
  for (const o of moving) {
    const { ripple, mist, embers } = o.userData;
    if (ripple) {
      o.material.map.center.set(0.5, 0.5);
      o.material.map.rotation = t * 0.018;
    }
    if (mist) {
      o.position.x = mist[0] + Math.sin(t * 0.13 + mist[2]) * 0.7;
      o.position.y = mist[1] + Math.sin(t * 0.21 + mist[2] * 2) * 0.2;
      o.material.opacity = 0.15 + Math.sin(t * 0.3 + mist[2]) * 0.07;
    }
    if (embers) {
      const { x, y, high, k } = embers,
        p = o.geometry.attributes.position;
      k.forEach(([a, r, w, q], i) => {
        const h = (w + t * 0.055 * q * (1 + heat)) % 1,
          far = r * (1 + h * 0.7);
        p.setXYZ(i, x + Math.cos(a + h * 3) * far + Math.sin(t * q + i) * 0.2, 0.4 + h * high, y + Math.sin(a + h * 3) * far);
      });
      p.needsUpdate = true;
      o.material.size = 0.12 + heat * 0.05;
    }
  }
  for (const o of licks) {
    const [w, h, n] = o.userData.lick;
    o.scale.set(w * (1 + heat * 0.35) * (1 + Math.sin(t * 7.3 + n) * 0.07), h * (1 + heat) * (1 + Math.sin(t * 9.1 + n * 1.7) * 0.09 + Math.sin(t * 3.7 + n) * 0.06), 1);
    o.material.rotation = Math.sin(t * 4.3 + n) * 0.05;
  }
}

/** What was written goes into the fire: crumpled, thrown, gone. It never leaves this page. Resolved once it is ashes. */
export function burnPaper(text) {
  if (paper || world.scene.i != FURY) return Promise.resolve();
  const c = document.createElement("canvas"),
    g = c.getContext("2d");
  c.width = c.height = 512;
  g.fillStyle = "#f3e4c0";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#4a1a16";
  g.font = "italic 40px Georgia, serif";
  let line = "",
    y = 80;
  for (const w of text.split(/\s+/)) {
    if (g.measureText(line + w).width > 420) {
      g.fillText(line, 44, y);
      y += 52;
      line = "";
    }
    line += w + " ";
  }
  g.fillText(line, 44, y);
  const map = new T.CanvasTexture(c);
  map.encoding = T.sRGBEncoding;
  const m = new T.Mesh(new T.PlaneGeometry(1.1, 1.1, 6, 6), new T.MeshBasicMaterial({ map, side: T.DoubleSide, toneMapped: false, transparent: true })),
    q = m.geometry.attributes.position,
    flat = q.array.slice(),
    [from, to] = [[gx + 0.4, 2.3, gy + 0.9], [cx, 2.5, cy + 0.3]],
    ease = (k) => k * k * (3 - 2 * k),
    part = (k, a, b) => Math.min(1, Math.max(0, (k - a) / b));
  space.add(m);
  let k = 0;
  return new Promise((done) => {
    paper = (dt) => {
      k += still ? 2 : dt / 2.3;
      const p = ease(part(k, 0.32, 0.55)),
        f = part(k, 0.1, 0.3);
      for (let i = 0; i < q.count; i++) q.setXYZ(i, flat[i * 3] * (1 - f * 0.62) + Math.sin(i * 2.3) * 0.06 * f, flat[i * 3 + 1] * (1 - f * 0.62) + Math.sin(i * 3.7) * 0.06 * f, Math.sin(i * 1.7) * 0.15 * f);
      q.needsUpdate = true;
      m.position.set(from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p + Math.sin(p * Math.PI) * 2.4, from[2] + (to[2] - from[2]) * p);
      m.rotation.set(p * 7, p * 5 + 0.35, p * 3);
      if (k > 0.85) {
        flare(2.4);
        const w = Math.max(0, 1 - (k - 0.85) * 6);
        m.material.color.setRGB(1, w * 0.6, w * 0.2);
        m.material.opacity = w;
      }
      if (k < 1.05 && isHers()) return;
      space.remove(m);
      m.geometry.dispose();
      map.dispose();
      m.material.dispose();
      paper = null;
      done();
    };
  });
}
