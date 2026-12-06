import { describe, expect, it } from "vitest";
import { BALL_R, H, PADDLE_Y, W, advance, bricksFor, launch, movePaddle, newGame, type BreakoutState } from "./breakout";

const flying = (s: BreakoutState, ball: Partial<BreakoutState["ball"]>): BreakoutState => ({ ...s, ball: { ...s.ball, stuck: false, ...ball } });

describe("casse-briques", () => {
  it("keeps the ball on the paddle until launched, and the paddle inside the screen", () => {
    let s = movePaddle(newGame(), -50);
    expect(s.paddleX).toBeGreaterThanOrEqual(32);
    expect(s.ball.x).toBe(s.paddleX);
    s = movePaddle(s, 9999);
    expect(s.paddleX).toBeLessThanOrEqual(W - 32);
    const g = launch(s, () => 0.5);
    expect(g.ball.stuck).toBe(false);
    expect(g.ball.vy).toBeLessThan(0);
  });

  it("bounces on the side walls and the ceiling", () => {
    const s = flying(newGame(), { x: BALL_R + 1, y: 300, vx: -200, vy: 0 });
    expect(advance(s, 0.02).ball.vx).toBeGreaterThan(0);
    const up = advance(flying({ ...newGame(), bricks: bricksFor(1).slice(0, 1) }, { x: 200, y: BALL_R + 1, vx: 0, vy: -200 }), 0.02);
    expect(up.ball.vy).toBeGreaterThan(0);
  });

  it("returns off the paddle at an angle that depends on where it lands", () => {
    const base = movePaddle(newGame(), 180);
    const left = advance(flying(base, { x: 160, y: PADDLE_Y - 3, vx: 0, vy: 200 }), 0.02);
    const right = advance(flying(base, { x: 200, y: PADDLE_Y - 3, vx: 0, vy: 200 }), 0.02);
    expect(left.ball.vy).toBeLessThan(0);
    expect(left.ball.vx).toBeLessThan(0);
    expect(right.ball.vx).toBeGreaterThan(0);
  });

  it("breaks a brick, scores its points, and a tough one takes two hits", () => {
    const one = { x: 150, y: 100, hp: 1, color: "#fff", points: 30 };
    let s = flying({ ...newGame(), bricks: [one, { x: 0, y: 40, hp: 1, color: "#fff", points: 10 }] }, { x: 170, y: 125, vx: 0, vy: -200 });
    s = advance(s, 0.05);
    expect(s.bricks).toHaveLength(1);
    expect(s.score).toBe(30);
    const tough = { ...one, hp: 2 };
    let t = flying({ ...newGame(), bricks: [tough, { x: 0, y: 40, hp: 1, color: "#fff", points: 10 }] }, { x: 170, y: 125, vx: 0, vy: -200 });
    t = advance(t, 0.05);
    expect(t.bricks[0]!.hp).toBe(1);
    expect(t.score).toBe(0);
  });

  it("loses a life when the ball falls, and the game on the last one", () => {
    const miss = advance(flying(newGame(), { x: 20, y: H - 2, vx: 0, vy: 300 }), 0.1);
    expect(miss.lives).toBe(2);
    expect(miss.ball.stuck).toBe(true);
    const last = advance(flying({ ...newGame(), lives: 1 }, { x: 20, y: H - 2, vx: 0, vy: 300 }), 0.1);
    expect(last.status).toBe("over");
  });

  it("clears the last brick into a faster, fuller level", () => {
    const s = flying({ ...newGame(), bricks: [{ x: 150, y: 100, hp: 1, color: "#fff", points: 10 }] }, { x: 170, y: 125, vx: 0, vy: -200 });
    const next = advance(s, 0.05);
    expect(next.level).toBe(2);
    expect(next.bricks.length).toBeGreaterThan(20);
    expect(next.bricks.some((b) => b.hp === 2)).toBe(true);
    expect(next.score).toBe(10 + 100);
    expect(next.ball.stuck).toBe(true);
  });
});
