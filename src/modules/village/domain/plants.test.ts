import { describe, expect, it } from "vitest";
import { furniture } from "./catalog";
import { A_DAY, PLANTS, plantsOf, thirsty } from "./plants";

const of = (...ks: string[]) => ks.map((k) => ({ k }));

describe("the plants of a house", () => {
  it("are all in the catalogue", () => {
    for (const k of Object.keys(PLANTS)) expect(furniture(k)?.n, k).toBeTruthy();
  });
  it("are told apart by their kind, whatever stands between them", () => {
    expect([...plantsOf(of("oxalis", "canape", "monstera", "oxalis"))]).toEqual([["oxalis#0", 0], ["monstera#0", 2], ["oxalis#1", 3]]);
  });
  it("ask for water when their days are over, not before", () => {
    const items = of("oxalis", "cactus");
    const watered = { "oxalis#0": "2026-12-20", "cactus#0": "2026-12-20" };
    expect(thirsty(items, watered, "2026-12-22")).toEqual([]);
    expect(thirsty(items, watered, "2026-12-23")).toEqual(["oxalis#0"]);
    expect(thirsty(items, watered, "2027-01-05")).toEqual(["oxalis#0", "cactus#0"]);
  });
  it("are never a chore: a few a day, however many there are and however long nobody came", () => {
    const items = of(...Array<string>(12).fill("fougere"));
    const first = thirsty(items, {}, "2026-12-26");
    expect(first).toHaveLength(A_DAY);
    const watered = Object.fromEntries(first.map((id) => [id, "2026-12-26"]));
    expect(thirsty(items, watered, "2026-12-26")).toEqual([]);
    expect(thirsty(items, { [first[0]!]: "2026-12-26" }, "2026-12-26")).toHaveLength(A_DAY - 1);
    expect(thirsty(items, watered, "2026-12-27")).toHaveLength(A_DAY);
  });
});
