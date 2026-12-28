import { describe, expect, it } from "vitest";
import { CATCHES, catchOf, floatOf, PLACES, waitFor, WAITS } from "./fishing";
import { BOAT, JETTY, POND, wet } from "./wild";

describe("fishing at the pond", () => {
  it("is done from the jetty, the line in the water, clear of the boat", () => {
    expect(new Set(PLACES.map((p) => p.cell.join())).size).toBe(PLACES.length);
    for (const p of PLACES) {
      expect(JETTY).toContainEqual(p.cell);
      const [x, y] = floatOf(p);
      expect(wet(x - 0.5, y - 0.5), p.cell.join()).toBe(true);
      expect(((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2).toBeLessThan(0.9);
      expect(x > BOAT.x0 && x < BOAT.x1 && y > BOAT.y0 && y < BOAT.y1).toBe(false);
    }
  });
  it("brings up something else each time, and everything one day", () => {
    const seen = new Set<string>();
    for (const [night, ice] of [[true, false], [false, true]] as const)
      for (let i = 0; i < 40; i++)
        for (let j = 0; j < 20; j++) {
          const c = catchOf(i / 40, j / 20, { night, ice, last: "gardon" });
          expect(c.k).not.toBe("gardon");
          if (c.when) expect(c.when === "nuit" ? night : ice).toBe(true);
          seen.add(c.k);
        }
    expect(seen.size).toBe(CATCHES.length - 1);
    expect(catchOf(0.999, 0.999, { night: false, ice: false })).toBeDefined();
    expect(new Set(CATCHES.map((c) => c.k)).size).toBe(CATCHES.length);
    // What can be kissed can be drawn as a fish, and the other way round.
    for (const c of CATCHES) expect(!!c.kiss, c.k).toBe(!!c.look);
    expect([waitFor(0), waitFor(1)]).toEqual([...WAITS]);
  });
});
