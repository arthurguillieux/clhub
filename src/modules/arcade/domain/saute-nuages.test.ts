import { describe, expect, it } from "vitest";
import { H, JUMP, metres, newRun, step } from "./saute-nuages";

const rand = () => 0.5;
const none = { dir: 0, target: null };

describe("Saute-nuages", () => {
  it("bounces on the first cloud and climbs", () => {
    const r = newRun(rand);
    for (let i = 0; i < 120; i++) step(r, 1 / 60, none, rand);
    expect(r.alive).toBe(true);
    expect(r.peak).toBeGreaterThan(80);
  });
  it("dies when it falls below the screen", () => {
    const r = newRun(rand);
    r.clouds = [];
    r.top = 1e6;
    r.vy = -500;
    for (let i = 0; i < 300 && r.alive; i++) step(r, 1 / 60, none, rand);
    expect(r.alive).toBe(false);
  });
  it("never leaves a gap a bounce can't climb", () => {
    const r = newRun(Math.random);
    r.peak = 1e6;
    r.cam = 1e6;
    r.top = 1e6;
    r.clouds = [];
    step(r, 1 / 60, none, Math.random);
    const ys = r.clouds.map((c) => c.y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeLessThanOrEqual(150);
    expect(JUMP * JUMP / (2 * 1500)).toBeGreaterThan(160);
  });
  it("wraps around the screen sides", () => {
    const r = newRun(rand);
    r.x = 1;
    step(r, 0.05, { dir: -1, target: null }, rand);
    expect(r.x).toBeGreaterThan(300);
  });
  it("counts metres from the peak", () => {
    const r = newRun(rand);
    r.peak = 1234;
    expect(metres(r)).toBe(123);
    expect(H).toBe(480);
  });
});
