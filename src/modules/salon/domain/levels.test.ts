import { describe, expect, it } from "vitest";
import { FIRST, finishLevel, goLevel, parseLevels, serializeLevels } from "./levels";

describe("Niveaux (progress kept on the device)", () => {
  it("starts at level 1, whatever was stored", () => {
    for (const raw of [null, "", "nope", "{}", '{"cur":"x"}', "[]"]) expect(parseLevels(raw)).toEqual(FIRST);
  });

  it("keeps what was stored, and never sits beyond the furthest level", () => {
    expect(parseLevels(serializeLevels({ cur: 3, best: 5 }))).toEqual({ cur: 3, best: 5 });
    expect(parseLevels('{"cur":9,"best":4}')).toEqual({ cur: 4, best: 4 });
    expect(parseLevels('{"cur":-2,"best":0}')).toEqual(FIRST);
  });

  it("opens the next level once one is finished, and only goes where the player has been", () => {
    const l = finishLevel(FIRST, 1);
    expect(l.best).toBe(2);
    expect(goLevel(l, 2).cur).toBe(2);
    expect(goLevel(l, 3)).toEqual(l);
    expect(finishLevel({ cur: 1, best: 6 }, 2).best).toBe(6); // replaying an old level opens nothing new
  });
});
