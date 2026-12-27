import { expect, it } from "vitest";
import { furniture, garden, FURNITURE, GARDEN, type Piece } from "./catalog";
import { featsFrom, PRIZES, prizeOf } from "./prizes";

const low = (g: string) => g === "demineur";
const s = (memberId: string, game: string, score: number) => ({ memberId, game, score });

it("keeps a crown that was lost since", () => {
  const f = featsFrom([s("a", "dindon", 100), s("b", "dindon", 200), s("a", "dindon", 150)], low);
  expect(f.get("a")).toEqual({ crowns: ["dindon"], podiums: ["dindon"], games: ["dindon"] });
  expect(f.get("b")!.crowns).toEqual(["dindon"]);
});
it("knows the games where less is better, and that a tie doesn't take the crown", () => {
  const f = featsFrom([s("a", "demineur", 50), s("b", "demineur", 60), s("c", "demineur", 50), s("d", "demineur", 70)], low);
  expect(f.get("a")!.crowns).toEqual(["demineur"]);
  expect(f.get("b")!.crowns).toEqual([]);
  expect(f.get("c")!.crowns).toEqual([]);
  expect(f.get("c")!.podiums).toEqual(["demineur"]);
  expect(f.get("d")!.podiums).toEqual([]);
});
it("has a piece for each prize, and a way to win each piece", () => {
  for (const p of PRIZES) expect((p.where === "in" ? furniture(p.k) : garden(p.k))?.prize, p.k).toBe(true);
  for (const [where, all] of [["in", FURNITURE], ["out", GARDEN]] as const) for (const [k, p] of Object.entries(all as Record<string, Piece>)) if (p.prize) expect(prizeOf(where, k), k).toBeDefined();
});
it("gives the pedestal of the Lost Woods, inside and out, to whoever brought the sword back, and to nobody else", () => {
  const feats = (sword: boolean) => ({ crowns: [], podiums: [], games: [], badges: 0, sword });
  for (const where of ["in", "out"] as const) {
    const p = prizeOf(where, "epee")!;
    expect(p.done(feats(false)), where).toBeLessThan(p.of);
    expect(p.done(feats(true)), where).toBeGreaterThanOrEqual(p.of);
  }
});
