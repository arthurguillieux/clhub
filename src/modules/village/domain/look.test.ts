import { describe, expect, it } from "vitest";
import { defaultChildLook, defaultLook, LOOK_PARTS, PLAIN_LOOK, readLook } from "./look";

describe("a look", () => {
  it("is always the same for the same person, and always drawable", () => {
    for (let i = 0; i < 200; i++) {
      const look = defaultLook(`membre-${i}`);
      expect(look).toEqual(defaultLook(`membre-${i}`));
      expect(readLook(look)).toEqual(look);
      expect(readLook(defaultChildLook(`enfant-${i}`)).ta).toBe(0);
    }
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
