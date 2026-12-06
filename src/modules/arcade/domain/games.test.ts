import { describe, expect, it } from "vitest";
import { beats, checkScore, gameById, scoreLabel } from "./games";

describe("arcade games", () => {
  const snake = gameById("serpent")!;
  const mines = gameById("demineur")!;

  it("knows which direction is better", () => {
    expect(beats(snake, 120, 100)).toBe(true);
    expect(beats(mines, 30, 45)).toBe(true);
    expect(beats(mines, 45, 30)).toBe(false);
  });

  it("refuses scores that are not whole, null, or too good", () => {
    expect(checkScore(snake, 12.5).ok).toBe(false);
    expect(checkScore(snake, 0).ok).toBe(false);
    expect(checkScore(mines, 0).ok).toBe(false);
    expect(checkScore(snake, 10 ** 9).ok).toBe(false);
    expect(checkScore(snake, "40" as unknown).ok).toBe(false);
    expect(checkScore(mines, 42)).toEqual({ ok: true, score: 42 });
  });

  it("writes a score with its unit", () => {
    expect(scoreLabel(snake, 1240)).toMatch(/^1\s240 pts$/);
    expect(scoreLabel(mines, 38)).toBe("38 s");
  });

  it("finds a game by id, or none", () => {
    expect(gameById("nope")).toBeNull();
  });
});
