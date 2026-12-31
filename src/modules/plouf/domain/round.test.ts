import { describe, expect, it } from "vitest";
import { CRATE, FREE, FUSE, HIGH, Ground, SHRUB, WET, WIDE, type Walker } from "./ground";
import { FLOOD, HOMES, Round, type Bot, type Said } from "./round";
import { handFrom, stateOf, turned } from "./wire";

const run = (R: Round, s: number) => {
  for (let t = 0; t < s; t += 1 / 60) R.step();
};
/** Two members and nothing but shrubs. */
const bare = () => {
  const R = new Round(WIDE, HIGH, 1, [0, 0]);
  R.g.forEach((v, i) => (R.g[i] = v === SHRUB ? SHRUB : FREE));
  R.items.clear();
  return R;
};
const has = (R: Round, k: Said["k"]) => R.said.filter((s) => s.k === k);

describe("a round of Plouf", () => {
  it("gives everyone, up to six, room to begin", () => {
    for (let seed = 1; seed < 40; seed++) {
      const R = new Round(WIDE, HIGH, seed, [0, 0, 0, 0, 0, 0]);
      for (const [x, y] of HOMES(WIDE, HIGH)) {
        expect(R.at(x, y)).toBe(FREE);
        const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([u, v]) => R.free(x + u!, y + v!));
        expect(out.length).toBeGreaterThanOrEqual(2);
      }
      expect(R.g.filter((v) => v === CRATE).length).toBeGreaterThan(25);
    }
  });
  it("three balloons at a time from the start, and no fourth", () => {
    const R = bare();
    const p = R.ps[0]!;
    for (const x of [0, 1, 2]) {
      p.x = x;
      expect(R.act(p)).toBe(true);
    }
    expect(R.act(p)).toBe(false); // one is there already
    p.x = 3;
    expect(R.act(p)).toBe(false);
    expect(R.bombs).toHaveLength(3);
  });
  it("they set each other off, open crates and wet whoever is there", () => {
    const R = bare();
    const [p, q] = [R.ps[0]!, R.ps[1]!];
    R.g[4] = CRATE;
    R.act(p);
    p.x = 2;
    run(R, 0.8);
    R.act(p);
    [p.x, p.y] = [0, 6];
    [q.x, q.y] = [2, 2];
    run(R, FUSE - 0.8 + 0.05);
    expect(R.bombs).toHaveLength(0);
    expect(R.at(4, 0)).toBe(FREE);
    expect(has(R, "burst")).toHaveLength(2);
    // Their page has a moment to say it; then the club does.
    expect(q.out).toBe(false);
    run(R, WET);
    expect(q.out).toBe(true);
    expect([R.over > 0, R.winner]).toEqual([true, 0]);
  });
  it("believes a page about the water, but only when there was some", () => {
    const R = bare();
    const [p, q] = [R.ps[0]!, R.ps[1]!];
    R.touched(q);
    expect(q.out).toBe(false);
    R.act(p);
    [p.x, p.y] = [0, 6];
    run(R, FUSE + 0.03);
    [q.x, q.y] = [1, 0];
    q.buoy = true;
    R.touched(q);
    expect([q.out, q.buoy]).toEqual([false, false]);
    q.safe = 0;
    R.touched(q);
    expect(q.out).toBe(true);
  });
  it("believes a page about where one is, not a leap nor a crate", () => {
    const R = bare();
    const p = R.ps[0]!;
    R.placed(p, 0.4, 0, 1, 0, 0.1);
    expect([p.x, p.dx]).toEqual([0.4, 1]);
    R.placed(p, 9, 0, 1, 0, 0.1);
    expect(p.x).toBe(0.4);
    R.g[1] = CRATE;
    R.placed(p, 0.6, 0, 1, 0, 0.1);
    expect(p.x).toBe(0.4);
  });
  it("whoever is out throws from the side, now and then", () => {
    const R = new Round(WIDE, HIGH, 3, [0, 0, 0]);
    const p = R.ps[0]!;
    R.soak(p);
    expect(R.act(p)).toBe(false);
    run(R, 2.1);
    p.x = 6;
    p.y = -1.3;
    expect(R.act(p)).toBe(true);
    expect(R.bombs[0]!.from).toEqual([6, -1.3]);
    expect(R.act(p)).toBe(false);
  });
  it("always ends, with the water that rises", () => {
    const R = bare();
    run(R, FLOOD + 50);
    expect(R.over).toBeGreaterThan(FLOOD);
  });
  it("those the club plays play for real: rounds end by themselves, and it isn't always the same who wins", () => {
    const wins = [0, 0, 0, 0, 0];
    let soon = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const R = new Round(WIDE, HIGH, seed * 97, [2, 2, 1, 1] as Bot[]);
      while (!R.over && R.t < 140) R.step();
      expect(R.over).toBeGreaterThan(5);
      if (R.over < FLOOD) soon++;
      wins[R.winner ?? 4]!++;
    }
    expect(soon).toBeGreaterThan(1);
    expect(wins[0]! + wins[1]!).toBeGreaterThan(wins[2]! + wins[3]!);
  }, 30_000);
});

describe("what is told", () => {
  it("turns the whole ground for a phone held upright, and back", () => {
    const R = new Round(WIDE, HIGH, 5, [2, 2, 2, 2]);
    run(R, 9);
    const s = stateOf(R, R.said);
    const t = turned(s, WIDE);
    expect(turned(t, HIGH)).toEqual({ ...s, p: s.p.map((p) => ({ ...p, a: expect.closeTo(p.a, 6) as number })) });
    for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) expect(t.g[x * HIGH + y]).toBe(s.g[y * WIDE + x]);
    // Walking there is walking here.
    const [here, there] = [new Ground(WIDE, HIGH), new Ground(HIGH, WIDE)];
    here.g = Uint8Array.from(s.g, Number);
    there.g = Uint8Array.from(t.g, Number);
    const a: Walker = { x: 0, y: 0, dx: 1, dy: 0, a: 0, speed: 3.5, out: false, moves: false };
    const b: Walker = { ...a, dx: 0, dy: 1 };
    for (let i = 0; i < 200; i++) {
      here.walk(a, 1 / 60);
      there.walk(b, 1 / 60);
    }
    expect([b.y, b.x]).toEqual([a.x, a.y]);
  });
  it("reads what comes from outside with care", () => {
    const good = { n: 3, x: 1.5, y: 0, dx: 1, dy: 0, drop: [[1, 0]], wet: false };
    expect(handFrom(good)).toEqual(good);
    for (const bad of [null, 4, {}, { ...good, x: "1" }, { ...good, x: 99 }, { ...good, dx: 0.5 }, { ...good, drop: [[1.5, 0]] }, { ...good, drop: ["a"] }, { ...good, n: -1 }]) expect(handFrom(bad)).toBeNull();
  });
});
