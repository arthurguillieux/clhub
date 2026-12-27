import { describe, expect, it } from "vitest";
import { GARDEN, garden } from "./catalog";
import { doorstep, houseCells, yardFits, type House, type Placed } from "./house";
import { PLOT } from "./lots";
import { footings, letterboxOf, slabsOf } from "./path";
import { overlaps, slimmer } from "./shape";

const gate: [number, number] = [PLOT / 2, PLOT - 1];
const bare = (yard: Placed[] = []) => ({ rooms: [{ x: 0, y: 0, t: "salon", w: 0, f: 0 }], hx: 7, hy: 4, hr: 0, items: [], yard, walls: [], gaps: [] }) as unknown as House;

describe("the slabs to the door", () => {
  it("lead from the door to the gate", () => {
    const h = bare();
    const slabs = slabsOf(h, gate);
    const start = doorstep(h)[0];
    expect(slabs.length).toBe(Math.abs(gate[0] - start[0]) + Math.abs(gate[1] - start[1]) + 1);
    expect(houseCells(h).some(([x, y]) => slabs.some((s) => Math.floor(s.x) === x && Math.floor(s.y) === y))).toBe(false);
  });

  // Every thing of the garden, turned any way, a quarter of a cell at a time across the way.
  for (const k of Object.keys(GARDEN).filter((k) => !garden(k)!.feet))
    it(`never run into: ${k}`, () => {
      const wide = Math.max(garden(k)!.w, garden(k)!.d);
      let most = 0;
      for (const r of [0, 0.5, 1, 1.5])
        for (let x = 8 - wide; x <= 9; x += 0.25)
          for (let y = 9; y <= 10; y += 0.25) {
            const o = { k, x, y, c: 0, r };
            if (!yardFits(o, bare(), gate)) continue;
            const h = bare([o]);
            const slabs = slabsOf(h, gate);
            const feet = footings(h).map((s) => slimmer(s, 0.05));
            expect(slabs.filter((s) => feet.some((f) => overlaps(f, s))), `${x},${y} turned ${r}`).toEqual([]);
            most = Math.max(most, slabs.length);
          }
      expect(most).toBeGreaterThan(5);
      // Every place there is: seconds of it, on a busy machine.
    }, 30_000);

  it("don't move for an arch, wherever it stands", () => {
    const way = slabsOf(bare(), gate);
    const beside = { k: "terrasse", x: 9, y: 10, c: 0, r: 0 };
    const along = slabsOf(bare([beside]), gate);
    for (const k of Object.keys(GARDEN).filter((k) => garden(k)!.feet))
      for (const r of [0, 0.5, 1, 1.5])
        for (let x = 5; x <= 10; x += 1.25)
          for (let y = 8; y <= 13; y += 1.25) {
            const o = { k, x, y, c: 0, r };
            expect(slabsOf(bare([o]), gate), `${k} at ${x},${y} turned ${r}`).toEqual(way);
            expect(slabsOf(bare([beside, o]), gate)).toEqual(along);
          }
  }, 30_000);

  it("the letterbox stands out of the garden", () => {
    for (const g of [gate, [PLOT / 2, 0] as [number, number]]) {
      const [, y] = letterboxOf(g);
      expect(y < 0 || y > PLOT).toBe(true);
    }
  });
});
