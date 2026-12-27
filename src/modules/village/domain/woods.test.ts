import { describe, expect, it } from "vitest";
import { SITES } from "./sites";
import { AT_GATE, cameBy, CLEARINGS, facing, FOREST, HEART, leadsTo, onEdge, pathsOf, SIDES, type Lost } from "./woods";

describe("the Lost Woods", () => {
  it("gives three paths ahead, one of which leads on; the others back to the start, or one of them to a find", () => {
    CLEARINGS.forEach((c, n) => {
      const ahead = SIDES.filter((s) => s !== c.from).map((s) => leadsTo({ n, dead: false }, s)!);
      expect(ahead.filter((a) => a.n === n + 1)).toHaveLength(1);
      expect(ahead.filter((a) => a.back)).toHaveLength(c.dead ? 1 : 2);
      expect(ahead.filter((a) => a.dead)).toHaveLength(c.dead ? 1 : 0);
      expect(!!c.dead).toBe(!!c.find);
      expect(new Set([c.from, c.on, c.dead].filter(Boolean)).size).toBe(c.dead ? 3 : 2);
    });
  });
  it("comes into each clearing by the side that faces the one it was left by", () => {
    CLEARINGS.slice(1).forEach((c, i) => expect(c.from).toBe(facing[CLEARINGS[i]!.on]));
  });
  it("lets one go back the way one came, all the way out", () => {
    let at: Lost = { n: HEART, dead: false };
    for (let n = HEART; n > 0; n--) {
      const back = leadsTo(at, cameBy(at))!;
      expect(back.n).toBe(n - 1);
      expect(back.by).toBe(CLEARINGS[n - 1]!.on);
      at = back;
    }
    expect(leadsTo(at, cameBy(at))).toBeNull();
    expect(leadsTo({ n: 1, dead: true }, "s")).toMatchObject({ n: 1, dead: false, by: "n" });
    expect(pathsOf({ n: HEART, dead: false })).toEqual(["s"]);
  });
  it("shows a thick forest that leaves the way in clear, light enough for a phone", () => {
    expect(FOREST.length).toBeGreaterThan(300);
    expect(FOREST.length).toBeLessThan(620);
    for (const t of FOREST) expect(onEdge(t.x, t.y), `${t.x},${t.y}`).toBe(false);
    expect(onEdge(...AT_GATE)).toBe(true);
  });
  it("is still closed: opening it goes with its line in the Nouveautés", () => {
    expect(SITES.bois.open).toBe(false);
  });
});
