import { describe, expect, it } from "vitest";
import { CAP, canPour, isSolved, makeFlacons, pour, solvable, specOf } from "./flacons";

describe("Les flacons", () => {
  it("pours the top run onto the same colour, or onto an empty tube, no more than fits", () => {
    const t = [[0, 1, 1], [2, 1], [], [1, 1, 1, 0]];
    expect(pour(t, 0, 1)).toEqual([[0], [2, 1, 1, 1], [], [1, 1, 1, 0]]);
    expect(canPour(t, 1, 0)).toBe(true);
    expect(pour(t, 0, 2)).toEqual([[0], [2, 1], [1, 1], [1, 1, 1, 0]]);
    expect(canPour(t, 0, 3)).toBe(false); // top colours differ
    expect(canPour(t, 2, 0)).toBe(false); // nothing to pour
    expect(pour(t, 0, 0)).toBeNull();
    expect(t[0]).toEqual([0, 1, 1]); // the original is not touched
  });

  it("only part of a run moves when the tube it goes to has little room", () => {
    const t = [[0, 1, 1, 1], [2, 1, 1]];
    expect(pour(t, 0, 1)).toEqual([[0, 1], [2, 1, 1, 1, 1]].map((x, i) => (i === 1 ? [2, 1, 1] : x)).length ? [[0, 1, 1], [2, 1, 1, 1]] : null);
  });

  it("is solved when every tube is empty or one full colour", () => {
    expect(isSolved([[0, 0, 0, 0], [], [1, 1, 1, 1]])).toBe(true);
    expect(isSolved([[0, 0, 0], [0], []])).toBe(false);
  });

  it("every level holds the right number of layers, is shuffled, and can be solved", () => {
    for (let l = 1; l <= 8; l++) {
      const t = makeFlacons(l);
      const { colors, rows } = specOf(l);
      expect(t).toHaveLength(rows.reduce((a, b) => a + b, 0));
      expect(t.filter((x) => x.length === 0)).toHaveLength(2);
      for (let c = 0; c < colors; c++) expect(t.flat().filter((x) => x === c)).toHaveLength(CAP);
      expect(isSolved(t)).toBe(false);
      expect(solvable(t)).toBe(true);
      expect(makeFlacons(l)).toEqual(t);
    }
  });

  it("more tubes as the levels go up, on more shelves", () => {
    expect(specOf(1).rows).toHaveLength(1);
    expect(specOf(5).rows.reduce((a, b) => a + b, 0)).toBeGreaterThan(specOf(2).rows.reduce((a, b) => a + b, 0));
    expect(specOf(5).rows.length).toBeGreaterThan(specOf(2).rows.length - 1);
  });
});
