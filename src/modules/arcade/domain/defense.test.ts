import { describe, expect, it } from "vitest";
import { CELL, PATH_CELLS, PATH_LENGTH, POWERS, START_MONEY, TOWERS, WRITTEN, advance, build, callWave, canBuild, canCall, isRush, costOf, newDefense, pointAt, offerTreat, shoutHot, scoreOf, sell, upgrade, waveList, waveNews, waveSummary, type Mood, type Defense, type GuestKind, type TowerKind } from "./defense";

const guest = (s: Defense, dist: number, mood: Mood | null = null, kind: GuestKind = "walker", hp = 1000) => {
  const g = { id: s.nextId++, kind, mood, healIn: 0.01, hp, maxHp: 1000, dist, slow: 0, slowBy: 0, wave: 1 };
  s.guests.push(g);
  return g;
};
/** One tower at (3, 2), one guest in front of it, one shot. */
const shootAt = (kind: TowerKind, mood: Mood | null) => {
  const s = newDefense();
  build(s, kind, 3, 2);
  const g = guest(s, 4 * CELL, mood);
  advance(s, 1 / 30);
  return { lost: 1000 - g.hp, slow: g.slow };
};

describe("Un service à l'Espiègle", () => {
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
    expect(build(s, "joke", 3, 2)).toBe(true);
    expect(s.money).toBe(START_MONEY - TOWERS.joke.cost);
    expect(build(s, "joke", 3, 2)).toBe(false);
    s.money = 0;
    expect(build(s, "dish", 4, 2)).toBe(false);
    const t = s.towers[0]!;
    sell(s, t);
    expect(s.towers).toHaveLength(0);
    expect(s.money).toBe(Math.round(TOWERS.joke.cost * 0.6));
  });
  it("upgrades up to level 3", () => {
    const s = newDefense();
    s.money = 1000;
    build(s, "dish", 3, 2);
    const t = s.towers[0]!;
    expect(upgrade(s, t)).toBe(true);
    expect(upgrade(s, t)).toBe(true);
    expect(upgrade(s, t)).toBe(false);
    expect(t.level).toBe(3);
  });
  it("grows the waves", () => {
    expect(waveList(1).length).toBeLessThan(waveList(8).length);
    expect(waveList(5).some((g) => g.kind === "tank")).toBe(true);
    expect(waveList(1).every((g) => g.kind === "walker" && !g.mood)).toBe(true);
  });
  it("announces each wave, everyone counted", () => {
    for (let n = 1; n <= WRITTEN * 4; n++) {
      expect(waveNews(n)).not.toBe("");
      expect(waveSummary(n).reduce((a, g) => a + g.count, 0)).toBe(waveList(n).length);
    }
    expect(waveSummary(4).some((g) => g.mood === "blase")).toBe(true);
  });
  it("each mood stops one tower and only that one", () => {
    expect(shootAt("joke", "blase").lost).toBeLessThan(shootAt("joke", null).lost / 4);
    expect(shootAt("dish", "picky").lost).toBeLessThan(shootAt("dish", null).lost / 4);
    expect(shootAt("dish", "blase").lost).toBe(shootAt("dish", null).lost);
    expect(shootAt("joke", "picky").lost).toBe(shootAt("joke", null).lost);
    expect(shootAt("drink", null).slow).toBeGreaterThan(0);
    expect(shootAt("drink", "hurried").slow).toBe(0);
  });
  it("makes the same tower dearer each time, and only that kind", () => {
    const s = newDefense();
    s.money = 1000;
    build(s, "dish", 3, 2);
    expect(costOf(s, "dish")).toBeGreaterThan(TOWERS.dish.cost);
    expect(costOf(s, "joke")).toBe(TOWERS.joke.cost);
    sell(s, s.towers[0]!);
    expect(costOf(s, "dish")).toBe(TOWERS.dish.cost);
  });
  it("a grump spoils the mood around, not far away, never past where it started", () => {
    const s = newDefense();
    guest(s, 100, null, "grump");
    const near = guest(s, 120, null, "walker", 500);
    const far = guest(s, 900, null, "walker", 500);
    const full = guest(s, 110);
    advance(s, 1 / 30);
    expect(near.hp).toBeGreaterThan(500);
    expect(far.hp).toBe(500);
    expect(full.hp).toBe(1000);
  });
  it("the treat cheers up and slows where it is set down, then must be got ready again", () => {
    const s = newDefense();
    const wet = guest(s, 100);
    const dry = guest(s, 600);
    const p = pointAt(100);
    expect(offerTreat(s, p.x, p.y)).toBe(true);
    expect(offerTreat(s, p.x, p.y)).toBe(false);
    expect(wet.hp).toBeLessThan(1000);
    expect(dry.hp).toBe(1000);
    advance(s, 0.1);
    expect(wet.dist - 100).toBeLessThan(dry.dist - 600);
    s.nextIn = 1e6;
    for (let i = 0; i < POWERS.treat.every * 30 + 5; i++) advance(s, 1 / 30);
    expect(s.wait.treat).toBe(0);
    expect(s.trays).toHaveLength(0);
  });
  it("« Chaud devant ! » stops everyone for a moment, the hurried too", () => {
    const s = newDefense();
    const g = guest(s, 100, "hurried");
    expect(shoutHot(s)).toBe(true);
    expect(shoutHot(s)).toBe(false);
    advance(s, 0.5);
    expect(g.dist).toBe(100);
    for (let i = 0; i < 90; i++) advance(s, 1 / 30);
    expect(g.dist).toBeGreaterThan(100);
  });
  it("calling a wave early gives points, except the first", () => {
    const s = newDefense();
    callWave(s);
    expect(s.promised).toHaveLength(0);
    callWave(s);
    expect(s.promised).toHaveLength(1);
    // Earned once that wave is served, not by pressing the button.
    expect(scoreOf(s)).toBe(0);
    s.queue = [];
    advance(s, 1 / 30);
    expect(s.served).toBe(2);
    expect(s.daring).toBeGreaterThan(0);
  });
  it("only one wave can be called ahead: the button alone earns nothing", () => {
    const s = newDefense();
    for (let i = 0; i < 100; i++) callWave(s);
    expect(s.wave).toBe(2);
    expect(canCall(s)).toBe(false);
    expect(scoreOf(s)).toBe(0);
  });
  it("goes on past the written waves: same length, harder crowd, a rush every sixth", () => {
    expect(waveList(40).length).toBe(waveList(WRITTEN).length);
    expect(waveList(40).filter((g) => g.kind === "tank").length).toBeGreaterThan(waveList(WRITTEN).filter((g) => g.kind === "tank").length);
    expect([11, 12, 13, 18, 24].map(isRush)).toEqual([false, true, false, true, true]);
    for (let n = WRITTEN; n <= 60; n++) expect(waveSummary(n).length).toBeLessThanOrEqual(5);
    const s = newDefense();
    s.wave = s.served = 30;
    s.nextIn = 0;
    advance(s, 1 / 30);
    expect(s.wave).toBe(31);
    expect(s.status).toBe("playing");
  });
  it("loses lives when guests get through, and the game with them", () => {
    const s = newDefense();
    s.nextIn = 0;
    for (let i = 0; i < 60 * 600 && s.status === "playing"; i++) advance(s, 1 / 30);
    expect(s.status).toBe("lost");
    expect(s.lives).toBe(0);
  });
  // The whole point of the rules above: see scripts/espiegle-curve.ts for the full table.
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
        offerTreat(s, p.x, p.y);
        if (front > PATH_LENGTH * 0.75) shoutHot(s);
      }
      advance(s, 1 / 30);
    }
    return s;
  };
  it("varied, upgraded towers and the two powers go much further than towers alone, and nobody holds for ever", () => {
    const all: TowerKind[] = ["joke", "dish", "joke", "drink", "dish"];
    const careful = alone(all, true);
    for (const mix of [["joke"], ["dish"], all] as TowerKind[][]) {
      const s = alone(mix, false);
      expect(s.status).toBe("lost");
      expect(careful.served).toBeGreaterThanOrEqual(s.served + 3);
      expect(scoreOf(careful)).toBeGreaterThan(scoreOf(s));
    }
    expect(careful.status).toBe("lost");
    expect(careful.served).toBeGreaterThanOrEqual(WRITTEN);
  });
});
