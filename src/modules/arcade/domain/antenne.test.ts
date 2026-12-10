import { describe, expect, it } from "vitest";
import { COLS, LANES, LIVES, ROWS, SLOTS, clockOf, hop, newShow, onLane, paceOf, step, type Show } from "./antenne";

/** One row from the top, facing a free slot. */
const ready = (over: Partial<Show> = {}): Show => ({ ...newShow(), row: 1, x: SLOTS[0], best: 1, ...over });

describe("À l'antenne !", () => {
  it("scores each new row, once", () => {
    let s = { ...newShow(), row: 7, x: 4, best: 7 };
    s = hop(s, "up").show;
    expect([s.row, s.score]).toEqual([6, 10]);
    s = hop(hop(s, "right").show, "left").show;
    expect(s.score).toBe(10);
  });

  it("pays a tape more the sooner it arrives", () => {
    const quick = hop(ready({ left: 25 }), "up").show;
    const slow = hop(ready({ left: 5 }), "up").show;
    expect(quick.score).toBeGreaterThan(slow.score);
    expect(quick.filled[0]).toBe(true);
    expect([quick.row, quick.tapes]).toEqual([ROWS - 1, 1]);
  });

  it("costs a life for a slot already filled or between two", () => {
    expect(hop(ready({ filled: [true, false, false, false, false] }), "up").show.lives).toBe(LIVES - 1);
    expect(hop(ready({ x: 1 }), "up").show.lives).toBe(LIVES - 1);
  });

  it("moves on to a faster, shorter evening once the grid is full", () => {
    const { show, events } = hop(ready({ filled: [false, true, true, true, true] }), "up");
    expect(show.evening).toBe(2);
    expect(show.filled.some(Boolean)).toBe(false);
    expect(events.some((e) => e.type === "evening")).toBe(true);
    for (let e = 1; e < 8; e++) {
      expect(paceOf(e + 1)).toBeGreaterThan(paceOf(e));
      expect(clockOf(e + 1)).toBeLessThanOrEqual(clockOf(e));
    }
  });

  it("is carried by a platform, falls off the set and is late", () => {
    const lane = LANES.find((l) => l.row === 3)!;
    const x = onLane(lane, 0).find((x) => x >= 0 && x + lane.len <= COLS)!;
    const on = { ...newShow(), row: 3, x: x + 1 };
    expect(step(on, 0.1).show.x).toBeCloseTo(x + 1 + lane.speed * 0.1);
    const gap = [...Array(80).keys()].map((i) => i / 10).find((g) => !onLane(lane, 0).some((p) => g + 0.5 >= p - 0.4 && g + 0.5 <= p + lane.len + 0.4))!;
    expect(step({ ...newShow(), row: 3, x: gap }, 0.01).events[0]!.type).toBe("fell");
    expect(step({ ...newShow(), left: 0.05 }, 0.1).events[0]!.type).toBe("late");
  });

  it("forgives a graze", () => {
    const lane = LANES.find((l) => l.row === 8)!;
    const x = onLane(lane, 0).find((x) => x >= 1 && x <= 7)!;
    const beside = (gap: number) => step({ ...newShow(), row: 8, x: x + gap }, 0.001).events.length;
    expect(beside(0.6)).toBe(0);
    expect(beside(0.3)).toBe(1);
  });

  it("always leaves room to pass", () => {
    for (const l of LANES) {
      expect(l.period).toBeGreaterThanOrEqual(COLS + l.len);
      const gap = l.period / l.count - l.len;
      expect(gap).toBeGreaterThanOrEqual(1.5);
      if (l.kind === "set") expect(gap).toBeLessThanOrEqual(5);
    }
  });
});
