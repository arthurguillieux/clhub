import * as T from "three";
import { furniture } from "../domain/catalog";
import { withHouse, yardAt } from "../domain/edit";
import { PLOT } from "../domain/lots";
import { heightOf } from "../domain/heights";
import { FINE, ROOM, fits, houseFits, houseShapes, innerLines, lineKey, partsOf, risen, roomAt, sizeOf, walling, WELL, yardFits } from "../domain/house";
import { bas } from "./bricks";
import { mine } from "./scenes";
import { space } from "./space";
import { homeHere } from "./stairs";
import { world } from "./state";
import { air } from "./sun";

/**
 * Decorating, on the picture's side: what is chosen, its mark on the ground, its way under the finger. The rules
 * are in domain/edit.ts, and it is the page that applies them (ui/Decorate.tsx).
 */

const tint = (color, more) => bas({ vertexColors: false, color, transparent: true, opacity: 0.42, depthTest: false, depthWrite: false, toneMapped: false, fog: false, ...more });
const YES = tint("#39ffb0");
const NO = tint("#ff4f5e");
const FLAT = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const marks = new T.Group();
marks.renderOrder = 3;

export const home = () => (world.edit == "in" && homeHere()) || world.homes[mine()];
/** The cells on the ground: seen under everything that stands there. */
const ON_SNOW = tint("#1f4a86", { opacity: 0.42, depthTest: true });
const ON_GRASS = tint("#ffffff", { opacity: 0.5, depthTest: true });
const LINE = 0.05;
let lines = null;
export function layGrid() {
  if (lines) {
    space.remove(lines);
    lines.geometry.dispose();
    lines = null;
  }
  const h = home();
  const out = world.edit == "out";
  if (!world.edit || (out && !world.grid) || !h) return;
  // Cut up, to follow the bend of the horizon.
  const strips = [];
  for (const a of out ? [{ x: 0, y: 0 }] : h.rooms) {
    const n = out ? PLOT : ROOM;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < n; j++) strips.push([a.x * ROOM + j, a.y * ROOM + i - LINE / 2, 1, LINE], [a.x * ROOM + i - LINE / 2, a.y * ROOM + j, LINE, 1]);
  }
  const at = [];
  for (const [x, y, w, d] of strips) at.push(x, 0, y, x, 0, y + d, x + w, 0, y, x + w, 0, y, x, 0, y + d, x + w, 0, y + d);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  lines = new T.Mesh(g, air().snow || !out ? ON_SNOW : ON_GRASS);
  const [ox, oy] = origin();
  lines.position.set(ox, out ? 0.115 : 0.05, oy);
  lines.renderOrder = 2;
  space.add(lines);
}
/** The line one may build on nearest to this point of the floor; null too far from any. */
export function lineAt([x, y]) {
  const all = new Set(innerLines(home()).map(lineKey));
  const [u, v] = [Math.round(x), Math.round(y)];
  return (
    [
      [Math.abs(x - u), ["v", u, Math.floor(y)]],
      [Math.abs(y - v), ["h", Math.floor(x), v]],
    ]
      .sort((a, b) => a[0] - b[0])
      .find(([d, line]) => d < 0.45 && all.has(lineKey(line)))?.[1] ?? null
  );
}
/** Building walls: those being drawn, or taken down, until the finger lets go. */
let drawn = null;
export function startWall(at) {
  const line = lineAt(at);
  drawn = line && { up: !walling(home())(line), lines: [line], last: at };
  markWalls();
  return !!drawn;
}
/** The finger goes on: along the lines, never only near a corner, where one can't tell which. */
export function drawWall(at) {
  if (!drawn) return;
  const [x0, y0] = drawn.last;
  const far = Math.hypot(at[0] - x0, at[1] - y0);
  const steps = Math.max(1, Math.ceil(far / 0.25));
  const known = new Set(drawn.lines.map(lineKey));
  const shut = walling(home());
  const along = Math.abs(at[0] - x0) > Math.abs(at[1] - y0) ? "h" : "v";
  for (let i = 1; i <= steps; i++) {
    const q = [x0 + ((at[0] - x0) * i) / steps, y0 + ((at[1] - y0) * i) / steps];
    const line = lineAt(q);
    if (!line || line[0] != along || known.has(lineKey(line)) || shut(line) == drawn.up) continue;
    known.add(lineKey(line));
    drawn.lines.push(line);
  }
  if (far > 0.25) drawn.last = at;
  markWalls();
}
export function endWall() {
  const was = drawn;
  drawn = null;
  markWalls();
  return was;
}
function markWalls() {
  marks.clear();
  space.remove(marks);
  if (!drawn) return;
  for (const [o, x, y] of drawn.lines) {
    const m = new T.Mesh(FLAT, drawn.up ? YES : NO);
    m.scale.set(o == "v" ? 0.24 : 1, 1, o == "v" ? 1 : 0.24);
    m.position.set(o == "v" ? x : x + 0.5, 0.34, o == "v" ? y + 0.5 : y);
    m.renderOrder = 3;
    marks.add(m);
  }
  space.add(marks);
}
const without = (list, j) => list.filter((_, i) => i != j);
/** Where the cells are counted from. */
const origin = () => (world.edit == "out" ? world.lots[mine()] : [0, 0]);

/** What a tag stands for: where it is, its steps, what it covers elsewhere and whether it may stand there. */
export function thing(tag) {
  const h = home();
  if (!h || !tag) return null;
  const n = Number(tag.split(":")[1]);
  if (tag == "house") {
    const at = (x, y) => ({ ...h, hx: x, hy: y });
    return { x: h.hx, y: h.hy, step: 1, group: "house:" + mine(), top: 2.3 + 1.5 * h.lv, shapes: (x, y) => houseShapes(at(x, y)), ok: (x, y) => houseFits(at(x, y), world.gates[mine()]) };
  }
  if (tag.startsWith("yard:")) {
    const o = h.yard[n];
    if (!o) return null;
    const rest = { ...h, yard: without(h.yard, n) };
    const at = (x, y) => ({ ...o, x, y });
    return { x: o.x, y: o.y, step: world.grid ? 1 : FINE, group: tag, top: heightOf("out", o.k, 0, o.n) + risen(rest, o), up: (x, y) => risen(rest, at(x, y)), shapes: (x, y) => partsOf(at(x, y)).filter((p, _, all) => !p.from || all.length == 1), ok: (x, y) => yardFits(at(x, y), rest, world.gates[mine()]) };
  }
  if (tag.startsWith("it:")) {
    const o = h.items[n];
    if (!o) return null;
    const rest = { ...h, items: without(h.items, n) };
    const [w, d] = sizeOf(o);
    return { x: o.x, y: o.y, step: 1, group: tag, top: heightOf("in", o.k, o.s, o.n), shapes: (x, y) => [{ x: x + w / 2, y: y + d / 2, w, d, r: 0 }], ok: (x, y) => fits({ ...o, x, y }, rest) || (!!furniture(o.k)?.wall && fits({ ...o, x, y, r: 3 - o.r }, rest)) };
  }
  const a = h.rooms[n];
  return a ? { x: 0, y: 0, step: 0, group: null, top: 2.7, shapes: () => [{ x: (a.x + 0.5) * ROOM, y: (a.y + 0.5) * ROOM, w: ROOM - 0.3, d: ROOM - 0.3, r: 0 }], ok: () => true } : null;
}

/** Shows on the ground what the chosen piece covers, here or where it is being taken. */
export function mark(x, y) {
  marks.clear();
  space.remove(marks);
  const o = world.edit && thing(world.sel);
  if (!o) return;
  const [ox, oy] = origin();
  const at = [x ?? o.x, y ?? o.y];
  const color = o.ok(...at) ? YES : NO;
  for (const s of o.shapes(...at)) {
    const m = new T.Mesh(FLAT, color);
    m.scale.set(s.w - 0.06, 1, s.d - 0.06);
    m.position.set(ox + s.x, (world.edit == "out" ? 0.14 : 0.05) + (o.up?.(...at) ?? 0), oy + s.y);
    m.rotation.y = (-s.r * Math.PI) / 2;
    m.renderOrder = 3;
    marks.add(m);
  }
  space.add(marks);
}

/** Where the page's bubble goes: over the middle of what is chosen, at its top. Null while it is being moved. */
export function crown() {
  const o = world.edit && !held && thing(world.sel);
  if (!o) return null;
  const [ox, oy] = origin();
  const all = o.shapes(o.x, o.y);
  const mid = (k) => (Math.min(...all.map((s) => s[k])) + Math.max(...all.map((s) => s[k]))) / 2;
  return [ox + mid("x"), oy + mid("y"), o.top];
}

const groupOf = (tag) => world.stage.G.find((g) => g.userData.t == tag);
/** The place of the model for a piece at x, y: it stands on its corner. */
const put = (g, x, y, lift = 0) => {
  const [ox, oy] = origin();
  g.position.set(ox + x, g.userData.z + lift, oy + y);
};

let held = null;
let glide = null;

/** Takes hold of something, from this point of the ground. */
export function grab(tag, [gx, gy]) {
  const o = thing(tag);
  const g = o?.step ? groupOf(o.group) : null;
  if (!g) return false;
  g.userData.z ??= g.position.y;
  // Its terraces come along.
  const along = tag != "house" ? [] : withHouse(home()).flatMap((j) => {
    const { x, y } = home().yard[j];
    const deck = groupOf("yard:" + j);
    if (deck) deck.userData.z ??= deck.position.y;
    return deck ? [{ g: deck, x, y }] : [];
  });
  held = { tag, o, g, along, x: o.x, y: o.y, dx: gx - o.x, dy: gy - o.y };
  return true;
}
export function drag([gx, gy]) {
  if (!held) return;
  const { o, g } = held;
  const near = (v) => Math.max(-ROOM, Math.min(ROOM * 6, Math.round(v / o.step) * o.step));
  const [x, y] = [near(gx - held.dx), near(gy - held.dy)];
  if (x == held.x && y == held.y && held.moved) return;
  Object.assign(held, { x, y, moved: true });
  put(g, x, y, 0.22);
  for (const a of held.along) put(a.g, a.x + x - o.x, a.y + y - o.y, 0.22);
  mark(x, y);
}
/** Lets go: where it is, for the page to find it a place; null when it hasn't moved. */
export function drop() {
  const was = held;
  held = null;
  if (!was?.moved) return null;
  glide = { tag: was.tag, x: was.x, y: was.y, t: 0 };
  return was.x == was.o.x && was.y == was.o.y ? null : was;
}
export const holding = () => !!held;
/** After the scenery was drawn again: the piece slides from the finger to the place it was given. */
export const slide = (dt) => {
  if (!glide) return false;
  const o = thing(glide.tag);
  const g = o && groupOf(o.group);
  glide.t += dt / 170;
  if (!g) {
    glide = null;
    return false;
  }
  g.userData.z ??= g.position.y;
  const u = Math.min(1, glide.t);
  const e = 1 - (1 - u) ** 3;
  put(g, glide.x + (o.x - glide.x) * e, glide.y + (o.y - glide.y) * e, 0.22 * (1 - e));
  if (u == 1) glide = null;
  return true;
};
export const letGo = () => {
  held = glide = null;
};

/** What a touch means while decorating: the tag of what is there, « + » included; null for nothing. */
export function touched(tag, ground) {
  const h = home();
  if (tag == "house:" + mine()) return "house";
  // The well upstairs is the staircase: it is moved from below.
  if (tag && /^(yard|it|new):/.test(tag) && !(tag.startsWith("it:") && h?.items[+tag.slice(3)]?.k == WELL)) return tag;
  if (!ground || !h) return null;
  const [ox, oy] = origin();
  if (world.edit == "out") {
    const j = yardAt(h, ground[0] - ox, ground[1] - oy);
    return j < 0 ? null : "yard:" + j;
  }
  const a = roomAt(h, Math.floor(ground[0] / ROOM), Math.floor(ground[1] / ROOM));
  return a ? "room:" + h.rooms.indexOf(a) : null;
}
