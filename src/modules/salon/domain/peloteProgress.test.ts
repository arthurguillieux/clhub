import { describe, expect, it } from "vitest";
import { EMPTY, firstUnsolved, goTo, isDone, markDone, parseProgress, reopen, withRun } from "./peloteProgress";

describe("la progression dans les pelotes", () => {
  it("starts at the first pelote, with nothing done", () => {
    expect(parseProgress(null)).toEqual(EMPTY);
    expect(firstUnsolved(EMPTY)).toBe(1);
  });

  it("keeps a pelote untangled until the player redoes it", () => {
    let p = markDone(EMPTY, 1);
    p = goTo(p, 2);
    p = goTo(p, 1);
    expect(isDone(p, 1)).toBe(true); // coming back to it does not restart it
    expect(firstUnsolved(p)).toBe(2);
    p = reopen(p, 1);
    expect(isDone(p, 1)).toBe(false);
    expect(firstUnsolved(p)).toBe(1);
  });

  it("goes straight to the first pelote not done, however far that is", () => {
    let p = EMPTY;
    for (let n = 1; n <= 40; n++) p = markDone(p, n);
    expect(firstUnsolved(p)).toBe(41);
    p = reopen(p, 7);
    expect(firstUnsolved(p)).toBe(7);
  });

  it("keeps a game in progress for each pelote, and forgets it once done", () => {
    let p = withRun(EMPTY, 3, [4, 5]);
    p = withRun(p, 5, [9]);
    expect(p.runs).toEqual({ 3: [4, 5], 5: [9] });
    p = markDone(p, 3);
    expect(p.runs).toEqual({ 5: [9] });
    expect(withRun(p, 5, []).runs).toEqual({});
  });

  it("survives what it stored, and a damaged value", () => {
    const p = markDone(withRun(goTo(EMPTY, 4), 4, [1, 2]), 2);
    expect(parseProgress(JSON.stringify(p))).toEqual(p);
    expect(parseProgress("{pas du json")).toEqual(EMPTY);
    expect(parseProgress(JSON.stringify({ cur: -3, done: [2, "x", 2, 0.5], runs: { a: [1], 3: [1, -1, "z", 2] } }))).toEqual({ cur: 1, done: [2], runs: { 3: [1, 2] } });
  });

  it("takes over what the first version stored", () => {
    // "pelote 4, the furthest is 4", and a game in progress on it
    const p = parseProgress(null, { pos: "4:4", run: "4:7,8" });
    expect(p).toEqual({ cur: 4, done: [1, 2, 3], runs: { 4: [7, 8] } });
    expect(parseProgress(null, { pos: null, run: null })).toEqual(EMPTY);
  });
});
