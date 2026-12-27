import * as T from "three";
import { Batch, clamp, now, shade, still } from "./bricks";
import { burst } from "./dust";
import { CENTRE, DOORWAYS, doorAt, floor } from "./easttower";
import { TALLS, foe, weapon } from "./foes";
import { chestModel } from "./gifts";
import { playTower } from "./sound";
import { fit, isPhone, lens, project, space } from "./space";
import { world } from "./state";
import { WEAPONS } from "../domain/tower";

/**
 * A floor of the tower, played: who stands where, and how each moment of a turn is acted. The rules, and what happens, come
 * from domain/tower.ts through the page (ui/Tower.tsx); here nothing is decided.
 */

/** The climb as it is shown, and those one faces: id → { k, g, x, y, born, struck, fell }. */
let run = null;
const crew = new Map();
/** The moment being acted, and what flies meanwhile. */
let beat = null;
let props = [];
/** What I hold: { k, g }. */
let hand = null;
/** The chest, the lamps over the doors, the shields. */
let scenery = [];
let chest = null;
let mine = null;
let aimed = null;
let ring = null;
/** The page's cards, by foe; when the ground trembles; when I was struck, and when I fell. */
let cards = new Map();
let quake = 0;
let struck = 0;
let down = 0;
let quick = false;
/** Where I walk to: { x, y, t0, last, from }. */
let steps = null;

const HUES = { fight: "#6b5cff", elite: "#ff5a6e", boss: "#ffc23d", rest: "#ff9a4c" };
const LAMPS = { fight: "#ff8a5a", elite: "#ff4d6a", boss: "#ffd23f", rest: "#7ad0ff" };
const [CX, CY] = CENTRE;
const ease = (u) => u * u * (3 - 2 * u);
const part = (s, a, b) => clamp((s - a) / (b - a), 0, 1);
const mix = (a, b, u) => a + (b - a) * u;

const angle = () => (isPhone() ? 0.2 : 0.35);
/** Where I fight from; and the foes, side by side as they are seen, the middle one a little further. */
const post = () => (isPhone() ? [CX - 1, CY + 3.1] : [CX - 2.5, CY + 2.5]);
function places(n) {
  const a = angle(),
    [mx, my] = isPhone() ? [CX + 0.1, CY - 1.2] : [CX + 1, CY - 1.1],
    gap = isPhone() ? (n > 3 ? 1.75 : 2.15) : n > 3 ? 2.35 : 2.75;
  return Array.from({ length: n }, (_, i) => {
    const u = (i - (n - 1) / 2) * gap,
      v = n > 2 && i % (n - 1) ? -0.75 : 0;
    return [mx + Math.cos(a) * u + Math.sin(a) * v, my - Math.sin(a) * u + Math.cos(a) * v];
  });
}

// ───────── The room ─────────

export const inTower = () => world.scene.t == "tour";
export const towerEntry = () => {
  const [x, y] = post();
  return [x - 0.5, y - 0.5];
};
export function towerScene() {
  return {
    ...floor({ kind: run?.room, hue: HUES[run?.room ?? "fight"] }),
    look: { a: angle(), p: isPhone() ? 0.46 : 0.4 },
    // The whole room; its doors when one is to be chosen; a step back before what is tall.
    frame: () => {
      const phone = isPhone(),
        far = run?.phase == "door",
        head = far ? 0 : Math.max(0, ...(run?.foes ?? []).filter((f) => !f.dead).map((f) => TALLS[f.k] * (f.elite ? 1.2 : 1))),
        up = Math.max(0, head - 1.6),
        k = far ? 1.16 : 1 + Math.min(0.2, up * 0.13),
        wide = phone ? 7.9 : 11.5;
      return { x: CX, y: CY - (far ? (phone ? 6.6 : 5.2) : (phone ? 1.1 : 0.5) + up * 1.5), p: far ? 0.33 : phone ? 0.46 : 0.4, d: k * Math.max(phone ? 24 : 17.5, wide / (2 * Math.tan((lens.fov * Math.PI) / 360) * (world.width / world.height))) };
    },
  };
}
const add = (g, x, y, z = 0) => {
  g.position.set(x, z, y);
  space.add(g);
  return g;
};
function drop(g) {
  if (!g) return;
  g.parent?.remove(g);
  g.traverse((o) => o.geometry?.dispose());
}
const build = (f) => {
  const b = new Batch();
  f(b);
  return b.group();
};
const clearProps = () => {
  props.forEach((p) => drop(p.g));
  props = [];
};
function clearRoom() {
  clearProps();
  for (const q of crew.values()) {
    drop(q.shield);
    drop(q.fire);
    drop(q.g);
  }
  crew.clear();
  scenery.forEach(drop);
  scenery = [];
  drop(chest);
  chest = null;
}
/** Out of the tower: nothing of it stays, and whoever waited for a moment to end goes on. */
export function leaveTower() {
  const was = beat;
  beat = null;
  clearRoom();
  for (const g of [hand?.g, mine, ring]) drop(g);
  hand = mine = ring = aimed = run = steps = null;
  quake = struck = down = 0;
  quick = false;
  was?.done();
}

/** The room as this climb left it; `arriving`: I have just come up its stair. */
export function setFloor(r, arriving) {
  clearRoom();
  run = r;
  down = r.phase == "over" ? now() - 5000 : 0;
  const t = now(),
    alive = r.foes.filter((f) => !f.dead),
    at = places(r.foes.length);
  r.foes.forEach((f, i) => {
    if (!alive.includes(f)) return;
    const g = add(foe(f.k, f.ty), ...at[i], 0.06),
      big = f.elite ? 1.2 : 1;
    if (f.elite) g.add(build((b) => b.tor(0, 0, 0.03, 0.95, 0.04, "#ff5a6e", Math.PI / 2, "on").halo(0, 0, 0.3, 2.2, "#7a1f30")));
    crew.set(f.id, { id: f.id, k: f.k, g, big, x: at[i][0], y: at[i][1], turn: i * 1.7, born: arriving && !still ? t + 260 + i * 130 : t - 5000, struck: 0, fell: 0, shield: null, fire: null });
  });
  hold(r.w.some((w) => w.id == hand?.k) ? hand.k : r.w[0].id);
  if (arriving && !still) {
    const [x, y] = towerEntry();
    steps = { from: [x - 1.1, y + 3.2], to: [x, y], t0: t, last: 620 };
  } else steps = null;
  furnish();
}
/** What this moment of the climb asks for: the chest, or the doors that can be chosen. */
function furnish() {
  scenery.forEach(drop);
  scenery = [];
  if (run.phase == "chest" || run.phase == "up") {
    if (!chest) {
      chest = add(chestModel(), CX + 0.3, CY - 1.3, 0.06);
      chest.rotation.y = angle() * 0.8;
      chest.scale.setScalar(1.55);
      chest.userData.t0 = now();
    }
  } else if (chest) {
    drop(chest);
    chest = null;
  }
  if (inTower() && world.stage?.frame) fit();
  if (run.phase != "door") return;
  doorsShown().forEach(([i, room]) => {
    const [x, y] = doorAt(DOORWAYS[i], 6.75),
      c = LAMPS[room];
    scenery.push(add(build((b) => b.sph(0, 0, 3.5, 0.19, c, "on", 1, 1, 1, 12).halo(0, 0.15, 3.5, 3.4, shade(c, 0.75)).halo(0, 0.5, 1.2, 4.2, shade(c, 0.32))), x, y));
  });
}
/** One door: the middle one; two: those of the sides. */
const doorsShown = () => {
  const n = run.doors.length,
    which = n == 1 ? [1] : n == 2 ? [0, 2] : [0, 1, 2];
  // From left to right, as they are seen.
  return run.doors.map((room, i) => [which[n - 1 - i], room]);
};
/** I walk to the door I have chosen. Resolves once there. */
export function walkToDoor(i) {
  const way = doorsShown()[i];
  if (!way || still) return Promise.resolve();
  const [x, y] = doorAt(DOORWAYS[way[0]], 5.6);
  steps = { from: [world.me.x, world.me.y], to: [x - 0.5, y - 0.5], t0: now(), last: 760 };
  playTower("porte");
  return new Promise((done) => setTimeout(done, 720));
}

function hold(k) {
  if (hand?.k == k) return;
  drop(hand?.g);
  hand = { k, g: weapon(k) };
}

// ───────── A moment ─────────

const [FIRE, LEAF, WATER] = [["#ffb03d", "#ff7a2d", "#fff0b0"], ["#7ee08a", "#c9ff9a", "#3fae5c"], ["#8fdcff", "#ffffff", "#5cc8f0"]];
const COLOURS = { feu: FIRE, nat: LEAF, eau: WATER, neu: ["#ffffff", "#ffe9b0", "#dfe6f4"] };
const MELEE = ["epee", "masse", "hache", "dague"];
const headOf = (q) => TALLS[q.k] * q.big;
const nowMe = () => [world.me.x + 0.5, world.me.y + 0.5];

/** Something that goes from here to there between two instants of the moment, then is no more. */
function fly(g, from, to, a, b, arc = 0, turn = 0) {
  g.visible = false;
  space.add(g);
  props.push({
    g,
    step(s) {
      const u = part(s, a, b);
      g.visible = s >= a && s <= b;
      g.position.set(mix(from[0], to[0], u), mix(from[2], to[2], u) + Math.sin(u * Math.PI) * arc, mix(from[1], to[1], u));
      g.rotation.y = Math.atan2(to[0] - from[0], to[1] - from[1]);
      if (turn) g.rotation.x = u * turn;
    },
  });
}
/** Something that grows on the spot, then fades away. */
function grow(g, x, y, z, a, b, from, to) {
  g.visible = false;
  add(g, x, y, z);
  props.push({
    g,
    step(s) {
      const u = part(s, a, b);
      g.visible = s >= a && s <= b;
      g.scale.setScalar(mix(from, to, 1 - (1 - u) ** 2) * (u > 0.8 ? 1 - (u - 0.8) * 4 : 1) || 0.001);
    },
  });
}
const ball = (c, r = 0.2) => build((b) => b.sph(0, 0, 0, r, c[0], "on", 1, 1, 1, 10).sph(0, 0, 0, r * 0.6, c[2], "on", 1.2, 1.2, 1.2, 8).halo(0, 0, 0, r * 9, shade(c[1], 0.8)));
const arrow = () => build((b) => b.rod([0, -0.4, 0], [0, 0.4, 0], 0.022, "#e8dcc0").cyl(0, 0.4, -0.05, 0.02, 0.05, 0.1, "#6fdc8a", "on", 5).halo(0, 0.4, 0, 0.6, "#3f8a4c"));
const disc = (c) => build((b) => b.tor(0, 0, 0, 1, 0.06, c, Math.PI / 2, "on").tor(0, 0, 0, 0.82, 0.025, c, Math.PI / 2, "on"));
const thorns = () =>
  build((b) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      b.rod([Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 1.1 + (i % 2) * 0.4], 0.07, i % 2 ? "#3f8a4c" : "#5cb56a", "m", 6).cyl(Math.cos(a) * 0.29, Math.sin(a) * 0.29, 1.05 + (i % 2) * 0.4, 0.001, 0.07, 0.3, "#c9ff9a", "on", 5);
    }
  });
const buckler = (c, r = 0.62) =>
  build((b) => {
    b.poly([[-r, 0, r * 0.75], [r, 0, r * 0.75], [r * 0.92, 0, -r * 0.2], [0, 0, -r * 1.1], [-r * 0.92, 0, -r * 0.2]], c, "on").rod([-r, 0, r * 0.75], [r, 0, r * 0.75], 0.045, "#ffffff", "on").rod([-r, 0, r * 0.75], [-r * 0.92, 0, -r * 0.2], 0.04, "#ffffff", "on").rod([r, 0, r * 0.75], [r * 0.92, 0, -r * 0.2], 0.04, "#ffffff", "on").rod([-r * 0.92, 0, -r * 0.2], [0, 0, -r * 1.1], 0.04, "#ffffff", "on").rod([r * 0.92, 0, -r * 0.2], [0, 0, -r * 1.1], 0.04, "#ffffff", "on");
  });

/** How this moment is acted: when it strikes, how long it lasts, what it moves. */
function acted(b) {
  const hit = b.marks.filter((m) => m.on != "me" && crew.has(m.on)).map((m) => crew.get(m.on)),
    victims = [...new Set(hit)];
  if (!b.act || b.act == "end") return { at: 0.02, last: b.marks.length ? 0.55 : b.says.length ? 0.4 : 0.04 };
  if (still) return { at: 0.1, last: 0.6 };
  const [mx, my] = nowMe();
  if (b.by == "me") {
    if (b.act == "parry") return { at: 0.12, last: 0.5, arm: "up" };
    if (b.act == "power") return power(b, mx, my);
    hold(b.act);
    const W = WEAPONS[b.act],
      kind = W.was ?? b.act,
      c = COLOURS[W.ty];
    if (kind == "arc") {
      hit.forEach((q, i) => fly(arrow(), [mx, my, 1.2], [q.x, q.y, headOf(q) * 0.55], 0.26 + i * 0.09, 0.44 + i * 0.09, 0.15));
      return { at: 0.44, last: 0.9 + hit.length * 0.04, arm: "aim" };
    }
    if (kind == "baton") {
      victims.forEach((q) => fly(ball(c, W.was ? 0.3 : 0.2), [mx, my, 1.7], [q.x, q.y, headOf(q) * 0.5], 0.28, 0.52, 0.5));
      return { at: 0.52, last: 0.95, arm: "cast" };
    }
    if (kind == "grimoire") {
      victims.forEach((q) => grow(thorns(), q.x, q.y, 0.05, 0.3, 0.95, 0.2, 1.15 * q.big));
      return { at: 0.45, last: 1, arm: "cast" };
    }
    if (kind == "lasso") {
      const g = build((k) => k.tor(0, 0, 0, 1, 0.045, W.was ? "#ff5a6e" : "#e0b06a", Math.PI / 2, W.was ? "on" : "m"));
      grow(g, CX + 0.4, CY - 0.8, 1, 0.15, 0.75, 0.6, 4.2);
      return { at: 0.42, last: 0.9, arm: "whirl" };
    }
    // Hand to hand: up to it, one blow, and back.
    const q = victims[0] ?? crew.get(aimed) ?? [...crew.values()].find((z) => !z.fell);
    if (!q || !MELEE.includes(kind)) return { at: 0.3, last: 0.7, arm: "cut" };
    const l = Math.hypot(q.x - mx, q.y - my) || 1,
      near = q.big + (q.k == "boss" ? 0.9 : 0.15);
    const heavy = kind == "hache" || kind == "masse";
    return { at: heavy ? 0.46 : 0.36, last: heavy ? 1 : 0.85, arm: "cut", heavy, go: [((q.x - mx) / l) * (l - near), ((q.y - my) / l) * (l - near)] };
  }
  const q = crew.get(b.by);
  if (!q) return { at: 0.1, last: 0.4 };
  const from = [q.x, q.y, headOf(q) * 0.55],
    me = [mx, my, 1];
  if (b.act == "poison" || b.act == "burn") {
    fly(ball(b.act == "burn" ? FIRE : ["#a5e05a", "#5f9a2a", "#e6ffb0"], 0.24), from, me, 0.2, 0.46, 0.6);
    return { at: 0.46, last: 0.85, lean: q };
  }
  if (b.act == "wave") {
    grow(disc("#ffc23d"), q.x, q.y, 0.2, 0.25, 0.85, 0.4, 7);
    return { at: 0.5, last: 1, leap: q };
  }
  if (b.act == "big") return { at: 0.5, last: 1.05, leap: q, toward: [mx - q.x, my - q.y] };
  if (b.act == "atk" || b.act == "dbl") return { at: 0.32, last: b.act == "dbl" ? 0.95 : 0.78, rush: q, toward: [mx - q.x, my - q.y] };
  return { at: 0.18, last: 0.62, lean: q };
}
function power(b, mx, my) {
  if (run.hero == "bran") {
    grow(disc("#8fb6ff"), mx, my, 0.15, 0.1, 1, 0.5, 1.7);
    grow(disc("#dfeaff"), mx, my, 1.1, 0.25, 1.05, 0.4, 1.35);
    return { at: 0.35, last: 1.1, arm: "up" };
  }
  if (run.hero == "maelle") {
    grow(build((k) => k.cyl(0, 0, 0, 0.75, 0.75, 5, "#ffe9a0", "po", 18).halo(0, 0, 1.4, 5, "#a08030")), mx, my, 0.05, 0.1, 1.05, 0.3, 1.1);
    return { at: 0.4, last: 1.15, arm: "up" };
  }
  const those = [...crew.values()].filter((q) => !q.fell);
  if (run.hero == "ysolde") those.forEach((q, i) => fly(ball(FIRE, 0.5), [q.x - 2.4, q.y - 3, 7.5], [q.x, q.y, 0.5], 0.25 + i * 0.08, 0.62 + i * 0.08));
  else those.forEach((q, i) => [0, 1, 2, 3].forEach((n) => fly(arrow(), [q.x - 0.5 + n * 0.3, q.y + 1 - n * 0.2, 7], [q.x - 0.4 + n * 0.28, q.y + 0.2, 0.3], 0.3 + n * 0.09 + i * 0.05, 0.55 + n * 0.09 + i * 0.05)));
  return { at: 0.66, last: 1.25, arm: "cast" };
}

/** What shows when it strikes. `seen`: the page reads there what has changed. */
function strikes() {
  const { b, seen } = beat,
    t = now(),
    [mx, my] = nowMe();
  const before = run;
  run = b.run;
  seen(b);
  const count = {};
  for (const m of b.marks) {
    const q = m.on == "me" ? null : crew.get(m.on);
    if (m.on != "me" && !q) continue;
    const n = (count[m.on] = (count[m.on] ?? 0) + 1) - 1;
    beat.marks.push({ m, q, t: t + n * 170 });
  }
  const c = b.by == "me" && WEAPONS[b.act] ? COLOURS[WEAPONS[b.act].ty] : COLOURS.neu;
  for (const id of new Set(b.marks.filter((m) => m.text.startsWith("-")).map((m) => m.on))) {
    if (id == "me") {
      struck = t;
      burst(t, mx, my, 1, { n: 12, colors: ["#ff6b78", "#ffd0d4"], from: 0.2, wide: 1.4, up: 1.4, fall: 4, life: 0.6, size: 0.14 });
      continue;
    }
    const q = crew.get(id);
    if (!q) continue;
    q.struck = t;
    burst(t, q.x, q.y, headOf(q) * 0.55, { n: 16, colors: c, from: 0.2, wide: 2, up: 1.8, fall: 5, life: 0.6, size: 0.17 });
  }
  for (const m of b.marks) if (m.tone == "heal") burst(t, m.on == "me" ? mx : crew.get(m.on)?.x, m.on == "me" ? my : crew.get(m.on)?.y, 0.4, { n: 14, colors: ["#8dffb0", "#e8fff0"], from: 0.4, wide: 0.4, up: 2, fall: 0.6, life: 0.9, size: 0.13 });
  for (const f of run.foes) {
    const q = crew.get(f.id);
    if (!f.dead || !q || q.fell) continue;
    q.fell = t;
    burst(t, q.x, q.y, 0.6, { n: 26, colors: ["#d9cfff", "#8a86a8", "#ffffff"], from: 0.3, wide: 1.6, up: 1.6, fall: 1.8, life: 1, size: 0.3 });
  }
  if (b.shake) quake = t;
  if (run.phase == "over" && before.phase != "over") down = t;
  const hurts = b.marks.some((m) => m.tone == "hurt"),
    crit = b.marks.some((m) => m.tone == "crit");
  playTower(run.phase == "over" ? "fin" : hurts ? "aie" : b.act == "parry" || b.act == "guard" ? "garde" : crit ? "fort" : b.marks.some((m) => m.text.startsWith("-")) ? "coup" : b.marks.some((m) => m.tone == "heal") ? "soin" : b.act == "charge" ? "charge" : null);
  if (run.foes.some((f) => f.dead && !before.foes.find((o) => o.id == f.id)?.dead)) playTower("chute");
  furnish();
}
/** Acts these moments, one after the other. `seen(beat)` when each of them strikes. */
export async function playBeats(beats, seen) {
  quick = false;
  for (const b of beats) {
    if (!inTower() || !run) return seen(b);
    await new Promise((done) => (beat = { b, seen, done, s: 0, hit: false, how: acted(b), marks: [], shown: 0 }));
  }
}
/** Touched while they act: faster. */
export const hurry = () => (quick = !!beat);
export const acting = () => !!beat;
export function aimAt(id) {
  aimed = id;
}
/** How big they are, without asking the page at each image. */
const sizes = new WeakMap();
const watch = typeof ResizeObserver == "undefined" ? null : new ResizeObserver((all) => all.forEach(({ target, borderBoxSize: [b] }) => sizes.set(target, [b.inlineSize, b.blockSize])));
export function setCards(m) {
  const now = new Set(m.values());
  for (const e of cards.values()) if (!now.has(e)) {
      watch.unobserve(e);
      sizes.delete(e);
    }
  for (const e of now)
    if (!sizes.has(e)) {
      sizes.set(e, [e.offsetWidth, e.offsetHeight]);
      watch.observe(e);
    }
  cards = m;
}

// ───────── At every image ─────────

const flat = new T.Vector3();
const seenAt = (x, y, z) => {
  project(flat.set(x, z, y));
  return [((flat.x + 1) * world.width) / 2, ((1 - flat.y) * world.height) / 2];
};
/** The foe under the finger, or which of the doors to choose from (its number). */
export function foeAt(X, Y) {
  if (run?.phase == "door") {
    const i = doorsShown().findIndex(([d]) => {
      const [x, y] = seenAt(...doorAt(DOORWAYS[d]), 1.6),
        [, top] = seenAt(...doorAt(DOORWAYS[d]), 3.8);
      return Math.abs(X - x) < (y - top) * 0.62 && Math.abs(Y - y) < (y - top) * 1.05;
    });
    return i < 0 ? null : i;
  }
  let best = null,
    least = 1;
  for (const q of crew.values()) {
    if (q.fell) continue;
    const [x, y] = seenAt(q.x, q.y, headOf(q) / 2),
      [, top] = seenAt(q.x, q.y, headOf(q)),
      d = Math.max(Math.abs(X - x) / Math.max(34, (y - top) * 1.1), Math.abs(Y - y) / Math.max(38, (y - top) * 1.5));
    if (d < least) [best, least] = [q.id, d];
  }
  return best;
}
/** The cards over their heads, side by side, never one over the other, nor out of the picture. */
function pinCards() {
  const all = [...cards].flatMap(([id, e]) => (crew.has(id) && e.isConnected ? [{ e, w: sizes.get(e)[0], h: sizes.get(e)[1], at: seenAt(crew.get(id).x, crew.get(id).y, headOf(crew.get(id)) + 0.15) }] : []));
  if (!all.length) return;
  all.sort((a, b) => a.at[0] - b.at[0]);
  const gap = 6,
    m = 8;
  let x = m;
  for (const c of all) {
    c.x = Math.max(x, c.at[0] - c.w / 2);
    x = c.x + c.w + gap;
  }
  let right = world.width - m;
  for (const c of [...all].reverse()) {
    c.x = Math.min(c.x, right - c.w);
    right = c.x - gap;
  }
  // The guardian's: beside it, not over its face.
  const [only] = all;
  if (run.room == "boss" && !isPhone()) [only.x, only.at[1]] = [Math.min(world.width - m - only.w, only.at[0] + only.w * 0.95), only.at[1] + only.h * 1.9];
  for (const c of all) {
    const at = `translate(${Math.round(c.x)}px, ${Math.round(Math.max(66, c.at[1] - c.h))}px)`;
    if (c.e.style.transform != at) c.e.style.transform = at;
  }
}

/** What rises over someone's head. */
function shout({ m, q }, labels) {
  const e = document.createElement("span"),
    [mx, my] = nowMe(),
    [x, y] = q ? seenAt(q.x, q.y, headOf(q) * 0.75) : seenAt(mx, my, 1.7);
  e.className = "vg-mark vg-" + m.tone;
  e.textContent = /^-0\b/.test(m.text) ? "Bloqué" : m.text;
  e.style.left = x + "px";
  e.style.top = y + "px";
  labels.append(e);
  setTimeout(() => e.remove(), 1100);
}

export function fightLife(t, dt, labels) {
  if (!inTower() || !run) return;
  const { me } = world,
    [hx, hy] = towerEntry();
  let how = null,
    s = 0;
  if (beat) {
    ({ how } = beat);
    s = beat.s += (Math.min(dt, 60) / 1000) * (quick ? 2.6 : 1.12);
    props.forEach((p) => p.step(s));
    if (!beat.hit && s >= how.at) {
      beat.hit = true;
      strikes();
    }
    while (beat.shown < beat.marks.length && (beat.marks[beat.shown].t <= t || s >= how.last)) shout(beat.marks[beat.shown++], labels);
    if (s >= how.last) {
      const { done } = beat;
      beat = how = null;
      clearProps();
      done();
    }
  }
  // Me: where I stand, or on my way, or right against the one I strike.
  let [x, y] = [hx, hy];
  if (steps) {
    const u = clamp((t - steps.t0) / steps.last, 0, 1);
    [x, y] = [mix(steps.from[0], steps.to[0], ease(u)), mix(steps.from[1], steps.to[1], ease(u))];
    me.a = Math.atan2(steps.to[0] - steps.from[0], steps.to[1] - steps.from[1]);
    if (u >= 1 && Math.hypot(steps.to[0] - hx, steps.to[1] - hy) < 0.1) steps = null;
  } else {
    const q = crew.get(aimed),
      [ax, ay] = q && !q.fell ? [q.x, q.y] : [CX + 0.6, CY - 1.2];
    me.a = Math.atan2(ax - 0.5 - hx, ay - 0.5 - hy);
  }
  if (how?.go) {
    const u = part(s, 0.06, how.at - 0.04) * (1 - ease(part(s, how.at + 0.14, how.last - 0.08)));
    x += how.go[0] * ease(u);
    y += how.go[1] * ease(u);
  }
  const shaken = (at, d = 380) => (still || t - at > d ? 0 : Math.sin((t - at) * 0.06) * (1 - (t - at) / d));
  me.x = x + shaken(struck) * 0.14;
  me.y = y;
  if (me.g) dress(me, t, s, how);
  // The others: they breathe, they rush, they fall.
  for (const q of crew.values()) act(q, t, s, how, shaken);
  if (chest) {
    const u = ease(part(t - chest.userData.t0, 260, 780));
    chest.userData.lid.rotation.x = -1.9 * (still ? 1 : u);
    chest.userData.glow.visible = u > 0.3;
  }
  // Whom I aim at.
  const q = crew.get(aimed);
  if (!ring) ring = add(build((b) => b.tor(0, 0, 0, 1, 0.045, "#ffd76a", Math.PI / 2, "on")), 0, 0, 0.12);
  ring.visible = !!q && !q.fell && run.phase == "fight";
  if (ring.visible) {
    ring.position.set(q.x, 0.12, q.y);
    ring.scale.setScalar((q.k == "boss" ? 1.75 : 0.95 * q.big) * (still ? 1 : 1 + Math.sin(t * 0.005) * 0.04));
  }
  // The ground trembles.
  if (!still && t - quake < 320) {
    const k = (1 - (t - quake) / 320) * 0.12;
    lens.position.x += Math.sin(t * 0.09) * k;
    lens.position.y += Math.cos(t * 0.11) * k;
  }
  lens.updateMatrixWorld();
  pinCards();
}
/** My arms, and what they hold. */
function dress(me, t, s, how) {
  const { A, I, L } = me.g.userData;
  if (hand && hand.g.parent != A[0]) {
    hand.g.position.set(0, -0.4, 0.06);
    A[0].add(hand.g);
  }
  if (hand) {
    hand.g.rotation.set(1.35, 0, 0);
    hand.g.scale.setScalar(1.2);
  }
  if (down) {
    const u = still ? 1 : ease(part(t - down, 0, 620));
    I.rotation.x = -1.5 * u;
    I.position.y = 0.16 * u;
    A[0].rotation.x = A[1].rotation.x = -0.5 * u;
    L[0].rotation.x = 0.2 * u;
    return;
  }
  if (steps) return;
  const breath = still ? 0 : Math.sin(t * 0.003);
  // On guard.
  let [a, b, lean, twist] = [-0.95 + breath * 0.05, -0.35, 0.04, 0];
  if (how?.arm == "cut") {
    const up = ease(part(s, 0, how.at - 0.1)),
      cut = ease(part(s, how.at - 0.1, how.at + 0.06)),
      back = ease(part(s, how.at + 0.2, how.last));
    a = mix(mix(a, how.heavy ? -3 : -2.6, up), -0.1, cut);
    a = mix(a, -0.95, back);
    twist = (up * 0.5 - cut * 1.1) * (1 - back);
    lean = 0.04 + cut * 0.24 * (1 - back);
    L[0].rotation.x = -0.5 * cut * (1 - back);
    L[1].rotation.x = 0.5 * cut * (1 - back);
  } else if (how?.arm == "cast" || how?.arm == "up") {
    const u = ease(part(s, 0, how.at * 0.7)) * (1 - ease(part(s, how.last - 0.3, how.last)));
    a = mix(a, -2.8, u);
    b = mix(b, how.arm == "up" ? -2.6 : -1, u);
  } else if (how?.arm == "aim") {
    const u = ease(part(s, 0, 0.18)) * (1 - ease(part(s, how.last - 0.25, how.last)));
    a = mix(a, -1.5, u);
    b = mix(b, -1.45, u);
    hand.g.rotation.x = mix(1.35, 0, u);
  } else if (how?.arm == "whirl") {
    a = -2.2;
    twist = ease(part(s, 0.05, 0.75)) * Math.PI * 2;
  }
  A[0].rotation.x = a;
  A[1].rotation.x = b;
  I.rotation.x = lean;
  I.rotation.y = twist;
  // Behind a shield, this turn or for a while.
  const wall = run.guard > 0 || run.parry;
  if (wall && !mine) mine = buckler("#7fa8ff", 0.5);
  if (!mine) return;
  if (mine.parent != me.g) me.g.add(mine);
  mine.visible = wall;
  mine.position.set(-0.1, 0.95, 0.75);
}
function act(q, t, s, how, shaken) {
  const { g, big, k } = q,
    f = run.foes.find((z) => z.id == q.id),
    born = clamp((t - q.born) / 420, 0, 1),
    pop = 1 + 1.9 * (born - 1) ** 3 + 0.9 * (born - 1) ** 2,
    life = still ? 0 : t * 0.001 + q.turn;
  if (q.fell) {
    const u = still ? 1 : clamp((t - q.fell) / 420, 0, 1);
    g.visible = u < 1;
    g.scale.set(big * (1 + u * 0.3), big * Math.max(0.01, 1 - u), big * (1 + u * 0.3));
    for (const o of [q.shield, q.fire]) if (o) o.visible = false;
    return;
  }
  g.visible = born > 0;
  let [x, y, z] = [q.x, q.y, 0.06],
    [sx, sy] = [1, 1],
    tilt = 0;
  // Each in its own way.
  if (k == "slime") [sx, sy] = [1 - Math.sin(life * 3) * 0.035, 1 + Math.sin(life * 3) * 0.06];
  else if (k == "bat") [z, tilt] = [z + Math.sin(life * 4) * 0.14, Math.sin(life * 8) * 0.05];
  else if (k == "flamme") [z, sy] = [z + 0.08 + Math.sin(life * 3) * 0.08, 1 + Math.sin(life * 11) * 0.035];
  else sy = 1 + Math.sin(life * 2) * 0.016;
  if (f.next?.k == "big" || f.next?.k == "wave" || f.charged) x += still ? 0 : Math.sin(t * 0.05) * 0.025;
  if (how?.rush == q) {
    const u = Math.sin(part(s, 0.04, 0.66) * Math.PI);
    x += how.toward[0] * 0.68 * ease(u);
    y += how.toward[1] * 0.68 * ease(u);
    tilt += u * 0.22;
  }
  if (how?.leap == q) {
    const u = part(s, 0.08, how.at);
    z += Math.sin(u * Math.PI) * 1.1;
    const away = ease(part(s, how.at + 0.15, how.last - 0.1));
    if (how.toward) {
      x += how.toward[0] * 0.62 * ease(u) * (1 - away);
      y += how.toward[1] * 0.62 * ease(u) * (1 - away);
    }
    if (s > how.at) sy *= 1 - 0.2 * Math.max(0, 1 - (s - how.at) * 5);
  }
  if (how?.lean == q) {
    const u = Math.sin(part(s, 0, 0.5) * Math.PI);
    sy *= 1 + u * 0.16;
    sx *= 1 - u * 0.08;
  }
  const hit = shaken(q.struck);
  x += hit * 0.16;
  if (!still && t - q.struck < 180) [sx, sy] = [sx * 1.12, sy * 0.88];
  g.position.set(x, z, y);
  const [mx, my] = towerEntry();
  g.rotation.set(tilt, Math.atan2(mx + 0.5 - q.x, my + 0.5 - q.y) * 0.55 + angle() * 0.3, 0);
  g.scale.set(big * sx * pop, big * sy * pop, big * sx * pop);
  // Its shield, its flames.
  const [u, v] = [Math.sin(g.rotation.y), Math.cos(g.rotation.y)],
    reach = k == "boss" ? 1.7 : 0.85 * big;
  if (f.shield > 0 && !q.shield) q.shield = add(buckler("#6f95ff", k == "boss" ? 1 : 0.62), 0, 0);
  if (q.shield) {
    q.shield.visible = f.shield > 0;
    q.shield.position.set(x + u * reach, headOf(q) * 0.42 + (still ? 0 : Math.sin(life * 2) * 0.04), y + v * reach);
    q.shield.rotation.y = g.rotation.y;
  }
  if (f.burn > 0 && !q.fire) q.fire = add(build((b) => [-0.3, 0.05, 0.35].forEach((o, i) => b.cyl(o, 0, i % 2 ? 0.1 : 0, 0.01, 0.13, 0.42, FIRE[i % 2], "on", 7).halo(o, 0, 0.2, 1, "#a04a12"))), 0, 0);
  if (q.fire) {
    q.fire.visible = f.burn > 0;
    q.fire.position.set(x, headOf(q) + 0.02 + z - 0.06, y);
    q.fire.scale.set(1, still ? 1 : 1 + Math.sin(life * 13) * 0.22, 1);
  }
}
