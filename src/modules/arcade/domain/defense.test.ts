import { describe, expect, it } from "vitest";
import { CELL, PATH_CELLS, PATH_LENGTH, POWERS, START_MONEY, TOWERS, WAVES, advance, build, callWave, canBuild, costOf, newDefense, pointAt, pourPunch, ringBell, scoreOf, sell, upgrade, waveList, waveNews, waveSummary, type Coat, type Defense, type GuestKind, type TowerKind } from "./defense";

const guest = (s: Defense, dist: number, coat: Coat | null = null, kind: GuestKind = "walker", hp = 1000) => {
  const g = { id: s.nextId++, kind, coat, healIn: 0.01, hp, maxHp: 1000, dist, slow: 0, slowBy: 0 };
  s.guests.push(g);
  return g;
};
/** One tower at (3, 2), one guest in front of it, one shot. */
const shootAt = (kind: TowerKind, coat: Coat | null) => {
  const s = newDefense();
  build(s, kind, 3, 2);
  const g = guest(s, 4 * CELL, coat);
  advance(s, 1 / 30);
  return { lost: 1000 - g.hp, slow: g.slow };
};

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
    expect(waveList(5).some((g) => g.kind === "tank")).toBe(true);
    expect(waveList(1).every((g) => g.kind === "walker" && !g.coat)).toBe(true);
  });
  it("announces each wave, everyone counted", () => {
    for (let n = 1; n <= WAVES; n++) {
      expect(waveNews(n)).not.toBe("");
      expect(waveSummary(n).reduce((a, g) => a + g.count, 0)).toBe(waveList(n).length);
    }
    expect(waveSummary(4).some((g) => g.coat === "umbrella")).toBe(true);
  });
  it("each coat stops one tower and only that one", () => {
    expect(shootAt("squirt", "umbrella").lost).toBeLessThan(shootAt("squirt", null).lost / 4);
    expect(shootAt("pie", "raincoat").lost).toBeLessThan(shootAt("pie", null).lost / 4);
    expect(shootAt("pie", "umbrella").lost).toBe(shootAt("pie", null).lost);
    expect(shootAt("squirt", "raincoat").lost).toBe(shootAt("squirt", null).lost);
    expect(shootAt("ice", null).slow).toBeGreaterThan(0);
    expect(shootAt("ice", "puffer").slow).toBe(0);
  });
  it("makes the same tower dearer each time, and only that kind", () => {
    const s = newDefense();
    s.money = 1000;
    build(s, "pie", 3, 2);
    expect(costOf(s, "pie")).toBeGreaterThan(TOWERS.pie.cost);
    expect(costOf(s, "squirt")).toBe(TOWERS.squirt.cost);
    sell(s, s.towers[0]!);
    expect(costOf(s, "pie")).toBe(TOWERS.pie.cost);
  });
  it("a waiter feeds the guests around him, not those far away, never past full health", () => {
    const s = newDefense();
    guest(s, 100, null, "waiter");
    const near = guest(s, 120, null, "walker", 500);
    const far = guest(s, 900, null, "walker", 500);
    const full = guest(s, 110);
    advance(s, 1 / 30);
    expect(near.hp).toBeGreaterThan(500);
    expect(far.hp).toBe(500);
    expect(full.hp).toBe(1000);
  });
  it("the punch hurts and slows where it is poured, then must be refilled", () => {
    const s = newDefense();
    const wet = guest(s, 100);
    const dry = guest(s, 600);
    const p = pointAt(100);
    expect(pourPunch(s, p.x, p.y)).toBe(true);
    expect(pourPunch(s, p.x, p.y)).toBe(false);
    expect(wet.hp).toBeLessThan(1000);
    expect(dry.hp).toBe(1000);
    advance(s, 0.1);
    expect(wet.dist - 100).toBeLessThan(dry.dist - 600);
    s.nextIn = 1e6;
    for (let i = 0; i < POWERS.punch.every * 30 + 5; i++) advance(s, 1 / 30);
    expect(s.wait.punch).toBe(0);
    expect(s.puddles).toHaveLength(0);
  });
  it("the bell stops everyone for a moment, puffer jackets too", () => {
    const s = newDefense();
    const g = guest(s, 100, "puffer");
    expect(ringBell(s)).toBe(true);
    expect(ringBell(s)).toBe(false);
    advance(s, 0.5);
    expect(g.dist).toBe(100);
    for (let i = 0; i < 90; i++) advance(s, 1 / 30);
    expect(g.dist).toBeGreaterThan(100);
  });
  it("calling a wave early gives points, except the first", () => {
    const s = newDefense();
    callWave(s);
    expect(scoreOf(s)).toBe(0);
    callWave(s);
    expect(s.daring).toBeGreaterThan(0);
  });
  it("loses lives when guests get through, and the game with them", () => {
    const s = newDefense();
    s.nextIn = 0;
    for (let i = 0; i < 60 * 600 && s.status === "playing"; i++) advance(s, 1 / 30);
    expect(s.status).toBe("lost");
    expect(s.lives).toBe(0);
  });
  // The whole point of the rules above: see scripts/buffet-curve.ts for the full table.
  const alone = (mix: TowerKind[], careful: boolean) => {
    const s = newDefense();
    const spots: [number, number][] = [4, 6, 2, 8, 10].flatMap((r) => [4, 3, 5, 2, 6].map((c): [number, number] => [c, r]));
    let i = 0;
    for (let tick = 0; tick < 30 * 900 && s.status === "playing"; tick++) {
      const low = careful && i >= 6 ? s.towers.filter((t) => t.level < 3).sort((a, b) => TOWERS[a.kind].cost * a.level - TOWERS[b.kind].cost * b.level)[0] : undefined;
      if (low) upgrade(s, low);
      else if (i < spots.length && build(s, mix[i % mix.length]!, ...spots[i]!)) i++;
      const front = s.guests.reduce((m, g) => Math.max(m, g.dist), 0);
      if (careful && front > PATH_LENGTH * 0.6) {
        const p = pointAt(front - 25);
        pourPunch(s, p.x, p.y);
        if (front > PATH_LENGTH * 0.75) ringBell(s);
      }
      advance(s, 1 / 30);
    }
    return s;
  };
  it("is lost with one kind of tower, or with towers and nothing else", () => {
    for (const mix of [["squirt"], ["pie"], ["squirt", "pie", "squirt", "ice", "pie"]] as TowerKind[][]) expect(alone(mix, false).status).toBe("lost");
  });
  it("is saved by varied, upgraded towers and the two powers", () => {
    const s = alone(["squirt", "pie", "squirt", "ice", "pie"], true);
    expect(s.status).toBe("won");
    expect(s.wave).toBe(WAVES);
    expect(scoreOf(s)).toBeGreaterThan(4000);
  });
});
