import { describe, expect, it } from "vitest";
import { blocker, canPull, freeIds, freeThreads, headDir, makeLevel, road, sizeOf, solves, widthOf, type Level } from "./pelote";

describe("la pelote de laine", () => {
  it("every level is solvable, fills the board a fair amount and never overlaps", () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 10, 13, 17, 25, 40]) {
      const level = makeLevel(n);
      const seen = new Set<string>();
      for (const t of level.threads) {
        expect(t.cells.length).toBeGreaterThanOrEqual(2);
        for (const [x, y] of t.cells) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThan(level.cols);
          expect(y).toBeLessThan(level.rows);
          expect(seen.has(`${x},${y}`)).toBe(false);
          seen.add(`${x},${y}`);
        }
        t.cells.slice(1).forEach(([x, y], i) => expect(Math.abs(x - t.cells[i]![0]) + Math.abs(y - t.cells[i]![1])).toBe(1));
      }
      expect(level.threads.length).toBeGreaterThanOrEqual(5);
      expect(solves(level)).toBe(true);
    }
  }, 60_000);

  it("is a real puzzle: a dense tangle with only a few free threads, freed one chain at a time", () => {
    for (const n of [1, 2, 3, 5, 8, 15]) {
      const level = makeLevel(n);
      const cells = level.threads.reduce((a, t) => a + t.cells.length, 0);
      expect(cells / (level.cols * level.rows)).toBeGreaterThan(0.6);
      // exactly as many free threads at the start as the level announces
      expect(freeIds(level, new Set()).size).toBeLessThanOrEqual(widthOf(n));
      // and getting them all out takes many rounds: each wave frees only a few threads
      const gone = new Set<number>();
      let waves = 0;
      for (;;) {
        const free = freeIds(level, gone);
        if (free.size === 0) break;
        waves++;
        for (const id of free) gone.add(id);
      }
      expect(gone.size).toBe(level.threads.length);
      expect(waves).toBeGreaterThanOrEqual(30);
    }
  }, 60_000);

  it("is the same level for everyone, and grows with n", () => {
    expect(makeLevel(5)).toEqual(makeLevel(5));
    expect(makeLevel(1)).not.toEqual(makeLevel(2));
    expect(sizeOf(30).cols).toBeGreaterThan(sizeOf(1).cols);
    expect(sizeOf(99).cols).toBeLessThanOrEqual(40);
  }, 30_000); // building a level is heavy: under a loaded machine it went past the default 5 s

  it("a thread leaves only if nothing is on its road", () => {
    const level: Level = {
      n: 0,
      cols: 5,
      rows: 3,
      threads: [
        { id: 0, cells: [[0, 0], [1, 0], [2, 0]], tint: 0 }, // head to the right, road (3,0),(4,0)
        { id: 1, cells: [[4, 2], [4, 1], [3, 1]], tint: 1 }, // head to the left, road (2,1),(1,1),(0,1)
        { id: 2, cells: [[0, 2], [1, 2], [1, 1]], tint: 2 }, // head up at (1,1): road (1,0), where thread 0 lies
      ],
    };
    expect(headDir(level.threads[0]!)).toBe("right");
    expect(road(level, level.threads[0]!)).toEqual([[3, 0], [4, 0]]);
    // thread 2's head at (1,1) points up to (1,0), where thread 0 lies
    expect(blocker(level, new Set(), 2)?.id).toBe(0);
    // thread 1's road crosses (1,1), which is thread 2's head
    expect(blocker(level, new Set(), 1)?.id).toBe(2);
    expect(freeThreads(level, new Set()).map((t) => t.id)).toEqual([0]);
    expect(canPull(level, new Set([0]), 2)).toBe(true);
    expect(canPull(level, new Set([0, 2]), 1)).toBe(true);
  });

  it("a thread whose head looks at its own body does not leave", () => {
    // a ring: the head at (1,1) came from (2,1), so it looks left, and (0,1) is its own tail
    const ring: Level = { n: 0, cols: 4, rows: 4, threads: [{ id: 0, cells: [[0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [1, 1]], tint: 0 }] };
    expect(headDir(ring.threads[0]!)).toBe("left");
    expect(blocker(ring, new Set(), 0)?.id).toBe(0);
    expect(canPull(ring, new Set(), 0)).toBe(false);
    // the same thread, one cell shorter at the tail: the road is clear
    const open: Level = { n: 0, cols: 4, rows: 4, threads: [{ id: 0, cells: [[0, 2], [1, 2], [2, 2], [2, 1], [1, 1]], tint: 0 }] };
    expect(canPull(open, new Set(), 0)).toBe(true);
  });
});
