import { FURNITURE, furniture, garden, PIECE_COLORS, type Piece } from "./catalog";
import { heightOf } from "./heights";
import { diceOf, seedOf } from "./look";
import { PLOT } from "./lots";
import type { Pet } from "./pets";
import { holds, overlaps, slimmer, within, type Shape } from "./shape";

/**
 * A house: rooms of 6 × 6 cells inside, drawn 2 × 2 on its plot outside. Pure rules, shared by the server
 * (which refuses a house that breaks them), the 3D engine and the tests.
 */
export const ROOM = 6;
export const OUTSIDE = 2;
export const MAX_ROOMS = 10;

export const ROOM_KINDS = { salon: "Salon", cuisine: "Cuisine", chambre: "Chambre", bureau: "Bureau", jeux: "Salle de jeux", bain: "Salle de bain", cellier: "Dressing et cellier", coin: "Coin bureau", entree: "Entrée" } as const;
export type RoomKind = keyof typeof ROOM_KINDS;

export interface Room {
  x: number;
  y: number;
  /** Its kind, its walls' colour, its floor's. */
  t: RoomKind;
  w: number;
  f: number;
  /** Painted cell by cell (domain/paint.ts): a sign per cell for the floor, four per cell for the walls. None: all of it as above. */
  fs?: string;
  ws?: string;
  /** Where the window of each of its outer walls was put (domain/panes.ts). None: each where it goes by itself. */
  wn?: string;
}

/** Something placed: what, where, its colour, its quarter turns. In a garden, to the quarter of a cell and the eighth of a turn. */
export interface Placed {
  k: string;
  x: number;
  y: number;
  c: number;
  r: number;
  /** Whose trophies a board shows (a member's id). */
  w?: string;
  /** The game on an arcade cabinet's screen. */
  g?: string;
  /** Painted (PIECE_COLORS) and its wood (WOODS); none: as it comes. */
  t?: number;
  b?: number;
  /** Its style (STYLE_NAMES); none: « Classique ». */
  s?: number;
  /** A garden gnome: what it looks like (domain/gnomes.ts). */
  n?: string;
  /** Put away from upstairs: it goes back there. */
  u?: 1;
}
/** The floor above: its rooms are over the main block of the house (`mainBlock`), at the same cells; the first of its pieces is where the staircase arrives. */
export interface Storey {
  rooms: Room[];
  items: Placed[];
  walls?: string[];
  gaps?: string[];
}

export interface Dog {
  n: string;
  /** Its coat. */
  c: number;
}

export interface House {
  rooms: Room[];
  items: Placed[];
  yard: Placed[];
  /** Outside: cladding, wall colour, frames, openings, storeys, roof colour, roof shape, fence. */
  clad: number;
  wall: number;
  fr: number;
  win: number;
  lv: number;
  roof: number;
  sh: number;
  fence: number;
  /** Where it stands on its plot, and its quarter turns. */
  hx: number;
  hy: number;
  hr: number;
  dogs: Dog[];
  /** The cats, and the fish: none said, those the aquarium was drawn with (domain/pets.ts). */
  cats?: Pet[];
  fish?: Pet[];
  /** Strings of lights at Christmas. None said: those of before the chests, which all had them. */
  lights?: boolean;
  /** What had to be put away, kept for later. */
  store: Placed[];
  ystore: Placed[];
  /** Low walls of its own inside, « v,3,0 »: west of cell (3,0), « h,3,6 »: north of it; and what was opened in those between rooms, written the same (« 6,1 », without a letter: « v »). */
  walls?: string[];
  gaps?: string[];
  /** Upstairs, once a staircase leads there (domain/storey.ts). */
  top?: Storey;
  /** Never saved: this is the floor above, seen as a house; the pieces of the ground floor. */
  over?: Placed[];
}

export const WALL_COLORS = ["#f1ece0", "#322f30", "#565b69", "#b98350", "#7fb0dd", "#ea98a6", "#8fc1a9", "#ecd27a", "#a99be0", "#c76b4a", "#8a3d34", "#2f5d50"];
export const WALL_COLOR_NAMES = ["Blanc", "Noir", "Anthracite", "Bois naturel", "Bleu", "Rose", "Vert d'eau", "Jaune", "Lilas", "Terracotta", "Rouge brique", "Vert sapin"];
export const ROOF_COLORS = ["#b5402e", "#3f6b8f", "#5f7f4a", "#6d4a8a", "#3a3a46", "#c98a3a", "#262426"];
export const ROOF_COLOR_NAMES = ["Rouge", "Bleu", "Vert", "Violet", "Ardoise", "Ocre", "Noir"];
export const ROOF_SHAPES = ["Deux pans", "Plat", "Quatre pans", "Une pente"];
export const CLADDINGS = ["Enduit", "Bardage vertical", "Bardage horizontal", "Brique", "Pierre", "Tôle de container"];
export const FRAMES = ["#fbf7ee", "#232226", "#a5703f"];
export const FRAME_NAMES = ["Blanc", "Noir", "Bois"];
export const OPENINGS = ["Fenêtres", "Grandes fenêtres", "Baies vitrées au sud"];
export const FENCES = ["Aucune", "Barrière blanche", "Bois noir", "Haie"];
/** The first ten are those a house can start with; the others are only chosen. */
export const INSIDE_COLORS = [
  "#f3d9c0", "#bcd8c8", "#c9c3ea", "#f4c6cf", "#a9c9e6", "#f3e3a0", "#efebe2", "#7d8fb0", "#3d4a5c", "#d98f6a",
  "#ffffff", "#c9c4bb", "#2a2829", "#8fa58a", "#2f5446", "#2f6f7d", "#26335a", "#6b4a78", "#b8405e", "#8e2f33", "#d9a13b", "#a98467",
];
export const FIRST_INSIDE = 10;
export const INSIDE_NAMES = [
  "Pêche", "Vert d'eau", "Lilas", "Rose", "Bleu", "Jaune", "Blanc cassé", "Bleu gris", "Ardoise", "Terracotta",
  "Blanc", "Gris clair", "Noir", "Sauge", "Vert sapin", "Bleu canard", "Bleu nuit", "Prune", "Framboise", "Rouge brique", "Ocre", "Noisette",
];
export interface Floor {
  n: string;
  c: string;
  of: "wood" | "tiles" | "carpet";
  /** Every other tile. */
  and?: string;
}
/** The first six are those a house can start with: wood, and tiles of the same colours, which follow them, in a bathroom. */
export const FLOORS: Floor[] = [
  { n: "Chêne", c: "#c0905e", of: "wood" },
  { n: "Noyer", c: "#8a5f3f", of: "wood" },
  { n: "Sable", c: "#e0d2bb", of: "wood" },
  { n: "Gris bleu", c: "#7f8da3", of: "wood" },
  { n: "Bois sombre", c: "#4a3b34", of: "wood" },
  { n: "Vert gris", c: "#9fb09a", of: "wood" },
  { n: "Miel", c: "#c0905e", of: "tiles" },
  { n: "Brun", c: "#8a5f3f", of: "tiles" },
  { n: "Sable", c: "#e0d2bb", of: "tiles" },
  { n: "Gris bleu", c: "#7f8da3", of: "tiles" },
  { n: "Chocolat", c: "#4a3b34", of: "tiles" },
  { n: "Vert gris", c: "#9fb09a", of: "tiles" },
  { n: "Bois blanc", c: "#f2ede4", of: "wood" },
  { n: "Bois noir", c: "#2b2726", of: "wood" },
  { n: "Blanc", c: "#f6f4ef", of: "tiles" },
  { n: "Noir", c: "#2a292c", of: "tiles" },
  { n: "Terre cuite", c: "#c46f4c", of: "tiles" },
  { n: "Damier noir et blanc", c: "#f6f4ef", and: "#2a292c", of: "tiles" },
  { n: "Damier vert et blanc", c: "#f6f4ef", and: "#7fa48c", of: "tiles" },
  { n: "Crème", c: "#e8dcc6", of: "carpet" },
  { n: "Gris", c: "#8d8f98", of: "carpet" },
  { n: "Bleu nuit", c: "#33426d", of: "carpet" },
  { n: "Vert forêt", c: "#3c6650", of: "carpet" },
  { n: "Bordeaux", c: "#7f2f3f", of: "carpet" },
  { n: "Rose", c: "#dfa3ae", of: "carpet" },
];
export const PLANS: [name: string, rooms: [number, number][]][] = [
  ["Compacte", [[0, 0], [1, 0]]],
  ["Carrée", [[0, 0], [1, 0], [0, 1], [1, 1]]],
  ["Longère", [[0, 0], [1, 0], [2, 0]]],
  ["Containers, 5 modules", [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]],
  ["En L", [[0, 0], [1, 0], [2, 0], [0, 1]]],
  ["En U", [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]]],
  ["En T", [[0, 0], [1, 0], [2, 0], [1, 1]]],
  ["Grande", [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]],
  ["Très grande", [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]]],
];

export type Cell = [number, number];

/** The largest rectangle of rooms, the first one found: the main block, which alone has a storey. */
export function mainBlock(rooms: Pick<Room, "x" | "y">[]): { x: number; y: number; w: number; d: number } {
  const all = new Set(rooms.map((a) => `${a.x},${a.y}`));
  let best = { x: rooms[0]!.x, y: rooms[0]!.y, w: 1, d: 1 };
  const whole = (x: number, y: number, w: number, d: number) => Array.from({ length: w * d }, (_, n) => all.has(`${x + (n % w)},${y + Math.floor(n / w)}`)).every(Boolean);
  for (const { x, y } of rooms) for (let w = 1; w < 6; w++) for (let d = 1; d < 4; d++) if (w * d > best.w * best.d && whole(x, y, w, d)) best = { x, y, w, d };
  return best;
}

// ───────── The staircase ─────────

/** The staircase, and what is seen of it upstairs: the well one comes out of. */
export const STAIRS = "escalier";
export const WELL = "tremie";
/** Which way it climbs, for each quarter turn. */
export const CLIMBS: Cell[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** Its cells, from the first step to the landing; the landing is upstairs. */
export function stairCells(i: Placed): Cell[] {
  const [dx, dy] = CLIMBS[i.r % 4]!;
  return [...cellsOf(i)].sort((a, b) => a[0] * dx + a[1] * dy - b[0] * dx - b[1] * dy);
}
/** The cell in front of its first step, that stays free. */
export function footOf(i: Placed): Cell {
  const [[x, y]] = stairCells(i) as [Cell];
  const [dx, dy] = CLIMBS[i.r % 4]!;
  return [x - dx, y - dy];
}
const key = (c: Cell) => `${c[0]},${c[1]}`;

// ───────── Inside ─────────

export const roomAt = (h: Pick<House, "rooms">, x: number, y: number) => h.rooms.find((a) => a.x === x && a.y === y);
/** The room a cell is in. */
export const roomOf = (h: Pick<House, "rooms">, [x, y]: Cell) => (x < 0 || y < 0 ? undefined : roomAt(h, Math.floor(x / ROOM), Math.floor(y / ROOM)));
const OPEN: RoomKind[] = ["salon", "cuisine", "coin", "entree"];
/** The living rooms run into one another, without a wall. */
export const flowsInto = (a: Room | undefined, b: Room | undefined) => a === b || (!!a && !!b && OPEN.includes(a.t) && OPEN.includes(b.t));

const square = ([x, y]: Cell, side = 1): Shape => ({ x: x + side / 2, y: y + side / 2, w: side, d: side, r: 0 });
const turned = (p: Piece | undefined, r: number): [number, number] => (!p ? [1, 1] : Math.floor(r) % 2 ? [p.d, p.w] : [p.w, p.d]);
export const sizeOf = (i: Placed) => turned(furniture(i.k), i.r);
export const yardSizeOf = (i: Placed) => turned(garden(i.k), i.r);
const spread = (i: Placed, [w, d]: [number, number]): Cell[] => Array.from({ length: w * d }, (_, n) => [i.x + Math.floor(n / d), i.y + (n % d)] as Cell);
export const cellsOf = (i: Placed) => spread(i, sizeOf(i));
/** What a piece of the garden covers: a rectangle around its centre. */
export function shapeOf(i: Placed): Shape {
  const [w, d] = yardSizeOf(i);
  const p = garden(i.k);
  return { x: i.x + w / 2, y: i.y + d / 2, w: p?.w ?? 1, d: p?.d ?? 1, r: i.r };
}
/** Part of a piece: what it covers, from this height to that one. */
type Part = Shape & { from: number; to: number };
/** Its feet and what is above them; most pieces are in one part. */
export function partsOf(i: Placed): Part[] {
  const s = shapeOf(i);
  const p = garden(i.k);
  const to = heightOf("out", i.k, 0, i.n);
  const [cos, sin] = [Math.cos((i.r * Math.PI) / 2), Math.sin((i.r * Math.PI) / 2)];
  const feet = (p?.feet ?? []).map(([x, y, w, d]) => {
    const [u, v] = [x + w / 2 - s.w / 2, y + d / 2 - s.d / 2];
    return { x: s.x + u * cos - v * sin, y: s.y + u * sin + v * cos, w, d, r: i.r, from: 0, to };
  });
  return [...feet, { ...s, from: p?.over ?? 0, to }];
}
const meets = (a: Part, b: Part) => a.from < b.to && b.from < a.to && overlaps(a, b);
/** How high the ground is there: on a terrace, or not. */
export const deckAt = (h: Pick<House, "yard">, x: number, y: number) => Math.max(0, ...h.yard.map((o) => (garden(o.k)?.deck && holds(shapeOf(o), x, y) ? garden(o.k)!.deck! : 0)));
/** The stone before the front door: a mat lies on it. */
const STEP = 0.1;
/** How high a piece of the garden stands: on the terrace it is on. A mat lies over the edge rather than under it. */
export function risen(h: House, i: Placed): number {
  const p = garden(i.k);
  if (p?.deck) return 0;
  if (p?.flat) return Math.max(overlaps(slimmer(square(doorstep(h)[0]), 0.02), shapeOf(i)) ? STEP : 0, ...h.yard.map((o) => (garden(o.k)?.deck && overlaps(shapeOf(o), shapeOf(i)) ? garden(o.k)!.deck! : 0)));
  const under = p?.feet ? partsOf(i).filter((q) => !q.from) : [shapeOf(i)];
  return Math.min(...under.map((q) => deckAt(h, q.x, q.y)));
}
/** The cells of the plot it takes from those who walk. Something small only takes the one it stands on. */
export function yardCellsOf(i: Placed): Cell[] {
  const s = shapeOf(i);
  if (garden(i.k)?.feet) return partsOf(i).filter((p) => !p.from).map((p) => [Math.floor(p.x), Math.floor(p.y)]);
  if (s.w * s.d <= 1) return [[Math.floor(s.x), Math.floor(s.y)]];
  const far = Math.ceil(Math.hypot(s.w, s.d) / 2);
  const out: Cell[] = [];
  for (let x = Math.floor(s.x) - far; x <= s.x + far; x++) for (let y = Math.floor(s.y) - far; y <= s.y + far; y++) if (holds(s, x + 0.5, y + 0.5)) out.push([x, y]);
  return out;
}

/** The room of the front door: the southernmost, the entrance or the living room first. */
export function doorRoom(h: Pick<House, "rooms">): Room {
  const south = Math.max(...h.rooms.map((a) => a.y));
  const row = h.rooms.filter((a) => a.y === south);
  return row.find((a) => a.t === "entree") ?? row.find((a) => a.t === "salon") ?? row[0]!;
}
/** The cell one comes in by; upstairs, the landing. */
export function entryOf(h: Pick<House, "rooms"> & { items?: Placed[] }): Cell {
  const well = h.items?.find((o) => o.k === WELL);
  if (well) return stairCells(well).at(-1)!;
  const a = doorRoom(h);
  return [a.x * ROOM + 1, a.y * ROOM + 5];
}

/** It takes the floor from those who walk. */
export const onFloor = (k: string) => !furniture(k)?.flat && !furniture(k)?.wall;
/** Its back against one of the walls that stand to the ceiling: the northernmost ones, and the westernmost ones, turned that way. The others are cut low, to see inside. */
const hung = (i: Placed, h: Pick<House, "rooms">, cells: Cell[]) => {
  const [west, north] = [Math.min(...h.rooms.map((a) => a.x)) * ROOM, Math.min(...h.rooms.map((a) => a.y)) * ROOM];
  return cells.every(([x, y]) => (i.r === 0 ? y === north : i.r === 3 && x === west));
};

/**
 * Can this piece stand here: inside one room (or rooms that run into one another, or were opened by hand), on nothing
 * else, off the doormat. `kept`: it stood there before one could build walls, and may well lie across one.
 */
export function fits(i: Placed, h: House, kept = false): boolean {
  // It is where the staircase is: domain/storey.ts sees to it.
  if (i.k === WELL) return true;
  const cells = cellsOf(i);
  if (cells.some((c) => !roomOf(h, c))) return false;
  const across = acrossOf(i);
  const gaps = opened(h);
  if (across.some((l) => !flowsInto(...(sidesOf(l).map((c) => roomOf(h, c)) as [Room, Room])) && !gaps.has(lineKey(l)))) return false;
  if (furniture(i.k)?.flat) return true;
  if (!kept && h.walls?.length && !furniture(i.k)?.wall && across.some((l) => h.walls!.includes(lineKey(l)))) return false;
  const wall = !!furniture(i.k)?.wall;
  if (wall && !hung(i, h, cells)) return false;
  const entry = key(entryOf(h));
  // Something low slips under what hangs on a wall.
  const [low, high] = [furniture(i.k)?.over ?? 0, heightOf("in", i.k, i.s, i.n)];
  const inTheWay = (o: Placed) => !furniture(o.k)?.flat && low < heightOf("in", o.k, o.s, o.n) && (furniture(o.k)?.over ?? 0) < high;
  const taken = new Set(h.items.filter((o) => o !== i && inTheWay(o)).flatMap((o) => cellsOf(o).map(key)));
  if (cells.some((c) => (!wall && key(c) === entry) || taken.has(key(c)))) return false;
  if (i.k === STAIRS) return climbs(i, h);
  // Whoever comes down needs somewhere to put a foot.
  const stairs = wall ? undefined : h.items.find((o) => o !== i && o.k === STAIRS);
  return !stairs || !cells.some((c) => key(c) === key(footOf(stairs)));
}
/** A staircase needs a floor above, and a free cell before its first step. */
function climbs(i: Placed, h: House): boolean {
  if (h.lv !== 2 || h.over) return false;
  const b = mainBlock(h.rooms);
  if (!cellsOf(i).every(([x, y]) => x >= b.x * ROOM && y >= b.y * ROOM && x < (b.x + b.w) * ROOM && y < (b.y + b.d) * ROOM)) return false;
  const foot = footOf(i);
  return !!roomOf(h, foot) && !takenInside({ ...h, items: h.items.filter((o) => o !== i) }).has(key(foot)) && !walling(h)(lineOf(foot, stairCells(i)[0]!));
}

/** The line between two cells: « v », west of cell (x, y); « h », north of it. */
export type Line = [o: "v" | "h", x: number, y: number];
export const lineKey = ([o, x, y]: Line) => `${o},${x},${y}`;
export function readLine(s: string): Line {
  const p = s.split(",");
  return [p.length > 2 && p[0] === "h" ? "h" : "v", Number(p.at(-2)), Number(p.at(-1))];
}
/** The two cells it stands between. */
export const sidesOf = ([o, x, y]: Line): [Cell, Cell] => [o === "v" ? [x - 1, y] : [x, y - 1], [x, y]];
export const lineOf = (a: Cell, b: Cell): Line => [a[0] !== b[0] ? "v" : "h", Math.max(a[0], b[0]), Math.max(a[1], b[1])];
/** Between two rooms that don't run into one another there is a wall, and a door in its middle. */
export function walledFirst(h: Pick<House, "rooms">, line: Line): boolean {
  const [p, q] = sidesOf(line).map((c) => roomOf(h, c));
  if (p === q || flowsInto(p, q)) return false;
  const along = (line[0] === "v" ? line[2] : line[1]) % ROOM;
  return along !== 2 && along !== 3;
}
type Walled = Pick<House, "rooms" | "walls" | "gaps"> & { items?: Placed[] };
/** By hand, or because the staircase comes out there. */
const opened = (h: Walled) => new Set([...(h.gaps ?? []).map((g) => lineKey(readLine(g))), ...(h.items ?? []).filter((o) => o.k === WELL).flatMap((o) => acrossOf(o).map(lineKey))]);
/** Is there a wall on this line, by the plan or by hand. */
export function walling(h: Walled): (line: Line) => boolean {
  const walls = new Set(h.walls);
  const gaps = opened(h);
  return (line) => !gaps.has(lineKey(line)) && (walls.has(lineKey(line)) || walledFirst(h, line));
}
/** Every line of the house where a wall may stand: between two of its cells. */
export const innerLines = (h: Pick<House, "rooms">): Line[] =>
  h.rooms.flatMap(roomCells).flatMap(([x, y]) => ([["v", x, y], ["h", x, y]] as Line[]).filter((l) => !!roomOf(h, sidesOf(l)[0])));
/** From a cell to its neighbour: through no wall, or by a door. */
export function passage(h: House): (a: Cell, b: Cell) => boolean {
  const shut = walling(h);
  return (a, b) => !shut(lineOf(a, b));
}
/** The lines a piece lies across. */
export function acrossOf(i: Placed): Line[] {
  const cells = cellsOf(i);
  const mine = new Set(cells.map(key));
  return cells.flatMap(([x, y]) => ([["v", x, y], ["h", x, y]] as Line[]).filter((l) => mine.has(key(sidesOf(l)[0]))));
}

const takenInside = (h: House, more?: Placed) => new Set([...h.items, ...(more ? [more] : [])].filter((o) => onFloor(o.k)).flatMap((o) => cellsOf(o).map(key)));
/** The cells one can walk to from the front door, with one more piece or not. */
function reached(h: House, taken: Set<string>): Set<string> {
  const pass = passage(h);
  const queue: Cell[] = [entryOf(h)];
  const seen = new Set(queue.map(key));
  for (const a of queue)
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const n: Cell = [a[0] + dx, a[1] + dy];
      if (!seen.has(key(n)) && roomOf(h, n) && !taken.has(key(n)) && pass(a, n)) {
        seen.add(key(n));
        queue.push(n);
      }
    }
  return seen;
}
export const roomCells = (a: Pick<Room, "x" | "y">): Cell[] => Array.from({ length: ROOM * ROOM }, (_, n) => [a.x * ROOM + (n % ROOM), a.y * ROOM + Math.floor(n / ROOM)] as Cell);

/** How many free cells can't be reached from the front door, with one more piece or not. */
export function shutCells(h: House, more?: Placed): number {
  const taken = takenInside(h, more);
  const seen = reached(h, taken);
  return h.rooms.flatMap(roomCells).filter((c) => !taken.has(key(c)) && !seen.has(key(c))).length;
}
/** How many rooms one can walk into. */
export function openRooms(h: House, more?: Placed): number {
  const seen = reached(h, takenInside(h, more));
  return h.rooms.filter((a) => roomCells(a).some((c) => seen.has(key(c)))).length;
}
/** Would this piece close a way? Nothing is ever added by itself where it would. */
export const blocks = (i: Placed, h: House) => onFloor(i.k) && shutCells(h, i) > shutCells(h);

const put = (k: string, x: number, y: number, c = 0, r = 0, more: Partial<Placed> = {}): Placed => ({ k, x, y, c: c % PIECE_COLORS.length, r, ...more });

type Spot = [k: string, x: number, y: number, c?: number, r?: number, g?: string];
/** What each kind of room comes with; `s` varies the colours. */
const FURNISHED: Record<RoomKind, (s: number) => Spot[]> = {
  salon: (s) => [["tapis", 2, 2, s], ["chem", 4, 0], ["canape", 2, 4, s + 2, 2], ["table", 3, 2], ["lampe", 5, 5], ["monstera", 5, 2], ["biblio", 0, 4, 0, 3]],
  cuisine: (s) => [["fourneau", 0, 0], ["frigo", 2, 0, s + 1], ["ilot", 3, 0, s], ["manger", 1, 3], ["pilea", 5, 4], ["ardoise", 5, 0], ["recettes", 5, 5]],
  chambre: (s) => [["lit", 0, 0, s], ["commode", 2, 0], ["armoire", 4, 0, s + 3], ["tapis", 2, 3, s + 4], ["fauteuil", 4, 4, s, 2], ["oxalis", 0, 5, s]],
  bureau: (s) => [["bureau", 1, 0], ["biblio", 3, 0], ["fauteuil", 1, 1, s, 2], ["sanse", 5, 0]],
  jeux: (s) => [["borne", 0, 0, s, 0, "dindon"], ["tv", 3, 0], ["tapis", 2, 2, s + 1], ["pouf", 3, 3, s], ["pouf", 4, 4, s + 2], ["lampe", 5, 5]],
  cellier: (s) => [["armoire", 0, 0, s], ["machine", 4, 0]],
  coin: () => [["bureau", 1, 0], ["figuier", 5, 0]],
  entree: (s) => [["armoire", 3, 0, s], ["plante", 5, 4]],
  bain: () => [["baignoire", 0, 0], ["lavabo", 3, 0], ["commode", 5, 0], ["fougere", 5, 4]],
};

/** Furnishes a room with what fits and closes no way; `only` some of it. */
export function furnish(h: House, a: Room, s: number, only?: readonly string[]): number {
  let n = 0;
  for (const [k, x, y, c = 0, r = 0, g] of FURNISHED[a.t](s)) {
    if (only && !only.includes(k)) continue;
    const i = put(k, a.x * ROOM + x, a.y * ROOM + y, c, r, g ? { g } : {});
    if (fits(i, h) && !blocks(i, h)) {
      h.items.push(i);
      n++;
    }
  }
  return n;
}

/** The first place for a piece, against a wall when it belongs there; the rooms in the order given. */
export function place(h: House, k: string, rooms: Room[], c = 0, more: Partial<Placed> = {}): Placed | null {
  const wall = ["tableau", "liege", "biblio", "armoire", "chem", "borne", "lit"].includes(k);
  for (const a of rooms)
    for (const r of wall ? [0, 3] : [0, 1])
      for (let y = 0; y < ROOM; y++)
        for (let x = 0; x < ROOM; x++) {
          if (wall && (r ? x : y)) continue;
          const i = put(k, a.x * ROOM + x, a.y * ROOM + y, c, r, more);
          if (fits(i, h) && !blocks(i, h)) {
            h.items.push(i);
            return i;
          }
        }
  return null;
}

// ───────── On its plot ─────────

export const spanOf = (h: Pick<House, "rooms">): Cell => [Math.max(...h.rooms.map((a) => a.x + 1)) * OUTSIDE, Math.max(...h.rooms.map((a) => a.y + 1)) * OUTSIDE];
/** From the house's own plan to its plot, once turned and moved. */
function onPlot(h: House, x: number, y: number): Cell {
  const [w, d] = spanOf(h);
  const [a, b] = ([[x, y], [d - 1 - y, x], [w - 1 - x, d - 1 - y], [y, w - 1 - x]] as Cell[])[h.hr % 4]!;
  return [a + h.hx, b + h.hy];
}
export const houseCells = (h: House): Cell[] => h.rooms.flatMap((a) => [0, 1, 2, 3].map((i) => onPlot(h, a.x * OUTSIDE + (i % 2), a.y * OUTSIDE + (i >> 1))));
/** The two cells before the front door. */
export function doorstep(h: House): [Cell, Cell] {
  const a = doorRoom(h);
  return [onPlot(h, a.x * OUTSIDE, (a.y + 1) * OUTSIDE), onPlot(h, a.x * OUTSIDE + 1, (a.y + 1) * OUTSIDE)];
}
const inPlot = ([x, y]: Cell, off = 0) => x >= off && y >= off && x < PLOT - off && y < PLOT - off;

/** The cells of the plot one can't walk on, or that must stay free: the house, before the door and the gate, the garden. */
export const takenOutside = (h: House, gate: Cell, but?: Placed) =>
  new Set([...houseCells(h), ...doorstep(h), gate, [gate[0] + 1, gate[1]] as Cell, ...h.yard.filter((o) => o !== but && !garden(o.k)?.flat).flatMap(yardCellsOf)].map(key));

/** Can one walk from the gate to the front door? */
export function wayIn(h: House, gate: Cell): boolean {
  const shut = new Set([...houseCells(h), ...h.yard.filter((o) => !garden(o.k)?.flat).flatMap(yardCellsOf)].map(key));
  const goal = key(doorstep(h)[0]);
  const queue: Cell[] = [gate, [gate[0] + 1, gate[1]] as Cell].filter((c) => !shut.has(key(c)));
  const seen = new Set(queue.map(key));
  for (const a of queue) {
    if (key(a) === goal) return true;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const n: Cell = [a[0] + dx, a[1] + dy];
      if (inPlot(n) && !seen.has(key(n)) && !shut.has(key(n))) {
        seen.add(key(n));
        queue.push(n);
      }
    }
  }
  return false;
}

/** The house on its plot, a square per room. */
export const houseShapes = (h: House): Shape[] =>
  h.rooms.map((a) => {
    const cells = [0, 1, 2, 3].map((i) => onPlot(h, a.x * OUTSIDE + (i % 2), a.y * OUTSIDE + (i >> 1)));
    return square([Math.min(...cells.map((c) => c[0])), Math.min(...cells.map((c) => c[1]))], OUTSIDE);
  });
/** Pieces may nearly touch: their drawing leaves that much room around it. */
const SNUG = 0.12;
/** What walks through the gate and the door needs that much above. */
const HEADROOM = 1.4;
const solid = (to: number) => (s: Shape): Part => ({ ...s, from: 0, to });
const slim = (p: Part): Part => ({ ...p, ...slimmer(p, SNUG) });
/** What a piece must not run into. One walks over a terrace, so only the house stops it. */
const obstacles = (o: Placed, h: House, gate: Cell): Part[] =>
  garden(o.k)?.flat
    ? houseShapes(h).map(solid(Infinity))
    : [
        ...houseShapes(h).map(solid(Infinity)),
        ...[...doorstep(h), gate, [gate[0] + 1, gate[1]] as Cell].map((c) => solid(HEADROOM)(square(c))),
        ...h.yard.filter((p) => p !== o && !garden(p.k)?.flat).flatMap((p) => partsOf(p).map(slim)),
      ];
const clear = (o: Placed, around: Part[]) => {
  if (!within(shapeOf(o), PLOT)) return false;
  const parts = partsOf(o).map(slim);
  return !around.some((q) => parts.some((p) => meets(p, q)));
};
const leavesWay = (o: Placed, h: House, gate: Cell) => !!garden(o.k)?.flat || wayIn({ ...h, yard: [...h.yard.filter((p) => p !== o), o] }, gate);

/** Can this piece stand here: on the plot, on nothing else, and still leaving a way to the door. */
export const yardFits = (o: Placed, h: House, gate: Cell): boolean => clear(o, obstacles(o, h, gate)) && leavesWay(o, h, gate);

/** Steps away from a point, the nearest first: `n` steps of `by` each way. */
const around = (n: number, by: number): Cell[] => {
  const all: Cell[] = [];
  for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) all.push([x * by, y * by]);
  return all.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
};
/** The finest step in a garden, in cells. */
export const FINE = 0.25;
let fine: Cell[] | null = null;
let whole: Cell[] | null = null;

/** The same piece where it can stand, as near as can be to where it was wanted, by steps of `step`. `o` may already be in the garden, or not. */
export function nearestYard(o: Placed, h: House, gate: Cell, at: Cell = [o.x, o.y], step = FINE): Placed | null {
  fine ??= around(PLOT / FINE, FINE);
  whole ??= around(5 * ROOM, 1);
  const rest = { ...h, yard: h.yard.filter((p) => p !== o) };
  const near = obstacles(o, rest, gate);
  const from = at.map((v) => Math.round(Math.min(PLOT, Math.max(-2, v)) / step) * step) as Cell;
  for (const [dx, dy] of step === 1 ? whole : fine) {
    const q = { ...o, x: from[0] + dx, y: from[1] + dy };
    if (clear(q, near) && leavesWay(q, rest, gate)) return q;
  }
  return null;
}
/** The same inside: whole cells, closing no room. What hangs on a wall turns to the one it is brought to, unless `asIs`. */
export function nearestItem(o: Placed, h: House, at: Cell = [o.x, o.y], asIs = false): Placed | null {
  whole ??= around(5 * ROOM, 1);
  const rest = { ...h, items: h.items.filter((p) => p !== o) };
  const open = openRooms(rest);
  for (const [dx, dy] of whole) {
    for (const r of furniture(o.k)?.wall && !asIs ? [o.r, 3 - o.r] : [o.r]) {
      const q = { ...o, r, x: Math.round(at[0]) + dx, y: Math.round(at[1]) + dy };
      if (fits(q, rest) && (!onFloor(o.k) || openRooms(rest, q) >= open)) return q;
    }
  }
  return null;
}

/** Anywhere on the plot, a cell away from the fence: its roof reaches beyond its walls. */
export const houseFits = (h: House, gate: Cell) => houseCells(h).every((c) => inPlot(c, 1)) && wayIn({ ...h, yard: [] }, gate);

/**
 * Puts the house back on its plot, as near as can be, then what the garden holds around it (what finds no
 * place goes to `ystore`). False when such a house fits nowhere: nothing has changed then.
 */
export function settle(h: House, gate: Cell): boolean {
  if (!houseFits(h, gate)) {
    let best: { d: number; at: Pick<House, "hx" | "hy" | "hr"> } | null = null;
    for (const turn of [0, 1, 2, 3]) {
      for (let n = 0; n < PLOT * PLOT; n++) {
        const at = { hx: n % PLOT, hy: Math.floor(n / PLOT), hr: (h.hr + turn) % 4 };
        const d = Math.hypot(at.hx - h.hx, at.hy - h.hy);
        if ((!best || d < best.d) && houseFits({ ...h, ...at }, gate)) best = { d, at };
      }
      if (best) break;
    }
    if (!best) return false;
    Object.assign(h, best.at);
  }
  // Those that still have their place keep it; the others find the nearest one, the largest first.
  const all = h.yard;
  const area = (o: Placed) => shapeOf(o).w * shapeOf(o).d;
  const moved = all.filter((o) => !clear(o, obstacles(o, h, gate)));
  const kept = all.filter((o) => !moved.includes(o));
  h.yard = [];
  const at = new Map<Placed, Placed>();
  for (const o of [...kept, ...moved.sort((a, b) => area(b) - area(a))]) {
    const q = nearestYard(o, h, gate);
    if (!q) h.ystore = [...h.ystore, o];
    else {
      at.set(o, q);
      h.yard = [...h.yard, q];
    }
  }
  h.yard = all.flatMap((o) => at.get(o) ?? []); // in the order they were in
  return true;
}

// ───────── The house one starts with ─────────

type Garden = [k: string, x: number, y: number, c?: number, r?: number][];
interface Model {
  plan: number;
  rooms: string;
  /** clad, wall, fr, win, lv, roof, sh, fence */
  look: [number, number, number, number, number, number, number, number];
  /** hx, hy, hr */
  at: [number, number, number];
  yard: Garden;
}
/** Drawn on a plot of 12: see `outward`. */
const MODELS: Model[] = [
  { plan: 4, rooms: "salon cuisine chambre jeux", look: [3, 9, 0, 1, 1, 1, 0, 1], at: [3, 3, 0], yard: [["potager", 9, 8], ["arbre", 10, 1], ["banc", 7, 8], ["sapin", 1, 9], ["buisson", 1, 1]] },
  { plan: 1, rooms: "salon cuisine bureau chambre", look: [4, 0, 2, 0, 2, 4, 2, 3], at: [2, 3, 0], yard: [["sapin", 9, 8], ["voiture", 8, 3, 2], ["banc", 1, 9], ["arbre", 10, 1], ["lanterne", 7, 9]] },
  { plan: 2, rooms: "salon cuisine chambre", look: [2, 3, 1, 1, 1, 4, 3, 0], at: [3, 4, 0], yard: [["salonext", 8, 7, 4], ["sapin", 1, 1], ["arbre", 9, 2], ["barbecue", 7, 8]] },
  { plan: 2, rooms: "salon cuisine chambre", look: [0, 8, 0, 0, 2, 4, 0, 1], at: [3, 4, 0], yard: [["balancoire", 1, 8], ["arbre", 9, 3], ["buisson", 9, 8], ["lanterne", 2, 3]] },
  { plan: 6, rooms: "salon cuisine chambre bain", look: [0, 0, 1, 2, 1, 5, 2, 3], at: [3, 3, 0], yard: [["niche", 1, 8], ["sapin", 10, 8], ["potager", 9, 0], ["arbre", 1, 1]] },
  { plan: 4, rooms: "salon cuisine chambre jeux", look: [5, 4, 1, 1, 1, 4, 1, 0], at: [3, 4, 0], yard: [["voiture", 9, 4, 0], ["banc", 1, 9], ["sapin", 10, 9], ["arbre", 1, 1]] },
  { plan: 4, rooms: "salon cuisine chambre chambre", look: [0, 2, 2, 1, 1, 3, 2, 2], at: [3, 3, 0], yard: [["salonext", 8, 7, 2], ["sapin", 1, 9], ["arbre", 10, 1], ["lanterne", 8, 9]] },
  { plan: 5, rooms: "salon cuisine jeux chambre bain", look: [2, 9, 2, 1, 1, 2, 0, 1], at: [3, 3, 0], yard: [["balancoire", 1, 9], ["sapin", 10, 9], ["arbre", 0, 1], ["barbecue", 10, 2]] },
  { plan: 2, rooms: "salon cuisine chambre", look: [1, 6, 0, 0, 1, 0, 0, 1], at: [3, 4, 0], yard: [["sapin", 9, 8], ["banc", 1, 8]] },
];
/** The house stays in the middle of a larger plot, the garden along its edges. */
const outward = (v: number) => (v < 6 ? v : v + PLOT - 12);
/** With children, a second bedroom takes the place of the study or the games room: only the houses that have one. */
const SPARE = /jeux|bureau/;
const FOR_A_FAMILY = MODELS.filter((m) => SPARE.test(m.rooms) || m.rooms.split("chambre").length > 2);

const modelOf = (family: boolean, turn: number) => {
  const models = family ? FOR_A_FAMILY : MODELS;
  return { m: models[turn % models.length]!, again: turn >= models.length };
};
/**
 * The house someone gets before touching anything: always the same for the same home. `turn` is the member number
 * of the eldest member there: neighbours never get the same model, and the colours change once all have been given.
 * Its plot is bare: what goes on it waits in the welcome chest (`kitOf`).
 */
export function defaultHouse(id: string, family = false, turn = seedOf(id)): House {
  const seed = seedOf(id);
  const dice = diceOf(seed);
  const { m, again } = modelOf(family, turn);
  const rooms = family && m.rooms.split("chambre").length === 2 ? m.rooms.replace(SPARE, "chambre") : m.rooms;
  const kinds = rooms.split(" ") as RoomKind[];
  const [clad, wall, fr, win, lv, roof, sh, fence] = m.look;
  const [hx, hy, hr] = m.at;
  const recolor = family || again;
  const h: House = {
    rooms: PLANS[m.plan]![1].map(([x, y], j) => ({ x, y, t: kinds[j]!, w: (seed + j * 2) % FIRST_INSIDE, f: (seed + j) % 4 })),
    items: [],
    yard: [],
    clad,
    wall: recolor ? dice(WALL_COLORS.length) : wall,
    fr,
    win,
    lv,
    roof: recolor ? dice(ROOF_COLORS.length) : roof,
    sh,
    fence,
    hx: hx + (PLOT - 12) / 2,
    hy: hy + (PLOT - 12) / 2,
    hr,
    dogs: [],
    lights: false,
    store: [],
    ystore: [],
  };
  return h;
}

/** What a house comes with, whoever lives there: what opens something. */
const BASICS = ["borne", "biblio", "recettes", "ardoise"];
const colours = (h: House) => seedOf(h.items.find((i) => i.k === "tableau")?.w ?? "") % 997;
/** Nobody has furnished it or planted anything yet. */
export const isBare = (h: House) => !h.yard.length && !h.ystore.length && !h.top?.items.length && [...h.items, ...h.store].every((i) => [...BASICS, "liege", "tableau", "lit", "berceau", "panier"].includes(i.k));
/** What is needed to furnish this house and plant its garden, each piece where it would go. */
export function kitOf(h: House, gate: Cell, family: boolean, turn: number): Pick<House, "items" | "yard"> {
  const full: House = { ...h, items: [...h.items], yard: [] };
  full.rooms.forEach((a, j) => furnish(full, a, colours(h) + j));
  for (const [k, x, y, c = 0, r = 0] of modelOf(family, turn).m.yard) {
    const o = nearestYard({ k, x: outward(x), y: outward(y), c, r }, full, gate);
    if (o) full.yard = [...full.yard, o];
  }
  return { items: full.items.filter((i) => !h.items.includes(i)), yard: full.yard };
}

export interface Dweller {
  id: string;
  /** Sleeps in a cradle. */
  baby?: boolean;
  girl?: boolean;
}

/**
 * Makes a house fit who lives in it now: a trophy board each, the boards of those who left put away, a cradle
 * per baby, a bed for the other children, a basket per dog. Touches nothing else.
 */
export function welcome(h: House, members: string[], children: Dweller[] = []): void {
  const theirs = (i: Placed) => i.k !== "tableau" || (!!i.w && members.includes(i.w));
  h.items = h.items.filter(theirs);
  h.store = h.store.filter(theirs);
  if (h.top?.items.some((i) => !theirs(i))) h.top = { ...h.top, items: h.top.items.filter(theirs) };
  // What someone put away stays away: it counts as being there.
  const owned = [...piecesOf(h), ...h.store];
  const [first] = h.rooms.filter((a) => a.t === "salon");
  const rooms = [...(first ? [first] : []), ...h.rooms.filter((a) => a !== first)];
  for (const id of members) if (!owned.some((i) => i.k === "tableau" && i.w === id)) place(h, "tableau", rooms, 0, { w: id });
  // A house just built gets what opens something once the boards have their wall, each in its own room or else in another.
  if (!owned.some((i) => i.k !== "tableau")) {
    h.rooms.forEach((a, j) => furnish(h, a, colours(h) + j, BASICS));
    for (const k of BASICS) if (!piecesOf(h).some((i) => i.k === k)) place(h, k, rooms, colours(h) + 2, k === "borne" ? { g: "dindon" } : {});
  }
  // The cork board, where those who come by leave a note.
  if (!owned.some((i) => i.k === "liege")) place(h, "liege", rooms);
  const bedrooms = h.rooms.filter((a) => a.t === "chambre");
  const nearBed = [...bedrooms, ...h.rooms.filter((a) => a.t !== "chambre")];
  const count = (k: string) => [...piecesOf(h), ...h.store].filter((i) => i.k === k).length;
  const babies = children.filter((k) => k.baby);
  for (let n = count("berceau"); n < babies.length; n++) if (!place(h, "berceau", nearBed, babies[n]!.girl ? 7 : 8)) break;
  const beds = 1 + children.filter((k) => !k.baby).length;
  for (let n = count("lit"); n < beds; n++) if (!place(h, "lit", [...bedrooms].reverse(), 4 + n)) break;
  if (h.dogs.length && !count("panier")) place(h, "panier", rooms, 9);
}

/** What stands on both floors, whichever this one is. */
export const piecesOf = (h: Pick<House, "items" | "top" | "over">): Placed[] => (h.top || h.over ? [...h.items, ...(h.top?.items ?? []), ...(h.over ?? [])] : h.items);

/** Is this a house we could draw, and that follows the rules? For what comes from a browser. */
export function soundHouse(h: House, gate: Cell): boolean {
  const known = Object.keys(FURNITURE);
  const one = new Set(h.rooms.map((a) => `${a.x},${a.y}`));
  if (!h.rooms.length || h.rooms.length > MAX_ROOMS || one.size !== h.rooms.length) return false;
  const joined = h.rooms.length === 1 || h.rooms.every((a) => h.rooms.some((b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1));
  return joined && houseFits(h, gate) && h.items.every((i) => known.includes(i.k) && !!furniture(i.k)?.n && fits(i, h, true)) && h.yard.every((o) => !!garden(o.k) && yardFits(o, h, gate));
}
