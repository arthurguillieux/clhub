import { describe, expect, it } from "vitest";
import { H, GROUND, flap, gapOf, newFlight, speedOf, step, type Flight } from "./pigeon";

const rand = () => 0.5;

describe("Le Pigeon", () => {
  it("hovers until the first flap", () => {
    let f = newFlight();
    for (let i = 0; i < 120; i++) f = step(f, 1 / 60, false, rand);
    expect(f.alive).toBe(true);
    expect(f.score).toBe(0);
  });
  it("falls to the ground without flapping", () => {
    let f = flap(newFlight());
    for (let i = 0; i < 240 && f.alive; i++) f = step(f, 1 / 60, true, rand);
    expect(f.alive).toBe(false);
    expect(f.y).toBeLessThanOrEqual(H - GROUND);
  });
  it("scores a gate it flies through", () => {
    let f: Flight = { ...newFlight(), y: 200, vy: 0, gates: [{ x: 60, gapY: 120, gap: 200, passed: false }], until: 1e6 };
    for (let i = 0; i < 90 && f.alive; i++) {
      if (f.y > 250) f = flap(f);
      f = step(f, 1 / 60, true, rand);
    }
    expect(f.score).toBe(1);
  });
  it("is stopped by a chimney", () => {
    let f: Flight = { ...newFlight(), y: 60, vy: 0, gates: [{ x: 70, gapY: 250, gap: 130, passed: false }], until: 1e6 };
    for (let i = 0; i < 40 && f.alive; i++) f = step(f, 1 / 60, true, rand);
    expect(f.alive).toBe(false);
  });
  it("tightens and speeds up, within limits", () => {
    expect(gapOf(50)).toBeGreaterThanOrEqual(104);
    expect(gapOf(0)).toBeGreaterThan(gapOf(30));
    expect(speedOf(0)).toBeLessThan(speedOf(20));
    expect(speedOf(1000)).toBe(230);
  });
});
