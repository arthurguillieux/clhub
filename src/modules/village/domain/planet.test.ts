import { describe, expect, it } from "vitest";
import { CENTRE, radiusOf, rolled, roundness, wholePlanet } from "./planet";

describe("the little planet", () => {
  it("lays every point of the ground on the ball, and what stands on it a little above", () => {
    const R = 40;
    for (const [x, y] of [[21, 21], [48, -6], [-40, 80], [150, 21]] as [number, number][])
      for (const z of [0, 3]) {
        const [a, b, c] = rolled(x, y, z, 1 / R);
        expect(Math.hypot(a - CENTRE.x, b - CENTRE.y, c + R)).toBeCloseTo(R + z, 6);
      }
  });
  it("leaves the village as it is when nothing is bent, or hardly", () => {
    expect(rolled(3, 40, 2, 0)).toEqual([3, 40, 2]);
    rolled(3, 40, 2, 1e-6).forEach((v, i) => expect(v).toBeCloseTo([3, 40, 2][i]!, 2));
  });
  it("grows with the village, but never so much that the ground leaves a hole one could see", () => {
    expect(radiusOf({ x0: -6, y0: -6, x1: 48, y1: 48 })).toBe(38);
    expect(radiusOf({ x0: -6, y0: -6, x1: 48, y1: 400 })).toBeLessThan(53);
  });
  it("is seen whole, from further on a narrow screen", () => {
    const half = (14 * Math.PI) / 180;
    expect(wholePlanet(40, half, 0.46)).toBeGreaterThan(wholePlanet(40, half, 1.8) * 1.9);
    expect(roundness(100, 150, 300)).toBe(0);
    expect(roundness(300, 150, 300)).toBe(1);
  });
});
