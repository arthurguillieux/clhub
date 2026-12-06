import { describe, expect, it } from "vitest";
import { BALL_R, H, PADDLE_Y, POWERS, TUNING, W, advance, bricksFor, launch, movePaddle, newGame, paddleBase, paddleWidth, speedOf, type Ball, type BreakoutState } from "./breakout";

/** The state with its ball(s) in the air. */
const flying = (s: BreakoutState, ...balls: Partial<Ball>[]): BreakoutState => ({ ...s, stuck: false, balls: balls.map((b) => ({ x: 180, y: 300, vx: 0, vy: 0, ...b })) });
const brick = (o: Partial<BreakoutState["bricks"][number]> = {}) => ({ x: 150, y: 100, hp: 1, color: "#fff", points: 30, ...o });
const far = { x: 0, y: 40, hp: 1, color: "#fff", points: 10 };

describe("casse-briques", () => {
  it("keeps the ball on the paddle until launched, and the paddle inside the screen", () => {
    let s = movePaddle(newGame(), -50);
    expect(s.paddleX).toBeGreaterThanOrEqual(paddleWidth(s) / 2);
    expect(s.balls[0]!.x).toBe(s.paddleX);
    s = movePaddle(s, 9999);
    expect(s.paddleX).toBeLessThanOrEqual(W - paddleWidth(s) / 2);
    const g = launch(s, () => 0.5);
    expect(g.stuck).toBe(false);
    expect(g.balls[0]!.vy).toBeLessThan(0);
  });

  it("bounces on the side walls and the ceiling", () => {
    const s = flying(newGame(), { x: BALL_R + 1, y: 300, vx: -200 });
    expect(advance(s, 0.02).balls[0]!.vx).toBeGreaterThan(0);
    const up = advance(flying({ ...newGame(), bricks: bricksFor(1).slice(0, 1) }, { x: 200, y: BALL_R + 1, vy: -200 }), 0.02);
    expect(up.balls[0]!.vy).toBeGreaterThan(0);
  });

  it("returns off the paddle at an angle that depends on where it lands", () => {
    const base = movePaddle(newGame(), 180);
    const left = advance(flying(base, { x: 160, y: PADDLE_Y - 3, vy: 200 }), 0.02);
    const right = advance(flying(base, { x: 200, y: PADDLE_Y - 3, vy: 200 }), 0.02);
    expect(left.balls[0]!.vy).toBeLessThan(0);
    expect(left.balls[0]!.vx).toBeLessThan(0);
    expect(right.balls[0]!.vx).toBeGreaterThan(0);
  });

  it("breaks a brick, scores its points, and a tough one takes two hits", () => {
    let s = flying({ ...newGame(), bricks: [brick(), far] }, { x: 170, y: 125, vy: -200 });
    s = advance(s, 0.05, () => 0.99);
    expect(s.bricks).toHaveLength(1);
    expect(s.score).toBe(30);
    let t = flying({ ...newGame(), bricks: [brick({ hp: 2 }), far] }, { x: 170, y: 125, vy: -200 });
    t = advance(t, 0.05, () => 0.99);
    expect(t.bricks[0]!.hp).toBe(1);
    expect(t.score).toBe(0);
  });

  it("loses a life when the last ball falls, and the game on the last life", () => {
    const miss = advance(flying(newGame(), { x: 20, y: H - 2, vy: 300 }), 0.1);
    expect(miss.lives).toBe(2);
    expect(miss.stuck).toBe(true);
    expect(miss.balls).toHaveLength(1);
    const last = advance(flying({ ...newGame(), lives: 1 }, { x: 20, y: H - 2, vy: 300 }), 0.1);
    expect(last.status).toBe("over");
  });

  it("clears the last brick into a faster level with a narrower paddle", () => {
    const s = flying({ ...newGame(), bricks: [brick({ points: 10 })] }, { x: 170, y: 125, vy: -200 });
    const next = advance(s, 0.05, () => 0.99);
    expect(next.level).toBe(2);
    expect(next.bricks.length).toBeGreaterThan(bricksFor(1).length);
    expect(next.bricks.some((b) => b.hp === 2)).toBe(true);
    expect(next.score).toBe(10 + 100);
    expect(next.stuck).toBe(true);
    expect(speedOf(2)).toBeGreaterThan(speedOf(1));
    expect(paddleBase(2)).toBeLessThan(paddleBase(1));
  });

  it("the curve keeps rising but stays playable", () => {
    for (let l = 2; l <= 30; l++) {
      expect(speedOf(l)).toBeGreaterThanOrEqual(speedOf(l - 1));
      expect(paddleBase(l)).toBeLessThanOrEqual(paddleBase(l - 1));
    }
    expect(speedOf(99)).toBe(TUNING.speedMax);
    expect(paddleBase(99)).toBe(TUNING.paddleMin);
    expect(bricksFor(1).length).toBeLessThan(bricksFor(4).length);
  });

  describe("capsules", () => {
    const catching = (kind: keyof typeof POWERS, over: Partial<BreakoutState> = {}) =>
      advance({ ...flying({ ...movePaddle(newGame(), 180), bricks: [far, brick({ x: 300, y: 60 })], ...over }, { x: 100, y: 200, vy: 1 }), drops: [{ x: 180, y: PADDLE_Y - 2, kind }] }, 0.05);

    it("a broken brick can let a capsule fall, and it falls", () => {
      const s = flying({ ...newGame(), bricks: [brick(), far] }, { x: 170, y: 125, vy: -200 });
      const broke = advance(s, 0.05, () => 0); // the lowest roll: a capsule falls
      expect(broke.drops).toHaveLength(1);
      const later = advance({ ...broke, balls: [{ x: 100, y: 300, vx: 0, vy: 0 }] }, 0.5);
      expect(later.drops[0]!.y).toBeGreaterThan(broke.drops[0]!.y);
      expect(advance(s, 0.05, () => 0.99).drops).toHaveLength(0);
    });

    it("three balls: two more leave the first one", () => {
      const s = catching("split");
      expect(s.balls).toHaveLength(3);
      expect(s.drops).toHaveLength(0);
      expect(s.score).toBe(50);
    });

    it("a wide paddle, a slow ball and a fireball run down in time", () => {
      expect(paddleWidth(catching("wide"))).toBeCloseTo(paddleBase(1) * 1.5);
      expect(catching("slow").effects.slow).toBeGreaterThan(0);
      let s = catching("mega");
      expect(s.effects.mega).toBeGreaterThan(0);
      s = advance({ ...s, balls: [{ x: 100, y: 300, vx: 0, vy: 0 }] }, POWERS.mega.seconds! + 0.5);
      expect(s.effects.mega).toBe(0);
    });

    it("a fireball goes through bricks instead of bouncing", () => {
      const s = flying({ ...newGame(), effects: { wide: 0, slow: 0, mega: 5 }, bricks: [brick(), brick({ y: 84 }), far] }, { x: 170, y: 125, vy: -300 });
      const t = advance(s, 0.1, () => 0.99);
      expect(t.bricks).toHaveLength(1);
      expect(t.balls[0]!.vy).toBeLessThan(0);
    });

    it("an extra life, never above the limit", () => {
      expect(catching("life").lives).toBe(4);
      expect(catching("life", { lives: TUNING.maxLives }).lives).toBe(TUNING.maxLives);
    });

    it("missed capsules disappear; losing the ball loses the effects and the capsules", () => {
      const missed = advance({ ...flying(newGame(), { x: 100, y: 200, vy: 1 }), drops: [{ x: 20, y: H + 15, kind: "wide" }] }, 0.5);
      expect(missed.drops).toHaveLength(0);
      const lost = advance({ ...flying({ ...newGame(), effects: { wide: 5, slow: 0, mega: 0 } }, { x: 20, y: H - 2, vy: 300 }), drops: [{ x: 100, y: 100, kind: "slow" }] }, 0.1);
      expect(lost.effects.wide).toBe(0);
      expect(lost.drops).toHaveLength(0);
    });

    it("with several balls, one lost costs nothing", () => {
      const s = advance(flying(newGame(), { x: 20, y: H - 2, vy: 300 }, { x: 200, y: 300, vy: -100 }), 0.1);
      expect(s.lives).toBe(3);
      expect(s.balls).toHaveLength(1);
      expect(s.stuck).toBe(false);
    });
  });
});
