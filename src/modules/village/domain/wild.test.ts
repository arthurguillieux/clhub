import { describe, expect, it } from "vitest";
import { DENS, HILL, inWild, JETTY, PLACES, rise, TREES, WALKS, wet, WILD, wildBlocks } from "./wild";

/** What can be reached on foot from the end of a road. */
function reached(frozen: boolean) {
  const shut = new Set(wildBlocks(frozen));
  const seen = new Set(["12,-7"]);
  const todo: [number, number][] = [[12, -7]];
  for (const [x, y] of todo)
    for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const key = `${x + i},${y + j}`;
      if (seen.has(key) || shut.has(key) || !inWild(x + i, y + j)) continue;
      seen.add(key);
      todo.push([x + i, y + j]);
    }
  return seen;
}

describe("the nature around the village", () => {
  it("lets one walk along every path, to every place, from both roads", () => {
    for (const frozen of [true, false]) {
      const ways = reached(frozen);
      const cell = (x: number, y: number) => `${Math.floor(x)},${Math.floor(y)}`;
      for (const [x, y] of WALKS.flat()) expect(ways.has(cell(x, y)), `${x},${y}`).toBe(true);
      for (const p of PLACES) expect(ways.has(cell(p.at[0], p.at[1])), p.n).toBe(true);
      for (const [x, y] of [...JETTY, DENS.fox, DENS.hedgehog, [30, -7] as const]) expect(ways.has(cell(x, y)), `${x},${y}`).toBe(true);
    }
  });
  it("has a real forest, light enough for a phone, and none of it in the village", () => {
    expect(TREES.length).toBeGreaterThan(60);
    expect(TREES.length).toBeLessThan(150);
    for (const t of TREES) expect(t.y).toBeLessThan(WILD.y1 - 3);
  });
  it("rises only on the hill", () => {
    expect(rise(HILL.x, HILL.y)).toBeCloseTo(HILL.top);
    expect(rise(HILL.x + HILL.r, HILL.y)).toBe(0);
    expect(rise(21, 21)).toBe(0);
    expect(wet(17, -22)).toBe(false);
    expect(wet(17, -27)).toBe(true);
  });
});
