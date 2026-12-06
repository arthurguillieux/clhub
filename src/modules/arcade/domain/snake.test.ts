import { describe, expect, it } from "vitest";
import { COLS, newSnake, step, stepDelay, turn } from "./snake";

const rand = () => 0;

describe("serpent", () => {
  it("moves one cell, tail following", () => {
    const s = step(newSnake(rand), rand);
    expect(s.body[0]).toEqual({ x: 7, y: 10 });
    expect(s.body).toHaveLength(3);
  });

  it("refuses to turn back on itself, and keeps two quick turns in order", () => {
    let s = newSnake(rand);
    expect(turn(s, "left")).toBe(s);
    s = turn(turn(s, "up"), "left");
    expect(s.queue).toEqual(["up", "left"]);
    s = step(s, rand);
    expect(s.dir).toBe("up");
    s = step(s, rand);
    expect(s.dir).toBe("left");
  });

  it("grows and scores on an apple", () => {
    let s = newSnake(rand);
    s = { ...s, apple: { x: 7, y: 10 } };
    s = step(s, rand);
    expect(s.body).toHaveLength(4);
    expect(s.score).toBe(10);
    expect(s.eaten).toBe(1);
    expect(s.apple).not.toEqual({ x: 7, y: 10 });
  });

  it("dies on a wall and on its own body", () => {
    let s = newSnake(rand);
    for (let i = 0; i < COLS && s.alive; i++) s = step(s, rand);
    expect(s.alive).toBe(false);
    // a coil: head going up into its own body
    const coil = { ...newSnake(rand), body: [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 4 }], dir: "up" as const, apple: { x: 0, y: 0 } };
    expect(step(coil, rand).alive).toBe(false);
  });

  it("speeds up with apples, within limits", () => {
    expect(stepDelay(0)).toBe(140);
    expect(stepDelay(100)).toBe(65);
  });
});
