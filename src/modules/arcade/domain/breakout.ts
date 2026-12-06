/**
 * Casse-briques: a paddle, balls, bricks — and capsules that fall from broken bricks (more balls, a wider paddle,
 * a slower ball, a fireball, an extra life). Pure: the caller hands the clock in (`dt`, seconds) and the randomness.
 * The pace is meant for a quick game: a level is short, and every level is faster than the last with a narrower paddle.
 */
export const W = 360;
export const H = 480;
export const PADDLE_H = 10;
export const PADDLE_Y = H - 34;
export const BALL_R = 6;
const COLS = 9;
const BRICK_W = W / COLS;
const BRICK_H = 16;
const TOP = 56;
export const ROW_COLORS = ["#ff4d5e", "#ff7a29", "#ffcc29", "#39ffb0", "#29e0ff", "#c04dff", "#ff3ec9", "#baff29"];

/** The knobs of the difficulty curve: change them here, then read the curve again (scripts/breakout-curve.ts). */
export const TUNING = {
  /** Ball speed (px/s) at level 1, what each level adds, and the ceiling. */
  speedStart: 340,
  speedPerLevel: 80,
  speedMax: 800,
  /** Each brick hit speeds the ball up this much, up to this multiple of the level's speed. */
  hitBoost: 1.015,
  hitCap: 1.5,
  /** Paddle width at level 1, what each level takes away, and the narrowest. */
  paddleStart: 72,
  paddlePerLevel: 8,
  paddleMin: 30,
  /** Rows of bricks at level 1 (one more each level, up to 7): few at first, for a quick start. */
  rowsStart: 2,
  /** Chance that a broken brick lets a capsule fall. */
  dropChance: 0.13,
  maxLives: 5,
  maxBalls: 8,
} as const;

export type PowerKind = "split" | "wide" | "slow" | "mega" | "life";
/** What each capsule does, for the screen and the rules page. */
export const POWERS: Record<PowerKind, { label: string; color: string; symbol: string; seconds?: number; weight: number }> = {
  split: { label: "Trois billes", color: "#29e0ff", symbol: "×3", weight: 3 },
  wide: { label: "Raquette large", color: "#39ffb0", symbol: "↔", seconds: 12, weight: 3 },
  slow: { label: "Bille lente", color: "#c04dff", symbol: "S", seconds: 9, weight: 2 },
  mega: { label: "Boule de feu", color: "#ff7a29", symbol: "★", seconds: 6, weight: 2 },
  life: { label: "Vie en plus", color: "#ff4d5e", symbol: "♥", weight: 1 },
};

export interface Brick {
  x: number;
  y: number;
  hp: number;
  color: string;
  points: number;
}
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface Drop {
  x: number;
  y: number;
  kind: PowerKind;
}
export interface BreakoutState {
  paddleX: number;
  /** The balls in play; while `stuck` the only ball rides the paddle, waiting to be launched. */
  balls: Ball[];
  stuck: boolean;
  bricks: Brick[];
  drops: Drop[];
  /** Seconds left of each timed capsule. */
  effects: { wide: number; slow: number; mega: number };
  lives: number;
  score: number;
  level: number;
  status: "playing" | "over";
  /** Seconds of play so far (the ball in the air): what the difficulty curve is judged on. */
  seconds: number;
}

const NO_EFFECTS = { wide: 0, slow: 0, mega: 0 };

/** Rows grow with the level (fewer bricks at first), the upper ones are tougher from level 2. */
export function bricksFor(level: number): Brick[] {
  const rows = Math.min(7, TUNING.rowsStart + level - 1);
  const out: Brick[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < COLS; c++) {
      // a gap pattern so levels don't all look alike
      if (level % 3 === 2 && (c + r) % 4 === 0) continue;
      if (level % 3 === 0 && r % 2 === 1 && c % 3 === 1) continue;
      out.push({ x: c * BRICK_W, y: TOP + r * BRICK_H, hp: level >= 2 && r < Math.floor(level / 2) ? 2 : 1, color: ROW_COLORS[r % ROW_COLORS.length]!, points: (rows - r) * 10 });
    }
  return out;
}

export const speedOf = (level: number) => Math.min(TUNING.speedMax, TUNING.speedStart + (level - 1) * TUNING.speedPerLevel);
export const paddleBase = (level: number) => Math.max(TUNING.paddleMin, TUNING.paddleStart - (level - 1) * TUNING.paddlePerLevel);
export const paddleWidth = (s: BreakoutState) => paddleBase(s.level) * (s.effects.wide > 0 ? 1.5 : 1);

const restingBall = (paddleX: number): Ball => ({ x: paddleX, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0 });

export function newGame(): BreakoutState {
  return newLevel(1, 3, 0, 0);
}

function newLevel(level: number, lives: number, score: number, seconds: number): BreakoutState {
  const paddleX = W / 2;
  return { paddleX, balls: [restingBall(paddleX)], stuck: true, bricks: bricksFor(level), drops: [], effects: { ...NO_EFFECTS }, lives, score, level, status: "playing", seconds };
}

export function movePaddle(s: BreakoutState, x: number): BreakoutState {
  const half = paddleWidth(s) / 2;
  const paddleX = Math.max(half, Math.min(W - half, x));
  return { ...s, paddleX, balls: s.stuck ? [restingBall(paddleX)] : s.balls };
}

/** Sends the ball off the paddle, a little to one side or the other so it isn't always the same. */
export function launch(s: BreakoutState, rand: () => number): BreakoutState {
  if (!s.stuck || s.status !== "playing") return s;
  const angle = -Math.PI / 2 + (rand() - 0.5) * 0.7;
  const v = speedOf(s.level);
  return { ...s, stuck: false, balls: [{ ...restingBall(s.paddleX), vx: Math.cos(angle) * v, vy: Math.sin(angle) * v }] };
}

function pickPower(lives: number, rand: () => number): PowerKind {
  const kinds = (Object.keys(POWERS) as PowerKind[]).filter((k) => k !== "life" || lives < TUNING.maxLives);
  const total = kinds.reduce((n, k) => n + POWERS[k].weight, 0);
  let r = rand() * total;
  for (const k of kinds) {
    r -= POWERS[k].weight;
    if (r <= 0) return k;
  }
  return kinds[0]!;
}

function takePower(s: BreakoutState, kind: PowerKind): BreakoutState {
  const score = s.score + 50;
  if (kind === "life") return { ...s, score, lives: Math.min(TUNING.maxLives, s.lives + 1) };
  if (kind === "split") {
    const from = s.balls[0];
    if (!from || s.balls.length >= TUNING.maxBalls) return { ...s, score };
    const turn = (a: number): Ball => {
      const c = Math.cos(a);
      const si = Math.sin(a);
      return { x: from.x, y: from.y, vx: from.vx * c - from.vy * si, vy: from.vx * si + from.vy * c };
    };
    return { ...s, score, balls: [...s.balls, turn(0.4), turn(-0.4)].slice(0, TUNING.maxBalls) };
  }
  const seconds = POWERS[kind].seconds!;
  const effects = { ...s.effects, [kind]: seconds };
  // A wider paddle must not poke out of the screen.
  return movePaddle({ ...s, score, effects }, s.paddleX);
}

/** One slice of time, in small steps so a ball never skips through a brick. */
export function advance(state: BreakoutState, dt: number, rand: () => number = () => 0.5): BreakoutState {
  let s = state;
  if (s.status !== "playing" || s.stuck) return s;
  // Timed capsules run down; the ones that fell are moved and caught (or missed).
  s = { ...s, seconds: s.seconds + dt, effects: { wide: Math.max(0, s.effects.wide - dt), slow: Math.max(0, s.effects.slow - dt), mega: Math.max(0, s.effects.mega - dt) } };
  if (s.drops.length) {
    const half = paddleWidth(s) / 2 + 14;
    const falling: Drop[] = [];
    for (const d of s.drops) {
      const y = d.y + 120 * dt;
      if (y >= PADDLE_Y - 6 && y <= PADDLE_Y + PADDLE_H + 6 && Math.abs(d.x - s.paddleX) <= half) s = takePower(s, d.kind);
      else if (y < H + 20) falling.push({ ...d, y });
    }
    s = { ...s, drops: falling };
  }
  const scale = s.effects.slow > 0 ? 0.7 : 1;
  const fastest = Math.max(...s.balls.map((b) => Math.hypot(b.vx, b.vy)));
  const steps = Math.max(1, Math.ceil((fastest * dt * scale) / 3));
  const h = (dt * scale) / steps;
  for (let i = 0; i < steps && s.status === "playing" && !s.stuck; i++) s = tick(s, h, rand);
  return s;
}

function tick(s: BreakoutState, h: number, rand: () => number): BreakoutState {
  const pw = paddleWidth(s);
  const mega = s.effects.mega > 0;
  const cap = speedOf(s.level) * TUNING.hitCap;
  let bricks = s.bricks;
  let score = s.score;
  const drops = [...s.drops];
  const kept: Ball[] = [];

  for (const ball of s.balls) {
    let { x, y, vx, vy } = ball;
    x += vx * h;
    y += vy * h;
    if (x < BALL_R) {
      x = BALL_R;
      vx = Math.abs(vx);
    } else if (x > W - BALL_R) {
      x = W - BALL_R;
      vx = -Math.abs(vx);
    }
    if (y < BALL_R) {
      y = BALL_R;
      vy = Math.abs(vy);
    }

    // Paddle: the further from its middle, the sharper the angle.
    if (vy > 0 && y + BALL_R >= PADDLE_Y && y - BALL_R <= PADDLE_Y + PADDLE_H && Math.abs(x - s.paddleX) <= pw / 2 + BALL_R) {
      const offset = Math.max(-1, Math.min(1, (x - s.paddleX) / (pw / 2)));
      const v = Math.hypot(vx, vy);
      const angle = -Math.PI / 2 + offset * 1.0;
      vx = Math.cos(angle) * v;
      vy = Math.sin(angle) * v;
      y = PADDLE_Y - BALL_R;
    }

    // Bricks. A fireball goes through everything it touches; any other ball bounces off the first one it meets.
    const touching = (b: Brick) => x + BALL_R > b.x && x - BALL_R < b.x + BRICK_W && y + BALL_R > b.y && y - BALL_R < b.y + BRICK_H;
    const broken = (b: Brick) => {
      score += b.points * s.level;
      if (rand() < TUNING.dropChance) drops.push({ x: b.x + BRICK_W / 2, y: b.y + BRICK_H / 2, kind: pickPower(s.lives, rand) });
    };
    if (mega) {
      const hit = bricks.filter(touching);
      if (hit.length) {
        hit.forEach(broken);
        bricks = bricks.filter((b) => !hit.includes(b));
      }
    } else {
      const hit = bricks.findIndex(touching);
      if (hit >= 0) {
        const b = bricks[hit]!;
        const overlapX = Math.min(x + BALL_R - b.x, b.x + BRICK_W - (x - BALL_R));
        const overlapY = Math.min(y + BALL_R - b.y, b.y + BRICK_H - (y - BALL_R));
        if (overlapX < overlapY) vx = x < b.x + BRICK_W / 2 ? -Math.abs(vx) : Math.abs(vx);
        else vy = y < b.y + BRICK_H / 2 ? -Math.abs(vy) : Math.abs(vy);
        // A little quicker with each brick, capped.
        if (Math.hypot(vx, vy) < cap) {
          vx *= TUNING.hitBoost;
          vy *= TUNING.hitBoost;
        }
        if (b.hp > 1) bricks = bricks.map((k, i) => (i === hit ? { ...k, hp: k.hp - 1 } : k));
        else {
          bricks = bricks.filter((_, i) => i !== hit);
          broken(b);
        }
      }
    }

    if (y - BALL_R <= H) kept.push({ x, y, vx, vy });
  }

  if (bricks.length === 0) return newLevel(s.level + 1, s.lives, score + 100 * s.level, s.seconds);
  if (kept.length === 0) {
    const lives = s.lives - 1;
    if (lives <= 0) return { ...s, bricks, score, drops: [], lives: 0, status: "over", balls: [] };
    // A lost ball takes the capsules' effects with it; the next one starts plain.
    return { ...s, bricks, score, lives, drops: [], effects: { ...NO_EFFECTS }, stuck: true, balls: [restingBall(s.paddleX)] };
  }
  return { ...s, bricks, score, drops, balls: kept };
}
