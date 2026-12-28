import type { Change } from "./edit";
import { acrossOf, FIRST_INSIDE, fits, lineKey, mainBlock, nearestItem, onFloor, openRooms, readLine, roomAt, roomOf, ROOM, sidesOf, stairCells, STAIRS, WELL, type House, type Placed, type Room, type Storey } from "./house";

/**
 * The floor above. It is a house of its own as far as the rules go (`upstairs`): the same gestures furnish it, paint it
 * and build its walls. Its rooms are those over the main block, and it is there as long as a staircase leads to it:
 * without one, its furniture is put away and its rooms keep their colours, for the day there is a staircase again.
 */

/** Put away rather than thrown out: the house would bring them back by itself. */
export const KEPT = ["tableau", "liege", "lit", "berceau", "panier"];
/** Put away more than this, and the oldest go: the catalogue has them all. */
const MAX_STORE = 150;
export const stash = (store: Placed[], more: Placed[]) => {
  const all = [...store, ...more];
  let over = all.length - MAX_STORE;
  return all.filter((o) => KEPT.includes(o.k) || over-- <= 0);
};

/** What no longer stands anywhere after the walls have moved: the nearest place, or put away. */
export function reseat(h: House): number {
  let away = 0;
  const all = h.items;
  const well = all.filter((o) => o.k === WELL);
  h.items = well;
  // Those that still fit where they are come first, so that they stay.
  const still = all.filter((o) => fits(o, { ...h, items: all }));
  const open = h.rooms.length;
  const back = new Map<Placed, Placed>(well.map((o) => [o, o]));
  for (const o of [...still, ...all.filter((p) => !still.includes(p))]) {
    if (o.k === WELL) continue;
    const here = fits(o, h) && (!onFloor(o.k) || openRooms(h, o) >= Math.min(open, openRooms(h)));
    const q = here ? o : nearestItem(o, h);
    if (q && Math.hypot(q.x - o.x, q.y - o.y) <= ROOM) {
      back.set(o, q);
      h.items = [...h.items, q];
    } else {
      h.store = [...h.store, o];
      away++;
    }
  }
  h.items = all.flatMap((o) => back.get(o) ?? []);
  return away;
}

/** The floor above seen as a house, or null when nothing leads there. */
export function upstairs(h: House): House | null {
  if (h.top?.items[0]?.k !== WELL) return null;
  const { top, walls: _w, gaps: _g, ...rest } = h;
  return { ...rest, ...top, over: h.items };
}
/** The house once its floor above has become `v`. */
function under(h: House, v: House): House {
  const from = new Set(h.store);
  return {
    ...h,
    store: v.store.map((o) => (from.has(o) || o.u ? o : { ...o, u: 1 as const })),
    top: { rooms: v.rooms, items: v.items, ...(v.walls ? { walls: v.walls } : {}), ...(v.gaps ? { gaps: v.gaps } : {}) },
  };
}

const wellOf = ({ x, y, r, c, t, b, s }: Placed): Placed => ({ k: WELL, x, y, c, r, ...(t === undefined ? {} : { t }), ...(b === undefined ? {} : { b }), ...(s === undefined ? {} : { s }) });
/** A room nobody has touched: a bedroom, or an open study where the staircase arrives. */
function fresh(h: House, x: number, y: number, stairs: Placed): Room {
  const below = roomAt(h, x, y)!;
  const [u, v] = stairCells(stairs).at(-1)!;
  return { x, y, t: Math.floor(u / ROOM) === x && Math.floor(v / ROOM) === y ? "coin" : "chambre", w: below.w % FIRST_INSIDE, f: below.f % 4 };
}

/**
 * The same house, its floor above following what happened below: the staircase came, moved or left, the main block grew
 * or shrank, the house has one storey again. `lost`: how many pieces from upstairs had to be put away.
 */
export function storey(h: House): { house: House; lost: number } {
  const stairs = h.lv === 2 ? h.items.find((o) => o.k === STAIRS) : undefined;
  if (!stairs) {
    const alone = h.items.filter((o) => o.k === STAIRS);
    const left = (h.top?.items ?? []).filter((o) => o.k !== WELL);
    if (!alone.length && !h.top?.items.length) return { house: h, lost: 0 };
    return { house: { ...h, items: h.items.filter((o) => o.k !== STAIRS), store: stash(h.store, [...alone, ...left.map((o) => ({ ...o, u: 1 as const }))]), ...(h.top ? { top: { ...h.top, items: [] } } : {}) }, lost: left.length };
  }
  const was: Storey = h.top ?? { rooms: [], items: [] };
  const b = mainBlock(h.rooms);
  const rooms = Array.from({ length: b.w * b.d }, (_, n) => [b.x + (n % b.w), b.y + Math.floor(n / b.w)] as const).map(([x, y]) => roomAt(was, x, y) ?? fresh(h, x, y, stairs));
  const well = wellOf(stairs);
  const settled = JSON.stringify(was.items[0]) === JSON.stringify(well) && rooms.length === was.rooms.length && rooms.every((a) => was.rooms.includes(a));
  if (settled) return { house: h, lost: 0 };
  const stands = (c: string) => sidesOf(readLine(c)).every((cell) => !!roomOf({ rooms }, cell));
  // A wall never crosses the well: it is taken down.
  const across = new Set(acrossOf(well).map(lineKey));
  const top: Storey = {
    rooms,
    items: [well, ...was.items.filter((o) => o.k !== WELL)],
    ...(was.walls ? { walls: was.walls.filter((c) => stands(c) && !across.has(lineKey(readLine(c)))) } : {}),
    ...(was.gaps ? { gaps: was.gaps.filter(stands) } : {}),
  };
  const v = upstairs({ ...h, top })!;
  const lost = reseat(v);
  return { house: under(h, v), lost };
}
export const withStorey = (h: House): House => storey(h).house;

/** Is the floor above as the staircase and the main block want it? For what comes from a browser: the rest is checked like a house. */
export const soundStorey = (h: House): boolean => {
  if (storey(h).house !== h) return false;
  const v = upstairs(h);
  return !v || v.items.slice(1).every((o) => o.k !== WELL && o.k !== STAIRS && fits(o, v, true));
};

/** A gesture made on this floor, on the whole house: what it changes below is followed above. */
export const onStorey =
  (up: boolean, make: (h: House) => Change | null) =>
  (h: House): Change | null => {
    const from = up ? upstairs(h) : h;
    const done = from && make(from);
    if (!done) return null;
    if (done.house === from) return { ...done, house: h };
    const { house, lost } = storey(up ? under(h, done.house) : done.house);
    return { ...done, house, note: done.note ?? (lost ? (lost === 1 ? "Un meuble de l'étage n'a plus de place : il t'attend dans « Rangés »." : `${lost} meubles de l'étage n'ont plus de place : ils t'attendent dans « Rangés ».`) : undefined) };
  };
/** How many pieces would be put away if nothing led upstairs any more. */
export const heldAbove = (h: House): number => (h.top?.items ?? []).filter((o) => o.k !== WELL).length;
