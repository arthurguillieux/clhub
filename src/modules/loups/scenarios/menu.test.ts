import { describe, expect, it } from "vitest";
import { DEFAULT_TEXTS } from "./texts";
import { appliesTo, buildThread, flatThread, nextKey } from "./menu";

const menu = DEFAULT_TEXTS.menu!;

describe("the narrative menu (V1.5 §1.1)", () => {
  it("follows the file: the general introduction, part 1 with three days to start, the endings, part 2, the conclusion", () => {
    const groups = buildThread(menu, {});
    expect(groups[0]!.items.map((i) => i.id)).toEqual(["IG-01", "IG-02"]);
    expect(groups.filter((g) => g.part === 1).map((g) => g.label)).toEqual(["Nuit 1", "Jour 1", "Nuit 2", "Jour 2", "Nuit 3", "Jour 3"]);
    expect(groups.find((g) => g.title === "Fin de partie 1")?.choices?.map((c) => c.texte)).toEqual(["F-VIL", "F-LG", "F-SIM"]);
    expect(groups.at(-1)!.items.map((i) => i.id)).toEqual(["CG-01", "CG-02", "CG-03"]);
  });

  it("adds a day to a part on demand", () => {
    const partOne = menu.findIndex((m) => m.journees);
    expect(buildThread(menu, { [partOne]: 5 }).filter((g) => g.part === 1)).toHaveLength(10);
  });

  it("puts each night's texts where they apply: the patient zero night 1, the contagion nights 1 to 3, its end from night 4", () => {
    expect(appliesTo("N-02", 1, "nuit", 1)).toBe(true);
    expect(appliesTo("N-02", 1, "nuit", 2)).toBe(false);
    expect(appliesTo("N-05", 2, "nuit", 3)).toBe(true);
    expect(appliesTo("N-05", 2, "nuit", 4)).toBe(false);
    expect(appliesTo("N-06", 1, "nuit", 4)).toBe(true);
    // No event the first day of part 1; part 2 has one from its first day.
    expect(appliesTo("EVT-01", 1, "jour", 1)).toBe(false);
    expect(appliesTo("EVT-01", 2, "jour", 1)).toBe(true);
    const groups = buildThread(menu, {});
    const night1 = groups.find((g) => g.part === 1 && g.label === "Nuit 1")!.items.map((i) => i.id);
    expect(night1.slice(0, 2)).toEqual(["N-01", "N-02"]);
    expect(night1).not.toContain("N-06");
  });

  it("reads P2-J4 on day 4 of part 2, not in the introduction", () => {
    const partTwo = menu.findIndex((m, i) => m.journees && i > menu.findIndex((x) => x.journees));
    const groups = buildThread(menu, { [partTwo]: 4 });
    expect(groups.find((g) => g.title === "Introduction partie 2")!.items.map((i) => i.id)).not.toContain("P2-J4");
    expect(groups.find((g) => g.part === 2 && g.label === "Jour 4")!.items[0]!.id).toBe("P2-J4");
  });

  it("goes on with `ensuite` within the same moment (back to the crossroads), else the next text", () => {
    const groups = buildThread(menu, {});
    const all = flatThread(groups);
    const i105 = all.find((x) => x.id === "I1-05")!;
    expect(nextKey(groups, i105.key, "I1-04 (retour au carrefour)", null)).toBe(all.find((x) => x.id === "I1-04")!.key);
    const ig01 = all.find((x) => x.id === "IG-01")!;
    expect(nextKey(groups, ig01.key, null, null)).toBe(all.find((x) => x.id === "IG-02")!.key);
  });
});
