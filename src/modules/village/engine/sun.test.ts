import { describe, expect, it } from "vitest";
import { SEASONS } from "./seasons";
import { airOf, stepOf, sunHeight } from "./sun";

const at = (iso: string) => sunHeight(Date.parse(iso));
/** The minute the sun crosses the horizon between two hours (its disc and the air: -0.83°). */
function crossing(day: string, from: number, to: number): number {
  const start = Date.parse(`${day}T00:00:00Z`);
  for (let m = from * 60; m < to * 60; m++) if (sunHeight(start + m * 60_000) > -0.83 !== sunHeight(start + (m + 1) * 60_000) > -0.83) return m;
  return -1;
}

describe("the hour of the village", () => {
  it("follows the sun, winter and summer", () => {
    // At 48° N, 0° E, in UTC: 7:48 and 16:10 in late December; 3:54 and 20:10 at the end of June.
    expect(Math.abs(crossing("2026-12-26", 6, 10) - (7 * 60 + 48))).toBeLessThan(6);
    expect(Math.abs(crossing("2026-12-26", 14, 18) - (16 * 60 + 10))).toBeLessThan(6);
    expect(Math.abs(crossing("2026-06-21", 2, 6) - (3 * 60 + 54))).toBeLessThan(8);
    expect(Math.abs(crossing("2026-06-21", 18, 22) - (20 * 60 + 10))).toBeLessThan(8);
  });
  it("is day at noon, night at midnight, evening in between", () => {
    expect(stepOf(at("2026-12-26T12:00:00Z"))).toBe("day");
    expect(stepOf(at("2026-12-26T16:25:00Z"))).toBe("evening");
    expect(stepOf(at("2026-12-26T23:00:00Z"))).toBe("night");
  });
  it("gives every season a whole light at every hour, without a jump", () => {
    for (const s of Object.keys(SEASONS) as (keyof typeof SEASONS)[]) {
      let before = airOf(s, -40);
      for (let h = -40; h <= 60; h += 0.25) {
        const m = airOf(s, h);
        for (const c of [m.top, m.hor, m.hs, m.sc, m.hg]) expect(c).toMatch(/^#[0-9a-f]{6}$/);
        expect(Math.abs(m.si - before.si)).toBeLessThan(0.1);
        before = m;
      }
      expect(airOf(s, 20).lit).toBe(0);
      expect(airOf(s, -20)).toMatchObject({ lit: 1, night: 1 });
    }
  });
});
