import { describe, expect, it } from "vitest";
import { seasonOf } from "../domain/season";
import { SEASONS } from "./seasons";
import { world } from "./state";

describe("the season of the village", () => {
  it("is one the engine can draw, before a village is shown and all year round", () => {
    expect(SEASONS).toHaveProperty(world.season);
    for (let m = 1; m <= 12; m++)
      for (const decor of [null, "noel", "halloween"] as const) expect(SEASONS).toHaveProperty(seasonOf(decor, `2026-${String(m).padStart(2, "0")}-01`));
  });
});
