import { describe, expect, it } from "vitest";
import { AGAIN, BYE, FROM_VILLAGE, HALT, HELLO, HURRY, LONG, MAP, PLATES, STILL_HERE, VISIT, WIDE, YOU_MAY, atSouthGate, hop, onSouthRoad, signOf, steps, walkable } from "./south";
import type { Point } from "./wild";

const around = ([x, y]: Point): Point[] => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
/** Every cell one can walk to from there. */
function from(start: Point) {
  const seen = new Set([start + ""]);
  const all = [start];
  for (const a of all)
    for (const n of around(a))
      if (walkable(...n) && steps(a, n) && !seen.has(n + "")) {
        seen.add(n + "");
        all.push(n);
      }
  return { seen, all };
}

describe("the road to the south", () => {
  it("is drawn whole, and closed all around but for the way in", () => {
    for (const row of MAP) expect(row).toHaveLength(WIDE);
    for (let y = 0; y < LONG - 1; y++) expect([walkable(0, y), walkable(WIDE - 1, y)]).toEqual([false, false]);
    for (let x = 0; x < WIDE; x++) expect(walkable(x, 0)).toBe(false);
  });
  it("leads everywhere, and one can always come back", () => {
    const { seen, all } = from(FROM_VILLAGE);
    for (let y = 0; y < LONG - 1; y++) for (let x = 0; x < WIDE; x++) if (walkable(x, y)) expect([x, y, seen.has([x, y] + "")]).toEqual([x, y, true]);
    // A bank lands somewhere from which the village can be reached again.
    for (const c of all.filter(([x, y]) => signOf(x, y - 1) === "L")) expect(from(c).seen.has(FROM_VILLAGE + "")).toBe(true);
  });
  it("goes straight ahead, up the screen, to the town and its doors", () => {
    for (const k of ["ville", "labo", "gare", "hotel"] as const) expect(PLATES[k].at[1]).toBeLessThan(FROM_VILLAGE[1] - 25);
    // A building is right above whoever reads what its door says.
    for (const [k, c] of [["labo", "A"], ["gare", "B"], ["hotel", "C"]] as const) expect(signOf(PLATES[k].at[0], PLATES[k].at[1] - 1)).toBe(c);
  });
  it("lets one hop down the banks, never up", () => {
    const y = MAP.findIndex((r) => r.includes("L")),
      x = MAP[y]!.indexOf("L");
    expect([steps([x, y - 1], [x, y]), steps([x, y], [x, y + 1])]).toEqual([true, true]);
    expect([steps([x, y + 1], [x, y]), steps([x, y], [x, y - 1]), steps([x, y], [x + 1, y])]).toEqual([false, false, false]);
    expect([hop(x, y - 1), hop(x, y + 1)]).toEqual([0, 0]);
    expect(hop(x, y)).toBeGreaterThan(0.5);
  });
  it("has something to read in front of each sign and each building", () => {
    for (const { at } of Object.values(PLATES)) expect(walkable(at[0], at[1])).toBe(true);
  });
});

describe("the professor", () => {
  it("only stops those at the end of the roads", () => {
    expect([atSouthGate(11, 51, 48), atSouthGate(30, 51, 48)]).toEqual([true, true]);
    // Beside them, or still in the village.
    expect([atSouthGate(20, 51, 48), atSouthGate(11, 48, 48), atSouthGate(29, 47, 48)]).toEqual([false, false, false]);
  });
  it("lets one set off on both roads, far enough to be stopped", () => {
    for (const x of [11, 12, 29, 30]) for (let y = 48; y < 53; y++) expect(onSouthRoad(x, y, 48)).toBe(true);
    expect([onSouthRoad(13, 49, 48), onSouthRoad(20, 49, 48), onSouthRoad(28, 49, 48), onSouthRoad(11, 60, 48)]).toEqual([false, false, false, false]);
    for (const x of [11, 29]) expect(atSouthGate(x, 53, 48)).toBe(true);
  });
  it("says things short enough for a phone", () => {
    for (const text of [...HALT, AGAIN, HELLO, BYE, HURRY, STILL_HERE, YOU_MAY, ...VISIT.map((v) => v.text)]) expect(text.length).toBeLessThanOrEqual(170);
    expect(new Set(VISIT.map((v) => v.at)).size).toBe(VISIT.length);
  });
});
