/** Casse-briques: a paddle, a ball, bricks. Pure — the caller hands the clock in (`dt`, seconds). */
export const W = 360;
export const H = 480;
export const PADDLE_W = 64;
export const PADDLE_H = 10;
export const PADDLE_Y = H - 34;
export const BALL_R = 6;
const COLS = 9;
const BRICK_W = W / COLS;
const BRICK_H = 16;
const TOP = 56;
export const ROW_COLORS = ["#ff4d5e", "#ff7a29", "#ffcc29", "#39ffb0", "#29e0ff", "#c04dff", "#ff3ec9", "#baff29"];

export interface Brick {
  x: number;
  y: number;
  hp: number;
  color: string;
  points: number;
}

export interface BreakoutState {
  paddleX: number;
  ball: { x: number; y: number; vx: number; vy: number; stuck: boolean };
  bricks: Brick[];
  lives: number;
  score: number;
  level: number;
  status: "playing" | "over";
}

/** Rows grow with the level, the upper ones are tougher from level 2, and the pace picks up. */
export function bricksFor(level: number): Brick[] {
  const rows = Math.min(8, 3 + level);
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

export const speedOf = (level: number) => 230 + (level - 1) * 28;

export function newGame(): BreakoutState {
  return newLevel(1, 3, 0);
}

function newLevel(level: number, lives: number, score: number): BreakoutState {
  const paddleX = W / 2;
  return { paddleX, ball: { x: paddleX, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, stuck: true }, bricks: bricksFor(level), lives, score, level, status: "playing" };
}

export function movePaddle(s: BreakoutState, x: number): BreakoutState {
  const paddleX = Math.max(PADDLE_W / 2, Math.min(W - PADDLE_W / 2, x));
  return { ...s, paddleX, ball: s.ball.stuck ? { ...s.ball, x: paddleX } : s.ball };
}

/** Sends the ball off the paddle, a little to one side or the other so it isn't always the same. */
export function launch(s: BreakoutState, rand: () => number): BreakoutState {
  if (!s.ball.stuck || s.status !== "playing") return s;
  const angle = (-Math.PI / 2) + (rand() - 0.5) * 0.7;
  const v = speedOf(s.level);
  return { ...s, ball: { ...s.ball, stuck: false, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v } };
}

/** One slice of time, in small steps so the ball never skips through a brick. */
export function advance(state: BreakoutState, dt: number): BreakoutState {
  let s = state;
  if (s.status !== "playing" || s.ball.stuck) return s;
  const steps = Math.max(1, Math.ceil((Math.hypot(s.ball.vx, s.ball.vy) * dt) / 3));
  const h = dt / steps;
  for (let i = 0; i < steps && s.status === "playing" && !s.ball.stuck; i++) s = tick(s, h);
  return s;
}

function tick(s: BreakoutState, h: number): BreakoutState {
  let { x, y, vx, vy } = s.ball;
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
  if (vy > 0 && y + BALL_R >= PADDLE_Y && y - BALL_R <= PADDLE_Y + PADDLE_H && Math.abs(x - s.paddleX) <= PADDLE_W / 2 + BALL_R) {
    const offset = Math.max(-1, Math.min(1, (x - s.paddleX) / (PADDLE_W / 2)));
    const v = Math.hypot(vx, vy);
    const angle = -Math.PI / 2 + offset * 1.0;
    vx = Math.cos(angle) * v;
    vy = Math.sin(angle) * v;
    y = PADDLE_Y - BALL_R;
  }

  // Bricks: the first one hit, bounced on the axis it was crossed the least.
  let score = s.score;
  const hit = s.bricks.findIndex((b) => x + BALL_R > b.x && x - BALL_R < b.x + BRICK_W && y + BALL_R > b.y && y - BALL_R < b.y + BRICK_H);
  let bricks = s.bricks;
  if (hit >= 0) {
    const b = s.bricks[hit]!;
    const overlapX = Math.min(x + BALL_R - b.x, b.x + BRICK_W - (x - BALL_R));
    const overlapY = Math.min(y + BALL_R - b.y, b.y + BRICK_H - (y - BALL_R));
    if (overlapX < overlapY) vx = x < b.x + BRICK_W / 2 ? -Math.abs(vx) : Math.abs(vx);
    else vy = y < b.y + BRICK_H / 2 ? -Math.abs(vy) : Math.abs(vy);
    // A little quicker with each brick, capped.
    const cap = speedOf(s.level) * 1.5;
    const v = Math.hypot(vx, vy);
    if (v < cap) {
      vx *= 1.004;
      vy *= 1.004;
    }
    if (b.hp > 1) bricks = s.bricks.map((k, i) => (i === hit ? { ...k, hp: k.hp - 1 } : k));
    else {
      bricks = s.bricks.filter((_, i) => i !== hit);
      score += b.points * s.level;
    }
  }

  if (bricks.length === 0) {
    const next = newLevel(s.level + 1, s.lives, score + 100 * s.level);
    return next;
  }
  if (y - BALL_R > H) {
    const lives = s.lives - 1;
    if (lives <= 0) return { ...s, bricks, score, lives: 0, status: "over", ball: { x, y, vx: 0, vy: 0, stuck: true } };
    return { ...s, bricks, score, lives, ball: { x: s.paddleX, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, stuck: true } };
  }
  return { ...s, bricks, score, ball: { ...s.ball, x, y, vx, vy } };
}
