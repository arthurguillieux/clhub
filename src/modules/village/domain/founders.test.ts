import { expect, it } from "vitest";
import { MOTTO_MAX, readFounders, sitterOf } from "./founders";
import { CAPUCHIN, NATURAL_FUR, PLAIN_LOOK, SEKHMET } from "./look";

it("reads whose portraits hang in the founders' wing: each once, four at most", () => {
  const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  expect(readFounders(null)).toEqual([]);
  expect(readFounders([{ id: "Lou" }, null, 3, { id: id(1) }, { id: id(1), motto: "Deux fois" }])).toEqual([{ id: id(1), seat: 3, totem: null, motto: null }]);
  expect(readFounders([1, 2, 3, 4, 5].map((n) => ({ id: id(n), motto: " " })))).toHaveLength(4);
  expect(readFounders([{ id: id(2), motto: "x".repeat(200) }])[0]!.motto).toHaveLength(MOTTO_MAX);
});
it("keeps each founder's place and totem, one founder per place", () => {
  const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  expect(readFounders([{ id: id(1), seat: 2, totem: 4 }, { id: id(2), seat: 0, totem: 0 }, { id: id(3), seat: 2, totem: 5 }, { id: id(4), seat: 7 }])).toEqual([
    { id: id(2), seat: 0, totem: null, motto: null },
    { id: id(1), seat: 2, totem: 4, motto: null },
  ]);
});
it("paints them as their totem, whatever they are today", () => {
  expect(sitterOf({ ...PLAIN_LOOK, es: 1, fu: 3 }, 1)).toMatchObject({ es: 1, fu: 3 });
  // Sekhmet was painted once: what she wears today changes nothing.
  expect(sitterOf({ ...PLAIN_LOOK, es: SEKHMET, sd: 2, sh: 1, so: 1 }, SEKHMET)).toEqual({ ...PLAIN_LOOK, es: SEKHMET });
  expect(sitterOf({ ...PLAIN_LOOK, es: CAPUCHIN, cv: 1, cw: 2, cy: 1 }, CAPUCHIN)).toEqual({ ...PLAIN_LOOK, es: CAPUCHIN });
  expect(sitterOf({ ...PLAIN_LOOK, ye: 2 }, 5)).toMatchObject({ es: 5, fu: NATURAL_FUR[5], ye: 2 });
});
