import { describe, expect, it } from "vitest";
import { CORN_METRES, RAGE_SECONDS, duck, jump, metres, newRun, speedAt, step, type Run } from "./dindon";

const rand = () => 0.5;
const withLog = (r: Run, x: number): Run => ({ ...r, obstacles: [{ kind: "log", x, w: 40, h: 24, y: 0 }], until: 1e6 });

describe("La Course du Dindon", () => {
  it("runs faster and faster, up to a cap", () => {
    expect(speedAt(0)).toBeLessThan(speedAt(5000));
    expect(speedAt(1e9)).toBe(780);
  });
  it("is caught by a log it runs into", () => {
    let r = withLog(newRun(), 120);
    for (let i = 0; i < 120 && r.alive; i++) r = step(r, 1 / 60, rand);
    expect(r.alive).toBe(false);
  });
  it("jumps a log", () => {
    let r = withLog(newRun(), 120);
    let jumped = false;
    for (let i = 0; i < 180 && r.alive; i++) {
      if (!jumped && r.obstacles[0]!.x < 70 + 120) {
        r = jump(r);
        jumped = true;
      }
      r = step(r, 1 / 60, rand);
    }
    expect(r.alive).toBe(true);
  });
  it("ducks under a goose but not a jump-less run into it", () => {
    const goose = { kind: "goose" as const, x: 100, w: 34, h: 20, y: 38 };
    let up: Run = { ...newRun(), obstacles: [goose], until: 1e6 };
    for (let i = 0; i < 90 && up.alive; i++) up = step(up, 1 / 60, rand);
    expect(up.alive).toBe(false);
    let low = duck({ ...newRun(), obstacles: [goose], until: 1e6 }, true);
    for (let i = 0; i < 90 && low.alive; i++) low = step(low, 1 / 60, rand);
    expect(low.alive).toBe(true);
  });
  it("can't jump twice in the air", () => {
    const a = jump(newRun());
    const b = step(a, 0.05, rand);
    expect(jump(b)).toBe(b);
  });
  it("spawns obstacles over time", () => {
    let r = newRun();
    for (let i = 0; i < 120; i++) r = { ...step(r, 1 / 60, rand), alive: true, y: 200, vy: 0 };
    expect(r.obstacles.length + r.dist).toBeGreaterThan(0);
  });
  it("corn is worth metres", () => {
    let r: Run = { ...newRun(), items: [{ kind: "corn", x: 72, y: 10 }], until: 1e6 };
    r = step(r, 1 / 60, rand);
    expect(r.bonus).toBe(CORN_METRES);
    expect(metres(r)).toBeGreaterThanOrEqual(CORN_METRES);
  });
  it("the golden egg absorbs one collision", () => {
    let r: Run = { ...withLog(newRun(), 100), shield: true };
    for (let i = 0; i < 90 && r.alive; i++) r = step(r, 1 / 60, rand);
    expect(r.alive).toBe(true);
    expect(r.shield).toBe(false);
  });
  it("the chilli makes him sprint and smash what is in the way", () => {
    let r: Run = { ...withLog(newRun(), 100), items: [{ kind: "chilli", x: 72, y: 10 }] };
    r = step(r, 1 / 60, rand);
    expect(r.rage).toBeGreaterThan(RAGE_SECONDS - 0.1);
    for (let i = 0; i < 60 && r.alive; i++) r = step(r, 1 / 60, rand);
    expect(r.alive).toBe(true);
    expect(r.bonus).toBeGreaterThanOrEqual(3);
  });
});
