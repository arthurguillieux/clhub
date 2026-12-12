import { describe, expect, it } from "vitest";
import { isWatching, markWatching } from "./presence";

describe("presence", () => {
  it("knows who has a room open, for a few seconds", () => {
    markWatching("duel:a", "m1", 1000);
    expect(isWatching("duel:a", "m1", 5000)).toBe(true);
    expect(isWatching("duel:a", "m1", 9500)).toBe(false);
    expect(isWatching("duel:a", "m2", 5000)).toBe(false);
    expect(isWatching("duel:b", "m1", 5000)).toBe(false);
  });
});
