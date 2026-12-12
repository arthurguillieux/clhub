import { describe, expect, it } from "vitest";
import { FACES, applyMove, applyMoves, dailySeed, inverse, isSolved, parseMoves, scrambleOf, solvedCube, type Face } from "./cube";

const at = (cube: ReturnType<typeof solvedCube>, p: [number, number, number], n: [number, number, number]) => cube.find((s) => s.p.join() === p.join() && s.n.join() === n.join())!;

describe("Le Cube", () => {
  it("starts solved, with 54 stickers", () => {
    const c = solvedCube();
    expect(c).toHaveLength(54);
    expect(isSolved(c)).toBe(true);
  });

  it("a clockwise turn of the top sends the front row to the left (as seen from above)", () => {
    const c = applyMoves(solvedCube(), parseMoves("U"));
    // the green front-top-middle sticker is now on the left face
    expect(at(c, [-1, 1, 0], [-1, 0, 0]).c).toBe("G");
    expect(at(c, [0, 1, 1], [0, 0, 1]).c).toBe("R");
  });

  it("turns the right face clockwise: its front column goes up", () => {
    const c = applyMoves(solvedCube(), parseMoves("R"));
    expect(at(c, [1, 1, 0], [0, 1, 0]).c).toBe("G");
  });

  it("four quarter turns of any face, or a turn and its prime, change nothing", () => {
    for (const f of FACES) {
      expect(isSolved(applyMoves(solvedCube(), parseMoves(`${f} ${f} ${f} ${f}`)))).toBe(true);
      expect(isSolved(applyMoves(solvedCube(), parseMoves(`${f} ${f}'`)))).toBe(true);
    }
  });

  it("the famous « sexy move » repeated six times brings the cube back", () => {
    const six = Array.from({ length: 6 }, () => "R U R' U'").join(" ");
    expect(isSolved(applyMoves(solvedCube(), parseMoves(six)))).toBe(true);
    expect(isSolved(applyMoves(solvedCube(), parseMoves("R U R' U'")))).toBe(false);
  });

  it("undoes a shuffle by playing it backwards", () => {
    const shuffle = scrambleOf(20261212);
    const mixed = applyMoves(solvedCube(), shuffle);
    expect(isSolved(mixed)).toBe(false);
    expect(isSolved(applyMoves(mixed, inverse(shuffle)))).toBe(true);
  });

  it("keeps every small cube whole: stickers stay in the same layer and the cube keeps its 6 colours", () => {
    const c = applyMoves(solvedCube(), scrambleOf(7, 40));
    expect(c).toHaveLength(54);
    for (const color of ["W", "Y", "R", "O", "G", "B"]) expect(c.filter((s) => s.c === color)).toHaveLength(9);
    // the centres never move
    for (const f of FACES as Face[]) {
      const n = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] }[f] as [number, number, number];
      expect(at(c, n, n).c).toBe({ U: "W", D: "Y", R: "R", L: "O", F: "G", B: "B" }[f]);
    }
  });

  it("parses the usual notation, a 2 meaning two quarter turns", () => {
    expect(parseMoves("R U' F2 x")).toEqual([
      { face: "R", turns: 1 },
      { face: "U", turns: -1 },
      { face: "F", turns: 1 },
      { face: "F", turns: 1 },
    ]);
  });

  it("gives the same shuffle for the same seed, another for another, never repeating a face", () => {
    expect(scrambleOf(5)).toEqual(scrambleOf(5));
    expect(scrambleOf(5)).not.toEqual(scrambleOf(6));
    const s = scrambleOf(99, 60);
    for (let i = 1; i < s.length; i++) expect(s[i]!.face).not.toBe(s[i - 1]!.face);
    expect(isSolved(applyMoves(solvedCube(), scrambleOf(20261212)))).toBe(false);
  });

  it("one seed a day, in Paris time", () => {
    expect(dailySeed(new Date("2026-12-12T10:00:00Z"))).toBe(20261212);
    expect(dailySeed(new Date("2026-12-12T23:30:00Z"))).toBe(20261213);
  });

  it("a single move is pure", () => {
    const c = solvedCube();
    applyMove(c, { face: "U", turns: 1 });
    expect(isSolved(c)).toBe(true);
  });
});
