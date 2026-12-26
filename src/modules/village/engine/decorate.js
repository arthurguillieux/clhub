import * as T from "three";
import { yardAt } from "../domain/edit";
import { FINE, ROOM, fits, houseFits, houseShapes, roomAt, shapeOf, sizeOf, yardFits } from "../domain/house";
import { mine } from "./scenes";
import { space } from "./space";
import { world } from "./state";

/**
 * Decorating, on the picture's side: what is chosen, its mark on the ground, its way under the finger. The rules
 * are in domain/edit.ts, and it is the page that applies them (ui/Decorate.tsx).
 */

const tint = (color) => new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
const YES = tint("#39ffb0");
const NO = tint("#ff4f5e");
const FLAT = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const marks = new T.Group();
marks.renderOrder = 3;

export const home = () => world.homes[mine()];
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
    return { x: h.hx, y: h.hy, step: 1, group: "house:" + mine(), shapes: (x, y) => houseShapes(at(x, y)), ok: (x, y) => houseFits(at(x, y), world.gates[mine()]) };
  }
  if (tag.startsWith("yard:")) {
    const o = h.yard[n];
    if (!o) return null;
    const rest = { ...h, yard: without(h.yard, n) };
    const at = (x, y) => ({ ...o, x, y });
    return { x: o.x, y: o.y, step: FINE, group: tag, shapes: (x, y) => [shapeOf(at(x, y))], ok: (x, y) => yardFits(at(x, y), rest, world.gates[mine()]) };
  }
  if (tag.startsWith("it:")) {
    const o = h.items[n];
    if (!o) return null;
    const rest = { ...h, items: without(h.items, n) };
    const [w, d] = sizeOf(o);
    return { x: o.x, y: o.y, step: 1, group: tag, shapes: (x, y) => [{ x: x + w / 2, y: y + d / 2, w, d, r: 0 }], ok: (x, y) => fits({ ...o, x, y }, rest) };
  }
  const a = h.rooms[n];
  return a ? { x: 0, y: 0, step: 0, group: null, shapes: () => [{ x: (a.x + 0.5) * ROOM, y: (a.y + 0.5) * ROOM, w: ROOM - 0.3, d: ROOM - 0.3, r: 0 }], ok: () => true } : null;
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
    m.position.set(ox + s.x, world.edit == "out" ? 0.14 : 0.05, oy + s.y);
    m.rotation.y = (-s.r * Math.PI) / 2;
    m.renderOrder = 3;
    marks.add(m);
  }
  space.add(marks);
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
  held = { tag, o, g, x: o.x, y: o.y, dx: gx - o.x, dy: gy - o.y };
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
  if (tag && /^(yard|it|new):/.test(tag)) return tag;
  if (!ground || !h) return null;
  const [ox, oy] = origin();
  if (world.edit == "out") {
    const j = yardAt(h, ground[0] - ox, ground[1] - oy);
    return j < 0 ? null : "yard:" + j;
  }
  const a = roomAt(h, Math.floor(ground[0] / ROOM), Math.floor(ground[1] / ROOM));
  return a ? "room:" + h.rooms.indexOf(a) : null;
}
