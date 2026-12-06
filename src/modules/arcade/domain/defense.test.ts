import { describe, expect, it } from "vitest";
import { CELL, PATH_CELLS, PATH_LENGTH, START_MONEY, TOWERS, WAVES, advance, build, callWave, canBuild, newDefense, pointAt, scoreOf, sell, upgrade, waveList } from "./defense";

describe("La Défense du Buffet", () => {
  it("has a path no tower can be built on", () => {
    const s = newDefense();
    expect(PATH_CELLS.has("3,1")).toBe(true);
    expect(canBuild(s, 3, 1)).toBe(false);
    expect(canBuild(s, 3, 2)).toBe(true);
    expect(canBuild(s, 99, 2)).toBe(false);
  });
  it("walks the guests along the path to its end", () => {
    expect(pointAt(0).x).toBeLessThan(0 + CELL);
    const end = pointAt(PATH_LENGTH + 10);
    expect(end.x).toBeGreaterThan(300);
  });
  it("builds for money, not twice on a square, and sells back part of it", () => {
    const s = newDefense();
    expect(build(s, "squirt", 3, 2)).toBe(true);
    expect(s.money).toBe(START_MONEY - TOWERS.squirt.cost);
    expect(build(s, "squirt", 3, 2)).toBe(false);
    s.money = 0;
    expect(build(s, "pie", 4, 2)).toBe(false);
    const t = s.towers[0]!;
    sell(s, t);
    expect(s.towers).toHaveLength(0);
    expect(s.money).toBe(Math.round(TOWERS.squirt.cost * 0.6));
  });
  it("upgrades up to level 3", () => {
    const s = newDefense();
    s.money = 1000;
    build(s, "pie", 3, 2);
    const t = s.towers[0]!;
    expect(upgrade(s, t)).toBe(true);
    expect(upgrade(s, t)).toBe(true);
    expect(upgrade(s, t)).toBe(false);
    expect(t.level).toBe(3);
  });
  it("grows the waves", () => {
    expect(waveList(1).length).toBeLessThan(waveList(8).length);
    expect(waveList(5)).toContain("tank");
    expect(waveList(1)).not.toContain("runner");
  });
  it("loses lives when guests get through, and the game with them", () => {
    const s = newDefense();
    s.nextIn = 0;
    for (let i = 0; i < 60 * 600 && s.status === "playing"; i++) advance(s, 1 / 30);
    expect(s.status).toBe("lost");
    expect(s.lives).toBe(0);
  });
  it("can be won by a sensible defence, and the score reflects it", () => {
    const s = newDefense();
    // squirt guns along the path's first straights, pies in the bends, then keep upgrading
    const spots: [string, number, number][] = [["squirt", 3, 2], ["squirt", 5, 2], ["pie", 6, 4], ["ice", 2, 4], ["squirt", 4, 4], ["pie", 3, 6], ["squirt", 5, 6], ["ice", 2, 6], ["pie", 6, 8], ["squirt", 4, 8], ["squirt", 2, 8], ["pie", 7, 10], ["squirt", 5, 10]];
    let i = 0;
    for (let tick = 0; tick < 30 * 900 && s.status === "playing"; tick++) {
      while (i < spots.length && s.money >= TOWERS[spots[i]![0] as "squirt"].cost) {
        const [k, c, r] = spots[i]!;
        build(s, k as "squirt", c, r);
        i++;
      }
      if (i >= spots.length) for (const t of s.towers) upgrade(s, t);
      if (s.guests.length === 0 && s.queue.length === 0) callWave(s);
      advance(s, 1 / 30);
    }
    expect(s.wave).toBe(WAVES);
    expect(scoreOf(s)).toBeGreaterThan(1000);
  });
});
