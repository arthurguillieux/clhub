import { describe, expect, it } from "vitest";
import { besideOf, groveOf, keptByWoods, numberOf, openSides, SIDES, type Side } from "./grove";
import { defaultHouse, settle, takenOutside } from "./house";
import { gateOf, lotOf, PLOT, ROAD, roads, WAYS } from "./lots";

describe("a wood beside a house", () => {
  it("takes a plot where nothing stands, inside the village", () => {
    const lot = lotOf(0);
    expect(openSides(lot, [lot])).toEqual(["est", "ouest", "nord", "sud"]);
    expect(openSides(lot, [lot, besideOf(lot, "est")])).not.toContain("est");
    // The Agora; the forest in the west, the wild in the north.
    expect(openSides(lotOf(3), [])).not.toContain("nord");
    expect(openSides(lotOf(9), [])).not.toContain("ouest");
    expect(openSides(lotOf(2), [])).not.toContain("nord");
    // One more to the east than the houses have.
    expect(openSides(lotOf(8), [])).toContain("est");
    expect(openSides({ x: 70, y: 13 }, [])).not.toContain("est");
  });
  it("keeps that plot from anyone else", () => {
    expect(numberOf(lotOf(7))).toBe(7);
    expect(numberOf({ x: 70, y: 13 })).toBeNull();
    expect(keptByWoods([{ lot: lotOf(0), wood: "est" }, { lot: lotOf(1), wood: null }, { lot: lotOf(8), wood: "est" }])).toEqual([10]);
  });
  it("grows where nothing stands, and lets one through", () => {
    for (const [n, side] of [[0, "est"], [10, "ouest"], [8, "est"], [2, "est"], [1, "sud"]] as [number, Side][]) {
      const lot = lotOf(n),
        gate = gateOf(lot),
        h = defaultHouse(`m${n}`);
      settle(h, gate);
      const neighbour = lotOf(n === 1 ? 5 : 4),
        all = roads([lot, neighbour]),
        g = groveOf(h, gate, lot, side, [lot, neighbour], all, n);
      expect(g.wood.length, `${n} ${side}`).toBeGreaterThan(35);
      expect(g.wood.length + g.garden.length).toBeLessThan(170);
      expect(g.garden.length).toBeGreaterThan(8);
      expect(groveOf(h, gate, lot, side, [lot, neighbour], all, n)).toEqual(g);
      const busy = takenOutside(h, gate);
      for (const t of g.garden) expect(busy.has(`${Math.floor(t.x)},${Math.floor(t.y)}`)).toBe(false);
      for (const t of [...g.wood, ...g.garden]) {
        const [x, y] = [t.x + lot.x, t.y + lot.y];
        expect(WAYS.some((a) => x > a && x < a + ROAD) || all.some((a) => y > a && y < a + ROAD)).toBe(false);
        expect(x > neighbour.x && x < neighbour.x + PLOT && y > neighbour.y && y < neighbour.y + PLOT).toBe(false);
        expect(y).toBeGreaterThan(-7);
      }
    }
  });
});
