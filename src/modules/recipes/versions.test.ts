import { describe, expect, it } from "vitest";
import { changedLines } from "./versions";

describe("une version sans gluten", () => {
  it("marks what changed, not the steps that only moved", () => {
    const steps = changedLines("1. Mélanger la farine.\n2. Enfourner 40 minutes.", "1. Mélanger les farines et l'œuf.\r\n2. Laisser reposer 20 minutes.\r\n3. Enfourner 40 minutes.\r\n");
    expect(steps.map((s) => s.changed)).toEqual([true, true, false, false]);
  });
  it("sees a quantity that changed", () => {
    expect(changedLines("- 250 ml de lait\n- 80 g de miel", "- 250 ml de lait\n- 90 g de miel").map((l) => l.changed)).toEqual([false, true]);
  });
});
