import { describe, expect, it } from "vitest";
import { byTheIce, glide, iceAt, ontoIce, towards, type Skater } from "./ice";
import { PLACES } from "./wild";

const from = (x: number, y: number): Skater => ({ x, y, vx: 0, vy: 0 });

describe("skating on the pond", () => {
  it("never leaves the ice, whichever way one pushes, however slow the device", () => {
    for (const dt of [16, 60, 160])
      for (let a = 0; a < 24; a++) {
        const s = from(...ontoIce(12, -27));
        for (let i = 0; i < 6000 / dt; i++) {
          glide(s, [Math.cos(a * 0.2618 + i * 0.001), Math.sin(a * 0.2618)], dt);
          expect(iceAt(s.x, s.y), `${dt} ms, ${a}, ${s.x},${s.y}`).toBe(true);
        }
      }
  });
  it("keeps gliding when one lets go, then stops", () => {
    const s = from(10, -27);
    for (let i = 0; i < 50; i++) glide(s, [1, 0], 16);
    const x = s.x;
    for (let i = 0; i < 40; i++) glide(s, null, 16);
    expect(s.x - x).toBeGreaterThan(1);
    for (let i = 0; i < 900; i++) glide(s, null, 16);
    expect(Math.hypot(s.vx, s.vy)).toBeLessThan(0.0001);
  });
  it("goes where one touched, without turning around it for ever", () => {
    const s = from(11, -30);
    let i = 0;
    for (; i < 900; i++) {
      const push = towards(s, 23, -29);
      if (!push) break;
      glide(s, push, 16);
    }
    expect(i).toBeLessThan(400);
    expect(Math.hypot(s.x - 23, s.y + 29)).toBeLessThan(0.7);
  });
  it("offers skates by the ice, and one always finds where to step on", () => {
    const pond = PLACES.find((p) => p.n === "La mare")!;
    expect(byTheIce(pond.at[0], pond.at[1])).toBe(true);
    expect(byTheIce(17, -12)).toBe(false);
    for (const [x, y] of [pond.at, [17, -24], [7, -27], [26, -31]] as const) expect(iceAt(...ontoIce(x, y))).toBe(true);
  });
});
