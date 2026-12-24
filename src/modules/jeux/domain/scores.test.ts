import { describe, expect, it } from "vitest";
import { EMPTY_SCORES, addPlayer, addRound, clearScores, leaders, readScores, removeLastRound, removePlayer, setCell, stepScore, totalOf, type ScoreState } from "./scores";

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

  it("adds the rounds to the counted points, and a cell can be corrected", () => {
    let s = stepScore(two(), "a", 1);
    s = addRound(addRound(s));
    s = setCell(setCell(s, 0, "a", 12), 1, "a", 25);
    expect(totalOf(s, "a")).toBe(38);
    s = setCell(s, 0, "a", 2);
    expect(totalOf(s, "a")).toBe(28);
    expect(totalOf(removeLastRound(s), "a")).toBe(3);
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
    let s = addRound(two());
    s = setCell(setCell(s, 0, "a", 5), 0, "b", 7);
    s = removePlayer(s, "a");
    expect(s.players.map((p) => p.id)).toEqual(["b"]);
    expect(s.rounds[0]).toEqual({ b: 7 });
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
