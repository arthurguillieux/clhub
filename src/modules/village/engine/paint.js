import * as T from "three";
import { FLOORS, INSIDE_COLORS, ROOM, innerLines, lineKey, roomOf, walling } from "../domain/house";
import { allCells, areaOf, facesOf } from "../domain/paint";
import { outer } from "../domain/panes";
import { bas } from "./bricks";
import { home } from "./decorate";
import { space } from "./space";
import { world } from "./state";

/**
 * Painting inside: the finger on a floor or on a wall, and what it is about to paint, in its colour. `world.paint`:
 * { what: "floor" | "walls", whole: a room at a time or not, color: its rank }; or { what: "windows" }: a finger on
 * a wall puts its window there (domain/panes.ts).
 */
export const TALL = 2.9;
export const LOW = 0.92;

/** The walls that stand, as seen from their cells: which one, its foot from (x, y) to (u, v), its height. */
function standing(h) {
  const shut = walling(h),
    inner = new Set(innerLines(h).map(lineKey)),
    [west, north] = [Math.min(...h.rooms.map((a) => a.x)) * ROOM, Math.min(...h.rooms.map((a) => a.y)) * ROOM],
    out = [];
  for (const [x, y] of allCells(h))
    for (const [side, line, beyond] of [
      ["n", ["h", x, y], [x, y - 1]],
      ["s", ["h", x, y + 1], [x, y + 1]],
      ["w", ["v", x, y], [x - 1, y]],
      ["e", ["v", x + 1, y], [x + 1, y]],
    ]) {
      const open = !!roomOf(h, beyond);
      if (open && !(inner.has(lineKey(line)) && shut(line))) continue;
      const far = side == "n" ? y == north : side == "w" && x == west;
      out.push({ face: [x, y, side], o: line[0], x: line[1], y: line[2], high: open ? LOW : far ? TALL : side == "n" || side == "w" ? 0.75 : 0.2 });
    }
  return out;
}
/** The wall this ray meets first, on the side one sees; null when it reaches the floor before. */
function faceOn(all, o, d) {
  let best = null,
    near = d.y < 0 ? -o.y / d.y : Infinity;
  for (const w of all) {
    const side = w.face[2],
      into = w.o == "v" ? d.x : d.z;
    // One looks at it from its cell: north and west are the way the ray goes, or the other way for south and east.
    if (side == "n" || side == "w" ? into >= 0 : into <= 0) continue;
    const t = (w.o == "v" ? w.x - o.x : w.y - o.z) / into;
    if (!(t > 0) || t >= near) continue;
    const high = o.y + d.y * t,
      along = w.o == "v" ? o.z + d.z * t - w.y : o.x + d.x * t - w.x;
    if (high < 0 || high > w.high + 0.05 || along < 0 || along >= 1) continue;
    near = t;
    best = w;
  }
  return best;
}
/** On the floor, but close to a wall: that one, from the side one is on. */
function faceBy(all, [x, y]) {
  const cell = [Math.floor(x), Math.floor(y)],
    away = { n: y - cell[1], s: cell[1] + 1 - y, w: x - cell[0], e: cell[0] + 1 - x };
  return all.filter((w) => w.face[0] == cell[0] && w.face[1] == cell[1] && away[w.face[2]] < 0.5).sort((a, b) => away[a.face[2]] - away[b.face[2]])[0] ?? null;
}

const FLAT = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const UP = new T.PlaneGeometry(1, 1);
const wet = bas({ vertexColors: false, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
const marks = new T.Group();
let stroke = null;

/** Takes the brush where the ray (o, d) goes; false: nothing to paint there. */
export function startPaint(o, d, ground) {
  const h = home();
  const all = standing(h);
  // Windows are in the walls of the house, not in those between two rooms.
  stroke = { h, all: world.paint.what == "windows" ? all.filter((w) => outer(h, roomOf(h, w.face), w.face[2])) : all, spots: [], seen: new Set() };
  drawPaint(o, d, ground);
  if (stroke.spots.length) return true;
  endPaint();
  return false;
}
export function drawPaint(o, d, ground) {
  if (!stroke) return;
  const { what, whole } = world.paint,
    { h, all, spots, seen } = stroke,
    add = (list) => list.forEach((s) => !seen.has(s + "") && (seen.add(s + ""), spots.push(s))),
    floor = ground && roomOf(h, ground.map(Math.floor)) ? ground.map(Math.floor) : null,
    face = what != "floor" ? (faceOn(all, o, d) ?? (floor && faceBy(all, ground))) : null;
  if (what == "windows") {
    // It follows the finger: only the last wall counts.
    if (!face) return;
    spots.length = 0;
    seen.clear();
    add([face.face]);
    return show();
  }
  // A room at a time, the first one touched is the one: the finger may tremble.
  if (whole) {
    if (spots.length) return;
    const from = face ? face.face.slice(0, 2) : floor;
    if (from) add(what == "walls" ? facesOf(areaOf(h, from)) : areaOf(h, from));
  } else if (what == "walls") add(face ? [face.face] : []);
  else if (floor) add([floor]);
  show();
}
/** What was painted, and lets go of the brush. */
export function endPaint() {
  const was = stroke?.spots ?? null;
  stroke = null;
  show();
  return was;
}
function show() {
  marks.clear();
  space.remove(marks);
  if (!stroke) return;
  const { what, color } = world.paint,
    put = (g, x, y, z, w, d, a) => {
      const m = new T.Mesh(g, wet);
      m.position.set(x, z, y);
      m.scale.set(w, d, 1);
      m.rotation.y = a;
      m.renderOrder = 3;
      marks.add(m);
    };
  wet.color.set(what == "windows" ? "#8fd0f5" : what == "walls" ? INSIDE_COLORS[color] : FLOORS[color].c).convertSRGBToLinear();
  if (what == "floor")
    for (const [x, y] of stroke.spots) put(FLAT, x + 0.5, y + 0.5, 0.03, 1, 1, 0);
  else
    for (const w of stroke.all) {
      if (!stroke.seen.has(w.face + "")) continue;
      const v = w.o == "v",
        off = { n: 0.08, w: 0.08, s: -0.08, e: -0.08 }[w.face[2]];
      put(UP, v ? w.x + off : w.x + 0.5, v ? w.y + 0.5 : w.y + off, w.high / 2, 1, w.high, v ? Math.PI / 2 : 0);
    }
  space.add(marks);
}
