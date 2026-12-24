import { describe, expect, it } from "vitest";
import { BENCH_MAX, DAMAGE_MAX, EMPTY_DAMAGE, dropBench, readDamage, retreat, stepBench, stepDamage } from "./damage";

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
    expect(readDamage({ mine: 0, theirs: 0, mineColor: "jaune", theirsColor: "rouge" })).toMatchObject({ mineColor: "jaune", theirsColor: "rouge" });
    expect(readDamage({ mine: 0, theirs: 0, mineColor: "turquoise", theirsColor: 3 })).toMatchObject({ mineColor: "rouge", theirsColor: "bleu" });
  });
});

describe("the bench", () => {
  it("a retreating creature goes to the bench with its damage, and a fresh one steps up", () => {
    expect(retreat(70, [])).toEqual({ active: 0, bench: [70] });
    expect(retreat(0, [30])).toEqual({ active: 0, bench: [30, 0] });
  });
  it("brings a bench creature forward with its own damage, the retreating one taking its place", () => {
    expect(retreat(70, [30, 120], 1)).toEqual({ active: 120, bench: [30, 70] });
    expect(retreat(0, [30], 0)).toEqual({ active: 30, bench: [0] });
  });
  it("has five places, and no retreat to a place that does not exist", () => {
    const full = Array.from({ length: BENCH_MAX }, () => 10);
    expect(retreat(20, full)).toBeNull();
    expect(retreat(20, full, 2)).toEqual({ active: 10, bench: [10, 10, 20, 10, 10] }); // swapping needs no room
    expect(retreat(20, [10], 3)).toBeNull();
  });
  it("hits a bench creature, and lets one go", () => {
    expect(stepBench([30, 40], 1, 1)).toEqual([30, 50]);
    expect(stepBench([0, 40], 0, -1)).toEqual([0, 40]);
    expect(dropBench([30, 40, 50], 1)).toEqual([30, 50]);
  });
  it("reads the bench back with distrust", () => {
    expect(readDamage({ mine: 10, benchMine: [30, "x", 45, 2000], benchTheirs: "no" })).toEqual({ ...EMPTY_DAMAGE, mine: 10, benchMine: [30, 50, 990] });
    expect(readDamage({ benchMine: Array(9).fill(10) }).benchMine).toHaveLength(BENCH_MAX);
  });
});
