import { describe, expect, it } from "vitest";
import { BOOST_SPEED, H, JUMP, STAR_METRES, metres, newRun, step } from "./saute-nuages";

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
  it("never leaves a gap between the reliable clouds that a bounce can't climb, fragile ones aside", () => {
    const r = newRun(Math.random);
    r.peak = 30000;
    r.cam = 30000;
    r.top = 30000;
    r.clouds = [];
    for (let i = 0; i < 20; i++) {
      r.cam += 400;
      r.peak = r.cam;
      step(r, 1 / 60, none, Math.random);
      r.y = r.cam + 200;
    }
    const ys = r.clouds.filter((c) => c.kind !== "fragile").map((c) => c.y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeLessThanOrEqual(150);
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
  it("a star is worth metres", () => {
    const r = newRun(rand);
    r.items = [{ kind: "star", x: r.x, y: r.y + 14 }];
    step(r, 1 / 60, none, rand);
    expect(r.bonus).toBe(STAR_METRES);
    expect(r.items.filter((i) => i.kind === "star").some((i) => i.x === r.x)).toBe(false);
  });
  it("a propeller cap lifts the hopper by itself", () => {
    const r = newRun(rand);
    r.items = [{ kind: "prop", x: r.x, y: r.y + 14 }];
    step(r, 1 / 60, none, rand);
    expect(r.boost).toBeGreaterThan(1);
    expect(r.vy).toBe(BOOST_SPEED);
    const y0 = r.y;
    for (let i = 0; i < 60; i++) step(r, 1 / 60, none, rand);
    expect(r.y - y0).toBeGreaterThan(500);
  });
  it("goes up and comes back down in a straight line when nobody steers", () => {
    const r = newRun(rand);
    const x = r.x;
    for (let i = 0; i < 90; i++) {
      step(r, 1 / 60, none, rand);
      expect(r.x).toBe(x);
    }
  });
  it("only heads for a target while there is one", () => {
    const r = newRun(rand);
    const x = r.x;
    for (let i = 0; i < 30; i++) step(r, 1 / 60, { dir: 0, target: 50 }, rand);
    expect(r.x).toBeLessThan(x);
    const there = r.x;
    for (let i = 0; i < 30; i++) step(r, 1 / 60, none, rand);
    expect(r.x).toBe(there);
  });
  it("a storm cloud ends the climb, unless the propeller is on", () => {
    const r = newRun(rand);
    r.storms = [{ x: r.x, y: r.y + 14, vx: 0 }];
    step(r, 1 / 60, none, rand);
    expect(r.alive).toBe(false);
    const p = newRun(rand);
    p.boost = 1;
    p.storms = [{ x: p.x, y: p.y + 14, vx: 0 }];
    step(p, 1 / 60, none, rand);
    expect(p.alive).toBe(true);
  });
});
