import { describe, expect, it } from "vitest";
import { catHome, FOOTSTEPS, lying, momentAt, SOUVENIRS } from "./souvenirs";
import { inWild, wildBlocks } from "./wild";

const HOUR = 3_600_000;
const start = Date.UTC(2027, 0, 1);

describe("the album", () => {
  it("has one place for each, and what lies outside can be picked up", () => {
    expect(new Set(SOUVENIRS.map((s) => s.k)).size).toBe(SOUVENIRS.length);
    for (const frozen of [true, false]) {
      const shut = new Set(wildBlocks(frozen));
      for (const { k, lies } of SOUVENIRS) if (lies?.scene === "village" && inWild(...lies.at)) expect(shut.has(lies.at.join()), k).toBe(false);
      for (const [x, y] of FOOTSTEPS) expect(shut.has(`${Math.floor(x)},${Math.floor(y)}`), `${x},${y}`).toBe(false);
    }
  });
  it("only shows what is there at this hour, and not what I have", () => {
    const names = (found: string[], dark: boolean, snow: boolean) => lying("village", new Set(found), dark, snow).map((s) => s.k);
    expect(names([], false, false)).not.toContain("bocal");
    expect(names([], true, false)).toContain("bocal");
    expect(names([], true, false)).not.toContain("moufle");
    expect(names(["cle"], true, true)).not.toContain("cle");
  });
});

describe("the rare moments", () => {
  const count = (k: string, sun: number, snow = false) => {
    let n = 0;
    for (let ms = start; ms < start + 60 * 24 * HOUR; ms += 4000) if (momentAt(ms, sun, snow) === k) n++;
    return (n * 4000) / (60 * 24 * HOUR);
  };
  it("are rare, but do come", () => {
    // A quarter of an hour each hour, one night in four or so.
    expect(count("aurore", -20)).toBeGreaterThan(0.02);
    expect(count("aurore", -20)).toBeLessThan(0.12);
    expect(count("voeu", -20)).toBeGreaterThan(0.002);
    expect(count("voeu", -20)).toBeLessThan(0.01);
    expect(count("arc", 30)).toBeGreaterThan(0.03);
  });
  it("come in their own weather", () => {
    expect(count("arc", 30, true)).toBe(0);
    expect(count("arc", -20)).toBe(0);
    expect(count("aurore", 10)).toBe(0);
  });
  it("sends the cat to another home from night to night, and back by day", () => {
    const nights = Array.from({ length: 30 }, (_, i) => catHome(start + i * 24 * HOUR + 21 * HOUR, 21, 8));
    expect(new Set(nights).size).toBeGreaterThan(4);
    expect(catHome(start + 45 * HOUR, 21, 8)).toBe(catHome(start + 50 * HOUR, 2, 8));
    expect(catHome(start + 36 * HOUR, 12, 8)).toBeNull();
    expect(catHome(start, 23, 0)).toBeNull();
  });
});
