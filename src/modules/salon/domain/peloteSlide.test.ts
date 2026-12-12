import { describe, expect, it } from "vitest";
import type { Level } from "./pelote";
import { canFinish, leaving, probe, pull, remaining, replay, start } from "./peloteSlide";

// A 9 × 3 board. Thread 0 lies at the left of the middle row, head to the right; thread 1 stands upright at x = 6.
const level: Level = {
  n: 0,
  cols: 9,
  rows: 3,
  threads: [
    { id: 0, cells: [[0, 1], [1, 1], [2, 1]], tint: 0 },
    { id: 1, cells: [[6, 0], [6, 1], [6, 2]], tint: 0 }, // head down: leaves by the bottom
  ],
};

describe("la pelote qui avance jusqu'à sa butée", () => {
  it("a thread with a clear road leaves; one with something ahead goes up to it", () => {
    const play = start(level);
    expect(probe(level, play, 1)).toEqual({ kind: "exit" });
    expect(probe(level, play, 0)).toEqual({ kind: "slide", steps: 3 }); // x = 3, 4, 5, then the thread at 6
    expect([...leaving(level, play)]).toEqual([1]);
  });

  it("moves the body along: the head stops against the other thread and the tail follows", () => {
    const moved = pull(level, start(level), 0)!;
    expect(moved.cells[0]).toEqual([[3, 1], [4, 1], [5, 1]]);
    // now it touches the other thread: it cannot move any more
    expect(probe(level, moved, 0)).toEqual({ kind: "stuck" });
    expect(pull(level, moved, 0)).toBeNull();
  });

  it("frees the cells behind it, and takes them again when it leaves", () => {
    const out = pull(level, replay(level, [0]), 1)!;
    expect(remaining(out)).toBe(1);
    expect(probe(level, out, 0)).toEqual({ kind: "exit" });
    const done = pull(level, out, 0)!;
    expect(remaining(done)).toBe(0);
  });

  it("a thread that is gone no longer stops anyone, and cannot be pulled", () => {
    const play = pull(level, start(level), 1)!;
    expect(probe(level, play, 1)).toEqual({ kind: "stuck" });
    expect(probe(level, play, 0)).toEqual({ kind: "exit" });
  });

  it("replays a list of pulls, skipping the ones that cannot move", () => {
    const a = replay(level, [0, 0, 0, 1, 0]);
    expect(remaining(a)).toBe(0);
  });

  it("can tell a position that is lost from one that is not", () => {
    expect(canFinish(level, start(level))).toBe(true);
    // two threads facing each other with no room to leave: neither can ever go
    const lost: Level = {
      n: 0,
      cols: 4,
      rows: 1,
      threads: [
        { id: 0, cells: [[0, 0], [1, 0]], tint: 0 },
        { id: 1, cells: [[3, 0], [2, 0]], tint: 0 },
      ],
    };
    expect(canFinish(lost, start(lost))).toBe(false);
  });
});
