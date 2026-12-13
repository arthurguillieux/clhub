import { describe, expect, it } from "vitest";
import { KINDS, KIND_IDS, isCooked, sheetLine, tidySheet, type SheetFields } from "./dish";

const sheet = (s: Partial<SheetFields>): SheetFields => ({ name: "x", kind: "", category: "", parts: null, needs: [], suits: [], amount: "", duration: "", note: "", steps: "", ...s });

describe("the sheet of what someone brings", () => {
  it("has one sheet per kind", () => {
    expect(KINDS.map((k) => k.id)).toEqual([...KIND_IDS]);
  });
  it("keeps only what its kind asks", () => {
    const all = { category: "Dessert", parts: 6, needs: ["oven", "fridge"], suits: ["vegan", "alcohol"], amount: " 4 à 8 ", duration: "30 min", steps: "Au four." };
    expect(tidySheet(sheet({ ...all, kind: "game" }))).toMatchObject({ category: "", parts: null, needs: [], suits: [], amount: "4 à 8", duration: "30 min", steps: "Au four." });
    expect(tidySheet(sheet({ ...all, kind: "drink" }))).toMatchObject({ needs: ["fridge"], suits: ["alcohol"], duration: "" });
    expect(tidySheet(sheet({ ...all, kind: "dish" }))).toMatchObject({ category: "Dessert", parts: 6, needs: ["oven", "fridge"], suits: ["vegan"], amount: "" });
  });
  it("says it in one line", () => {
    expect(sheetLine(sheet({ kind: "game", amount: "4 à 8", duration: "30 min" }))).toEqual(["Jeu", "4 à 8 joueurs", "30 min"]);
    expect(sheetLine(sheet({ kind: "game", amount: "2 joueurs" }))).toEqual(["Jeu", "2 joueurs"]);
    expect(sheetLine(sheet({ kind: "drink", amount: "6 bouteilles", suits: ["alcohol_free"], needs: ["fridge"] }))).toEqual(["À boire", "6 bouteilles", "Sans alcool", "Au frais"]);
    expect(sheetLine(sheet({ kind: "dish", category: "Dessert", parts: 8, needs: ["oven"] }))).toEqual(["Dessert", "8 parts", "Four"]);
  });
  it("knows what has a recipe", () => {
    expect(isCooked({ kind: "game", steps: "", ingredients: [] })).toBe(false);
    expect(isCooked({ kind: "drink", steps: "Infuser.", ingredients: [] })).toBe(true);
  });
});
