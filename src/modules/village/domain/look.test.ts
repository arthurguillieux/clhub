import { describe, expect, it } from "vitest";
import { CAPUCHIN, CLOTH_COLORS, colorBelow, defaultChildLook, defaultLook, LOOK_PARTS, mayBe, PLAIN_LOOK, readLook, RED_BELOW, SEKHMET, SPECIES } from "./look";

describe("a look", () => {
  it("is always the same for the same person, and always drawable", () => {
    for (let i = 0; i < 200; i++) {
      const look = defaultLook(`membre-${i}`);
      expect(look).toEqual(defaultLook(`membre-${i}`));
      expect(readLook(look)).toEqual(look);
      expect(readLook(defaultChildLook(`enfant-${i}`)).ta).toBe(0);
    }
  });
  it("is never Sekhmet nor the capuchin by chance: each is one founder's totem", () => {
    for (let i = 0; i < 400; i++) expect(defaultLook(`m${i}`).es).toBeLessThan(SEKHMET);
    expect(SPECIES.every((_, es) => mayBe(es, null) === (es !== SEKHMET && es !== CAPUCHIN))).toBe(true);
    expect([mayBe(CAPUCHIN, CAPUCHIN), mayBe(CAPUCHIN, SEKHMET), mayBe(SEKHMET, CAPUCHIN)]).toEqual([true, false, false]);
    expect(mayBe(SEKHMET, SEKHMET)).toBe(true);
    expect(mayBe(SEKHMET, 1)).toBe(false);
  });
  it("stays the one it was before there was more to choose", () => {
    expect(defaultLook("membre-1")).toMatchObject({ es: 11, fu: 11, hc: 1, co: 2, gl: 3, to: 3, k2: 8, bc: 10, sc: 0 });
  });
  it("knows red trousers from trousers nobody has chosen", () => {
    expect(CLOTH_COLORS[colorBelow(PLAIN_LOOK.bc)]).toBe(CLOTH_COLORS[5]);
    expect(CLOTH_COLORS[colorBelow(RED_BELOW)]).toBe(CLOTH_COLORS[0]);
    expect(readLook({ bc: RED_BELOW, sc: RED_BELOW })).toMatchObject({ bc: RED_BELOW, sc: RED_BELOW });
    for (let i = 1; i < RED_BELOW; i++) expect(colorBelow(i)).toBe(i);
  });
  it("varies from one person to the next", () => {
    expect(new Set(Array.from({ length: 60 }, (_, i) => defaultLook(`m${i}`).es)).size).toBeGreaterThan(6);
  });
  it("keeps only what it knows of what comes from outside", () => {
    expect(readLook(null)).toEqual(PLAIN_LOOK);
    expect(readLook({ es: 99, co: -1, hs: 1.5, ht: "2", ta: 2, x: 1 })).toEqual({ ...PLAIN_LOOK, ta: 2 });
    expect(Object.keys(readLook({ __proto__: { es: 1 } })).sort()).toEqual([...LOOK_PARTS].sort());
  });
});
