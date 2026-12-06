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

export interface Run {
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
/** Metres shown: 1 per 20 px. */
export const metres = (r: Run) => Math.floor(r.dist / 20);

export const newRun = (): Run => ({ y: 0, vy: 0, ducking: false, dist: 0, obstacles: [], until: 380, alive: true, t: 0 });

export function jump(r: Run): Run {
  if (!r.alive || r.y > 0 || r.ducking) return r;
  return { ...r, vy: JUMP };
}

export const duck = (r: Run, on: boolean): Run => (r.alive && r.ducking !== on ? { ...r, ducking: on, vy: on && r.y > 0 ? -JUMP : r.vy } : r);

function spawn(r: Run, rand: () => number): Obstacle {
  const geese = r.dist > 2500 && rand() < 0.3;
  if (geese) return { kind: "goose", x: W + 20, w: 34, h: 20, y: 38 };
  if (rand() < 0.5) return { kind: "bush", x: W + 20, w: 22 + rand() * 20, h: 26 + rand() * 12, y: 0 };
  return { kind: "log", x: W + 20, w: 30 + rand() * 40, h: 18 + rand() * 10, y: 0 };
}

export const hitbox = (r: Run) => ({ x: X - BODY_W / 2 + 5, w: BODY_W - 10, y: r.y + 2, h: (r.ducking ? DUCK : STAND) - 6 });

/** Advances by `dt` seconds. A new object; the same one once the turkey is caught. */
export function step(r: Run, dt: number, rand: () => number): Run {
  if (!r.alive) return r;
  const v = speedAt(r.dist);
  let { y, vy } = r;
  vy -= GRAVITY * (r.ducking && y > 0 ? 1.6 : 1) * dt;
  y += vy * dt;
  if (y <= 0) {
    y = 0;
    vy = 0;
  }
  const dx = v * dt;
  let obstacles = r.obstacles.map((o) => ({ ...o, x: o.x - dx })).filter((o) => o.x + o.w > -10);
  let until = r.until - dx;
  if (until <= 0) {
    obstacles = [...obstacles, spawn(r, rand)];
    // The gap leaves at least a second of running, up to two: always enough to land and jump again.
    until = v * (1 + rand());
  }
  const next: Run = { ...r, y, vy, dist: r.dist + dx, obstacles, until, t: r.t + dt };
  const me = hitbox(next);
  for (const o of obstacles) {
    if (me.x < o.x + o.w && me.x + me.w > o.x && me.y < o.y + o.h && me.y + me.h > o.y) return { ...next, alive: false };
  }
  return next;
}
