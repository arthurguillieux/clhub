import { choicesOf, furniture, garden, PIECE_COLORS } from "./catalog";
import {
  acrossOf, cellsOf, FINE, fits, furnish, houseFits, houseShapes, innerLines, FIRST_INSIDE, footOf, lineKey, lineOf, MAX_ROOMS, nearestItem, nearestYard, onFloor, piecesOf, readLine, ROOM, roomAt, settle, shapeOf,
  shutCells, sidesOf, sizeOf, spanOf, STAIRS, stairCells, walledFirst, walling, WELL, yardSizeOf,
  type Dog, type House, type Line, type Placed, type Room, type Storey,
} from "./house";
import { PLOT } from "./lots";
import { mergePaint } from "./paint";
import { mergePanes } from "./panes";
import { KEPT, onStorey, reseat, stash, storey, upstairs } from "./storey";
import { isTank, MAX_CATS, MAX_FISH, type Pet } from "./pets";
import { holds, overlaps, type Shape } from "./shape";

/**
 * Decorating, one gesture at a time: each takes a house and gives another one that follows the rules, with a word
 * to say when something else had to move; or null when it can't be done. The house given never changes.
 */
export type Where = "in" | "out";
export interface Change {
  house: House;
  /** The piece touched, at its index in `items` or `yard`. */
  at?: number;
  note?: string;
}
type Cell = [number, number];

export const GRID: Cell = [5, 3];
export const MAX_ITEMS = 120;
export const MAX_YARD = 60;
export const MAX_DOGS = 3;
const listOf = (where: Where) => (where === "in" ? "items" : "yard") as "items" | "yard";
const storeOf = (where: Where) => (where === "in" ? "store" : "ystore") as "store" | "ystore";
const pieceOf = (where: Where, k: string) => (where === "in" ? furniture(k) : garden(k));
export const nameOfPiece = (where: Where, k: string) => pieceOf(where, k)?.n ?? "Objet";
/** As it stands again: it no longer matters where it had been put away from. */
const back = (o: Placed): Placed => {
  if (!o.u) return o;
  const q = { ...o };
  delete q.u;
  return q;
};
const many = (n: number, one: string, more: string) => (n === 1 ? one : more.replace("%", String(n)));

const swap = (h: House, where: Where, j: number, q: Placed): Change => ({ house: { ...h, [listOf(where)]: h[listOf(where)].map((o, i) => (i === j ? q : o)) }, at: j });

/** To the place asked for, or the nearest one that is free. */
export function movePiece(h: House, where: Where, j: number, to: Cell, gate: Cell, step = FINE): Change | null {
  const o = h[listOf(where)][j];
  if (!o || o.k === WELL) return null;
  const q = where === "in" ? nearestItem(o, h, to) : nearestYard(o, h, gate, to, step);
  return q && swap(h, where, j, q);
}

/** Around its own centre: a quarter turn inside and on the grid, an eighth in a garden without it. */
export function turnPiece(h: House, where: Where, j: number, gate: Cell, way: 1 | -1 = 1, step = FINE): Change | null {
  const o = h[listOf(where)][j];
  if (!o || o.k === WELL) return null;
  // On a wall, a turn is the other wall.
  if (where === "in" && furniture(o.k)?.wall) {
    const q = nearestItem({ ...o, r: 3 - o.r }, { ...h, items: h.items.filter((p) => p !== o) }, [o.x, o.y], true);
    return q && swap(h, where, j, q);
  }
  const by = where === "in" || step === 1 ? 1 : 0.5;
  // Back on the grid, something askew first straightens up.
  const r = (((o.r % by ? (way > 0 ? Math.ceil(o.r) : Math.floor(o.r)) : o.r + way * by) % 4) + 4) % 4;
  const size = where === "in" ? sizeOf : yardSizeOf;
  const [w, d] = size(o);
  const [w2, d2] = size({ ...o, r });
  const at: Cell = [o.x + (w - w2) / 2, o.y + (d - d2) / 2];
  const turned = { ...o, r };
  if (where === "out") {
    const q = nearestYard(turned, { ...h, yard: h.yard.filter((p) => p !== o) }, gate, at, step);
    return q && swap(h, where, j, q);
  }
  const rest = { ...h, items: h.items.filter((p) => p !== o) };
  const q = nearestItem(turned, rest, at);
  return q && swap(h, where, j, q);
}

export function paintPiece(h: House, where: Where, j: number, c: number): Change | null {
  const o = h[listOf(where)][j];
  return o && choicesOf(where, o).c ? swap(h, where, j, { ...o, c }) : null;
}
/** Another colour (`t`) or wood (`b`) than its own; null: its own again. */
export function tintPiece(h: House, where: Where, j: number, what: "t" | "b", value: number | null): Change | null {
  const o = h[listOf(where)][j];
  if (!o || !choicesOf(where, o)[what]) return null;
  const plain = { ...o };
  delete plain[what];
  return swap(h, where, j, value === null ? plain : { ...plain, [what]: value });
}

/** The same piece in another style (0: « Classique »), as near as can be: some are taller. */
export function restyle(h: House, j: number, s: number): Change | null {
  const o = h.items[j];
  if (!o || !furniture(o.k)?.sty) return null;
  const other = { ...o, s };
  if (!s) delete (other as Placed).s;
  const q = nearestItem(other, { ...h, items: h.items.filter((p) => p !== o) });
  return q && swap(h, "in", j, q);
}

/** All the furniture of a room in the same style; what wouldn't fit any more stays as it is. */
export function restyleRoom(h: House, n: number, s: number): Change | null {
  const a = h.rooms[n];
  if (!a) return null;
  let house = h;
  h.items.forEach((o, j) => {
    if (Math.floor(o.x / ROOM) === a.x && Math.floor(o.y / ROOM) === a.y && (o.s ?? 0) !== s) house = restyle(house, j, s)?.house ?? house;
  });
  return house === h ? null : { house };
}

/** One more piece, as near as can be to `near` (its middle). `stored`: one that had been put away. */
export function addPiece(h: House, where: Where, k: string, near: Cell, gate: Cell, stored?: number, step = FINE, like: Partial<Placed> = {}): Change | null {
  const list = listOf(where);
  if (h[list].length >= (where === "in" ? MAX_ITEMS : MAX_YARD)) return null;
  const from = stored === undefined ? h[storeOf(where)].findIndex((o) => o.k === k && (o.s ?? 0) === (like.s ?? 0) && o.n === like.n) : stored;
  const kept = h[storeOf(where)][from];
  if (!kept && (!pieceOf(where, k)?.n || k === "tableau")) return null;
  const o: Placed = kept ? back(kept) : { k, x: 0, y: 0, c: 0, r: 0, ...like };
  const [w, d] = where === "in" ? sizeOf(o) : yardSizeOf(o);
  if (where === "in" && furniture(k)?.one && piecesOf(h).some((i) => i.k === k)) return null;
  const at: Cell = [near[0] - w / 2, near[1] - d / 2];
  const q = where === "in" ? nearestItem(o, h, at) : nearestYard(o, h, gate, at, step);
  if (!q) return null;
  return { house: { ...h, [list]: [...h[list], q], ...(kept ? { [storeOf(where)]: h[storeOf(where)].filter((_, i) => i !== from) } : {}) }, at: h[list].length };
}

/** Another one like this one, beside it: its colour, its turn. */
export function copyPiece(h: House, where: Where, j: number, gate: Cell, step = FINE): Change | null {
  const o = h[listOf(where)][j];
  if (!o) return null;
  const [w, d] = where === "in" ? sizeOf(o) : yardSizeOf(o);
  return addPiece(h, where, o.k, [o.x + w * 1.5, o.y + d / 2], gate, -1, step, { ...o });
}

export function removePiece(h: House, where: Where, j: number): Change | null {
  const o = h[listOf(where)][j];
  if (!o || o.k === WELL) return null;
  const house = { ...h, [listOf(where)]: h[listOf(where)].filter((p) => p !== o) };
  return where === "in" && KEPT.includes(o.k) ? { house: { ...house, store: [...h.store, o] } } : { house };
}

/** Puts everything away, in the garden, in the house or in one of its rooms: each piece remembers its place. */
export function tidy(h: House, where: Where, room?: number): Change | null {
  const a = room === undefined ? null : h.rooms[room];
  const goes = (o: Placed) => o.k !== WELL && (!a || (Math.floor(o.x / ROOM) === a.x && Math.floor(o.y / ROOM) === a.y));
  const gone = h[listOf(where)].filter(goes);
  if (!gone.length) return null;
  return { house: { ...h, [listOf(where)]: h[listOf(where)].filter((o) => !goes(o)), [storeOf(where)]: stash(h[storeOf(where)], gone) } };
}
/** What had been put away, back where it was or beside; `asleep`: what stays put away for now. */
export function installStore(h: House, where: Where, gate: Cell, asleep: (k: string, o: Placed) => boolean = () => false): Change | null {
  let house = h;
  // Largest first, rugs and terraces before what stands on them.
  const size = (o: Placed) => (pieceOf(where, o.k)?.flat ? 100 : 0) + (pieceOf(where, o.k)?.w ?? 1) * (pieceOf(where, o.k)?.d ?? 1);
  for (const o of h[storeOf(where)].filter((p) => !asleep(p.k, p)).sort((a, b) => size(b) - size(a))) {
    if (where === "in" && furniture(o.k)?.one && piecesOf(house).some((i) => i.k === o.k)) continue;
    if (house[listOf(where)].length >= (where === "in" ? MAX_ITEMS : MAX_YARD)) break;
    const q = where === "in" ? nearestItem(back(o), house) : nearestYard(o, house, gate);
    if (q) house = { ...house, [listOf(where)]: [...house[listOf(where)], q], [storeOf(where)]: house[storeOf(where)].filter((p) => p !== o) };
  }
  return house === h ? null : { house };
}
/** The same for the whole house: what comes from upstairs goes back there, once the staircase is back. Without one, it stays here. */
export function putBackAll(h: House, where: Where, up: boolean, gate: Cell, asleep: (k: string) => boolean): Change | null {
  if (where === "out") return installStore(h, where, gate, asleep);
  const here = onStorey(up, (v) => installStore(v, where, gate, (k, o) => asleep(k) || !!o.u))(h);
  const house = here?.house ?? h;
  const rest = onStorey(!!upstairs(house), (v) => installStore(v, where, gate, (k, o) => asleep(k) || !o.u))(house);
  return rest ?? here;
}
/** Forgets what is put away, but for what the house would bring back by itself and the feasts to come. */
export function emptyStore(h: House, where: Where, asleep: (k: string) => boolean = () => false): Change | null {
  const kept = h[storeOf(where)].filter((o) => KEPT.includes(o.k) || asleep(o.k));
  return kept.length === h[storeOf(where)].length ? null : { house: { ...h, [storeOf(where)]: kept } };
}

// ───────── The house itself ─────────

/** What moved in the garden to make room for the house, in words. */
function aside(before: House, after: House): string | undefined {
  const gone = after.ystore.length - before.ystore.length;
  if (gone > 0) return many(gone, "Un objet du jardin n'a plus de place : il t'attend dans « Rangés ».", "% objets du jardin n'ont plus de place : ils t'attendent dans « Rangés ».");
  const n = after.yard.filter((o, i) => o.x !== before.yard[i]?.x || o.y !== before.yard[i]?.y).length;
  return n ? many(n, "Un objet du jardin s'est décalé.", "% objets du jardin se sont décalés.") : undefined;
}
/** What goes along with the house, at its index in the garden: the terraces against it, and what stands on them. */
export function withHouse(h: House): number[] {
  const wider = (s: Shape): Shape => ({ ...s, w: s.w + 0.5, d: s.d + 0.5 });
  const touched = houseShapes(h).map(wider);
  const decks: Placed[] = [];
  for (let more = true; more; ) {
    const next = h.yard.filter((o) => garden(o.k)?.flat && !decks.includes(o) && touched.some((s) => overlaps(shapeOf(o), s)));
    decks.push(...next);
    touched.push(...next.map((o) => wider(shapeOf(o))));
    more = next.length > 0;
  }
  const on = (o: Placed) => !garden(o.k)?.flat && decks.some((d) => holds(shapeOf(d), shapeOf(o).x, shapeOf(o).y));
  return h.yard.flatMap((o, i) => (decks.includes(o) || on(o) ? [i] : []));
}
/** The garden once the house has gone from `h` to `to`: its terraces have followed, turned with it. */
function followed(h: House, to: House): Placed[] {
  const along = withHouse(h);
  const middle = (a: House): Cell => {
    const [w, d] = a.hr % 2 ? spanOf(a).reverse() : spanOf(a);
    return [a.hx + w! / 2, a.hy + d! / 2];
  };
  const [from, there] = [middle(h), middle(to)];
  const turns = (to.hr - h.hr + 4) % 4;
  return h.yard.map((o, i) => {
    if (!along.includes(i)) return o;
    const s = shapeOf(o);
    let [dx, dy] = [s.x - from[0], s.y - from[1]];
    for (let n = 0; n < turns; n++) [dx, dy] = [-dy, dx];
    const q = { ...o, r: (o.r + turns) % 4 };
    const [w, d] = yardSizeOf(q);
    return { ...q, x: there[0] + dx - w / 2, y: there[1] + dy - d / 2 };
  });
}
/** The house near this place, turned that way, and the garden out of its way. */
function stand(h: House, [x, y]: Cell, hr: number, gate: Cell): Change | null {
  let best: { d: number; at: Cell } | null = null;
  for (let n = 0; n < PLOT * PLOT; n++) {
    const at: Cell = [n % PLOT, Math.floor(n / PLOT)];
    const d = Math.hypot(at[0] - x, at[1] - y);
    if ((!best || d < best.d) && houseFits({ ...h, hx: at[0], hy: at[1], hr }, gate)) best = { d, at };
  }
  if (!best) return null;
  const stood: House = { ...h, hx: best.at[0], hy: best.at[1], hr };
  stood.yard = followed(h, stood);
  const house = { ...stood };
  settle(house, gate);
  return { house, note: aside(stood, house) };
}
export const moveHouse = (h: House, to: Cell, gate: Cell) => stand(h, [Math.round(to[0]), Math.round(to[1])], h.hr, gate);

/** A quarter turn on itself. */
export function turnHouse(h: House, gate: Cell): Change | null {
  const [w, d] = h.hr % 2 ? spanOf(h).reverse() : spanOf(h);
  const at: Cell = [h.hx + (w! - d!) / 2, h.hy + (d! - w!) / 2];
  for (const turn of [1, 2, 3]) {
    const done = stand(h, at, (h.hr + turn) % 4, gate);
    if (done) return done;
  }
  return null;
}

/**
 * Other rooms: those that stay keep their place, or move with what they hold; the furniture of the others is put
 * away. Outside, the rooms that stay don't move: `stood` is where each of them stands now, in the order of `before.rooms`.
 */
export function setRooms(before: House, cells: Cell[], gate: Cell, stood: Shape[] = houseShapes(before)): Change | null {
  if (!cells.length || cells.length > MAX_ROOMS) return null;
  const spare = before.rooms.filter((a) => !cells.some(([x, y]) => a.x === x && a.y === y));
  const from = new Map<Room, Cell>();
  const rooms = cells.map(([x, y], j): Room => {
    const same = roomAt(before, x, y);
    const a = same ?? spare.shift();
    const room: Room = a ? { ...a, x, y } : { x, y, t: "chambre", w: (before.rooms[0]!.w + j * 3) % FIRST_INSIDE, f: before.rooms[0]!.f };
    if (a) from.set(room, [a.x, a.y]);
    return room;
  });
  const items: Placed[] = [];
  const store = [...before.store];
  for (const o of before.items) {
    const [x, y] = [Math.floor(o.x / ROOM), Math.floor(o.y / ROOM)];
    const room = rooms.find((a) => from.get(a)?.[0] === x && from.get(a)?.[1] === y);
    if (room) items.push({ ...o, x: o.x + (room.x - x) * ROOM, y: o.y + (room.y - y) * ROOM });
    else store.push(o);
  }
  // The low walls and the doors one made stay with the rooms that haven't moved.
  const stays = (x: number, y: number) => {
    const c: Cell = [Math.floor(x / ROOM), Math.floor(y / ROOM)];
    const room = rooms.find((a) => a.x === c[0] && a.y === c[1]);
    return !!room && from.get(room)?.[0] === c[0] && from.get(room)?.[1] === c[1];
  };
  const holds = (c: string) => sidesOf(readLine(c)).every(([x, y]) => stays(x, y));
  const h: House = {
    ...before,
    rooms,
    items,
    store,
    ...(before.walls ? { walls: before.walls.filter(holds) } : {}),
    ...(before.gaps ? { gaps: before.gaps.filter(holds) } : {}),
  };
  const anchor = rooms.findIndex((a) => from.get(a)?.[0] === a.x && from.get(a)?.[1] === a.y);
  if (anchor >= 0) {
    const was = stood[before.rooms.findIndex((a) => a.x === rooms[anchor]!.x && a.y === rooms[anchor]!.y)]!;
    const is = houseShapes(h)[anchor]!;
    h.hx += was.x - is.x;
    h.hy += was.y - is.y;
  }
  const lost = store.length - before.store.length + reseat(h);
  if (!settle(h, gate)) return null;
  return { house: h, note: lost > 0 ? many(lost, "Un meuble n'a plus de place : il t'attend dans « Rangés ».", "% meubles n'ont plus de place : ils t'attendent dans « Rangés ».") : aside(before, h) };
}

/** As lists of things that may be alike: `a` without what `b` has. */
function less(a: string[], b: string[]): string[] {
  const left = [...b];
  return a.filter((x) => {
    const i = left.indexOf(x);
    if (i >= 0) left.splice(i, 1);
    return i < 0;
  });
}
/** The rooms and the walls of a floor, as `mine` and `theirs` changed them. */
function mergeFloor(base: Storey, mine: Storey, theirs: Storey): Pick<Storey, "rooms" | "walls" | "gaps"> {
  const h: Pick<Storey, "rooms" | "walls" | "gaps"> = {
    rooms: theirs.rooms.map((a) => {
      const [was, is] = [roomAt(base, a.x, a.y), roomAt(mine, a.x, a.y)];
      return is ? mergePanes(was, is, mergePaint(was, is, { ...a, t: is.t === was?.t ? a.t : is.t })) : a;
    }),
  };
  for (const k of ["walls", "gaps"] as const) {
    const lines = (x: Storey) => (x[k] ?? []).map((c) => lineKey(readLine(c)));
    const gone = less(lines(base), lines(mine));
    const all = [...new Set([...lines(theirs), ...less(lines(mine), lines(base))])].filter((c) => !gone.includes(c));
    if (all.length || theirs[k]) h[k] = all;
  }
  return h;
}
/**
 * Two people of the same home decorated at once, or what one did couldn't be saved in time: `mine` and `theirs` both
 * started from `base`. What each of them changed is kept; where they touched the same thing, mine stays.
 */
export function mergeHouses(base: House, mine: House, theirs: House, gate: Cell): House {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  if (same(base, theirs)) return mine;
  if (same(base, mine)) return theirs;
  const plan = (h: Storey) => h.rooms.map((a) => `${a.x},${a.y}`).sort();
  // The furniture is counted from the first room: with other rooms, the two can't be told apart piece by piece.
  if (!same(plan(mine), plan(theirs))) return same(plan(base), plan(mine)) ? theirs : mine;
  const h: House = { ...theirs };
  for (const k of ["clad", "wall", "fr", "win", "lv", "roof", "sh", "fence", "lights", "dogs", "cats", "fish"] as const) if (!same(base[k], mine[k])) Object.assign(h, { [k]: mine[k] });
  if (base.hx !== mine.hx || base.hy !== mine.hy || base.hr !== mine.hr) Object.assign(h, { hx: mine.hx, hy: mine.hy, hr: mine.hr });
  Object.assign(h, mergeFloor(base, mine, theirs));
  if (mine.top || theirs.top) {
    const none: Storey = { rooms: [], items: [] };
    const [b, m, o] = [base.top ?? none, mine.top ?? none, theirs.top ?? none];
    h.top = { items: [], ...mergeFloor(b, m, same(plan(m), plan(o)) ? o : m.rooms.length ? { ...o, rooms: m.rooms } : o) };
  }
  // What is out and what is put away together: a piece put away by one and moved by the other is still one piece.
  for (const [out, away] of [["items", "store"], ["yard", "ystore"]] as const) {
    const above = (x: House) => (out === "items" ? (x.top?.items ?? []).filter((o) => o.k !== WELL) : []);
    const tagged = (x: House) => [...x[out].map((o) => "o" + JSON.stringify(o)), ...above(x).map((o) => "u" + JSON.stringify(o)), ...x[away].map((o) => "s" + JSON.stringify(o))];
    const [b, m, t] = [tagged(base), tagged(mine), tagged(theirs)];
    const list = [...t];
    const theirsOwn = less(t, b);
    const pieceOf = (s: string) => JSON.parse(s.slice(1)) as Placed;
    for (const gone of less(b, m)) {
      const other = list.includes(gone) ? gone : theirsOwn.find((s) => pieceOf(s).k === pieceOf(gone).k && list.includes(s));
      if (other) list.splice(list.indexOf(other), 1);
    }
    list.push(...less(m, b));
    h[out] = list.filter((s) => s[0] === "o").map(pieceOf);
    h[away] = list.filter((s) => s[0] === "s").map(pieceOf);
    if (out === "items" && h.top) h.top = { ...h.top, items: list.filter((s) => s[0] === "u").map(pieceOf) };
  }
  reseat(h);
  return settle(h, gate) ? storey(h).house : mine;
}

/** Everything one room to the east, or to the south: to build to the west or to the north of the first ones. */
function pushed(h: House, dx: number, dy: number): House {
  if (!dx && !dy) return h;
  const along = (c: string) => {
    const [o, x, y] = readLine(c);
    return lineKey([o, x + dx * ROOM, y + dy * ROOM]);
  };
  return {
    ...h,
    rooms: h.rooms.map((a) => ({ ...a, x: a.x + dx, y: a.y + dy })),
    items: h.items.map((o) => ({ ...o, x: o.x + dx * ROOM, y: o.y + dy * ROOM })),
    ...(h.walls ? { walls: h.walls.map(along) } : {}),
    ...(h.gaps ? { gaps: h.gaps.map(along) } : {}),
    ...(h.top ? { top: { rooms: h.top.rooms.map((a) => ({ ...a, x: a.x + dx, y: a.y + dy })), items: h.top.items.map((o) => ({ ...o, x: o.x + dx * ROOM, y: o.y + dy * ROOM })), ...(h.top.walls ? { walls: h.top.walls.map(along) } : {}), ...(h.top.gaps ? { gaps: h.top.gaps.map(along) } : {}) } } : {}),
  };
}

/** Where a room can be added; -1 is to the west or to the north of the first ones. */
export function roomSpots(h: Pick<House, "rooms">): Cell[] {
  if (h.rooms.length >= MAX_ROOMS) return [];
  const [w, d] = [Math.max(...h.rooms.map((a) => a.x + 1)), Math.max(...h.rooms.map((a) => a.y + 1))];
  const out: Cell[] = [];
  for (let y = d < GRID[1] ? -1 : 0; y < GRID[1]; y++)
    for (let x = w < GRID[0] ? -1 : 0; x < GRID[0]; x++) if (!roomAt(h, x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => roomAt(h, x + a!, y + b!))) out.push([x, y]);
  return out;
}
export function addRoom(h: House, x: number, y: number, gate: Cell): Change | null {
  if (!roomSpots(h).some((c) => c[0] === x && c[1] === y)) return null;
  const [dx, dy] = [x < 0 ? 1 : 0, y < 0 ? 1 : 0];
  const base = pushed(h, dx, dy);
  const done = setRooms(base, [...base.rooms.map((a): Cell => [a.x, a.y]), [x + dx, y + dy]], gate, houseShapes(h));
  return done && { ...done, at: base.rooms.length };
}
export function removeRoom(h: House, n: number, gate: Cell): Change | null {
  const left = h.rooms.filter((_, i) => i !== n);
  if (!left.length || !joined(left)) return null;
  const [dx, dy] = [Math.min(...left.map((a) => a.x)), Math.min(...left.map((a) => a.y))];
  const lost = { ...h, rooms: left, items: h.items.filter((o) => cellsOf(o).every(([x, y]) => roomAt({ rooms: left }, Math.floor(x / ROOM), Math.floor(y / ROOM)))) };
  const away = h.items.filter((o) => !lost.items.includes(o));
  const base = pushed(lost, -dx, -dy);
  const done = setRooms({ ...base, store: [...h.store, ...away] }, base.rooms.map((a): Cell => [a.x, a.y]), gate, houseShapes(h).filter((_, i) => i !== n));
  if (!done) return null;
  return { house: done.house, note: away.length ? many(away.length, "Son meuble t'attend dans « Rangés ».", "Ses % meubles t'attendent dans « Rangés ».") : done.note };
}
/** All the rooms hold together. */
export function joined(rooms: Pick<Room, "x" | "y">[]): boolean {
  const seen = rooms.slice(0, 1);
  for (const a of seen) for (const b of rooms) if (!seen.includes(b) && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) seen.push(b);
  return seen.length === rooms.length;
}

/** Another use, other colours. The living rooms run into one another, the others have walls: the furniture may have to move. */
/** What this room is. */
export function setRoom(before: House, n: number, t: Room["t"], gate: Cell): Change | null {
  if (!before.rooms[n]) return null;
  const h: House = { ...before, rooms: before.rooms.map((a, i) => (i === n ? { ...a, t } : a)) };
  if (t === before.rooms[n].t) return { house: h, at: n };
  const lost = reseat(h);
  // Upstairs, nothing moves on the plot.
  if (!h.over && !settle(h, gate)) return null;
  return { house: h, at: n, note: lost ? many(lost, "Un meuble n'a plus de place : il t'attend dans « Rangés ».", "% meubles n'ont plus de place : ils t'attendent dans « Rangés ».") : undefined };
}
/** As many as a house may keep (domain/read.ts). */
const MAX_WALLS = 300;
/**
 * Puts up walls on these lines, or takes them down. Those that would shut a place in, or cut through a piece of
 * furniture, are left out, and why is said; null when nothing is left to do.
 */
export function setWalls(before: House, lines: Line[], up: boolean): Change | null {
  const all = new Set(innerLines(before).map(lineKey));
  const stairs = before.items.find((o) => o.k === STAIRS);
  const across = new Set([...before.items.filter((o) => onFloor(o.k)).flatMap(acrossOf), ...(stairs ? [lineOf(footOf(stairs), stairCells(stairs)[0]!)] : [])].map(lineKey));
  let h = before;
  let note: string | undefined;
  for (const line of lines) {
    const k = lineKey(line);
    if (!all.has(k) || walling(h)(line) === up) continue;
    if (up && across.has(k)) {
      note = "Un meuble est en travers : déplace-le d'abord.";
      continue;
    }
    const but = (list: string[] = []) => list.filter((c) => lineKey(readLine(c)) !== k);
    const first = walledFirst(h, line);
    const next: House = { ...h, walls: [...but(h.walls), ...(up && !first ? [k] : [])], gaps: [...but(h.gaps), ...(!up && first ? [k] : [])] };
    if (up && shutCells(next) > shutCells(h)) {
      note = "Il faut laisser un passage : ce bout de mur fermerait tout.";
      continue;
    }
    if (next.walls!.length > MAX_WALLS || next.gaps!.length > MAX_WALLS) {
      note = "Ça fait déjà beaucoup de murs !";
      break;
    }
    h = next;
  }
  return h === before && !note ? null : { house: h, note };
}
/** The walls and the doors of the plan again; what stood in an opening moves aside. */
export function firstWalls(before: House): Change | null {
  if (!before.walls?.length && !before.gaps?.length) return null;
  const h: House = { ...before, walls: [], gaps: [] };
  const lost = reseat(h);
  return { house: h, note: lost ? many(lost, "Un meuble n'a plus de place : il t'attend dans « Rangés ».", "% meubles n'ont plus de place : ils t'attendent dans « Rangés ».") : undefined };
}
/** Puts in the room what such a room usually holds, around what is there. */
export function furnishRoom(before: House, n: number): Change | null {
  const h: House = { ...before, items: [...before.items] };
  const a = h.rooms[n];
  if (!a || h.items.length > MAX_ITEMS - 8) return null;
  return furnish(h, a, (a.w + n) % PIECE_COLORS.length) ? { house: h, at: n } : null;
}

export type Style = Pick<House, "clad" | "wall" | "fr" | "win" | "lv" | "roof" | "sh" | "fence" | "lights">;
export const dress = (h: House, set: Partial<Style>): Change => ({ house: { ...h, ...set } });

/** The dogs of the house. The first one gets its basket. */
export function setDogs(before: House, dogs: Dog[]): Change {
  const h: House = { ...before, dogs: dogs.slice(0, MAX_DOGS) };
  if (h.dogs.length && ![...piecesOf(h), ...h.store].some((o) => o.k === "panier")) {
    const [w, d] = [Math.max(...h.rooms.map((a) => a.x + 1)) * ROOM, Math.max(...h.rooms.map((a) => a.y + 1)) * ROOM];
    const q = nearestItem({ k: "panier", x: 0, y: 0, c: 9, r: 0 }, h, [w / 2, d / 2]);
    if (q) h.items = [...h.items, q];
  }
  return { house: h };
}

export const setCats = (h: House, cats: Pet[]): Change => ({ house: { ...h, cats: cats.slice(0, MAX_CATS) } });
/** The fish of the house. The first ones get their aquarium, or a bowl when there is only room for that. */
export function setFish(before: House, fish: Pet[]): Change | null {
  const h: House = { ...before, fish: fish.slice(0, MAX_FISH) };
  if (h.fish!.length && !piecesOf(h).some((o) => isTank(o.k))) {
    const [w, d] = [Math.max(...h.rooms.map((a) => a.x + 1)) * ROOM, Math.max(...h.rooms.map((a) => a.y + 1)) * ROOM];
    const q = ["aqua", "bocal"].map((k) => nearestItem({ k, x: 0, y: 0, c: 0, r: 0 }, h, [w / 2, d / 2])).find(Boolean);
    if (!q || h.items.length >= MAX_ITEMS) return null;
    h.items = [...h.items, q];
  }
  return { house: h };
}

/** What stands on this cell of the plot: for a finger that misses something thin. */
export const yardAt = (h: House, x: number, y: number): number => {
  let best = -1;
  let least = 0.9;
  h.yard.forEach((o, j) => {
    const [w, d] = yardSizeOf(o);
    const far = Math.hypot(x - o.x - w / 2, y - o.y - d / 2) - Math.min(w, d) / 2;
    if (far < least) [best, least] = [j, far];
  });
  return best;
};
