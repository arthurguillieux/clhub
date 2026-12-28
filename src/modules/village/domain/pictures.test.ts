import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { dueOn, hanging, isLifted, LAST, MOMENT_MAX, NAME_MAX, PICTURES, pictureOf, SUGGESTED, TEXT_MAX, VEILED, YEAR } from "./pictures";

it("hangs ten pictures that exist, two under their veil, and the last frame", () => {
  expect(PICTURES).toHaveLength(10);
  for (const p of PICTURES) expect(existsSync(`public${p.src}`), p.src).toBe(true);
  const all = [...PICTURES, ...VEILED, LAST];
  expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
  for (const p of all) expect(pictureOf(p.id)).toBe(p);
  expect(pictureOf("autre")).toBeUndefined();
});
it("lifts each veil on its day, and leaves the other", () => {
  const p = { ...VEILED[0]!, name: "Wangari", src: "/x" };
  expect(hanging([null, null])).toEqual([...PICTURES, ...VEILED]);
  expect(hanging([p, null]).slice(-2)).toEqual([p, VEILED[1]]);
  expect([`${YEAR}-03-07`, `${YEAR}-03-08`, `${YEAR}-12-01`].map(isLifted)).toEqual([false, true, true]);
});
it("asks on 20 February and reminds on 1 March, by day", () => {
  expect([`${YEAR}-02-19`, `${YEAR}-02-20`, `${YEAR}-02-22`, `${YEAR}-02-23`, `${YEAR}-03-01`, `${YEAR}-03-04`, `${YEAR + 1}-02-20`].map((d) => dueOn(d, 10))).toEqual([null, "ask", "ask", null, "choose", null, null]);
  expect([9, 10, 20, 21].map((h) => dueOn(`${YEAR}-02-20`, h))).toEqual([null, "ask", "ask", null]);
});
it("suggests moments that fit on their plate", () => {
  for (const m of SUGGESTED) expect([m.name.length <= NAME_MAX, m.when.length <= MOMENT_MAX, m.text.length <= TEXT_MAX], m.name).toEqual([true, true, true]);
});
