import { FLOORS, INSIDE_COLORS, ROOM, roomCells, roomOf, sidesOf, walling, type Cell, type Floor, type House, type Line, type Room } from "./house";

/**
 * The colours inside: a floor for each cell, and for each of its four sides the wall one sees from there. They are
 * kept in the room of the plan the cell is in, but painted as one sees them: up to the walls one has built.
 */
/** The wall seen from this cell, looking north, east, south or west. */
export type Side = "n" | "e" | "s" | "w";
export type Face = [x: number, y: number, side: Side];
const SIDES: Side[] = ["n", "e", "s", "w"];
type Rooms = Pick<House, "rooms">;

const rank = ([x, y]: Cell) => (((y % ROOM) + ROOM) % ROOM) * ROOM + (((x % ROOM) + ROOM) % ROOM);
const read = (s: string, i: number) => parseInt(s[i]!, 36);
const write = (all: number[]) => all.map((v) => v.toString(36)).join("");
/** Without a floor painted by hand, that of a bathroom is tiled. */
const plainFloor = (a: Room) => (a.t === "bain" && a.f < 6 ? a.f + 6 : a.f);

export function floorAt(h: Rooms, c: Cell): number {
  const a = roomOf(h, c);
  return !a ? 0 : a.fs ? read(a.fs, rank(c)) : plainFloor(a);
}
export function wallAt(h: Rooms, [x, y, side]: Face): number {
  const a = roomOf(h, [x, y]);
  return !a ? 0 : a.ws ? read(a.ws, rank([x, y]) * 4 + SIDES.indexOf(side)) : a.w;
}
/** The colour of a floor in that cell. */
export const floorColor = (f: Floor, [x, y]: Cell) => (f.and && (x + y) % 2 ? f.and : f.c);

/** A room's own colour is that of most of it: what is built or opened there later takes it. */
const most = (all: number[]) => [...new Set(all)].map((v) => [v, all.filter((w) => w === v).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
const floorsOf = (h: Rooms, a: Room) => roomCells(a).map((c) => floorAt(h, c));
const wallsOf = (h: Rooms, a: Room) => roomCells(a).flatMap(([x, y]) => SIDES.map((s) => wallAt(h, [x, y, s])));

export function withFloors(a: Room, all: number[]): Room {
  const f = most(all);
  const plain = { ...a, f };
  delete plain.fs;
  return all.every((v) => v === plainFloor(plain)) ? plain : { ...plain, fs: write(all) };
}
export function withWalls(a: Room, all: number[]): Room {
  const w = most(all);
  const plain = { ...a, w };
  delete plain.ws;
  return all.every((v) => v === w) ? plain : { ...plain, ws: write(all) };
}
/** Each its own: what was painted by one, over what the other did elsewhere in the room. */
export function mergePaint(base: Room | undefined, mine: Room, theirs: Room): Room {
  const each = (of: (h: Rooms, a: Room) => number[]) => {
    const [b, m, t] = [base ?? theirs, mine, theirs].map((a) => of({ rooms: [a] }, a)) as [number[], number[], number[]];
    return t.map((v, i) => (m[i] === b[i] ? v : m[i]!));
  };
  return withWalls(withFloors(theirs, each(floorsOf)), each(wallsOf));
}

const known = (list: readonly unknown[], v: number) => Number.isInteger(v) && v >= 0 && v < list.length;
/** The same house when nothing changes. */
export function paintFloor(h: House, cells: Cell[], v: number): House {
  if (!known(FLOORS, v)) return h;
  const set = new Set(cells.map(String));
  const rooms = h.rooms.map((a) => {
    const was = floorsOf(h, a);
    const all = roomCells(a).map((c, i) => (set.has(String(c)) ? v : was[i]!));
    return all.some((w, i) => w !== was[i]) ? withFloors(a, all) : a;
  });
  return rooms.some((a, i) => a !== h.rooms[i]) ? { ...h, rooms } : h;
}
export function paintWalls(h: House, faces: Face[], v: number): House {
  if (!known(INSIDE_COLORS, v)) return h;
  const set = new Set(faces.map(String));
  const rooms = h.rooms.map((a) => {
    const was = wallsOf(h, a);
    const all = roomCells(a).flatMap(([x, y], i) => SIDES.map((s, j) => (set.has(String([x, y, s])) ? v : was[i * 4 + j]!)));
    return all.some((w, i) => w !== was[i]) ? withWalls(a, all) : a;
  });
  return rooms.some((a, i) => a !== h.rooms[i]) ? { ...h, rooms } : h;
}
export const facesOf = (cells: Cell[]): Face[] => cells.flatMap(([x, y]) => SIDES.map((s): Face => [x, y, s]));
export const allCells = (h: Rooms): Cell[] => h.rooms.flatMap(roomCells);

/** A door is at most that wide. */
const DOOR = 2;
/**
 * The room this cell is in, as one sees it: everything around it up to the walls. A door is an end too: a gap of two
 * cells at most in a wall that goes on beyond it, or stops at another wall.
 */
export function areaOf(h: Pick<House, "rooms" | "walls" | "gaps">, from: Cell): Cell[] {
  if (!roomOf(h, from)) return [];
  const shut = walling(h);
  const wall = (l: Line) => {
    const [p, q] = sidesOf(l).map((c) => !!roomOf(h, c));
    return p !== q || (!!p && shut(l));
  };
  const along = ([o, x, y]: Line, n: number): Line => (o === "v" ? [o, x, y + n] : [o, x + n, y]);
  /** Something stands across the end of this line, on one side of it or the other: before it (0), or after it (1). */
  const across = ([o, x, y]: Line, end: 0 | 1) => (o === "v" ? [wall(["h", x - 1, y + end]), wall(["h", x, y + end])] : [wall(["v", x + end, y - 1]), wall(["v", x + end, y])]);
  const door = (l: Line) => {
    let [a, b] = [0, 0];
    while (!wall(along(l, a - 1)) && !across(along(l, a), 0).some(Boolean) && b - a < DOOR) a--;
    while (!wall(along(l, b + 1)) && !across(along(l, b), 1).some(Boolean) && b - a < DOOR) b++;
    if (b - a >= DOOR) return false;
    // Across a corridor, the walls go on past the line on both sides: that isn't a door, even where another wall starts behind.
    const jamb = (end: Line, next: Line, side: 0 | 1) => wall(next) && !across(end, side).every(Boolean);
    return jamb(along(l, a), along(l, a - 1), 0) || jamb(along(l, b), along(l, b + 1), 1);
  };
  const key = String;
  const seen = new Set([key(from)]);
  const queue: Cell[] = [from];
  for (const [x, y] of queue)
    for (const [l, n] of [
      [["v", x, y], [x - 1, y]],
      [["v", x + 1, y], [x + 1, y]],
      [["h", x, y], [x, y - 1]],
      [["h", x, y + 1], [x, y + 1]],
    ] as [Line, Cell][]) {
      if (seen.has(key(n)) || !roomOf(h, n) || wall(l) || door(l)) continue;
      seen.add(key(n));
      queue.push(n);
    }
  return queue;
}
