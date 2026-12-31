import { describe, expect, it } from "vitest";
import { CRATE, FREE, FUSE, HIGH, SHRUB, WIDE } from "./ground";
import { Round } from "./round";
import { View } from "./view";
import { stateOf, type Hand, type State } from "./wire";

/** The club and a page, `late` seconds apart each way. */
function apart(tall: boolean, late: number) {
  const R = new Round(WIDE, HIGH, 1, [0, 0]);
  R.g.forEach((v, i) => (R.g[i] = v === SHRUB ? SHRUB : FREE));
  const V = new View(0, tall);
  V.take(stateOf(R, []));
  const up: { at: number; h: Hand }[] = [];
  const down: { at: number; s: State; n: number }[] = [];
  let [t, ack, heardAt, saidAt, toldAt] = [0, 0, 0, -1, -1];
  const run = (s: number) => {
    for (const end = t + s; t < end; t += 1 / 60) {
      V.step(1 / 60);
      if (V.pressing || t - saidAt > 0.1) {
        up.push({ at: t + late, h: V.hand()! });
        saidAt = t;
      }
      while (up[0] && up[0].at <= t) {
        const { h } = up.shift()!;
        if (h.wet) R.touched(R.ps[0]!);
        R.placed(R.ps[0]!, h.x, h.y, h.dx, h.dy, t - heardAt);
        for (const c of h.drop) R.act(R.ps[0]!, c);
        [ack, heardAt] = [h.n, t];
      }
      R.step();
      if (R.said.length || t - toldAt > 0.1) {
        down.push({ at: t + late, s: stateOf(R, R.said.splice(0)), n: ack });
        toldAt = t;
      }
      while (down[0] && down[0].at <= t) {
        const d = down.shift()!;
        V.take(d.s, d.n);
      }
    }
  };
  return { R, V, run };
}

describe("a page and the club, over a slow line", () => {
  for (const tall of [false, true])
    it(`${tall ? "upright" : "lying"}: walks at once, puts three balloons and keeps dry`, () => {
      const { R, V, run } = apart(tall, 0.15);
      const me = V.mySelf!;
      expect([V.w, V.h]).toEqual(tall ? [HIGH, WIDE] : [WIDE, HIGH]);
      const right = () => (tall ? V.steer(0, 1) : V.steer(1, 0));
      expect(V.drop()).toBe(true);
      expect(V.drop()).toBe(false);
      right();
      run(0.1);
      expect(tall ? me.y : me.x).toBeGreaterThan(0.3);
      run(0.2);
      expect(V.drop()).toBe(true);
      run(0.3);
      expect(V.drop()).toBe(true);
      run(0.25);
      // Never seen twice, nor gone meanwhile.
      expect(V.bombs).toHaveLength(3);
      expect(R.bombs).toHaveLength(3);
      expect(V.drop()).toBe(false);
      V.steer(0, 0);
      run(0.6);
      expect(Math.hypot((tall ? me.y : me.x) - R.ps[0]!.x, (tall ? me.x : me.y) - R.ps[0]!.y)).toBeLessThan(0.05);
      // On to the far side of the shrubs, in time.
      right();
      run(FUSE + 1);
      expect(V.bombs).toHaveLength(0);
      expect([me.out, R.ps[0]!.out]).toEqual([false, false]);
    });
  it("whoever stays in the water is soaked on both sides", () => {
    const { R, V, run } = apart(false, 0.12);
    V.drop();
    run(FUSE + 0.8);
    expect([V.mySelf!.out, R.ps[0]!.out]).toEqual([true, true]);
    expect(V.said.some((e) => e.k === "soaked")).toBe(true);
    expect([V.over, V.winner]).toEqual([true, 1]);
  });
  it("the club has the last word on where I am", () => {
    const { R, V, run } = apart(false, 0.05);
    R.g[2] = CRATE;
    V.g[2] = FREE;
    V.mySelf!.x = 8;
    run(1.2);
    expect(V.mySelf!.x).toBeLessThan(1.5);
  });
});
