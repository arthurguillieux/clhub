/**
 * Le Glouton: a maze-chase of our own. A glutton eats every crumb of the buffet while hungry guests
 * chase him. His tricks: a pie stuns the guests for a few seconds (and lets him eat them), and he can
 * knock a table over behind him to block a corridor. Mazes are built from a seed, one per level.
 * Pure: the caller hands the clock (`dt`) and the randomness in.
 */
export type Dir = "up" | "down" | "left" | "right";
export interface Pt {
  x: number;
  y: number;
}

/** Cells of the maze; the board is (2n + 1) tiles wide. */
export const CELLS = 9;
export const SIZE = CELLS * 2 + 1;

export type GuestKind = "chaser" | "ambusher" | "wanderer";

export interface Guest extends Pt {
  kind: GuestKind;
  /** Stunned until this many ms are over. */
  stun: number;
  /** Out of the game (eaten) until this many ms are over, then back at the door. */
  away: number;
  dir: Dir;
}

export interface GloutonState {
  level: number;
  /** true = wall. */
  walls: boolean[][];
  crumbs: Set<string>;
  pies: Set<string>;
  player: Pt & { dir: Dir; want: Dir };
  guests: Guest[];
  tables: (Pt & { ttl: number })[];
  tablesLeft: number;
  score: number;
  lives: number;
  status: "playing" | "dead" | "over";
  /** ms since the last player / guest move. */
  playerAcc: number;
  guestAcc: number;
  /** A short pause after losing a life or starting a level. */
  freeze: number;
}

const D: Record<Dir, Pt> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const DIRS: Dir[] = ["up", "right", "down", "left"];
const OPP: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
export const key = (x: number, y: number) => `${x},${y}`;

export const PLAYER_MS = 150;
export const guestMs = (level: number) => Math.max(105, 215 - level * 14);
export const STUN_MS = 6000;
export const TABLE_MS = 5000;
export const AWAY_MS = 3500;
export const START_FREEZE = 1200;

/** A small deterministic generator: the same level always gives the same maze. */
export function seeded(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A perfect maze by depth-first carving, then some walls knocked out so there are loops to run around. */
export function buildWalls(seed: number): boolean[][] {
  const rand = seeded(seed + 7);
  const walls = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => true));
  const seen = new Set<string>();
  const carve = (cx: number, cy: number) => {
    seen.add(key(cx, cy));
    walls[cy * 2 + 1]![cx * 2 + 1] = false;
  };
  const stack: Pt[] = [{ x: 4, y: 4 }];
  carve(4, 4);
  while (stack.length) {
    const c = stack[stack.length - 1]!;
    const next = DIRS.map((d) => ({ d, x: c.x + D[d].x, y: c.y + D[d].y })).filter((n) => n.x >= 0 && n.y >= 0 && n.x < CELLS && n.y < CELLS && !seen.has(key(n.x, n.y)));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const n = next[Math.floor(rand() * next.length)]!;
    walls[c.y * 2 + 1 + D[n.d].y]![c.x * 2 + 1 + D[n.d].x] = false;
    carve(n.x, n.y);
    stack.push({ x: n.x, y: n.y });
  }
  // Loops: knock out inner walls that separate two floor tiles.
  let knocked = 0;
  for (let tries = 0; tries < 400 && knocked < 22; tries++) {
    const x = 1 + Math.floor(rand() * (SIZE - 2));
    const y = 1 + Math.floor(rand() * (SIZE - 2));
    if (!walls[y]![x]) continue;
    const horizontal = !walls[y]![x - 1] && !walls[y]![x + 1];
    const vertical = !walls[y - 1]![x] && !walls[y + 1]![x];
    if (horizontal !== vertical) {
      walls[y]![x] = false;
      knocked++;
    }
  }
  return walls;
}

const CENTER: Pt = { x: 9, y: 9 };
/** Where the glutton starts (bottom middle) and where the guests come in (the corners). */
const PLAYER_START: Pt = { x: 9, y: 17 };
const DOORS: Pt[] = [{ x: 1, y: 1 }, { x: 17, y: 1 }, { x: 1, y: 17 }];
const KINDS: GuestKind[] = ["chaser", "ambusher", "wanderer"];
const PIE_SPOTS: Pt[] = [{ x: 1, y: 9 }, { x: 17, y: 9 }, { x: 9, y: 1 }, { x: 9, y: 9 }];

export function newLevel(level: number, carry?: { score: number; lives: number }): GloutonState {
  const walls = buildWalls(level);
  const floor = (x: number, y: number) => !walls[y]![x];
  const crumbs = new Set<string>();
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (floor(x, y)) crumbs.add(key(x, y));
  const guests: Guest[] = DOORS.map((p, i) => ({ ...p, kind: KINDS[i]!, stun: 0, away: 0, dir: "down" }));
  crumbs.delete(key(PLAYER_START.x, PLAYER_START.y));
  for (const g of guests) crumbs.delete(key(g.x, g.y));
  const pies = new Set<string>();
  for (const p of PIE_SPOTS) if (floor(p.x, p.y)) {
    pies.add(key(p.x, p.y));
    crumbs.delete(key(p.x, p.y));
  }
  void CENTER;
  return {
    level,
    walls,
    crumbs,
    pies,
    player: { ...PLAYER_START, dir: "left", want: "left" },
    guests,
    tables: [],
    tablesLeft: 3,
    score: carry?.score ?? 0,
    lives: carry?.lives ?? 3,
    status: "playing",
    playerAcc: 0,
    guestAcc: 0,
    freeze: START_FREEZE,
  };
}

export const newGame = () => newLevel(1);

/** Asks for a turn; it's taken at the next junction that allows it. */
export function want(state: GloutonState, dir: Dir): GloutonState {
  return { ...state, player: { ...state.player, want: dir } };
}

const tableAt = (s: GloutonState, x: number, y: number) => s.tables.some((t) => t.x === x && t.y === y);
export const open = (s: GloutonState, x: number, y: number) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && !s.walls[y]![x] && !tableAt(s, x, y);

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

function targetOf(s: GloutonState, g: Guest, rand: () => number): Pt {
  const p = s.player;
  if (g.kind === "ambusher") {
    for (let n = 4; n >= 1; n--) {
      const t = { x: p.x + D[p.dir].x * n, y: p.y + D[p.dir].y * n };
      if (open(s, t.x, t.y)) return t;
    }
  }
  if (g.kind === "wanderer" && rand() < 0.45) {
    const cells = [] as Pt[];
    for (let y = 1; y < SIZE; y += 2) for (let x = 1; x < SIZE; x += 2) cells.push({ x, y });
    return cells[Math.floor(rand() * cells.length)]!;
  }
  return { x: p.x, y: p.y };
}

function moveGuest(s: GloutonState, g: Guest, rand: () => number): Guest {
  if (g.away > 0 || g.stun > 0) return g;
  // Never turn straight back unless it's the only way.
  const dir = pathStep(s, g, targetOf(s, g, rand), OPP[g.dir]) ?? pathStep(s, g, targetOf(s, g, rand)) ?? null;
  if (!dir) return g;
  return { ...g, x: g.x + D[dir].x, y: g.y + D[dir].y, dir };
}

/** What happens when the glutton and a guest share a tile. */
function meet(s: GloutonState): GloutonState {
  let state = s;
  for (const [i, g] of s.guests.entries()) {
    if (g.away > 0 || g.x !== s.player.x || g.y !== s.player.y) continue;
    if (g.stun > 0) {
      state = { ...state, score: state.score + 200, guests: state.guests.map((h, k) => (k === i ? { ...h, ...DOORS[i % DOORS.length]!, stun: 0, away: AWAY_MS } : h)) };
    } else {
      const lives = state.lives - 1;
      return { ...state, lives, status: lives > 0 ? "dead" : "over" };
    }
  }
  return state;
}

/** Back to the start after losing a life: crumbs stay eaten. */
export function respawn(state: GloutonState): GloutonState {
  if (state.status !== "dead") return state;
  return {
    ...state,
    status: "playing",
    player: { ...PLAYER_START, dir: "left", want: "left" },
    guests: state.guests.map((g, i) => ({ ...g, ...DOORS[i % DOORS.length]!, stun: 0, away: 0, dir: "down" })),
    tables: [],
    playerAcc: 0,
    guestAcc: 0,
    freeze: START_FREEZE,
  };
}

/** Moves the game on by `dt` ms. */
/** The tile step the glutton will take at his next move ({0,0} when a wall stops him): lets the screen glide him there. */
export function stepAhead(s: GloutonState): Pt {
  const p = s.player;
  const dir = open(s, p.x + D[p.want].x, p.y + D[p.want].y) ? p.want : p.dir;
  return open(s, p.x + D[dir].x, p.y + D[dir].y) ? D[dir] : { x: 0, y: 0 };
}

export function advance(state: GloutonState, dt: number, rand: () => number): GloutonState {
  if (state.status !== "playing") return state;
  let s: GloutonState = {
    ...state,
    tables: state.tables.map((t) => ({ ...t, ttl: t.ttl - dt })).filter((t) => t.ttl > 0),
    guests: state.guests.map((g) => ({ ...g, stun: Math.max(0, g.stun - dt), away: Math.max(0, g.away - dt) })),
  };
  if (s.freeze > 0) return { ...s, freeze: Math.max(0, s.freeze - dt) };
  s = { ...s, playerAcc: s.playerAcc + dt, guestAcc: s.guestAcc + dt };

  while (s.playerAcc >= PLAYER_MS && s.status === "playing") {
    s = { ...s, playerAcc: s.playerAcc - PLAYER_MS };
    const p = s.player;
    // Take the wanted turn if it's open, else keep going.
    let dir = p.dir;
    if (open(s, p.x + D[p.want].x, p.y + D[p.want].y)) dir = p.want;
    if (open(s, p.x + D[dir].x, p.y + D[dir].y)) {
      const x = p.x + D[dir].x;
      const y = p.y + D[dir].y;
      const k = key(x, y);
      let score = s.score;
      const crumbs = new Set(s.crumbs);
      const pies = new Set(s.pies);
      let guests = s.guests;
      if (crumbs.delete(k)) score += 10;
      if (pies.delete(k)) {
        score += 50;
        guests = guests.map((g) => (g.away > 0 ? g : { ...g, stun: STUN_MS }));
      }
      s = { ...s, player: { ...p, x, y, dir }, crumbs, pies, guests, score };
    } else s = { ...s, player: { ...p, dir } };
    s = meet(s);
    if (s.status === "playing" && s.crumbs.size === 0 && s.pies.size === 0) return newLevel(s.level + 1, { score: s.score + 100 * s.level, lives: s.lives });
  }
  const gms = guestMs(s.level);
  while (s.guestAcc >= gms && s.status === "playing") {
    s = { ...s, guestAcc: s.guestAcc - gms };
    // Stunned guests stand still; away ones re-enter once their time is over.
    s = { ...s, guests: s.guests.map((g) => moveGuest(s, g, rand)) };
    s = meet(s);
  }
  return s;
}
