import { expect, it } from "vitest";
import { JOKES, readingMs } from "./jokes";

it("has about twenty jokes, none told twice, each short enough for a bubble", () => {
  expect(JOKES.length).toBeGreaterThanOrEqual(20);
  expect(new Set(JOKES.map((j) => j.end)).size).toBe(JOKES.length);
  for (const { start, end } of JOKES) {
    expect(start.length).toBeLessThan(125);
    expect(end.length).toBeLessThan(75);
    expect(readingMs(start)).toBeLessThan(9500);
  }
});
