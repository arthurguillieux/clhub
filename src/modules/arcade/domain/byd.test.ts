import { describe, expect, it } from "vitest";
import { BOLT_CHARGE, CAR, LANES, newDrive, steer, step, type Drive, type Kind } from "./byd";

const rand = () => 0.5;
const ahead = (kind: Kind, lane = 1) => ({ kind, x: LANES[lane]!, y: CAR.y + CAR.h / 2 - 2, vx: 0 });
const road = (over: Partial<Drive>): Drive => ({ ...newDrive(), until: 99999, ...over });
const run = (d: Drive) => step(d, 0.01, rand);

describe("Beat Your Dindon", () => {
  it("changes lane without leaving the road", () => {
    let d = steer(steer(steer(newDrive(), -1), -1), -1);
    expect(d.lane).toBe(0);
    for (let i = 0; i < 30; i++) d = run({ ...d, until: 99999 }).drive;
    expect(d.pos).toBe(0);
  });

  it("lets him off once, and the caterer catches him at the second bump", () => {
    const first = run(road({ things: [ahead("log")] }));
    expect(first.events).toEqual(["bump"]);
    expect(first.drive.end).toBeNull();
    expect(first.drive.chase).toBeGreaterThan(0);
    expect(run({ ...first.drive, things: [ahead("cone")] }).drive.end).toBe("caught");
  });

  it("recharges on a bolt and stops when the battery is empty", () => {
    expect(run(road({ battery: 30, things: [ahead("bolt")] })).drive.battery).toBeCloseTo(30 + BOLT_CHARGE, 0);
    expect(run(road({ battery: 0.01 })).drive.end).toBe("empty");
  });

  it("goes through everything in sport mode", () => {
    const r = run(road({ sport: 2, chase: 3, things: [ahead("tractor")] }));
    expect(r.events).toEqual(["smash"]);
    expect(r.drive.end).toBeNull();
  });

  it("slides on ice instead of crashing", () => {
    const r = run(road({ things: [ahead("ice")] }));
    expect(r.events).toEqual(["ice"]);
    expect(r.drive.lane).not.toBe(1);
    expect(run(r.drive).events).toEqual([]);
  });

  // Every way of driving at once, one decision every 0.18 s: if none is left, the road was shut.
  it("can always be driven without a bump", () => {
    for (let g = 0; g < 6; g++) {
      let states: Drive[] = [newDrive()];
      for (let tick = 0; tick < 3000; tick++) {
        const next = new Map<string, Drive>();
        for (const s of states) {
          for (const by of tick % 6 === 0 ? ([0, -1, 1] as const) : ([0] as const)) {
            let seed = ((g * 100003 + tick * 31 + 1) % 2147483646) + 1;
            const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
            for (let i = 0; i < 3; i++) r();
            const from = by ? steer(s, by) : s;
            const out = step({ ...from, battery: 100, chase: 0, sport: 0, slow: 0, things: from.things.filter((t) => t.kind !== "sport") }, 0.03, r);
            if (!out.events.includes("bump")) next.set(`${out.drive.lane}:${out.drive.pos.toFixed(2)}`, out.drive);
          }
        }
        expect(next.size, `road shut, drive ${g} after ${(tick * 0.03).toFixed(0)} s`).toBeGreaterThan(0);
        states = [...next.values()];
      }
    }
  }, 60_000);

  it("never closes the three lanes at once, and keeps bolts coming", () => {
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let d = newDrive();
    let sinceBolt = 0;
    let worst = 0;
    for (let i = 0; i < 6000; i++) {
      const before = new Set(d.things);
      d = { ...step(d, 0.03, r).drive, battery: 100, chase: 0, end: null };
      const fresh = d.things.filter((t) => t.y === -50 && !before.has(t));
      if (!fresh.length) continue;
      expect(new Set(fresh.filter((t) => !["bolt", "sport", "goose"].includes(t.kind)).map((t) => t.x)).size).toBeLessThan(3);
      sinceBolt = fresh.some((t) => t.kind === "bolt") ? 0 : sinceBolt + 1;
      worst = Math.max(worst, sinceBolt);
    }
    expect(worst).toBeLessThanOrEqual(3);
  });
});
