import { describe, expect, it } from "vitest";
import { PLOT } from "./lots";
import { SOUVENIRS } from "./souvenirs";
import { AGORA_DOOR, besideSeat, NOTICES, SEATS, SHOPS, WALLED } from "./square";

const key = (c: readonly number[]) => c.join();
const walled = new Set(WALLED.map(key));
/** From the road that runs along the south of the square, on foot. */
const reached = new Set(["21,29"]);
for (const c of reached) {
  const [x, y] = c.split(",").map(Number) as [number, number];
  for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][])
    if (n[0] >= 11 && n[0] <= 31 && n[1] >= 11 && n[1] <= 31 && !walled.has(key(n))) reached.add(key(n));
}

describe("the square before the Agora", () => {
  it("leaves the way free to every door, to the board, and to the Agora", () => {
    for (const c of [AGORA_DOOR, NOTICES.at, ...Object.values(SHOPS).map((s) => s.at)]) expect(reached, key(c)).toContain(key(c));
  });
  it("has chairs one can walk up to, and nobody walks through them", () => {
    expect(new Set(SEATS.map((s) => key([s.x, s.y]))).size).toBe(SEATS.length);
    for (const s of SEATS) {
      expect(walled).toContain(key([s.x, s.y]));
      expect(besideSeat(s).some((c) => reached.has(key(c))), key([s.x, s.y])).toBe(true);
    }
  });
  it("stays on the plot of the Agora: nobody has to move house", () => {
    for (const [x, y] of WALLED) for (const v of [x, y]) expect(v >= 13 && v < 13 + PLOT).toBe(true);
  });
  it("hides nothing where nobody can go", () => {
    for (const s of SOUVENIRS) if (s.lies?.scene === "village") expect(walled.has(key(s.lies.at.map(Math.floor))), s.k).toBe(false);
  });
});
