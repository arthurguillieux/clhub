import { expect, it } from "vitest";
import { CAPUCHIN, SPECIES } from "./look";
import { WINGS, clothsOf, hintOf, wingName } from "./wings";

const [museum, ...theirs] = WINGS;

it("has the museum opposite the door, two wings to the left and two to the right, one per founder", () => {
  expect(museum).toMatchObject({ side: "n", seat: null });
  expect(theirs.map((w) => w.side).sort()).toEqual(["e", "ne", "nw", "w"]);
  expect(theirs.map((w) => w.seat)).toEqual([0, 1, 2, 3]);
});
it("says something else each day, whatever the totem", () => {
  const week = ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"];
  for (const w of theirs)
    for (const totem of [null, 1, 2, 11, CAPUCHIN]) {
      const said = week.map((d) => hintOf(w, d, totem));
      expect(new Set(said).size).toBe(5);
      expect(said.every(Boolean)).toBe(true);
    }
});
it("takes the name of its totem", () => {
  expect(wingName(theirs[0]!, null)).toBe("L'aile bleue");
  expect(wingName(theirs[0]!, 1)).toBe("L'aile de l'Ours");
  expect(wingName(theirs[1]!, CAPUCHIN)).toBe("L'aile du Capucin");
  expect(clothsOf(theirs[1]!, CAPUCHIN)).not.toEqual(clothsOf(theirs[1]!, null));
  expect(clothsOf(theirs[1]!, 1)).toEqual(clothsOf(theirs[1]!, null));
  expect(wingName(museum!, 1)).toBe("Le musée");
  for (let i = 1; i < SPECIES.length; i++) expect(wingName(theirs[1]!, i)).toMatch(/^L'aile (du |de la |de l'|de (?=Sekhmet))\S/);
});
