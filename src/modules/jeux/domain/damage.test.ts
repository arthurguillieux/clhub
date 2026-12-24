import { describe, expect, it } from "vitest";
import { DAMAGE_MAX, EMPTY_DAMAGE, readDamage, stepDamage } from "./damage";

describe("stepDamage", () => {
  it("goes up and down by ten", () => {
    expect(stepDamage(0, 1)).toBe(10);
    expect(stepDamage(120, -1)).toBe(110);
  });
  it("stops at 0 and at 990", () => {
    expect(stepDamage(0, -1)).toBe(0);
    expect(stepDamage(DAMAGE_MAX, 1)).toBe(DAMAGE_MAX);
    expect(stepDamage(980, 1)).toBe(990);
  });
});

describe("readDamage", () => {
  it("reads back one counter, or two", () => {
    expect(readDamage({ mine: 30, theirs: null })).toEqual({ ...EMPTY_DAMAGE, mine: 30 });
    expect(readDamage({ mine: 30, theirs: 120 })).toEqual({ ...EMPTY_DAMAGE, mine: 30, theirs: 120 });
  });
  it("starts again from zero on anything odd", () => {
    expect(readDamage(null)).toEqual(EMPTY_DAMAGE);
    expect(readDamage("x")).toEqual(EMPTY_DAMAGE);
    expect(readDamage({ mine: "a", theirs: undefined })).toEqual(EMPTY_DAMAGE);
  });
  it("keeps values to tens within 0..990", () => {
    expect(readDamage({ mine: 4000, theirs: -50 })).toEqual({ ...EMPTY_DAMAGE, mine: 990, theirs: 0 });
    expect(readDamage({ mine: 33, theirs: 37 })).toEqual({ ...EMPTY_DAMAGE, mine: 30, theirs: 40 });
  });
  it("keeps each counter's background, one of the six, or falls back", () => {
    expect(readDamage({ mine: 0, theirs: 0, mineColor: "vert", theirsColor: "noir" })).toMatchObject({ mineColor: "vert", theirsColor: "noir" });
    expect(readDamage({ mine: 0, theirs: 0, mineColor: "turquoise", theirsColor: 3 })).toMatchObject({ mineColor: "rouge", theirsColor: "bleu" });
  });
});
