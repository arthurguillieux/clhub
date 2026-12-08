import { expect, it } from "vitest";
import { eventHours, eventSpan, isFree, layoutBlocks, readPrefs, shownHours, spanLabel, type Block } from "./domain";
import type { Span } from "@/core/ical/times";

const b = (lane: string, from: number, to: number): Block => ({ key: `${lane}${from}`, lane, span: [from * 60, to * 60] });
const placed = (blocks: Block[]) => Object.fromEntries(layoutBlocks(blocks).map((x) => [x.key, [x.left, x.width]]));

it("puts side by side only what overlaps", () => {
  expect(placed([b("moi", 9, 12), b("sam", 10, 11), b("sam", 14, 16), b("moi", 16, 17)])).toEqual({ moi9: [0, 0.5], sam10: [0.5, 0.5], sam14: [0, 1], moi16: [0, 1] });
  // A chain: the first and the last don't meet, the middle one holds them together. « Moi » keeps the left.
  expect(placed([b("moi", 13, 15), b("sam", 9, 14), b("ines", 8, 10)])).toEqual({ ines8: [2 / 3, 1 / 3], sam9: [1 / 3, 1 / 3], moi13: [0, 1 / 3] });
  expect(layoutBlocks([])).toEqual([]);
});

it("draws 8 to 22, and stretches for what is earlier or later", () => {
  expect(shownHours([])).toEqual([8, 22]);
  expect(shownHours([[0, 1440]])).toEqual([8, 22]);
  expect(shownHours([[390, 480], [1200, 1410]])).toEqual([6, 24]);
  expect(shownHours([[1320, 1440], [0, 120]])).toEqual([1, 23]);
});

it("says the hours as one would", () => {
  expect((([[0, 1440], [540, 750], [1080, 1440], [0, 600]]) as Span[]).map(spanLabel)).toEqual(["toute la journée", "9 h – 12 h 30", "à partir de 18 h", "jusqu'à 10 h"]);
  expect(eventHours({ startTime: "19:30", endTime: null })).toBe("19 h 30");
  expect(eventHours({ startTime: null, endTime: null })).toBeNull();
  expect(eventSpan({ startTime: "19:30", endTime: null })).toEqual([1170, 1230]);
  expect(eventSpan({ startTime: "19:00", endTime: "02:00" })).toEqual([1140, 1440]);
  expect(eventSpan({ startTime: "23:30", endTime: null })).toEqual([1410, 1440]);
});

it("free all day, or in the evening only", () => {
  expect(isFree([[540, 600]], "journee")).toBe(false);
  expect(isFree([[540, 600]], "soir")).toBe(true);
  expect(isFree(undefined, "journee")).toBe(true);
});

it("reads what was kept, whatever it is", () => {
  expect(readPrefs({})).toEqual({ off: [], view: "mois", moment: "journee" });
  expect(readPrefs({ off: ["a", 3], view: "semaine", moment: "soir" })).toEqual({ off: ["a"], view: "semaine", moment: "soir" });
  expect(readPrefs(null).view).toBe("mois");
});
