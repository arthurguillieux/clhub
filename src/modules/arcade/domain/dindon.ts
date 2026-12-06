/** La Course du Dindon: a turkey running from the Christmas table, jumping the logs and ducking the geese. Pure; y grows upwards. */
export const W = 480;
export const H = 200;
export const GROUND = 24; // y of the ground line from the bottom of the screen
export const X = 70; // the turkey's x
export const STAND = 46;
export const DUCK = 24;
export const BODY_W = 34;
export const GRAVITY = 2400;
export const JUMP = 720;

export type ObstacleKind = "log" | "bush" | "goose";
export interface Obstacle {
  kind: ObstacleKind;
  x: number;
  w: number;
  h: number;
  /** Height of its underside above the ground. */
  y: number;
}

/** Corn is worth 5 m; the golden egg absorbs a collision; the chilli makes him sprint, untouchable, breaking everything. */
export type ItemKind = "corn" | "egg" | "chilli";
export interface Item {
  kind: ItemKind;
  x: number;
  /** Height above the ground. */
  y: number;
}
export const CORN_METRES = 5;
export const RAGE_SECONDS = 3.5;

export interface Run {
  items: Item[];
  /** Metres won with corn and smashed obstacles. */
  bonus: number;
  shield: boolean;
  /** Seconds of sprint left. */
  rage: number;

  /** Feet height above the ground. */
  y: number;
  vy: number;
  ducking: boolean;
  /** Distance run, in px. */
  dist: number;
  obstacles: Obstacle[];
  /** Distance left before the next obstacle appears. */
  until: number;
  alive: boolean;
  t: number;
}

/** Speed in px/s: starts calm, never stops growing until the cap. */
export const speedAt = (dist: number) => Math.min(780, 270 + dist * 0.012);
/** Day and night swap every 600 m: the sky changes, and so does what flies. */
export const isNight = (r: Run) => Math.floor(r.dist / 12000) % 2 === 1;
/** Metres shown: 1 per 20 px. */
export const metres = (r: Run) => Math.floor(r.dist / 20) + r.bonus;

export const newRun = (): Run => ({ items: [], bonus: 0, shield: false, rage: 0, y: 0, vy: 0, ducking: false, dist: 0, obstacles: [], until: 380, alive: true, t: 0 });

export function jump(r: Run): Run {
  if (!r.alive || r.y > 0 || r.ducking) return r;
  return { ...r, vy: JUMP };
}

export const duck = (r: Run, on: boolean): Run => (r.alive && r.ducking !== on ? { ...r, ducking: on, vy: on && r.y > 0 ? -JUMP : r.vy } : r);

function spawn(r: Run, rand: () => number): Obstacle {
  const geese = r.dist > 2500 && rand() < (isNight(r) ? 0.45 : 0.3);
  if (geese) return { kind: "goose", x: W + 20, w: 34, h: 20, y: rand() < 0.35 ? 70 : 38 };
  if (rand() < 0.5) return { kind: "bush", x: W + 20, w: 22 + rand() * 20, h: 26 + rand() * 12, y: 0 };
  return { kind: "log", x: W + 20, w: 30 + rand() * 40, h: 18 + rand() * 10, y: 0 };
}

export const hitbox = (r: Run) => ({ x: X - BODY_W / 2 + 5, w: BODY_W - 10, y: r.y + 2, h: (r.ducking ? DUCK : STAND) - 6 });

/** Advances by `dt` seconds. A new object; the same one once the turkey is caught. */
export function step(r: Run, dt: number, rand: () => number): Run {
  if (!r.alive) return r;
  const v = speedAt(r.dist) * (r.rage > 0 ? 1.45 : 1);
  let { y, vy } = r;
  vy -= GRAVITY * (r.ducking && y > 0 ? 1.6 : 1) * dt;
  y += vy * dt;
  if (y <= 0) {
    y = 0;
    vy = 0;
  }
  const dx = v * dt;
  let obstacles = r.obstacles.map((o) => ({ ...o, x: o.x - dx })).filter((o) => o.x + o.w > -10);
  let items = r.items.map((i) => ({ ...i, x: i.x - dx })).filter((i) => i.x > -20);
  let until = r.until - dx;
  if (until <= 0) {
    const o = spawn(r, rand);
    obstacles = [...obstacles, o];
    // Rewards: an arc of corn over a log or a bush (worth the jump), corn at ground level under a goose, now and then a treat.
    if (rand() < 0.6) {
      const mid = o.x + o.w / 2;
      const arc = o.kind === "goose" ? [4, 4, 4] : [40, 58, 40];
      arc.forEach((h, k) => items.push({ kind: "corn", x: mid + (k - 1) * 18, y: h }));
    }
    until = v * (1 + rand());
    if (rand() < 0.12) items.push({ kind: rand() < 0.5 ? "egg" : "chilli", x: W + 20 + until / 2, y: 26 });
  }
  let { bonus, shield, rage } = r;
  rage = Math.max(0, rage - dt);
  const next: Run = { ...r, y, vy, dist: r.dist + dx, obstacles, items, until, bonus, shield, rage, t: r.t + dt };
  const me = hitbox(next);
  items = items.filter((i) => {
    if (i.x < me.x - 10 || i.x > me.x + me.w + 10 || i.y < me.y - 10 || i.y > me.y + me.h + 10) return true;
    if (i.kind === "corn") bonus += CORN_METRES;
    else if (i.kind === "egg") shield = true;
    else rage = RAGE_SECONDS;
    return false;
  });
  next.items = items;
  next.bonus = bonus;
  next.shield = shield;
  next.rage = rage;
  for (const o of obstacles) {
    if (me.x < o.x + o.w && me.x + me.w > o.x && me.y < o.y + o.h && me.y + me.h > o.y) {
      if (next.rage > 0) {
        // Sprinting: everything on the way is smashed, for a few metres each.
        next.obstacles = next.obstacles.filter((x) => x !== o);
        next.bonus += 3;
      } else if (next.shield) {
        next.shield = false;
        next.rage = 0.6;
        next.obstacles = next.obstacles.filter((x) => x !== o);
      } else return { ...next, alive: false };
    }
  }
  return next;
}
