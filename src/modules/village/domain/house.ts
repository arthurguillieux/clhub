import { FURNITURE, furniture, garden, PIECE_COLORS, type Piece } from "./catalog";
import { diceOf, seedOf } from "./look";
import { PLOT } from "./lots";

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
}

/** Something placed: what, where, its colour, its quarter turns. */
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
  /** What had to be put away, kept for later. */
  store: Placed[];
  ystore: Placed[];
  /** Low walls of its own inside, « v,3,0 »: west of cell (3,0), « h,3,6 »: north of it; and the doors made in those between rooms. */
  walls?: string[];
  gaps?: string[];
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
export const INSIDE_COLORS = ["#f3d9c0", "#bcd8c8", "#c9c3ea", "#f4c6cf", "#a9c9e6", "#f3e3a0", "#efebe2", "#7d8fb0", "#3d4a5c", "#d98f6a"];
export const FLOOR_COLORS = ["#c0905e", "#8a5f3f", "#e0d2bb", "#7f8da3", "#4a3b34", "#9fb09a"];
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

type Cell = [number, number];
const key = (c: Cell) => `${c[0]},${c[1]}`;

// ───────── Inside ─────────

export const roomAt = (h: Pick<House, "rooms">, x: number, y: number) => h.rooms.find((a) => a.x === x && a.y === y);
/** The room a cell is in. */
const roomOf = (h: Pick<House, "rooms">, [x, y]: Cell) => (x < 0 || y < 0 ? undefined : roomAt(h, Math.floor(x / ROOM), Math.floor(y / ROOM)));
const OPEN: RoomKind[] = ["salon", "cuisine", "coin", "entree"];
/** The living rooms run into one another, without a wall. */
export const flowsInto = (a: Room | undefined, b: Room | undefined) => a === b || (!!a && !!b && OPEN.includes(a.t) && OPEN.includes(b.t));

const turned = (p: Piece | undefined, r: number): [number, number] => (!p ? [1, 1] : r % 2 ? [p.d, p.w] : [p.w, p.d]);
export const sizeOf = (i: Placed) => turned(furniture(i.k), i.r);
export const yardSizeOf = (i: Placed) => turned(garden(i.k), i.r);
const spread = (i: Placed, [w, d]: [number, number]): Cell[] => Array.from({ length: w * d }, (_, n) => [i.x + Math.floor(n / d), i.y + (n % d)] as Cell);
export const cellsOf = (i: Placed) => spread(i, sizeOf(i));
export const yardCellsOf = (i: Placed) => spread(i, yardSizeOf(i));

/** The room of the front door: the southernmost, the entrance or the living room first. */
export function doorRoom(h: Pick<House, "rooms">): Room {
  const south = Math.max(...h.rooms.map((a) => a.y));
  const row = h.rooms.filter((a) => a.y === south);
  return row.find((a) => a.t === "entree") ?? row.find((a) => a.t === "salon") ?? row[0]!;
}
/** The cell one comes in by. */
export function entryOf(h: Pick<House, "rooms">): Cell {
  const a = doorRoom(h);
  return [a.x * ROOM + 1, a.y * ROOM + 5];
}

/** Can this piece stand here: inside one room (or rooms that run into one another), on nothing else, off the doormat. */
export function fits(i: Placed, h: House): boolean {
  const cells = cellsOf(i);
  const first = roomOf(h, cells[0]!);
  if (!first || cells.some((c) => !roomOf(h, c) || !flowsInto(roomOf(h, c), first))) return false;
  if (furniture(i.k)?.flat) return true;
  const entry = key(entryOf(h));
  const taken = new Set(h.items.filter((o) => o !== i && !furniture(o.k)?.flat).flatMap((o) => cellsOf(o).map(key)));
  return cells.every((c) => key(c) !== entry && !taken.has(key(c)));
}

/** From a cell to its neighbour: through no wall, or by a door. */
export function passage(h: House): (a: Cell, b: Cell) => boolean {
  const walls = new Set(h.walls);
  const gaps = new Set(h.gaps);
  return (a, b) => {
    const across = a[0] !== b[0];
    const at = `${Math.max(a[0], b[0])},${Math.max(a[1], b[1])}`;
    if (walls.has(`${across ? "v" : "h"},${at}`)) return false;
    if (across && gaps.has(at)) return true;
    const p = roomOf(h, a);
    const q = roomOf(h, b);
    if (p === q || flowsInto(p, q)) return true;
    const along = (across ? a[1] : a[0]) % ROOM;
    return along === 2 || along === 3;
  };
}

/** How many free cells can't be reached from the front door, with one more piece or not. */
export function shutCells(h: House, more?: Placed): number {
  const pass = passage(h);
  const taken = new Set([...h.items, ...(more ? [more] : [])].filter((o) => !furniture(o.k)?.flat).flatMap((o) => cellsOf(o).map(key)));
  const free = (c: Cell) => !!roomOf(h, c) && !taken.has(key(c));
  const queue: Cell[] = [entryOf(h)];
  const seen = new Set(queue.map(key));
  for (const a of queue)
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const n: Cell = [a[0] + dx, a[1] + dy];
      if (!seen.has(key(n)) && free(n) && pass(a, n)) {
        seen.add(key(n));
        queue.push(n);
      }
    }
  let shut = 0;
  for (const a of h.rooms) for (let n = 0; n < ROOM * ROOM; n++) {
    const c: Cell = [a.x * ROOM + (n % ROOM), a.y * ROOM + Math.floor(n / ROOM)];
    if (free(c) && !seen.has(key(c))) shut++;
  }
  return shut;
}
/** Would this piece close a way? Nothing is ever added by itself where it would. */
export const blocks = (i: Placed, h: House) => !furniture(i.k)?.flat && shutCells(h, i) > shutCells(h);

const put = (k: string, x: number, y: number, c = 0, r = 0, more: Partial<Placed> = {}): Placed => ({ k, x, y, c: c % PIECE_COLORS.length, r, ...more });

type Spot = [k: string, x: number, y: number, c?: number, r?: number, g?: string];
/** What each kind of room comes with; `s` varies the colours. */
const FURNISHED: Record<RoomKind, (s: number) => Spot[]> = {
  salon: (s) => [["tapis", 2, 2, s], ["chem", 4, 0], ["canape", 2, 4, s + 2, 2], ["table", 3, 2], ["lampe", 5, 5], ["plante", 5, 2], ["biblio", 0, 4, 0, 3]],
  cuisine: (s) => [["fourneau", 0, 0], ["frigo", 2, 0, s + 1], ["ilot", 3, 0, s], ["manger", 1, 3], ["plante", 5, 4], ["ardoise", 5, 0], ["recettes", 5, 5]],
  chambre: (s) => [["lit", 0, 0, s], ["commode", 2, 0], ["armoire", 4, 0, s + 3], ["tapis", 2, 3, s + 4], ["fauteuil", 4, 4, s, 2]],
  bureau: (s) => [["bureau", 1, 0], ["biblio", 3, 0], ["fauteuil", 1, 1, s, 2], ["plante", 5, 0], ["chat", 4, 4]],
  jeux: (s) => [["borne", 0, 0, s, 0, "dindon"], ["borne", 1, 0, s + 2, 0, "pigeon"], ["tv", 3, 0], ["tapis", 2, 2, s + 1], ["pouf", 3, 3, s], ["pouf", 4, 4, s + 2], ["lampe", 5, 5]],
  cellier: (s) => [["armoire", 0, 0, s], ["machine", 4, 0]],
  coin: () => [["bureau", 1, 0], ["plante", 5, 0]],
  entree: (s) => [["armoire", 3, 0, s], ["plante", 5, 4]],
  bain: () => [["baignoire", 0, 0], ["lavabo", 3, 0], ["commode", 5, 0], ["plante", 5, 4]],
};

/** Furnishes a room with what fits and closes no way. */
export function furnish(h: House, a: Room, s: number): number {
  let n = 0;
  for (const [k, x, y, c = 0, r = 0, g] of FURNISHED[a.t](s)) {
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
  const wall = ["tableau", "biblio", "armoire", "chem", "borne", "lit"].includes(k);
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
const inPlot = ([x, y]: Cell) => x >= 0 && y >= 0 && x < PLOT && y < PLOT;

/** The cells of the plot where nothing more can stand. */
export const takenOutside = (h: House, gate: Cell, but?: Placed) =>
  new Set([...houseCells(h), ...doorstep(h), gate, [gate[0] + 1, gate[1]] as Cell, ...h.yard.filter((o) => o !== but && !garden(o.k)?.flat).flatMap(yardCellsOf)].map(key));

export function yardFits(o: Placed, h: House, gate: Cell): boolean {
  const cells = yardCellsOf(o);
  if (!cells.every(inPlot)) return false;
  const taken = garden(o.k)?.flat ? new Set(houseCells(h).map(key)) : takenOutside(h, gate, o);
  return cells.every((c) => !taken.has(key(c)));
}
export const houseFits = (h: House, gate: Cell) => [...houseCells(h), ...doorstep(h)].every(inPlot) && !houseCells(h).some((c) => key(c) === key(gate));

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
  const out = h.yard.filter((o) => !yardFits(o, h, gate));
  h.yard = h.yard.filter((o) => !out.includes(o));
  const area = (o: Placed) => yardSizeOf(o)[0] * yardSizeOf(o)[1];
  for (const o of out.sort((a, b) => area(b) - area(a))) {
    let best: { d: number; q: Placed } | null = null;
    const onAnother = (q: Placed) => !!garden(o.k)?.flat && h.yard.some((p) => garden(p.k)?.flat && yardCellsOf(p).some((c) => yardCellsOf(q).some((e) => key(e) === key(c))));
    for (let n = 0; n < PLOT * PLOT; n++) {
      const q = { ...o, x: n % PLOT, y: Math.floor(n / PLOT) };
      const d = Math.hypot(q.x - o.x, q.y - o.y);
      if (d < (best?.d ?? 7) && yardFits(q, h, gate) && !onAnother(q)) best = { d, q };
    }
    if (best) h.yard.push(best.q);
    else h.ystore.push(o);
  }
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
/** With children, a second bedroom takes the place of the study or the games room: only the houses that have one. */
const SPARE = /jeux|bureau/;
const FOR_A_FAMILY = MODELS.filter((m) => SPARE.test(m.rooms) || m.rooms.split("chambre").length > 2);

/**
 * The house someone gets before touching anything: always the same for the same home. `turn` is the member number
 * of the eldest member there: neighbours never get the same model, and the colours change once all have been given.
 */
export function defaultHouse(id: string, family = false, turn = seedOf(id)): House {
  const seed = seedOf(id);
  const dice = diceOf(seed);
  const models = family ? FOR_A_FAMILY : MODELS;
  const m = models[turn % models.length]!;
  const rooms = family && m.rooms.split("chambre").length === 2 ? m.rooms.replace(SPARE, "chambre") : m.rooms;
  const kinds = rooms.split(" ") as RoomKind[];
  const [clad, wall, fr, win, lv, roof, sh, fence] = m.look;
  const [hx, hy, hr] = m.at;
  const recolor = family || turn >= models.length;
  const h: House = {
    rooms: PLANS[m.plan]![1].map(([x, y], j) => ({ x, y, t: kinds[j]!, w: (seed + j * 2) % INSIDE_COLORS.length, f: (seed + j) % 4 })),
    items: [],
    yard: m.yard.map(([k, x, y, c = 0, r = 0]) => ({ k, x, y, c, r })),
    clad,
    wall: recolor ? dice(WALL_COLORS.length) : wall,
    fr,
    win,
    lv,
    roof: recolor ? dice(ROOF_COLORS.length) : roof,
    sh,
    fence,
    hx,
    hy,
    hr,
    dogs: [],
    store: [],
    ystore: [],
  };
  return h;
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
  h.items = h.items.filter((i) => i.k !== "tableau" || (i.w && members.includes(i.w)));
  const [first] = h.rooms.filter((a) => a.t === "salon");
  const rooms = [...(first ? [first] : []), ...h.rooms.filter((a) => a !== first)];
  for (const id of members) if (!h.items.some((i) => i.k === "tableau" && i.w === id)) place(h, "tableau", rooms, 0, { w: id });
  // An empty house (just built) is furnished once the boards have their wall.
  if (!h.items.some((i) => i.k !== "tableau")) h.rooms.forEach((a, j) => furnish(h, a, (seedOf(members[0] ?? "") % 997) + j));
  const bedrooms = h.rooms.filter((a) => a.t === "chambre");
  const nearBed = [...bedrooms, ...h.rooms.filter((a) => a.t !== "chambre")];
  const babies = children.filter((k) => k.baby);
  for (let n = h.items.filter((i) => i.k === "berceau").length; n < babies.length; n++) if (!place(h, "berceau", nearBed, babies[n]!.girl ? 7 : 8)) break;
  const beds = 1 + children.filter((k) => !k.baby).length;
  for (let n = h.items.filter((i) => i.k === "lit").length; n < beds; n++) if (!place(h, "lit", [...bedrooms].reverse(), 4 + n)) break;
  if (h.dogs.length && !h.items.some((i) => i.k === "panier")) place(h, "panier", rooms, 9);
}

/** Is this a house we could draw, and that follows the rules? For what comes from a browser. */
export function soundHouse(h: House, gate: Cell): boolean {
  const known = Object.keys(FURNITURE);
  const one = new Set(h.rooms.map((a) => `${a.x},${a.y}`));
  if (!h.rooms.length || h.rooms.length > MAX_ROOMS || one.size !== h.rooms.length) return false;
  const joined = h.rooms.length === 1 || h.rooms.every((a) => h.rooms.some((b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1));
  return joined && houseFits(h, gate) && h.items.every((i) => known.includes(i.k) && !!furniture(i.k)?.n && fits(i, h)) && h.yard.every((o) => !!garden(o.k) && yardFits(o, h, gate));
}
