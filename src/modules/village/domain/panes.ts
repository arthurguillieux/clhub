import type { Change } from "./edit";
import { movePiece } from "./edit";
import { cellsOf, doorRoom, ROOM, roomAt, roomOf, WELL, type Cell, type House, type Placed, type Room } from "./house";
import type { Face, Side } from "./paint";

/**
 * The windows. Each outer wall of a room has one, two cells wide: where it goes by itself, where one has put it, or
 * nowhere. Kept in the room, a sign for each of its walls (north, east, south, west): « . » by itself, « - » none, else
 * how many cells along the wall, from the west or from the north. One sees it from inside, and from the street.
 */
const SIDES: Side[] = ["n", "e", "s", "w"];
const LAST = ROOM - 2;
const BY_ITSELF = "....";
export const PANES = /^[.\-0-4]{4}$/;
type Home = Pick<House, "rooms"> & { items?: Placed[]; win?: number };
type Panes = Pick<Room, "wn">;

const signOf = (a: Panes, side: Side) => (a.wn ?? BY_ITSELF)[SIDES.indexOf(side)]!;
const withSign = (a: Room, side: Side, sign: string): Room => {
  const all = [...(a.wn ?? BY_ITSELF)];
  all[SIDES.indexOf(side)] = sign;
  const { wn: _was, ...plain } = a;
  return all.join("") === BY_ITSELF ? plain : { ...plain, wn: all.join("") };
};
/** Where one has put it: null for none, undefined when nobody touched it. */
export const wantedPane = (a: Panes, side: Side) => {
  const s = signOf(a, side);
  return s === "." ? undefined : s === "-" ? null : Number(s);
};

const beyond = (a: Room, side: Side): Cell => [a.x + (side === "e" ? 1 : side === "w" ? -1 : 0), a.y + (side === "s" ? 1 : side === "n" ? -1 : 0)];
export const outer = (h: Pick<House, "rooms">, a: Room, side: Side) => !roomAt(h, ...beyond(a, side));
const across = (side: Side) => side === "n" || side === "s";
/** Two pieces stand in front of a window and never hide it: what hangs there does. */
const HIDES = /tableau|ardoise|biblio|chem|borne|armoire|frigo|sapin|lavabo|ecran|cadres|etagere|miroir|horloge|pothos/;
/** Curtains hang at a window: their number, -1 without any on this wall. */
const curtainsAt = (h: Home, a: Room, side: Side) =>
  side === "n" || side === "w" ? (h.items ?? []).findIndex((o) => o.k === "rideaux" && o.r === (side === "n" ? 0 : 3) && Math.floor(o.x / ROOM) === a.x && Math.floor(o.y / ROOM) === a.y) : -1;

/** Where the window of this wall is, seen from inside: behind its curtains, else the nearest free place from where one wants it. Null: none. */
export function paneAt(h: Home, a: Room, side: Side): number | null {
  const o = h.items?.[curtainsAt(h, a, side)];
  if (o) return across(side) ? o.x - a.x * ROOM : o.y - a.y * ROOM;
  const want = wantedPane(a, side);
  if (want === null) return null;
  const door = side === "s" && !h.items?.some((i) => i.k === WELL) && doorRoom(h) === a ? 2 : 0;
  if (side === "s" || side === "e") return Math.max(door, want ?? (door ? 3 : 2));
  const hidden = new Set((h.items ?? []).filter((i) => HIDES.test(i.k)).flatMap((i) => cellsOf(i).map(String)));
  const free = (k: number) => [k, k + 1].every((j) => !hidden.has(String(across(side) ? [a.x * ROOM + j, a.y * ROOM] : [a.x * ROOM, a.y * ROOM + j])));
  const order = want === undefined ? (side === "n" ? [2, 3, 1, 4] : [2, 3, 1, 4, 0]) : [0, 1, 2, 3, 4].sort((p, q) => Math.abs(p - want) - Math.abs(q - want));
  return order.find(free) ?? null;
}

/** A wall is touched: its window comes there; touched itself, it goes. */
export function touchPane(h: House, [x, y, side]: Face): Change | null {
  const a = roomOf(h, [x, y]);
  if (!a || !outer(h, a, side)) return null;
  // Upstairs, they are plain windows whatever there is below.
  if (side === "s" && h.win === 2 && !h.over) return { house: h, note: "Les baies vitrées prennent tout ce mur : change d'ouvertures dans « Façade », dehors." };
  const now = paneAt(h, a, side);
  const j = across(side) ? x - a.x * ROOM : y - a.y * ROOM;
  const curtains = curtainsAt(h, a, side);
  const put = (sign: string, from = h): House => ({ ...from, rooms: from.rooms.map((r) => (r.x === a.x && r.y === a.y ? withSign(r, side, sign) : r)) });
  if (now !== null && (j === now || j === now + 1)) return curtains < 0 ? { house: put("-") } : { house: h, note: "Des rideaux y sont accrochés : retire-les d'abord." };
  const want = Math.min(LAST, now !== null && j > now + 1 ? j - 1 : j);
  if (curtains >= 0) {
    // Its curtains follow, or it stays.
    const to: Cell = across(side) ? [a.x * ROOM + want, a.y * ROOM] : [a.x * ROOM, a.y * ROOM + want];
    const moved = movePiece(h, "in", curtains, to, [0, 0])?.house;
    const o = moved?.items[curtains];
    return moved && o?.x === to[0] && o.y === to[1] ? { house: put(String(want), moved) } : { house: h, note: "Ses rideaux ne tiennent pas là : déplace-les d'abord." };
  }
  const house = put(String(want));
  const there = roomAt(house, a.x, a.y)!;
  return paneAt(house, there, side) === now ? { house: h, note: "La place est prise sur ce mur : déplace d'abord ce qui y est." } : { house };
}
export const panesMoved = (h: Pick<House, "rooms">) => h.rooms.some((a) => a.wn);
export const firstPanes = (h: House): Change => ({ house: { ...h, rooms: h.rooms.map(({ wn: _was, ...a }) => a) } });
/** Each its own: those moved by one, over what the other did elsewhere in the room. */
export function mergePanes(base: Panes | undefined, mine: Panes, theirs: Room): Room {
  return SIDES.reduce((a, side) => (signOf(mine, side) === signOf(base ?? theirs, side) ? a : withSign(a, side, signOf(mine, side))), theirs);
}

/** Seen from the street: how far from the middle of its wall, for a window `w` wide on a wall of two; to the right of whoever looks at a front. */
export function paneShift(a: Panes, side: Side, w: number, door = false): number | null {
  const want = wantedPane(a, side);
  if (want === null) return null;
  if (want === undefined) return door ? 0.48 : 0;
  const far = Math.max(0, 0.9 - w / 2);
  const off = (want + 1) / 3 - 1;
  return Math.min(far, Math.max(door ? 0.22 : -far, side === "s" || side === "w" ? off : -off));
}
