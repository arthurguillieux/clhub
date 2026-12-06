import { describe, expect, it } from "vitest";
import { answers, askDetail, askText, parseThings } from "./ask";

describe("coup de main", () => {
  it("reads one thing per line, whatever the bullets, without twins", () => {
    expect(parseThings("- Un diable\n• Une remorque\nSangles; sangles\n\n  x \nCoffre de toit, échelle")).toEqual(["Un diable", "Une remorque", "Sangles", "Coffre de toit", "échelle"]);
  });

  it("says who needs what, the same way whatever is needed", () => {
    expect(askDetail(3, ["Un diable", "Une remorque"])).toBe("3 personnes · un diable et une remorque");
    expect(askDetail(null, ["Perceuse", "Niveau", "Scie", "Étau", "Rallonge"])).toBe("perceuse, niveau, scie et 2 autres");
    expect(askDetail(1, [])).toBe("1 personne");
    const text = askText("Jordan", "Déménagement", "2026-12-12", null, 3, ["Un diable"]);
    expect(text).toContain("Jordan a besoin d'un coup de main : Déménagement, ");
    expect(text).toContain("3 personnes · un diable.");
    expect(askText("Jordan", "Terrasse", "2026-12-12", "2026-12-14", null, ["Perceuse"])).toContain("du ");
  });

  it("finds which of my objects answers a thing asked for", () => {
    expect(answers("Perceuse", "Perceuse-visseuse")).toBe(true);
    expect(answers("Une remorque", "Remorque 750 kg")).toBe(true);
    expect(answers("Diable", "Perceuse-visseuse")).toBe(false);
    expect(answers("Échelle", "Escabeau")).toBe(false);
  });
});
