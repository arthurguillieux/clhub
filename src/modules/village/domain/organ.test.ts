import { expect, it } from "vitest";
import { heardFrom, HIGHEST, LOWEST, MOST, organTaken, playedFrom } from "./organ";
import type { Spot } from "./spot";

it("only believes a hand that could have played", () => {
  const good = { stops: 3, notes: [[0, 60, 1], [120, 60, 0]] };
  expect(playedFrom({ ...good, by: "someone else" })).toEqual(good);
  const notes = (n: unknown) => ({ stops: 3, notes: n });
  for (const v of [null, "la", {}, notes([]), notes("la"), notes([[0, LOWEST - 1, 1]]), notes([[0, HIGHEST + 1, 1]]), notes([[0, 60, 2]]), notes([[-1, 60, 1]]), notes([[0, 60.5, 1]]), notes([[0, 60]]), notes(Array(MOST + 1).fill([0, 60, 1])), { ...good, stops: 32 }, { ...good, stops: "3" }])
    expect(playedFrom(v)).toBeNull();
});

it("knows when someone sits at it", () => {
  const spot: Spot = { s: "livres", x: 0, y: -13, a: 0, up: 0, pose: "sit", how: "orgue" };
  expect([organTaken(spot), organTaken({ ...spot, s: "agora" }), organTaken({ ...spot, how: undefined }), organTaken(null)]).toEqual([true, false, false, false]);
});

it("is heard everywhere, and better and better as one comes near", () => {
  const door = [40, 20] as const,
    loud = (s: string, x = 0, y = 0) => heardFrom({ s, x, y }, door)!.reduce((a, b) => a + b);
  const way = [loud("home:x"), loud("village", 500, 500), loud("village", 60, 20), loud("village", 40, 20), loud("agora"), loud("livres")];
  expect(way).toEqual([...way].sort((a, b) => a - b));
  for (const s of ["livres:dedale", "bois", "sud", "est", "salle:the", "musee:hall"]) expect(heardFrom({ s, x: 0, y: 0 }, door)).not.toBeNull();
  // The tower has a music of its own, and the train its wheels.
  expect([heardFrom({ s: "tour", x: 0, y: 0 }, door), heardFrom({ s: "train", x: 0, y: 0 }, door), heardFrom(null, door)]).toEqual([null, null, null]);
});
