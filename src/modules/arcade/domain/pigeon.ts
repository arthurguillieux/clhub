/** Le Pigeon: a flapping pigeon slips between pairs of chimneys. One tap, one flap. Pure; y grows downwards. The score is the gates passed. */
export const W = 360;
export const H = 480;
export const GROUND = 36;
export const X = 90; // the pigeon's x
export const R = 13; // its radius
export const GRAVITY = 1500;
export const FLAP = -430;
export const PIPE_W = 56;

export interface Gate {
  x: number;
  /** Top of the opening. */
  gapY: number;
  gap: number;
  passed: boolean;
}

export interface Flight {
  y: number;
  vy: number;
  gates: Gate[];
  /** Distance left before the next gate. */
  until: number;
  score: number;
  alive: boolean;
  t: number;
}

/** Speed in px/s: calm at first, a little faster every few gates. */
export const speedOf = (score: number) => Math.min(230, 150 + score * 3);
/** Height of the opening: tightens slowly, never below what a flap can follow. */
export const gapOf = (score: number) => Math.max(104, 150 - score * 1.6);

export const newFlight = (): Flight => ({ y: H / 2 - 20, vy: 0, gates: [], until: 160, score: 0, alive: true, t: 0 });

export const flap = (f: Flight): Flight => (f.alive ? { ...f, vy: FLAP } : f);

export function step(f: Flight, dt: number, started: boolean, rand: () => number): Flight {
  if (!f.alive) return f;
  if (!started) {
    // Before the first flap the pigeon hovers.
    return { ...f, y: H / 2 - 20 + Math.sin(f.t * 4) * 6, t: f.t + dt };
  }
  const v = speedOf(f.score);
  const dx = v * dt;
  const vy = f.vy + GRAVITY * dt;
  const y = f.y + vy * dt;
  let gates = f.gates.map((g) => ({ ...g, x: g.x - dx })).filter((g) => g.x + PIPE_W > -10);
  let until = f.until - dx;
  if (until <= 0) {
    const gap = gapOf(f.score);
    const gapY = 50 + rand() * (H - GROUND - 100 - gap);
    gates = [...gates, { x: W + 10, gapY, gap, passed: false }];
    until = 190 + rand() * 40;
  }
  let score = f.score;
  gates = gates.map((g) => {
    if (!g.passed && g.x + PIPE_W < X - R) {
      score += 1;
      return { ...g, passed: true };
    }
    return g;
  });
  const next: Flight = { ...f, y, vy, gates, until, score, t: f.t + dt };
  if (y + R > H - GROUND || y - R < 0) return { ...next, y: Math.min(H - GROUND - R, Math.max(R, y)), alive: false };
  for (const g of gates) {
    if (X + R * 0.8 > g.x && X - R * 0.8 < g.x + PIPE_W && (y - R * 0.8 < g.gapY || y + R * 0.8 > g.gapY + g.gap)) return { ...next, alive: false };
  }
  return next;
}
