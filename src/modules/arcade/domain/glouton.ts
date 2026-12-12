/**
 * Ça sent le Pathé (ex Le Glouton): a maze-chase of our own. The usher picks up every bit of popcorn while
 * spectators on their phones come after him. His tricks: an ice-cream bar leaves them dazzled (and lets him
 * see them out), and his torch bars an aisle behind him. Three rooms with wide aisles and no dead end.
 * Pure: the caller hands the clock (`dt`) and the randomness in.
 */
export type Dir = "up" | "down" | "left" | "right";
export interface Pt {
  x: number;
  y: number;
}

/** The rooms, hand-drawn: # seats, . popcorn, o ice-cream bar, P the usher's start. */
export const ROOMS: string[][] = [
  [
    "###############",
    "#o...........o#",
    "#.###.###.###.#",
    "#.............#",
    "#.###.#.#.###.#",
    "#.....#.#.....#",
    "#.###.....###.#",
    "#.....###.....#",
    "#.###.....###.#",
    "#.....###.....#",
    "#.###.....###.#",
    "#.....#.#.....#",
    "#.###.#.#.###.#",
    "#.............#",
    "#.###.###.###.#",
    "#o.....P.....o#",
    "###############",
  ],
  [
    "###############",
    "#o....###....o#",
    "#.##.......##.#",
    "#....##.##....#",
    "#.##.##.##.##.#",
    "#.............#",
    "#.##.#...#.##.#",
    "#....#.#.#....#",
    "#.##...#...##.#",
    "#....#.#.#....#",
    "#.##.#...#.##.#",
    "#.............#",
    "#.##.##.##.##.#",
    "#....##.##....#",
    "#.##.......##.#",
    "#o.....P.....o#",
    "###############",
  ],
  [
    "###############",
    "#o...........o#",
    "#.#.#.###.#.#.#",
    "#.#.#.....#.#.#",
    "#.#...###...#.#",
    "#.#.#.....#.#.#",
    "#...#.#.#.#...#",
    "###.#.#.#.#.###",
    "#.....#.#.....#",
    "#.###.....###.#",
    "#.....###.....#",
    "#.#.#.....#.#.#",
    "#.#.#.###.#.#.#",
    "#.............#",
    "#.###.#.#.###.#",
    "#o.....P.....o#",
    "###############",
  ],
];
export const COLS = 15;
export const ROWS = 17;

export type GuestKind = "chaser" | "ambusher" | "wanderer";

export interface Guest extends Pt {
  kind: GuestKind;
  /** Dazzled until this many ms are over. */
  stun: number;
  /** Out of the room (seen out, or not in yet) until this many ms are over. */
  away: number;
  dir: Dir;
}

export interface GloutonState {
  level: number;
  /** true = seats. */
  walls: boolean[][];
  crumbs: Set<string>;
  pies: Set<string>;
  /** px, py: the tile just left, so the screen can glide and a late turn can be forgiven. */
  player: Pt & { px: number; py: number; dir: Dir; want: Dir };
  guests: Guest[];
  tables: (Pt & { ttl: number })[];
  tablesLeft: number;
  score: number;
  lives: number;
  status: "playing" | "dead" | "over";
  /** ms since the player / guests last moved. */
  playerAcc: number;
  guestAcc: number;
  /** A short pause after losing a life or starting a level. */
  freeze: number;
  /** A spectator on the usher's tile who has not caught him yet: the sprites need a moment to really meet. */
  touch: { i: number; ms: number } | null;
  /** Time played on this life: spectators chase and daydream by turns. */
  clock: number;
  /** Spectators seen out since the last ice-cream: each is worth twice the one before. */
  combo: number;
  /** The golden bucket, now and then, where the usher started. */
  bonus: number;
  bonusIn: number;
  /** The last big points, to show where they were won. */
  pop: (Pt & { points: number; ttl: number }) | null;
}

const D: Record<Dir, Pt> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const DIRS: Dir[] = ["up", "right", "down", "left"];
const OPP: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
export const key = (x: number, y: number) => `${x},${y}`;

export const PLAYER_MS = 145;
export const guestMs = (level: number) => Math.max(150, 285 - level * 20);
export const STUN_MS = 7000;
export const TABLE_MS = 6000;
export const AWAY_MS = 4000;
export const START_FREEZE = 1200;
export const BONUS_MS = 8000;
export const BONUS_POINTS = 500;
const BONUS_EVERY = 18000;
const STROLL_MS = 7000;
const CHASE_MS = 9000;

export const START: Pt = { x: 7, y: 15 };
const DOORS: Pt[] = [{ x: 3, y: 1 }, { x: 11, y: 1 }, { x: 5, y: 1 }];
const KINDS: GuestKind[] = ["wanderer", "chaser", "ambusher"];
/** They come in one after the other. */
const ENTRIES = [600, 4000, 9000];

const atStart = { ...START, px: START.x, py: START.y, dir: "left" as Dir, want: "left" as Dir };
const entering = (n: number): Guest[] => DOORS.slice(0, n).map((p, i) => ({ ...p, kind: KINDS[i]!, stun: 0, away: ENTRIES[i]!, dir: "down" }));

export function newLevel(level: number, carry?: { score: number; lives: number }): GloutonState {
  const room = ROOMS[(level - 1) % ROOMS.length]!;
  const walls = room.map((line) => [...line].map((c) => c === "#"));
  const crumbs = new Set<string>();
  const pies = new Set<string>();
  room.forEach((line, y) => [...line].forEach((c, x) => (c === "." ? crumbs.add(key(x, y)) : c === "o" ? pies.add(key(x, y)) : null)));
  // Two spectators in the first room, three after.
  const guests = entering(level === 1 ? 2 : 3);
  for (const g of guests) crumbs.delete(key(g.x, g.y));
  return {
    level,
    walls,
    crumbs,
    pies,
    player: { ...atStart },
    guests,
    tables: [],
    tablesLeft: 3,
    score: carry?.score ?? 0,
    lives: carry?.lives ?? 3,
    status: "playing",
    playerAcc: 0,
    guestAcc: 0,
    freeze: START_FREEZE,
    touch: null,
    clock: 0,
    combo: 0,
    bonus: 0,
    bonusIn: BONUS_EVERY,
    pop: null,
  };
}

export const newGame = () => newLevel(1);

/**
 * Asks for a turn: taken at the next junction that allows it. Forgiving: turning back is immediate, and a turn
 * asked just after a junction is still taken there.
 */
export function want(state: GloutonState, dir: Dir): GloutonState {
  const p = state.player;
  const asked = { ...state, player: { ...p, want: dir } };
  if (state.status !== "playing" || state.freeze > 0) return asked;
  const moving = p.px !== p.x || p.py !== p.y;
  if (!moving) return open(state, p.x + D[dir].x, p.y + D[dir].y) ? { ...asked, playerAcc: PLAYER_MS } : asked;
  if (dir === OPP[p.dir]) return pickUp({ ...state, playerAcc: Math.max(0, PLAYER_MS - state.playerAcc), player: { x: p.px, y: p.py, px: p.x, py: p.y, dir, want: dir } }, p.px, p.py);
  const late = dir !== p.dir && state.playerAcc < PLAYER_MS * 0.6 && open(state, p.px + D[dir].x, p.py + D[dir].y);
  return late ? pickUp({ ...state, player: { ...p, x: p.px + D[dir].x, y: p.py + D[dir].y, dir, want: dir } }, p.px + D[dir].x, p.py + D[dir].y) : asked;
}

const tableAt = (s: GloutonState, x: number, y: number) => s.tables.some((t) => t.x === x && t.y === y);
export const open = (s: GloutonState, x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !s.walls[y]![x] && !tableAt(s, x, y);

/** Knocks a table over behind the glutton, if there's a corridor there and a table left. */
export function dropTable(state: GloutonState): GloutonState {
  if (state.status !== "playing" || state.tablesLeft <= 0 || state.freeze > 0) return state;
  const p = state.player;
  const back = OPP[p.dir];
  const x = p.x + D[back].x;
  const y = p.y + D[back].y;
  if (!open(state, x, y) || state.guests.some((g) => g.away <= 0 && g.x === x && g.y === y)) return state;
  return { ...state, tablesLeft: state.tablesLeft - 1, tables: [...state.tables, { x, y, ttl: TABLE_MS }] };
}

/** The first step of the shortest path from `from` to `to` (tables count as walls), or null. */
export function pathStep(s: GloutonState, from: Pt, to: Pt, avoid?: Dir): Dir | null {
  if (from.x === to.x && from.y === to.y) return null;
  const prev = new Map<string, { from: string; dir: Dir }>();
  const q: Pt[] = [from];
  prev.set(key(from.x, from.y), { from: "", dir: "up" });
  while (q.length) {
    const c = q.shift()!;
    if (c.x === to.x && c.y === to.y) break;
    for (const d of DIRS) {
      if (c === from && avoid && d === avoid) continue;
      const nx = c.x + D[d].x;
      const ny = c.y + D[d].y;
      const k = key(nx, ny);
      if (prev.has(k) || !open(s, nx, ny)) continue;
      prev.set(k, { from: key(c.x, c.y), dir: d });
      q.push({ x: nx, y: ny });
    }
  }
  const end = key(to.x, to.y);
  if (!prev.has(end)) return null;
  let k = end;
  let dir: Dir | null = null;
  while (prev.get(k)!.from) {
    dir = prev.get(k)!.dir;
    k = prev.get(k)!.from;
  }
  return dir;
}

/** Chasing, or lost in their phones? */
export const chasing = (s: GloutonState) => s.clock % (STROLL_MS + CHASE_MS) >= STROLL_MS;

function targetOf(s: GloutonState, g: Guest): Pt {
  const p = s.player;
  if (g.kind === "ambusher") {
    for (let n = 4; n >= 1; n--) {
      const t = { x: p.x + D[p.dir].x * n, y: p.y + D[p.dir].y * n };
      if (open(s, t.x, t.y)) return t;
    }
  }
  return { x: p.x, y: p.y };
}

function moveGuest(s: GloutonState, g: Guest, rand: () => number): Guest {
  if (g.away > 0 || g.stun > 0) return g;
  // Daydreaming (or the one who never looks up much): any way but back.
  const adrift = !chasing(s) || (g.kind === "wanderer" && rand() < 0.6);
  let dir: Dir | null = null;
  if (adrift) {
    const ways = DIRS.filter((d) => d !== OPP[g.dir] && open(s, g.x + D[d].x, g.y + D[d].y));
    dir = ways[Math.floor(rand() * ways.length)] ?? null;
  } else dir = pathStep(s, g, targetOf(s, g), OPP[g.dir]);
  dir ??= DIRS.find((d) => open(s, g.x + D[d].x, g.y + D[d].y)) ?? null;
  if (!dir) return g;
  return { ...g, x: g.x + D[dir].x, y: g.y + D[dir].y, dir };
}

/** What happens when the usher and a spectator share a tile. */
export const CONTACT_MS = 70;

function meet(s: GloutonState, dt = 0): GloutonState {
  let state = s;
  for (const [i, g] of s.guests.entries()) {
    if (g.away > 0) continue;
    const same = g.x === s.player.x && g.y === s.player.y;
    // passing through each other head-on still counts, once the contact has begun
    const swapped = s.touch?.i === i && g.x === s.player.px && g.y === s.player.py;
    if (!same && !swapped) continue;
    if (g.stun > 0) {
      const points = 200 * 2 ** Math.min(2, state.combo);
      state = { ...state, score: state.score + points, combo: state.combo + 1, pop: { x: g.x, y: g.y, points, ttl: 900 }, guests: state.guests.map((h, k) => (k === i ? { ...h, ...DOORS[i]!, stun: 0, away: AWAY_MS } : h)) };
    } else {
      // The screen glides over a tile: caught only once the two have really met, not a tile before.
      const ms = (s.touch?.i === i ? s.touch.ms : 0) + dt;
      if (ms < CONTACT_MS) return { ...state, touch: { i, ms } };
      const lives = state.lives - 1;
      return { ...state, lives, touch: null, status: lives > 0 ? "dead" : "over" };
    }
  }
  return state.touch ? { ...state, touch: null } : state;
}

/** Back to the start after losing a life: popcorn stays picked up. */
export function respawn(state: GloutonState): GloutonState {
  if (state.status !== "dead") return state;
  return {
    ...state,
    status: "playing",
    player: { ...atStart },
    guests: entering(state.guests.length),
    tables: [],
    playerAcc: 0,
    guestAcc: 0,
    freeze: START_FREEZE,
    touch: null,
    clock: 0,
    bonus: 0,
    bonusIn: BONUS_EVERY,
    pop: null,
  };
}

function movePlayer(s: GloutonState): GloutonState {
  const p = s.player;
  // Take the wanted turn if it's open, else keep going.
  const dir = open(s, p.x + D[p.want].x, p.y + D[p.want].y) ? p.want : p.dir;
  if (!open(s, p.x + D[dir].x, p.y + D[dir].y)) return { ...s, player: { ...p, px: p.x, py: p.y, dir } };
  const x = p.x + D[dir].x;
  const y = p.y + D[dir].y;
  return pickUp({ ...s, player: { ...p, x, y, px: p.x, py: p.y, dir } }, x, y);
}

/** Whatever lies on a tile (popcorn, ice-cream, the golden bucket) is the usher's the moment he stands there, however he got there. */
function pickUp(s: GloutonState, x: number, y: number): GloutonState {
  const k = key(x, y);
  let { score, combo, bonus, pop, guests } = s;
  const crumbs = new Set(s.crumbs);
  const pies = new Set(s.pies);
  if (crumbs.delete(k)) score += 10;
  if (pies.delete(k)) {
    score += 50;
    combo = 0;
    guests = guests.map((g) => (g.away > 0 ? g : { ...g, stun: STUN_MS }));
  }
  if (bonus > 0 && x === START.x && y === START.y) {
    score += BONUS_POINTS;
    bonus = 0;
    pop = { x, y, points: BONUS_POINTS, ttl: 900 };
  }
  return { ...s, crumbs, pies, guests, score, combo, bonus, pop };
}

/** Moves the game on by `dt` ms. */
export function advance(state: GloutonState, dt: number, rand: () => number): GloutonState {
  if (state.status !== "playing") return state;
  let s: GloutonState = {
    ...state,
    tables: state.tables.map((t) => ({ ...t, ttl: t.ttl - dt })).filter((t) => t.ttl > 0),
    pop: state.pop && state.pop.ttl > dt ? { ...state.pop, ttl: state.pop.ttl - dt } : null,
  };
  if (s.freeze > 0) return { ...s, freeze: Math.max(0, s.freeze - dt) };
  if (s.crumbs.size === 0 && s.pies.size === 0) return newLevel(s.level + 1, { score: s.score + 500 * s.level, lives: s.lives });
  let bonus = Math.max(0, s.bonus - dt);
  let bonusIn = s.bonusIn - dt;
  if (bonusIn <= 0) {
    bonus = BONUS_MS;
    bonusIn = BONUS_EVERY + BONUS_MS;
  }
  s = {
    ...s,
    bonus,
    bonusIn,
    clock: s.clock + dt,
    playerAcc: s.playerAcc + dt,
    guestAcc: s.guestAcc + dt,
    guests: s.guests.map((g) => ({ ...g, stun: Math.max(0, g.stun - dt), away: Math.max(0, g.away - dt) })),
  };
  s = meet(s, dt);

  while (s.playerAcc >= PLAYER_MS && s.status === "playing") {
    s = meet(movePlayer({ ...s, playerAcc: s.playerAcc - PLAYER_MS }));
    if (s.status === "playing" && s.crumbs.size === 0 && s.pies.size === 0) return newLevel(s.level + 1, { score: s.score + 500 * s.level, lives: s.lives });
  }
  const gms = guestMs(s.level);
  while (s.guestAcc >= gms && s.status === "playing") {
    s = { ...s, guestAcc: s.guestAcc - gms };
    s = meet({ ...s, guests: s.guests.map((g) => moveGuest(s, g, rand)) });
  }
  return s;
}
