import { describe, expect, it } from "vitest";
import { EMPTY_SCORES, addPlayer, clearScores, leaders, nextRound, readScores, setScore, removePlayer, stepScore, totalOf, undoRound, type ScoreState } from "./scores";

const two = (): ScoreState => addPlayer(addPlayer(EMPTY_SCORES, "a", "primary"), "b", "accent");

describe("the point counter", () => {
  it("counts by the chosen step", () => {
    let s = two();
    s = stepScore(s, "a", 1);
    s = { ...s, step: 10 };
    s = stepScore(stepScore(s, "a", 1), "b", -1);
    expect(totalOf(s, "a")).toBe(11);
    expect(totalOf(s, "b")).toBe(-10);
  });

  it("a new round writes down what the counters show and starts them again from zero; the total keeps everything", () => {
    let s = { ...two(), step: 10 };
    s = stepScore(stepScore(s, "a", 1), "a", 1);
    s = stepScore(s, "b", 1);
    s = nextRound(s);
    expect(s.rounds).toEqual([{ a: 20, b: 10 }]);
    expect(s.players.map((p) => p.score)).toEqual([0, 0]);
    s = stepScore(s, "b", 1);
    s = nextRound(s);
    expect(s.rounds).toEqual([{ a: 20, b: 10 }, { b: 10 }]);
    s = stepScore(s, "a", -1);
    expect(totalOf(s, "a")).toBe(10);
    expect(totalOf(s, "b")).toBe(20);
  });

  it("a score can be typed in, kept within the limits", () => {
    const s = setScore(two(), "a", 42);
    expect(s.players[0]!.score).toBe(42);
    expect(setScore(s, "a", -7).players[0]!.score).toBe(-7);
    expect(setScore(s, "a", 1e9).players[0]!.score).toBe(999_999);
    expect(setScore(s, "a", Number.NaN)).toBe(s);
  });

  it("there is no round to write down while every counter shows zero", () => {
    const s = two();
    expect(nextRound(s)).toBe(s);
  });

  it("takes the last round back onto the counters", () => {
    let s = stepScore(stepScore(two(), "a", 1), "b", -1);
    s = nextRound(s);
    s = stepScore(s, "a", 1);
    s = undoRound(s);
    expect(s.rounds).toEqual([]);
    expect(s.players.map((p) => p.score)).toEqual([2, -1]);
    expect(undoRound(s)).toBe(s);
  });

  it("names the leader, or the leaders when tied, and nobody before the first point", () => {
    let s = two();
    expect(leaders(s)).toEqual([]);
    s = stepScore(s, "b", 1);
    expect(leaders(s)).toEqual(["b"]);
    expect(leaders({ ...s, win: "lo" })).toEqual(["a"]);
    expect(leaders(stepScore(s, "a", 1))).toEqual(["a", "b"]);
  });

  it("removing a player removes their points from every round; a new game keeps the players", () => {
    let s = stepScore(stepScore(stepScore(two(), "a", 1), "b", 1), "b", 1);
    s = nextRound(s);
    s = removePlayer(s, "a");
    expect(s.players.map((p) => p.id)).toEqual(["b"]);
    expect(s.rounds[0]).toEqual({ b: 2 });
    const c = clearScores(s);
    expect(c.players).toHaveLength(1);
    expect(c.rounds).toEqual([]);
  });

  it("holds eight players at most", () => {
    let s = EMPTY_SCORES;
    for (let i = 0; i < 12; i++) s = addPlayer(s, `p${i}`, "primary");
    expect(s.players).toHaveLength(8);
  });

  it("reads back the old bare list of players, and distrusts anything else", () => {
    const old = [{ id: "x", name: "Léa", colorKey: "accent", score: 4 }];
    expect(readScores(old).players[0]).toMatchObject({ id: "x", name: "Léa", score: 4 });
    expect(readScores(old).step).toBe(1);
    expect(readScores(null)).toEqual(EMPTY_SCORES);
    expect(readScores("nope")).toEqual(EMPTY_SCORES);
    const s = readScores({ players: [{ id: "x", name: "A", colorKey: "primary", score: "7" }, { id: "x" }], rounds: [{ x: 3, ghost: 9 }, 5], step: 7, win: "lo" });
    expect(s.players).toHaveLength(1);
    expect(s.players[0]!.score).toBe(0);
    expect(s.rounds).toEqual([{ x: 3 }]);
    expect(s.step).toBe(1);
    expect(s.win).toBe("lo");
  });
});
