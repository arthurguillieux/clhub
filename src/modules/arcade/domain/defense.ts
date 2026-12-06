/**
 * Un service à l'Espiègle (a nod to the restaurant two members run): grumpy customers file through the room towards
 * the door; jokes, dishes and drinks cheer them up on the way. One who is won over tips and sits down; one who
 * leaves grumpy costs stars. Twelve short tables. Three things keep it from being « put towers down and watch »:
 * customers one tower leaves cold (MOODS), two powers to time (the treat, « Chaud devant ! »), and a tower that costs
 * more each time the same kind is bought. In the code `hp` is the grumpiness left, and a « tower » whoever serves.
 * Pure and mutable: every function changes the state it's handed, which is what a game loop wants.
 */
export const COLS = 9;
export const ROWS = 12;
export const CELL = 40;
export const W = COLS * CELL;
export const H = ROWS * CELL;
export const WAVES = 12;
export const START_LIVES = 10;
export const START_MONEY = 130;

/** The path, as the cells where it turns. The guests come in from the left edge and leave at the last one. */
export const WAYPOINTS: [number, number][] = [[-1, 1], [7, 1], [7, 3], [1, 3], [1, 5], [7, 5], [7, 7], [1, 7], [1, 9], [8, 9], [8, 11]];
const POINTS = WAYPOINTS.map(([c, r]) => ({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 }));
const LENGTHS = POINTS.slice(1).map((p, i) => Math.hypot(p.x - POINTS[i]!.x, p.y - POINTS[i]!.y));
/** The path's turning points in pixels, for drawing. */
export const POINTS_FOR_DRAW = POINTS;
export const PATH_LENGTH = LENGTHS.reduce((a, b) => a + b, 0);

export const PATH_CELLS = new Set<string>();
WAYPOINTS.slice(1).forEach(([c, r], i) => {
  const [c0, r0] = WAYPOINTS[i]!;
  for (let k = 0; k <= Math.max(Math.abs(c - c0), Math.abs(r - r0)); k++) PATH_CELLS.add(`${c0 + Math.sign(c - c0) * k},${r0 + Math.sign(r - r0) * k}`);
});

/** Where a guest that has walked `dist` px is. */
export function pointAt(dist: number): { x: number; y: number } {
  let d = Math.max(0, dist);
  for (let i = 0; i < LENGTHS.length; i++) {
    if (d <= LENGTHS[i]!) {
      const a = POINTS[i]!;
      const b = POINTS[i + 1]!;
      const k = d / LENGTHS[i]!;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
    d -= LENGTHS[i]!;
  }
  return POINTS[POINTS.length - 1]!;
}

export type TowerKind = "joke" | "dish" | "drink";
export const TOWERS: Record<TowerKind, { name: string; cost: number; range: number; dmg: number; every: number; color: string; splash?: number; slow?: number; blurb: string }> = {
  joke: { name: "Le bon mot", cost: 40, range: 95, dmg: 7, every: 0.35, color: "#ffe27a", blurb: "Des blagues en rafale. Les blasés n'y sourient pas." },
  dish: { name: "La cuisine", cost: 75, range: 105, dmg: 24, every: 1.2, color: "#ff9a7a", splash: 38, blurb: "Un plat régale toute la tablée. Pas les difficiles." },
  drink: { name: "Le bar", cost: 55, range: 85, dmg: 3, every: 0.7, color: "#9ff0c0", slow: 0.5, blurb: "Un verre, et on prend son temps. Sauf les pressés." },
};
export const MAX_LEVEL = 3;
/** Each tower of a kind already standing makes the next one of that kind dearer by this share of its price. */
const RISE = 0.35;
export const costOf = (s: Defense, kind: TowerKind) => Math.round(TOWERS[kind].cost * (1 + RISE * s.towers.filter((t) => t.kind === kind).length));
export const upgradeCost = (kind: TowerKind, level: number) => Math.round(TOWERS[kind].cost * 0.6 * level);
const dmgMul = (level: number) => 1 + 0.7 * (level - 1);

export type GuestKind = "walker" | "runner" | "tank" | "grump";
export const GUESTS: Record<GuestKind, { hp: number; speed: number; reward: number; cost: number; color: string }> = {
  walker: { hp: 30, speed: 70, reward: 6, cost: 1, color: "#ff7a29" },
  runner: { hp: 18, speed: 125, reward: 5, cost: 1, color: "#c04dff" },
  tank: { hp: 150, speed: 48, reward: 18, cost: 3, color: "#ff4d5e" },
  grump: { hp: 48, speed: 62, reward: 12, cost: 1, color: "#39ffb0" },
};

/** What leaves a customer cold: the blasé the jokes, the picky the dishes, the hurried the drinks. */
export type Mood = "blase" | "picky" | "hurried";
export const MOODS: Record<Mood, TowerKind> = { blase: "joke", picky: "dish", hurried: "drink" };
/** The share that still gets through. The hurried only refuse to slow down: the drink itself still pleases them. */
const THROUGH = 0.15;
export const resists = (g: { mood: Mood | null }, kind: TowerKind) => g.mood !== null && MOODS[g.mood] === kind;

/** A grump (« le râleur ») spoils the mood around him: every HEAL_EVERY seconds, a share of it is lost again. */
const HEAL_EVERY = 1.5;
const HEAL_RANGE = 62;
const HEAL_SHARE = 0.08;

/** The two powers the player sets off himself. */
export type Power = "treat" | "hot";
export const POWERS: Record<Power, { name: string; every: number; blurb: string }> = {
  treat: { name: "Tournée", every: 24, blurb: "Touche l'allée là où tu offres la tournée." },
  hot: { name: "Chaud !", every: 32, blurb: "« Chaud devant ! » : tout le monde s'arrête 2,5 secondes." },
};
export const TREAT_RANGE = 46;
const TREAT_SHARE = 0.25;
const TREAT_LASTS = 5;
const TREAT_SLOW = 0.5;
const HOT_LASTS = 2.5;

export interface Tower {
  kind: TowerKind;
  c: number;
  r: number;
  level: number;
  cd: number;
  spent: number;
}
export interface Guest {
  id: number;
  kind: GuestKind;
  mood: Mood | null;
  /** A grump's seconds before he complains again. */
  healIn: number;
  hp: number;
  maxHp: number;
  dist: number;
  /** Seconds of slowness left, and how strong. */
  slow: number;
  slowBy: number;
}
export interface Shot {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  ttl: number;
  splash: number;
}

export interface Arrival {
  kind: GuestKind;
  mood: Mood | null;
}
export interface Tray {
  x: number;
  y: number;
  ttl: number;
}

export interface Defense {
  towers: Tower[];
  guests: Guest[];
  shots: Shot[];
  trays: Tray[];
  /** Seconds before each power can be used again. */
  wait: Record<Power, number>;
  /** Seconds the hot still holds everyone. */
  freeze: number;
  money: number;
  lives: number;
  /** Waves sent so far. */
  wave: number;
  queue: (Arrival & { wave: number })[];
  spawnIn: number;
  /** Seconds before the next wave leaves by itself. */
  nextIn: number;
  kills: number;
  /** Points won by calling waves early. */
  daring: number;
  status: "playing" | "won" | "lost";
  t: number;
  nextId: number;
  /** The clear bonus of the current wave was given. */
  paid: boolean;
}

export const newDefense = (): Defense => ({ towers: [], guests: [], shots: [], trays: [], wait: { treat: 0, hot: 0 }, freeze: 0, money: START_MONEY, lives: START_LIVES, wave: 0, queue: [], spawnIn: 0, nextIn: 8, kills: 0, daring: 0, status: "playing", t: 0, nextId: 1, paid: true });

/** The moods of each wave, in turn along the line. */
const CROWD: Record<number, (Mood | null)[]> = {
  4: ["blase", null],
  5: ["blase", null, null],
  6: ["picky", null],
  7: ["picky", "blase", null],
  8: ["hurried", "hurried", "blase"],
  9: ["picky", "picky", "blase", null],
  10: ["hurried", "blase", "blase", "picky"],
  11: ["picky", "hurried", "picky", "blase"],
  12: ["picky", "blase", "hurried"],
};
/** What a wave brings that is new, in one line. */
const NEWS: Record<number, string> = {
  1: "Les premiers grognons",
  2: "Encore des grognons",
  3: "Les enfants courent partout",
  4: "Les blasés : rien ne les fait rire",
  5: "Les critiques : 3 étoiles chacun",
  6: "Les difficiles boudent les plats",
  7: "Les râleurs plombent l'ambiance",
  8: "Les pressés refusent de trinquer",
  9: "Difficiles et râleurs",
  10: "Blasés et pressés",
  11: "Difficiles, pressés, critiques",
  12: "Le coup de feu : tous à la fois",
};
export const waveNews = (n: number) => NEWS[n] ?? "";

/** Who walks in wave `n` (1-based): runners from the 3rd, moods from the 4th, tanks from the 5th, grumps from the 7th. */
export function waveList(n: number): Arrival[] {
  const kinds: GuestKind[] = [];
  const walkers = 6 + Math.round(n * 1.8);
  const runners = n >= 3 ? Math.floor(n / 2) + 1 : 0;
  const tanks = n >= 5 ? Math.floor((n - 3) / 2) : 0;
  const grumps = n >= 7 ? Math.floor((n - 5) / 2) : 0;
  for (let i = 0; i < walkers; i++) kinds.push("walker");
  for (let i = 0; i < runners; i++) kinds.splice(2 + i * 3, 0, "runner");
  for (let i = 0; i < tanks; i++) kinds.splice(4 + i * 4, 0, "tank");
  for (let i = 0; i < grumps; i++) kinds.splice(5 + i * 6, 0, "grump");
  const crowd = CROWD[n] ?? [null];
  return kinds.map((kind, i) => ({ kind, mood: kind === "grump" ? null : crowd[i % crowd.length]! }));
}
/** The next wave at a glance: how many of each kind of threat (a mood says more than who has it). */
export function waveSummary(n: number): (Arrival & { count: number })[] {
  const out: (Arrival & { count: number })[] = [];
  for (const g of waveList(n)) {
    const look: Arrival = g.kind === "tank" || g.kind === "grump" ? { kind: g.kind, mood: null } : g.mood ? { kind: "walker", mood: g.mood } : g;
    const same = out.find((o) => o.kind === look.kind && o.mood === look.mood);
    if (same) same.count++;
    else out.push({ ...look, count: 1 });
  }
  return out;
}
/** Set with scripts/espiegle-curve.ts, like RISE and the price of upgrades. */
const hpMul = (n: number) => Math.pow(1.2, n - 1);

export const canBuild = (s: Defense, c: number, r: number) => c >= 0 && r >= 0 && c < COLS && r < ROWS && !PATH_CELLS.has(`${c},${r}`) && !s.towers.some((t) => t.c === c && t.r === r);

export function build(s: Defense, kind: TowerKind, c: number, r: number): boolean {
  if (s.status !== "playing" || !canBuild(s, c, r) || s.money < costOf(s, kind)) return false;
  const cost = costOf(s, kind);
  s.money -= cost;
  s.towers.push({ kind, c, r, level: 1, cd: 0, spent: cost });
  return true;
}
export function upgrade(s: Defense, t: Tower): boolean {
  const cost = upgradeCost(t.kind, t.level);
  if (s.status !== "playing" || t.level >= MAX_LEVEL || s.money < cost) return false;
  s.money -= cost;
  t.level += 1;
  t.spent += cost;
  return true;
}
export function sell(s: Defense, t: Tower): void {
  if (s.status !== "playing") return;
  s.money += Math.round(t.spent * 0.6);
  s.towers = s.towers.filter((x) => x !== t);
}
export const towerAt = (s: Defense, c: number, r: number) => s.towers.find((t) => t.c === c && t.r === r) ?? null;
export const rangeOf = (t: Tower) => TOWERS[t.kind].range + (t.level - 1) * 8;

/** « La tournée »: a tray of bites set down at a point. It cheers up whoever is there, then those who pass linger a while. */
export function offerTreat(s: Defense, x: number, y: number): boolean {
  if (s.status !== "playing" || s.wait.treat > 0) return false;
  s.wait.treat = POWERS.treat.every;
  s.trays.push({ x, y, ttl: TREAT_LASTS });
  for (const g of s.guests) if (atTray({ x, y }, g)) g.hp -= g.maxHp * TREAT_SHARE;
  return true;
}
/** « Chaud devant ! »: everyone stops, whatever their mood. */
export function shoutHot(s: Defense): boolean {
  if (s.status !== "playing" || s.wait.hot > 0) return false;
  s.wait.hot = POWERS.hot.every;
  s.freeze = HOT_LASTS;
  return true;
}
function atTray(p: { x: number; y: number }, g: Guest) {
  const at = pointAt(g.dist);
  return Math.hypot(at.x - p.x, at.y - p.y) <= TREAT_RANGE;
}

/** Sends the next wave now; the seconds saved become a few coins, and points (not for the first one, which costs nothing to call). */
export function callWave(s: Defense): boolean {
  if (s.status !== "playing" || s.wave >= WAVES) return false;
  s.money += Math.round(s.nextIn * 0.8);
  if (s.wave > 0) s.daring += Math.floor(s.nextIn) * 5;
  startWave(s);
  return true;
}
function startWave(s: Defense) {
  s.wave += 1;
  s.queue = [...s.queue, ...waveList(s.wave).map((a) => ({ ...a, wave: s.wave }))];
  s.spawnIn = Math.min(s.spawnIn, 0);
  s.paid = false;
  s.nextIn = s.wave >= WAVES ? Infinity : 14;
}

/** Points: every customer won over, every wave served, every second saved by calling a wave early, and a bonus for keeping a star to the end. */
export const scoreOf = (s: Defense) => s.kills * 10 + s.daring + Math.max(0, s.wave - 1 + (s.status === "won" ? 1 : 0)) * 100 + (s.status === "won" ? 500 + s.lives * 100 : 0);

export function advance(s: Defense, dt: number): void {
  if (s.status !== "playing") return;
  s.t += dt;
  // The waves.
  if (s.wave < WAVES) {
    s.nextIn -= dt;
    if (s.nextIn <= 0) startWave(s);
  }
  if (s.queue.length > 0) {
    s.spawnIn -= dt;
    if (s.spawnIn <= 0) {
      const { kind, mood, wave } = s.queue.shift()!;
      const hp = Math.round(GUESTS[kind].hp * hpMul(wave));
      s.guests.push({ id: s.nextId++, kind, mood, healIn: HEAL_EVERY, hp, maxHp: hp, dist: 0, slow: 0, slowBy: 0 });
      s.spawnIn = kind === "runner" ? 0.5 : kind === "tank" ? 1.3 : 0.8;
    }
  }
  // The powers.
  s.wait.treat = Math.max(0, s.wait.treat - dt);
  s.wait.hot = Math.max(0, s.wait.hot - dt);
  s.freeze = Math.max(0, s.freeze - dt);
  for (const p of s.trays) p.ttl -= dt;
  s.trays = s.trays.filter((p) => p.ttl > 0);
  // The customers walk, unless « Chaud devant ! » holds them; grumps spoil the mood around them.
  for (const g of s.guests) {
    g.slow = Math.max(0, g.slow - dt);
    if (s.freeze > 0) continue;
    const linger = s.trays.some((p) => atTray(p, g)) ? 1 - TREAT_SLOW : 1;
    g.dist += GUESTS[g.kind].speed * (g.slow > 0 ? 1 - g.slowBy : 1) * linger * dt;
    if (g.kind !== "grump") continue;
    g.healIn -= dt;
    if (g.healIn > 0) continue;
    g.healIn = HEAL_EVERY;
    const at = pointAt(g.dist);
    for (const o of s.guests) {
      const p = pointAt(o.dist);
      if (o !== g && o.hp > 0 && Math.hypot(p.x - at.x, p.y - at.y) <= HEAL_RANGE) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * HEAL_SHARE);
    }
  }
  const arrived = s.guests.filter((g) => g.dist >= PATH_LENGTH);
  if (arrived.length) {
    for (const g of arrived) s.lives -= GUESTS[g.kind].cost;
    s.guests = s.guests.filter((g) => g.dist < PATH_LENGTH);
    if (s.lives <= 0) {
      s.lives = 0;
      s.status = "lost";
      return;
    }
  }
  // The towers serve the customer the furthest along the path inside their range.
  for (const t of s.towers) {
    t.cd -= dt;
    if (t.cd > 0) continue;
    const spec = TOWERS[t.kind];
    const x = t.c * CELL + CELL / 2;
    const y = t.r * CELL + CELL / 2;
    const range = rangeOf(t);
    let target: Guest | null = null;
    for (const g of s.guests) {
      const p = pointAt(g.dist);
      if (Math.hypot(p.x - x, p.y - y) <= range && (!target || g.dist > target.dist)) target = g;
    }
    if (!target) continue;
    t.cd = spec.every;
    const hit = pointAt(target.dist);
    const dmg = spec.dmg * dmgMul(t.level);
    const victims = spec.splash ? s.guests.filter((g) => Math.hypot(pointAt(g.dist).x - hit.x, pointAt(g.dist).y - hit.y) <= spec.splash!) : [target];
    for (const g of victims) {
      const worn = resists(g, t.kind);
      g.hp -= worn && !spec.slow ? dmg * THROUGH : dmg;
      if (spec.slow && !worn) {
        g.slow = 1.6;
        g.slowBy = Math.max(g.slowBy * (g.slow > 0 ? 1 : 0), spec.slow + (t.level - 1) * 0.1);
      }
    }
    s.shots.push({ x1: x, y1: y, x2: hit.x, y2: hit.y, color: spec.color, ttl: 0.14, splash: spec.splash ?? 0 });
  }
  const dead = s.guests.filter((g) => g.hp <= 0);
  if (dead.length) {
    for (const g of dead) s.money += GUESTS[g.kind].reward;
    s.kills += dead.length;
    s.guests = s.guests.filter((g) => g.hp > 0);
  }
  for (const sh of s.shots) sh.ttl -= dt;
  s.shots = s.shots.filter((sh) => sh.ttl > 0);
  // A wave that is over pays a little.
  if (!s.paid && s.queue.length === 0 && s.guests.length === 0) {
    s.paid = true;
    s.money += 10 + s.wave * 2;
  }
  if (s.wave >= WAVES && s.queue.length === 0 && s.guests.length === 0) s.status = "won";
}
