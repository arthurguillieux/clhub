import { describe, expect, it } from "vitest";
import { ageLabel, childName, isBaby } from "./domain";

describe("a child without an account", () => {
  it("goes by their first name, or by their parents' when they have none", () => {
    expect(childName({ name: "Zoé", kind: "fille" }, ["Léa"])).toBe("Zoé");
    expect(childName({ name: "", kind: "fils" }, ["Léa", "Sam"])).toBe("Le fils de Léa et Sam");
    expect(childName({ name: "", kind: "fille" }, ["Alice"])).toBe("La fille d'Alice");
    expect(childName({ name: "", kind: "" }, [])).toBe("L'enfant");
  });
  it("counts in months, then in years, turning on the day itself", () => {
    expect(ageLabel(null, "2026-12-25")).toBeNull();
    expect(ageLabel("2026-12-10", "2026-12-25")).toBe("moins d'un mois");
    expect(ageLabel("2026-05-26", "2026-12-25")).toBe("6 mois");
    expect(ageLabel("2021-12-25", "2026-12-25")).toBe("5 ans");
    expect(ageLabel("2021-12-26", "2026-12-25")).toBe("4 ans");
  });
  it("leaves only the babies out of the shopping", () => {
    expect(isBaby("2026-05-26", "2026-12-25")).toBe(true);
    expect(isBaby("2025-12-25", "2026-12-25")).toBe(false);
    expect(isBaby(null, "2026-12-25")).toBe(false);
  });
});
