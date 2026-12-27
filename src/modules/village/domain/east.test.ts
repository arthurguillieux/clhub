import { describe, expect, it } from "vitest";
import { AT_GATE, FOOT, FROM_VILLAGE, LONG, STATUES, WIDE, offWay, walkable } from "./east";
import { HEROES } from "./tower";

describe("the forest of the east", () => {
  const start = [Math.floor(FROM_VILLAGE[0]), Math.floor(FROM_VILLAGE[1])] as const;
  const seen = new Set([start + ""]);
  for (const all = [start as readonly [number, number]]; all.length; ) {
    const [x, y] = all.pop()!;
    for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const)
      if (walkable(...n) && !seen.has(n + "")) {
        seen.add(n + "");
        all.push(n);
      }
  }
  it("has one path, which leads to the gate of the tower", () => {
    expect(walkable(...start)).toBe(true);
    expect(seen.has([Math.floor(AT_GATE[0]), Math.floor(AT_GATE[1])] + "")).toBe(true);
  });
  it("keeps everybody on it, but at its very beginning", () => {
    for (const k of seen) {
      const [x, y] = k.split(",").map(Number) as [number, number];
      expect(x > 0 && x < WIDE - 1 && y > 0 && y < LONG).toBe(true);
    }
    expect(offWay(18, 60)).toBeCloseTo(0);
    expect(walkable(2, 20)).toBe(false);
  });
  it("goes straight ahead where one comes in, and where one comes up to the tower", () => {
    for (const y of [66, 63, 60, 23, 20, 17]) expect(offWay(FOOT[0], y)).toBeLessThan(0.5);
  });
  it("lets one come close to each statue", () => {
    expect(STATUES).toHaveLength(Object.keys(HEROES).length);
    for (const [x, y] of STATUES) {
      expect(walkable(Math.floor(x), Math.floor(y))).toBe(false);
      expect([...seen].some((k) => Math.hypot(+k.split(",")[0]! + 0.5 - x, +k.split(",")[1]! + 0.5 - y) < 2.2)).toBe(true);
    }
  });
});
