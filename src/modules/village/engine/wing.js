import * as T from "three";
import { Batch, DG, shade, still } from "./bricks";
import { wayOut } from "./exit";
import { armour, armourAct } from "./armour";
import { candles, DARK, doorway, GOLD, HIGH, manor, plaque, SILL } from "./manor";
import { finished, isFinished } from "./finished";
import { closeSitting, paint } from "./oil";
import { putAway, takeOut } from "./gallery";
import { world } from "./state";

/** The founders' wing: the corridor of an old manor, by which one enters the museum. Their portraits are painted from their villagers as they are today, as their totem (oil.js). */

export const WING = { w: 18, h: 8 };
/** Where one stands coming from the Agora; and from the rooms, at the other end. */
export const WING_ENTRY = [1, 4];
export const FROM_ROOMS = [16, 4];
/** Its two doors, at its two ends: the Agora's in the wall, that of the halls where the wall is cut away. */
export const WING_DOOR = [0, SILL];
const PORTRAIT = [2.25, 3];
/** The middle of each portrait: they share the wall, however many they are. */
const placeOf = (j, n) => (WING.w / (n + 1)) * (j + 1);

/** The paintings, once dry. */
const dry = new Map();
const keyOf = (look, j, shut) => JSON.stringify([look, j, shut]);
/** Their portrait, painted if it isn't yet. `shut`: with the eyes closed. */
export function painting(look, j, shut = false) {
  const k = keyOf(look, j, shut);
  if (!dry.has(k)) {
    if (dry.size > 24) dry.delete(dry.keys().next().value);
    const c = isFinished(look) ? finished(look, j, shut) : look ? paint(shut ? { ...look, asleep: 1 } : look, j) : veiled(j);
    dry.set(k, c);
    if (c.wet) c.wet.push(() => strip.map && glimpse());
    else if (look) void putAway(k, c);
  }
  return dry.get(k);
}

/** A portrait that waits for its founder: a dark ground, a shape one guesses, a question mark. */
function veiled(j) {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 640;
  const g = c.getContext("2d"),
    q = g.createRadialGradient(240, 270, 30, 240, 300, 430);
  const deep = ["#23406f", "#1f4d3a", "#6b4a14", "#5f1f2c"][j % 4];
  q.addColorStop(0, deep);
  q.addColorStop(1, "#0d0a0f");
  g.fillStyle = q;
  g.fillRect(0, 0, 480, 640);
  for (let i = 0; i < 1500; i++) {
    g.strokeStyle = `rgba(${i % 2 ? "255,235,200" : "0,0,0"},${Math.random() * 0.05})`;
    g.lineWidth = 1 + Math.random() * 5;
    const [x, y, a] = [Math.random() * 480, Math.random() * 640, Math.random() * 7];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
    g.stroke();
  }
  g.fillStyle = "rgba(8,6,10,.78)";
  g.beginPath();
  g.ellipse(240, 268, 108, 122, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(240, 640, 218, 250, 0, 0, 7);
  g.fill();
  g.fillStyle = "#e6b84a";
  g.font = "800 190px " + (getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage") || "Georgia") + ", Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("?", 240, 282);
  return c;
}
/** All of them side by side, small: what one sees of the wing through its door. Those that aren't painted yet wait under their veil. */
const strip = { key: "", n: 1, map: null, left: [] };
export function glimpse() {
  const key = JSON.stringify(world.founders.map((f) => [f.look, f.seat]));
  if (strip.key != key) {
    const those = world.founders.length ? world.founders : [{ seat: 0 }, { seat: 1 }, { seat: 2 }, { seat: 3 }],
      c = strip.map?.image ?? document.createElement("canvas");
    Object.assign(strip, { key, n: those.length, left: those.map((f, i) => ({ f, i })).filter(({ f }) => f.look) });
    c.width = 192 * those.length;
    c.height = 256;
    those.forEach((f, i) => put(c, veiled(f.seat), i));
    strip.map ??= new T.CanvasTexture(c);
    strip.map.needsUpdate = true;
    strip.map.generateMipmaps = false;
    strip.map.minFilter = T.LinearFilter;
  }
  // Those painted since, in the wing itself.
  strip.left = strip.left.filter(({ f, i }) => {
    const done = dry.get(keyOf(f.look, f.seat, false));
    if (done && !done.wet) {
      put(strip.map.image, done, i);
      strip.map.needsUpdate = true;
    }
    return !done || !!done.wet;
  });
  return strip;
}
const put = (c, from, i) => c.getContext("2d").drawImage(from, i * 192, 0, 192, 256);
/** Those painted on an earlier visit are taken out of their drawer: nothing of them has to be painted again. */
const looked = new Set();
export async function recall() {
  let found = false;
  for (const { look, seat } of world.founders)
    for (const shut of look ? [false, true] : []) {
      const k = keyOf(look, seat, shut);
      if (dry.has(k) || looked.has(k)) continue;
      looked.add(k);
      if (isFinished(look)) {
        painting(look, seat, shut);
        continue;
      }
      const c = await takeOut(k);
      if (c && !dry.has(k)) found = !!dry.set(k, c);
    }
  if (found && strip.map) glimpse();
}
/** What a portrait is painted on: around the eyes, and a little in the whole face, the paint leans the way one walks. */
function watching() {
  const m = new T.MeshBasicMaterial({ color: "#2b1c12", toneMapped: false });
  m.userData.look = { eyes: { value: [new T.Vector2(-9, -9), new T.Vector2(-9, -9)] }, gaze: { value: new T.Vector2() } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.look);
    s.fragmentShader = "uniform vec2 eyes[2];uniform vec2 gaze;\n" + s.fragmentShader.replace(
      "#include <map_fragment>",
      `#ifdef USE_MAP
        vec2 at=vUv;
        float wide=max(.03,abs(eyes[1].x-eyes[0].x));
        vec2 mid=(eyes[0]+eyes[1])*.5+vec2(0.,-wide*.18);
        vec2 f=(vUv-mid)*vec2(1.,1.333);
        float face=smoothstep(wide*2.1,wide*.3,length(f))*.45;
        for(int i=0;i<2;i++){vec2 e=(vUv-eyes[i])*vec2(1.,1.333);face+=smoothstep(wide*.60,wide*.16,length(e))*.75;}
        at-=gaze*face*wide*vec2(1.,.75);
        diffuseColor*=mapTexelToLinear(texture2D(map,at));
      #endif`,
    );
  };
  return m;
}
/** Every moment: their eyes on whoever walks in front of them, without haste. */
export function gazes(dt) {
  if (world.scene.t != "musee" || world.scene.i != -1 || !world.me) return;
  hung.forEach((h, i) => {
    if (!h.map) return;
    const { gaze } = h.m.userData.look,
      dx = world.me.x + 0.5 - placeOf(i, hung.length),
      far = Math.hypot(dx, world.me.y + 1.5),
      k = Math.min(1, dt * 0.005);
    gaze.value.x += (Math.max(-1, Math.min(1, (dx / far) * 1.25)) * 0.25 - gaze.value.x) * k;
    gaze.value.y += (-0.16 * (1 - Math.min(1, far / 9)) - gaze.value.y) * k;
  });
}
let hung = [];
let next = 0;
let blink = null;
let rested = false;
/** Every moment, in the wing: the next portrait gets painted; and once they all are… */
/** `hidden`: behind the door, where they are painted without a pause. True as long as some are left. */
export function wingLife(t, hidden = false) {
  if (world.scene.t != "musee" || world.scene.i != -1 || (t < next && !hidden)) return;
  const todo = hung.find((h) => !h.map) ?? (still ? null : hung.find((h) => h.look && !h.shut));
  if (todo) {
    rested = false;
    const from = painting(todo.look, todo.j, !!todo.map),
      map = new T.CanvasTexture(from);
    from.wet?.push(() => (map.needsUpdate = true));
    map.encoding = T.sRGBEncoding;
    map.anisotropy = 4;
    if (todo.map) todo.shut = map;
    else {
      todo.map = map;
      map.image.eyes?.forEach(([x, y], n) => todo.m.userData.look.eyes.value[n].set(x, y));
      Object.assign(todo.m, { map, needsUpdate: true }).color.set("#ffffff");
    }
    next = t + 260;
    return true;
  }
  if (!rested) {
    // The easel is put away: a second renderer isn't kept for nothing.
    closeSitting();
    rested = true;
  }
  if (still) return void (next = t + 60_000);
  if (blink) {
    blink.m.map = blink.map;
    blink = null;
    next = t + 5000 + Math.random() * 9000;
    return;
  }
  const awake = hung.filter((h) => h.shut);
  if (!awake.length) return void (next = t + 60_000);
  blink = awake[(Math.random() * awake.length) | 0];
  blink.m.map = blink.shut;
  next = t + 170;
}

/** A copy of the portrait of that founder, for the panel. */
export function portraitOf(id) {
  const j = world.founders.findIndex((f) => f.id == id);
  if (j < 0) return null;
  const from = painting(world.founders[j].look, world.founders[j].seat),
    to = document.createElement("canvas");
  to.width = from.width;
  to.height = from.height;
  const copy = () => to.getContext("2d").drawImage(from, 0, 0);
  copy();
  from.wet?.push(copy);
  rested = false;
  return to;
}

/** Under each portrait: this wide, this high, its middle that far from the floor. */
const PLATE = [2.5, 0.86, 0.5];
/** The frame of a grand portrait: three mouldings, its shells at the corners, its crest. */
function grandFrame(f, j) {
  const b = new Batch(),
    [w, t] = PORTRAIT,
    z0 = 1.35;
  for (const [e, d, c, k] of [
    [0.3, 0.1, shade(GOLD, 0.78), "me"],
    [0.21, 0.17, GOLD, "me"],
    [0.07, 0.12, "#5a3517", "m"],
  ])
    b.box(-w / 2 - e, 0.01, z0 - e, w + 2 * e, d, e, c, k, 0.03)
      .box(-w / 2 - e, 0.01, z0 + t, w + 2 * e, d, e, c, k, 0.03)
      .box(-w / 2 - e, 0.01, z0, e, d, t, c, k, 0.03)
      .box(w / 2, 0.01, z0, e, d, t, c, k, 0.03);
  for (const x of [-1, 1])
    for (const z of [z0 - 0.15, z0 + t + 0.15]) {
      b.sph(x * (w / 2 + 0.15), 0.15, z, 0.19, GOLD, "me", 1, 0.55, 1, 12);
      for (let i = 0; i < 5; i++) b.sph(x * (w / 2 + 0.15) - x * Math.cos(i * 0.39) * 0.3, 0.14, z + (z > 2 ? -1 : 1) * Math.sin(i * 0.39) * 0.3, 0.075, shade(GOLD, 1.1), "me", 1, 0.6, 1, 8);
    }
  for (let i = -3; i <= 3; i++) b.sph(i * 0.13, 0.17, z0 + t + 0.36 - Math.abs(i) * 0.055, 0.12 - Math.abs(i) * 0.012, shade(GOLD, 1.08), "me", 0.8, 0.55, 1.3, 10);
  b.sph(0, 0.23, z0 + t + 0.3, 0.085, ["#c22b3f", "#2f7fe0", "#2f9e6b", "#8f57c9"][j % 4], "gl", 1, 0.6, 1);
  // Its lamp, and the plate.
  b.box(-0.5, 0.12, z0 + t + 0.68, 1, 0.34, 0.09, GOLD, "me", 0.03).box(-0.44, 0.2, z0 + t + 0.655, 0.88, 0.22, 0.03, "#fff0c4", "on", 0).box(-0.03, 0.02, z0 + t + 0.55, 0.06, 0.12, 0.16, GOLD, "me", 0.01);
  b.box(-PLATE[0] / 2 - 0.05, 0.02, PLATE[2] - PLATE[1] / 2 - 0.05, PLATE[0] + 0.1, 0.09, PLATE[1] + 0.1, shade(GOLD, 0.7), "me", 0.03);
  const g = b.group(),
    m = new T.Mesh(DG, watching());
  m.scale.set(w, t, 1);
  m.position.set(0, z0 + t / 2, 0.135);
  const plate = plaque(f, PLATE);
  plate.position.set(0, PLATE[2], 0.125);
  g.add(m, plate);
  g.userData.t = "founder:" + f.id;
  hung.push({ look: f.look, j, m: m.material, id: f.id });
  return g;
}
/** The arms of the club: a die, a cup, a turkey's fan and a heart, quartered. */
const arms = (b, y) => {
  const c = ["#8c1f33", "#1f3f63"];
  b.at(0, y, 0, -Math.PI / 2, 1, () => {
    const at = (x, z, w, h, k) => b.box(x, 0.03, z, w, 0.06, h, k, "gl", 0.02);
    b.sph(0, 0.02, 3.35, 0.86, GOLD, "me", 0.92, 0.07, 1.12, 24);
    at(-0.6, 3.4, 0.6, 0.62, c[0]);
    at(0, 3.4, 0.6, 0.62, c[1]);
    at(-0.52, 2.86, 0.52, 0.54, c[1]);
    at(0, 2.86, 0.52, 0.54, c[0]);
    b.box(-0.46, 0.09, 3.54, 0.3, 0.05, 0.3, "#fbf6ea", "m", 0.05);
    for (const [x, z] of [[-0.39, 3.61], [-0.31, 3.69], [-0.23, 3.77]]) b.sph(x, 0.145, z, 0.03, "#1d1a22", "m", 1, 0.4, 1, 8);
    b.cyl(0.3, 0.12, 3.68, 0.13, 0.07, 0.17, GOLD, "me", 14).cyl(0.3, 0.12, 3.53, 0.03, 0.03, 0.15, GOLD, "me", 8).cyl(0.3, 0.12, 3.5, 0.1, 0.11, 0.04, GOLD, "me", 12);
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4;
      b.sph(-0.26 + Math.sin(a) * 0.15, 0.1, 3.06 + Math.cos(a) * 0.15, 0.055, i % 2 ? "#e0802e" : GOLD, "m", 1, 0.5, 1, 8);
    }
    b.sph(-0.26, 0.13, 3.06, 0.08, "#8a5230", "m", 1, 0.7, 1);
    for (const s of [-1, 1]) b.sph(0.26 + s * 0.06, 0.1, 3.15, 0.085, "#ff8fa8", "gl", 1, 0.5, 1);
    b.cyl(0.26, 0.1, 2.97, 0.13, 0.01, 0.16, "#ff8fa8", "gl", 14);
  });
};

export function wingScene() {
  const { w, h } = WING,
    those = world.founders,
    b = new Batch(),
    G = [],
    bl = new Set(),
    acts = [],
    labs = [],
    LT = [];
  for (const o of hung) for (const m of [o.map, o.shut]) m?.dispose();
  hung = [];
  blink = null;
  next = 0;
  manor(b, w, h, { west: [[WING_DOOR[1] - 1.6, WING_DOOR[1] + 1.6]] });

  those.forEach((f, j) => {
    const x = placeOf(j, those.length),
      g = grandFrame(f, f.seat);
    g.position.set(x, 0, 0.02);
    G.push(g);
    labs.push({ x, y: 0.1, z: 0.62, n: f.n, by: f.motto && `« ${f.motto} »`, t: "founder:" + f.id, c: "plate cut", al: `Regarder le portrait : ${f.n}` });
    acts.push({ x: x - 0.5, y: 0.8, t: "founder:" + f.id, n: `Regarder le portrait : ${f.n}`, rd: 1.6 });
    b.pool(x - 1.4, 0.2, 0.05, 2.8, 2.6, "#ffcf8a");
    LT.push([x, 2.2, 4.2, "#ffcf92"]);
  });
  for (let j = 0; j <= those.length; j++) {
    const x = j == 0 ? placeOf(0, those.length) / 2 - 0.35 : j == those.length ? w - placeOf(0, those.length) / 2 + 0.35 : (placeOf(j - 1, those.length) + placeOf(j, those.length)) / 2;
    candles(b, x);
    if (j == 0 || j == those.length) {
      G.push(armour(x, 0.75, j && 1));
      acts.push(armourAct(x, 0.75, j && 1));
    }
  }
  // At the top, the Agora one comes from; at the other end, the corridor of the halls.
  G.push(doorway(0, WING_DOOR[1], true, "HALL", "dehors"));
  G.push(wayOut("gallery", w, WING_DOOR[1], new Batch(), "e").group());
  G[G.length - 1].userData.t = "salle:-6";
  arms(b, 1.7);
  labs.push({ x: w + 1.3, y: WING_DOOR[1], z: 0, n: "Vers les salles", t: "salle:-6", c: "zn out", col: "#ffe2a0" });
  acts.push({ x: w - 1, y: WING_DOOR[1] - 0.5, t: "vers:-6", n: "Entrer dans le couloir des salles", rd: 1.3, k: -0.4 });
  labs.push({ x: w / 2, y: 0.1, z: HIGH + 0.5, n: "L'aile des fondateurs", c: "big" });
  G.push(b.group());
  return { w, h, G, bl, acts, labs, items: [], LT: LT.slice(0, 4), name: "Le musée", look: { a: 0.16, p: 0.27, u: 0.5 }, along: [17, 17], dark: DARK, exit: [0, WING_DOOR[1] - 0.5], side: "w", doors: [{ x: w - 1, y: WING_DOOR[1] - 0.5, side: "e", t: "vers:-6" }], ok: () => true, pass: () => true };
}
