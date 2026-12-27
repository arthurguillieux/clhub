import { describe, expect, it } from "vitest";
import { freeLots, lotOf, lots, nextTo, whereIs } from "./lots";

describe("choosing a plot", () => {
  it("offers the nearest to the Agora that nobody lives on", () => {
    expect(freeLots([], 3)).toEqual([0, 1, 2]);
    expect(freeLots([0, 2, 9], 4)).toEqual([1, 3, 4, 5]);
    expect(freeLots([...Array(14).keys()], 2)).toEqual([14, 15]);
  });
  it("says where it is, seen from the Agora", () => {
    expect([0, 1, 3, 4, 5, 6, 8].map((n) => whereIs(lotOf(n)))).toEqual([
      "au sud-est de l'Agora",
      "au sud-ouest de l'Agora",
      "au sud de l'Agora",
      "à l'est de l'Agora",
      "à l'ouest de l'Agora",
      "au nord de l'Agora",
      "plus loin à l'est de l'Agora",
    ]);
  });
  it("knows its neighbours: a side in common, not a corner", () => {
    const [a, , , b, c] = lots(5) as [ReturnType<typeof lotOf>, unknown, unknown, ReturnType<typeof lotOf>, ReturnType<typeof lotOf>];
    expect([nextTo(a, b), nextTo(a, c), nextTo(b, c), nextTo(a, a)]).toEqual([true, true, false, false]);
  });
});
