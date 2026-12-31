import { describe, expect, it } from "vitest";
import { COSTUMES, costumeOf, WORN_FOR } from "./costumes";

const DAY = Date.UTC(2026, 11, 31);
const kids = Array.from({ length: 40 }, (_, i) => `enfant-${i}`);

describe("the children's costumes", () => {
  it("stay on for a while, and don't all change at once", () => {
    const MINUTE = 60_000,
      changes = kids.map((id) => Array.from({ length: 24 * 60 }, (_, i) => i).filter((i) => costumeOf(id, DAY + i * MINUTE) !== costumeOf(id, DAY + (i + 1) * MINUTE)));
    for (const at of changes) at.forEach((i, n) => n && expect(i - at[n - 1]!).toBeGreaterThanOrEqual(WORN_FOR / MINUTE - 1));
    const together = new Map<number, number>();
    for (const i of changes.flat()) together.set(i, (together.get(i) ?? 0) + 1);
    expect(Math.max(...together.values())).toBeLessThan(6);
  });
  it("change from time to time, own clothes more often than not", () => {
    for (const id of kids) {
      const seen = Array.from({ length: 200 }, (_, i) => costumeOf(id, DAY + i * WORN_FOR));
      const dressed = seen.filter((c) => c !== null);
      expect(new Set(dressed).size).toBe(COSTUMES.length);
      expect(dressed.length / seen.length).toBeGreaterThan(0.2);
      expect(dressed.length / seen.length).toBeLessThan(0.55);
    }
  });
  it("aren't put on by all the children at once", () => {
    for (let i = 0; i < 50; i++) expect(kids.filter((id) => costumeOf(id, DAY + i * WORN_FOR) !== null).length).toBeLessThan(30);
  });
});
