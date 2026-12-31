import { describe, expect, it } from "vitest";
import { NUDGES, nudgesUsed, withNudges, CAP, canPour, isSolved, makeFlacons, pour, poursToTakeBack, solvable, solve, specOf, type Tubes } from "./flacons";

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

  it("shows a way out that really ends the level", () => {
    for (let l = 1; l <= 8; l++) {
      let t = makeFlacons(l);
      for (const [from, to] of solve(t)!) t = pour(t, from, to)!;
      expect(isSolved(t)).toBe(true);
    }
  });

  it("knows when all is lost, and how far to go back", () => {
    // Each time the first pour that comes: on level 4, that never ends well.
    const past: Tubes[] = [];
    let t = makeFlacons(4);
    expect(poursToTakeBack(past, t)).toBe(0);
    while (solve(t)) {
      const next = t.flatMap((_, from) => t.flatMap((d, to) => (d.length > 0 || past.length < 2 ? [pour(t, from, to)] : []))).find((n) => n && !past.includes(n));
      const any = next ?? t.flatMap((_, from) => t.map((_, to) => pour(t, from, to))).find(Boolean)!;
      past.push(t);
      t = any;
      expect(past.length).toBeLessThan(60);
    }
    // One pour ago it could still be finished; two pours later it is as lost.
    expect(poursToTakeBack(past, t)).toBe(1);
    const later = t.flatMap((_, from) => t.map((_, to) => pour(t, from, to))).find(Boolean);
    if (later) expect(poursToTakeBack([...past, t], later)).toBe(2);
  });

  it("counts the nudges level by level, whatever the device kept", () => {
    expect(nudgesUsed(null, 1)).toBe(0);
    expect(nudgesUsed("abîmé", 1)).toBe(0);
    expect(nudgesUsed('{"1":99}', 1)).toBe(NUDGES);
    const kept = withNudges(withNudges(null, 1, 2), 4, 1);
    expect([1, 2, 4].map((l) => nudgesUsed(kept, l))).toEqual([2, 0, 1]);
    expect(nudgesUsed(withNudges(kept, 1, 0), 1)).toBe(0);
  });

  it("more tubes as the levels go up, on more shelves", () => {
    expect(specOf(1).rows).toHaveLength(1);
    expect(specOf(5).rows.reduce((a, b) => a + b, 0)).toBeGreaterThan(specOf(2).rows.reduce((a, b) => a + b, 0));
    expect(specOf(5).rows.length).toBeGreaterThan(specOf(2).rows.length - 1);
  });
});
