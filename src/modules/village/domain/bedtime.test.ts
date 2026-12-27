import { expect, it } from "vitest";
import { hourNow, inBed, readBedtime, USUAL } from "./bedtime";

it("goes to bed in the evening and gets up in the morning", () => {
  const asleep = Array.from({ length: 24 }, (_, h) => h).filter((h) => inBed(USUAL, h));
  expect(asleep).toEqual([0, 1, 2, 3, 4, 5, 6, 20, 21, 22, 23]);
  expect([12, 13, 14].map((h) => inBed([13, 14], h))).toEqual([false, true, false]);
  expect(inBed(null, 23)).toBe(false);
});
it("goes by the club's clock, winter and summer", () => {
  expect([hourNow(new Date("2026-12-27T19:00:00Z")), hourNow(new Date("2026-07-01T18:00:00Z")), hourNow(new Date("2026-12-27T23:30:00Z"))]).toEqual([20, 20, 0]);
});
it("only keeps two different hours", () => {
  expect(readBedtime([20, 7])).toEqual([20, 7]);
  for (const bad of [null, 20, [20], [20, 20], [24, 7], [-1, 7], [20.5, 7], ["20", 7], [20, 7, 1]]) expect(readBedtime(bad)).toBeNull();
});
