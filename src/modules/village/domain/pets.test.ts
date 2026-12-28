import { describe, expect, it } from "vitest";
import { CAT_COATS, CAT_NAMES, CAT_STAYS, FISH, FISH_NAMES, catWhere, shoals } from "./pets";

const HOMES = ["a", "b", "c", "d"];
const NOON = Date.parse("2026-12-28T12:00:00Z");

describe("cats and fish", () => {
  it("names every coat and every fish", () => {
    expect(CAT_NAMES).toHaveLength(CAT_COATS.length);
    expect(FISH_NAMES).toHaveLength(FISH.length);
  });

  it("sends a cat home, out and to the others, the same for everybody", () => {
    const day = Array.from({ length: 300 }, (_, i) => catWhere("minou", "a", HOMES, NOON + i * CAT_STAYS, 12));
    const part = (f: (w: string) => boolean) => day.filter(f).length / day.length;
    expect(part((w) => w === "a")).toBeGreaterThan(0.3);
    expect(part((w) => w === "out")).toBeGreaterThan(0.25);
    expect(new Set(day.filter((w) => w !== "out" && w !== "a"))).toEqual(new Set(["b", "c", "d"]));
    expect(catWhere("minou", "a", HOMES, NOON, 12)).toBe(catWhere("minou", "a", HOMES, NOON + 60_000, 12));
  });

  it("sleeps at home at night, and stays somewhere when it is alone in the village", () => {
    expect(catWhere("minou", "a", HOMES, NOON, 23)).toBe("a");
    expect(catWhere("minou", null, HOMES, NOON, 3)).toBe("out");
    for (let i = 0; i < 50; i++) expect(["a", "out"]).toContain(catWhere("minou", "a", ["a"], NOON + i * CAT_STAYS, 12));
  });

  it("shares the fish between the tanks, and leaves the first ones to those who never chose", () => {
    const items = [{ k: "lit" }, { k: "bocal" }, { k: "aqua" }];
    const five = Array.from({ length: 5 }, (_, c) => ({ n: "", c }));
    const shared = shoals(items, five);
    expect([...shared.keys()]).toEqual([1, 2]);
    expect(shared.get(1)!.length + shared.get(2)!.length).toBe(5);
    expect(shared.get(1)!.length).toBeLessThanOrEqual(2);
    expect(shoals(items, undefined).get(2)).toHaveLength(3);
    expect(shoals(items, []).get(2)).toEqual([]);
    expect(shoals([{ k: "lit" }], five).size).toBe(0);
  });
});
