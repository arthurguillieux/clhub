import { describe, expect, it } from "vitest";
import { HALL, MID, spread, within } from "./hall";

const free = Array.from({ length: HALL * HALL }, (_, i): [number, number] => [i % HALL, Math.floor(i / HALL)]).filter(([x, y]) => within(x + 0.5, y + 0.5) && Math.hypot(x + 0.5 - MID, y + 0.5 - MID) > 2.7);
const quarter = ([x, y]: [number, number]) => (x + 0.5 < MID ? 0 : 1) + (y + 0.5 < MID ? 0 : 2);

describe("a crowd in the great hall", () => {
  it.each([5, 12, 20, 40])("takes all the room there is, %i of them", (n) => {
    const at = spread(free, n, [[13, 18]]);
    expect(at).toHaveLength(n);
    expect(new Set(at.map(String)).size).toBe(n);
    // In every quarter of the hall, out to its walls, and never on top of one another.
    expect(new Set(at.map(quarter)).size).toBe(4);
    expect(Math.max(...at.map(([x, y]) => Math.hypot(x + 0.5 - MID, y + 0.5 - MID)))).toBeGreaterThan(8.5);
    for (const [i, a] of at.entries()) for (const b of [[13, 18], ...at.slice(0, i)]) expect(Math.hypot(a[0] - b[0]!, a[1] - b[1]!)).toBeGreaterThan(1.3);
  });
  it("keeps to the cells there are", () => {
    expect(spread(free.slice(0, 3), 10).length).toBeLessThanOrEqual(3);
    expect(spread([], 4)).toEqual([]);
  });
});
