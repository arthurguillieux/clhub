import { describe, expect, it } from "vitest";
import { makePace, usual } from "./pace";

/** Draws for `ms`, `gap(i)` apart; follows what the pace asks for, and tells the levels gone through. */
function run(pace: ReturnType<typeof makePace>, from: number, ms: number, gap: (level: number, i: number) => number, rhythm = 16.7) {
  const levels = [pace.level];
  let t = from;
  for (let i = 0; t < from + ms; i++) {
    const g = gap(pace.level, i);
    t += g;
    const next = pace.heard(g, t, rhythm);
    if (next !== null) levels.push((pace.level = next));
  }
  return levels;
}

describe("the pace of the village", () => {
  it("forgets hitches, whatever their size", () => {
    expect(usual([...Array(9).fill(16), 400])).toBe(16);
    expect(run(makePace(), 0, 60_000, (_, i) => (i % 70 === 69 ? 400 : 16.7))).toEqual([0]);
    expect(run(makePace(), 0, 60_000, (_, i) => (i % 10 === 9 ? 50 : 16.7))).toEqual([0]);
  });
  it("draws lighter when it stays slow, and stops as soon as it is enough", () => {
    expect(run(makePace(), 0, 15_000, (level) => (level > 0 ? 16.7 : 28))).toEqual([0, 1]);
    expect(run(makePace(), 0, 15_000, (level) => (level > 1 ? 16.7 : 60))).toEqual([0, 2]);
  });
  it("comes back to a finer picture when it can, and less and less often when it can't", () => {
    let busy = true;
    const pace = makePace();
    expect(run(pace, 0, 10_000, () => (busy ? 30 : 16.7)).at(-1)).toBeGreaterThan(0);
    busy = false;
    expect(run(pace, 10_000, 90_000, () => 16.7).at(-1)).toBe(0);
    const never = run(makePace(), 0, 600_000, (level) => (level > 0 ? 16.7 : 30));
    expect(never.length).toBeGreaterThan(4);
    expect(never.length).toBeLessThan(14);
  });
  it("starts from what the last visit left, and climbs from there", () => {
    expect(run(makePace(4), 0, 30_000, () => 16.7)).toEqual([4, 3, 2, 1, 0]);
  });
  it("only holds its breath when it really has none left", () => {
    const pace = makePace(4);
    run(pace, 0, 20_000, () => 50);
    expect(pace.crawls).toBe(false);
    run(pace, 20_000, 20_000, () => 120);
    expect(pace.crawls).toBe(true);
    run(pace, 40_000, 20_000, () => 50);
    expect(pace.crawls).toBe(false);
  });
  it("gets its breath back as soon as it is somewhere else", () => {
    const pace = makePace(4);
    run(pace, 0, 20_000, () => 120);
    expect(pace.crawls).toBe(true);
    pace.elsewhere();
    expect(pace.crawls).toBe(false);
  });
  it("follows a phone that only shows thirty pictures a second", () => {
    expect(run(makePace(), 0, 30_000, () => 33.3, 33.3)).toEqual([0]);
  });
});
