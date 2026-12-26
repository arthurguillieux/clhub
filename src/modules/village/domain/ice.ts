import { BOAT, JETTY, POND } from "./wild";

/**
 * The pond when it is frozen: how one glides on it. Nothing here is drawn; engine/skating.js does that. Positions are those
 * of the villagers (the middle of a cell is half a cell further), speeds are in cells a millisecond.
 */
export interface Skater {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** One stays this far from the bank, from the boards and from the boat. */
const BANK = 0.5;
const SIDE = 0.35;
const FASTEST = 0.0092;
const PUSH = 0.0000095;
/** What the ice takes away: little when one lets go, so that one keeps gliding. */
const DRAG = 0.00055;

const boards = { x0: JETTY[0]![0], x1: JETTY[0]![0] + 1, y0: Math.min(...JETTY.map((c) => c[1])), y1: Infinity };
const within = (x: number, y: number, b: { x0: number; x1: number; y0: number; y1: number }) => x > b.x0 - SIDE && x < b.x1 + SIDE && y > b.y0 - SIDE && y < b.y1 + SIDE;
const inside = (x: number, y: number) => ((x - POND.x) / (POND.rx - BANK)) ** 2 + ((y - POND.y) / (POND.ry - BANK)) ** 2 < 1;

/** Can one skate there? */
export const iceAt = (x: number, y: number) => inside(x + 0.5, y + 0.5) && !within(x + 0.5, y + 0.5, boards) && !within(x + 0.5, y + 0.5, BOAT);

/** Beside the ice, or on it: near enough to put skates on. */
export const byTheIce = (x: number, y: number) => ((x + 0.5 - POND.x) / (POND.rx + 1.4)) ** 2 + ((y + 0.5 - POND.y) / (POND.ry + 1.4)) ** 2 < 1;

/** The nearest cell of ice, to step onto. */
export function ontoIce(x: number, y: number): [number, number] {
  let best: [number, number] = [Math.round(POND.x), Math.round(POND.y)],
    least = Infinity;
  for (let i = Math.floor(POND.x - POND.rx); i <= POND.x + POND.rx; i++)
    for (let j = Math.floor(POND.y - POND.ry); j <= POND.y + POND.ry; j++) {
      const d = Math.hypot(i - x, j - y);
      if (d < least && iceAt(i, j)) [best, least] = [[i, j], d];
    }
  return best;
}

/** Towards a place one touched: hard at first, then letting oneself glide up to it. */
export function towards(s: Skater, x: number, y: number): [number, number] | null {
  const dx = x - s.x,
    dy = y - s.y,
    far = Math.hypot(dx, dy);
  if (far < 0.6) return null;
  const pace = Math.min(FASTEST, far * 0.0022),
    u = (dx / far) * pace - s.vx,
    v = (dy / far) * pace - s.vy,
    l = Math.hypot(u, v);
  const k = Math.min(1, l / 0.002) / (l || 1);
  return [u * k, v * k];
}

/** `dt` milliseconds of gliding, pushing that way or not at all. True when one bumped into the bank, gently. */
export function glide(s: Skater, push: readonly [number, number] | null, dt: number): boolean {
  if (push) {
    s.vx += push[0] * PUSH * dt * 1.6;
    s.vy += push[1] * PUSH * dt * 1.6;
  }
  const keep = Math.exp(-dt * DRAG);
  s.vx *= keep;
  s.vy *= keep;
  const v = Math.hypot(s.vx, s.vy);
  if (v > FASTEST) {
    s.vx *= FASTEST / v;
    s.vy *= FASTEST / v;
  }
  let bumped = false;
  const n = Math.max(1, Math.ceil((v * dt) / 0.12));
  for (let i = 0; i < n; i++) {
    const x = s.x + (s.vx * dt) / n,
      y = s.y + (s.vy * dt) / n;
    if (iceAt(x, y)) {
      s.x = x;
      s.y = y;
      continue;
    }
    bumped = true;
    if (!inside(x + 0.5, y + 0.5)) {
      // Along the bank, turned back a little.
      const a = (x + 0.5 - POND.x) / (POND.rx - BANK) ** 2,
        b = (y + 0.5 - POND.y) / (POND.ry - BANK) ** 2,
        l = Math.hypot(a, b) || 1,
        out = (s.vx * a + s.vy * b) / l;
      if (out > 0) {
        s.vx -= (1.3 * out * a) / l;
        s.vy -= (1.3 * out * b) / l;
      }
    } else if (iceAt(s.x, y)) s.vx *= -0.3;
    else if (iceAt(x, s.y)) s.vy *= -0.3;
    else {
      s.vx *= -0.3;
      s.vy *= -0.3;
    }
  }
  return bumped;
}
