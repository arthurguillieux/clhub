import { describe, expect, it } from "vitest";
import { LASTS, between, eyeAt } from "./vertigo";

const HOME = { x: 0, y: 2.6, z: 9, a: 0.3, p: 0.18, w: 0 };
type Eye = typeof HOME;
const at = (t: number) => eyeAt(t, HOME) as Eye;

describe("the vertigo of the library", () => {
  it("leaves from my eyes and comes back to them, in a few seconds", () => {
    expect(LASTS).toBeLessThan(10);
    for (const t of [0, LASTS]) for (const k of Object.keys(HOME) as (keyof Eye)[]) expect(at(t)[k]).toBeCloseTo(HOME[k], 6);
    expect(between(HOME, at(3), 0)).toEqual(HOME);
  });
  it("goes very high, then under the floor through one of its wells, without a jerk nor a wall in the way", () => {
    let [top, low] = [0, 0];
    for (let t = 0; t < LASTS; t += 0.02) {
      const [e, n] = [at(t), at(t + 0.02)];
      top = Math.max(top, e.y);
      low = Math.min(low, e.y);
      expect(Math.abs(e.x)).toBeLessThan(9);
      expect(Math.abs(e.z)).toBeLessThan(14);
      // Never straight down nor up: the picture would spin.
      expect(Math.abs(e.p)).toBeLessThan(1.5);
      expect(Math.hypot(n.x - e.x, n.y - e.y, n.z - e.z)).toBeLessThan(0.9);
      if (e.y < 0.6 && e.y > -0.9) {
        expect(e.x).toBeGreaterThan(3.9);
        expect(e.x).toBeLessThan(7.35);
        expect(e.z).toBeGreaterThan(3.9);
        expect(e.z).toBeLessThan(12.35);
      }
      // The footbridges: their storey, their middle (bookhall.js).
      for (const [storey, z] of [[2, 8], [3, -1.6], [4, -2], [5, -11], [7, 3.5], [-1, -6], [-2, 3.5]] as const)
        if (Math.abs(e.y - storey * 5.2 - 0.2) < 1) expect(Math.abs(e.z - z), `storey ${storey} at ${t.toFixed(2)}`).toBeGreaterThan(1.05);
    }
    expect(top).toBeGreaterThan(30);
    expect(low).toBeLessThan(-5);
  });
});
