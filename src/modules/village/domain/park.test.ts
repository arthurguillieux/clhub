import { describe, expect, it } from "vitest";
import { lotOf, PLOT } from "./lots";
import { BELL, BENCHES, benchSeats, BIKES, ENTRANCE, isOpening, parkCells, parkPlot, parkRise, RACK, SNOWMAN, STAND } from "./park";

const key = (c: readonly number[]) => c.join();
const walled = new Set(parkCells().map(key));
/** Every cell one gets to from the road, by the opening to the south. */
const reached = new Set([key([7, PLOT - 1])]);
for (const c of reached) {
  const [x, y] = c.split(",").map(Number) as [number, number];
  for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][])
    if (n[0] >= 0 && n[1] >= 0 && n[0] < PLOT && n[1] < PLOT && !walled.has(key(n))) reached.add(key(n));
}

describe("the plot of the park", () => {
  it("is just west of the square, or the next one when someone lives there", () => {
    expect(parkPlot([])).toBe(5);
    expect(lotOf(5)).toEqual({ x: lotOf(6).x - 19, y: 13 });
    expect(parkPlot([5, 1])).toBe(9);
    expect(parkPlot([5, 7, 9, 11, 13])).toBe(0);
    expect(parkPlot([...Array(14).keys()])).toBe(14);
  });
});

describe("the park", () => {
  it("lets one in by its four sides, and up to everything there is", () => {
    for (let n = 6; n <= 9; n++) for (const c of [[n, 0], [0, n], [n, PLOT - 1], [PLOT - 1, n]]) expect(reached, key(c)).toContain(key(c));
    for (const c of [ENTRANCE, RACK.at, BELL, SNOWMAN]) expect(reached, key(c)).toContain(key(c));
    expect(isOpening(5) || isOpening(10)).toBe(false);
  });
  it("has a bandstand one climbs onto, by its steps", () => {
    expect(reached).toContain("3,3");
    expect(parkRise(3.5, 3.5)).toBe(STAND.up);
    expect(parkRise(3.5, 5.9)).toBe(STAND.up / 2);
    expect(parkRise(8, 11)).toBe(0);
    for (const c of ["1,3", "3,1", "5,5"]) expect(reached.has(c) && parkRise(...(c.split(",").map((n) => +n + 0.5) as [number, number])) > 0, c).toBe(false);
  });
  it("has benches one can get to, each looking away from its back", () => {
    const o = lotOf(5);
    const seats = benchSeats(5);
    expect(seats).toHaveLength(BENCHES.length * 2);
    expect(new Set(seats.map((s) => key([s.x, s.y]))).size).toBe(seats.length);
    for (const s of seats) {
      expect(walled).toContain(key([s.x - o.x, s.y - o.y]));
      expect(reached).toContain(key([s.to[0] - o.x, s.to[1] - o.y]));
    }
  });
  it("has three bicycles, none on top of a bench", () => {
    expect(BIKES).toBe(3);
    const all = parkCells().map(key);
    expect(new Set(all).size).toBe(all.length);
  });
});
