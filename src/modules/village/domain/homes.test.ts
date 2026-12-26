import { describe, expect, it } from "vitest";
import { householdLabel, podium, roofOfChild, roofs } from "./homes";

const m = (id: string, householdId: string | null = null, ownHouse = false) => ({ id, householdId, ownHouse });

describe("roofs", () => {
  it("puts a household under one roof, at the place of the first to join", () => {
    expect(roofs([m("a", "h"), m("b"), m("c", "h")])).toEqual([
      { id: "h", members: ["a", "c"] },
      { id: "b", members: ["b"] },
    ]);
  });
  it("gives their own house to those who prefer it", () => {
    expect(roofs([m("a", "h"), m("c", "h", true)])).toEqual([
      { id: "h", members: ["a"] },
      { id: "c", members: ["c"] },
    ]);
  });
  it("keeps everyone's place when someone joins", () => {
    const before = roofs([m("a"), m("b", "h")]);
    expect(roofs([m("a"), m("b", "h"), m("c")]).slice(0, 2)).toEqual(before);
  });
});

describe("roofOfChild", () => {
  const all = roofs([m("a"), m("b")]);
  it("is the first parent's, once only", () => expect(roofOfChild(all, ["b", "a"])?.id).toBe("b"));
  it("is the other parent's when the first has none", () => expect(roofOfChild(all, ["gone", "a"])?.id).toBe("a"));
  it("is nowhere without a parent in the club", () => expect(roofOfChild(all, [])).toBeUndefined());
});

describe("podium", () => {
  const s = [
    { memberId: "a", best: 10, at: 2 },
    { memberId: "b", best: 30, at: 3 },
    { memberId: "c", best: 10, at: 1 },
    { memberId: "d", best: 5, at: 1 },
  ];
  it("keeps three, the first to have done it ahead", () => expect(podium(s, false).map((p) => p.memberId)).toEqual(["b", "c", "a"]));
  it("puts the smallest first where the smallest wins", () => expect(podium(s, true)[0]).toEqual({ memberId: "d", rank: 1 }));
});

it("householdLabel", () => {
  expect(householdLabel(["Léa"])).toBe("Léa");
  expect(householdLabel(["Léa", "Sam"])).toBe("Léa et Sam");
  expect(householdLabel(["Léa", "Sam", "Noé"])).toBe("Léa, Sam et Noé");
});
