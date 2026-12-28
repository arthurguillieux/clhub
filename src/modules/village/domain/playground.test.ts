import { describe, expect, it } from "vitest";
import { lotOf, PLOT } from "./lots";
import { GAMES, isGate, overFence, placesOf, playCells, playPlot } from "./playground";

const key = (c: readonly number[]) => c.join();
const walled = new Set(playCells().map(key));
/** Every cell one gets to from the Agora. */
const reached = new Set([key([8, PLOT - 1])]);
for (const c of reached) {
  const [x, y] = c.split(",").map(Number) as [number, number];
  for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][])
    if (n[0] >= 0 && n[1] >= 0 && n[0] < PLOT && n[1] < PLOT && !walled.has(key(n))) reached.add(key(n));
}

describe("the children's park", () => {
  it("is just north of the Agora, or the next plot when someone lives there", () => {
    expect(playPlot([])).toBe(6);
    expect(lotOf(6)).toEqual({ x: 13, y: -6 });
    expect(playPlot([6, 5])).toBe(7);
    expect(playPlot([...Array(14).keys()])).toBe(14);
  });
  it("lets one in from the Agora and from the street on the west", () => {
    for (let p = 0; p < PLOT; p++) {
      if (isGate("s", p)) expect(reached, `s${p}`).toContain(key([p, PLOT - 1]));
      if (isGate("w", p)) expect(reached, `w${p}`).toContain(key([0, p]));
    }
  });
  it("lets one walk up to every game, and away from it", () => {
    for (const [k, g] of Object.entries(GAMES)) {
      expect(reached, k).toContain(key(g.at));
      if (g.lasts) expect(reached, `${k}: the end`).toContain(key(g.ends!));
    }
  });
  it("never throws anyone out of the park, nor under the ground, nor from one place to another in a blink", () => {
    for (const [k, g] of Object.entries(GAMES))
      for (const seat of [0.42, 0.29]) {
        let before = g.step(0, seat);
        for (let t = 0; t <= (g.lasts ?? 20_000); t += 40) {
          const s = g.step(t, seat);
          expect(s.x > 0 && s.x < PLOT && s.y > 0 && s.y < PLOT && s.z > -0.45 && s.z < 6, `${k} at ${t}`).toBe(true);
          expect(Math.hypot(s.x - before.x, s.y - before.y, s.z - before.z), `${k} at ${t}`).toBeLessThan(0.75);
          before = s;
        }
        if (g.ends) expect(Math.hypot(before.x - g.ends[0] - 0.5, before.y - g.ends[1] - 0.5), `${k}: the end`).toBeLessThan(1.4);
      }
  });
  it("has a place for each, by the name of the game", () => {
    expect(placesOf("swing")).toEqual(["swing0", "swing1", "swing2"]);
    expect(placesOf("wire")).toEqual(["wire"]);
    expect(placesOf("tree")).toHaveLength(4);
  });
});

describe("its fence", () => {
  it("stops nobody: one steps over it, and walks flat through its gates and everywhere else", () => {
    const cells = playCells().map(String);
    for (let i = 0; i < PLOT; i++) for (const [side, x, y] of [["n", i, 0], ["s", i, PLOT], ["w", 0, i], ["e", PLOT, i]] as const) {
      const high = overFence(x + (x === i ? 0.5 : 0), y + (y === i ? 0.5 : 0));
      if (isGate(side, i)) expect(high, side + i).toBe(0);
      else expect(high, side + i).toBeGreaterThan(0.2);
    }
    expect(overFence(PLOT / 2, PLOT / 2)).toBe(0);
    expect(overFence(-3, 5)).toBe(0);
    // Off the hut and the games, the edge is free.
    expect(cells.length).toBeGreaterThan(0);
  });
});
