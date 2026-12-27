import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { LAST, PICTURES, pictureOf, VEILED } from "./pictures";

it("hangs ten pictures that exist, two under their veil, and the last frame", () => {
  expect(PICTURES).toHaveLength(10);
  for (const p of PICTURES) expect(existsSync(`public${p.src}`), p.src).toBe(true);
  const all = [...PICTURES, ...VEILED, LAST];
  expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
  for (const p of all) expect(pictureOf(p.id)).toBe(p);
  expect(pictureOf("autre")).toBeUndefined();
});
