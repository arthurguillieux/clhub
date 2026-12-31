import { describe, expect, it } from "vitest";
import { isWon, levelCount, makeSouris, positionsOf, slideRange, solveMoves, type Size } from "./souris";

const LEVEL_COUNT = levelCount("small");
const HARD_COUNT = levelCount("hard");
const SIZES: [Size, number][] = [["small", LEVEL_COUNT], ["hard", HARD_COUNT]];

describe("La souris", () => {
  it("every level is solvable, the mouse starts on its row and away from the door", { timeout: 120_000 }, () => {
    for (let l = 1; l <= LEVEL_COUNT; l++) {
      const { n, blocks, moves } = makeSouris(l);
      expect(n).toBe(6);
      expect(blocks[0]).toMatchObject({ h: true, len: 2, r: 2 });
      expect(isWon(n, positionsOf(blocks))).toBe(false);
      expect(solveMoves(n, blocks)).toBe(moves);
      expect(moves).toBeGreaterThanOrEqual(1);
    }
  });

  it("the big board too, and it is harder: longer ways out, longer wools, a door that moves", { timeout: 240_000 }, () => {
    const doors = new Set<number>();
    for (let l = 1; l <= HARD_COUNT; l++) {
      const { n, blocks, moves } = makeSouris(l, "hard");
      expect(n).toBe(8);
      expect(blocks[0]).toMatchObject({ h: true, len: 2 });
      doors.add(blocks[0]!.r);
      expect(isWon(n, positionsOf(blocks))).toBe(false);
      expect(solveMoves(n, blocks), `level ${l}`).toBe(moves);
      if (l > 1) expect(moves).toBeGreaterThanOrEqual(makeSouris(l - 1, "hard").moves);
      // Never the same door more than twice in a row.
      if (l > 2) expect(new Set([l, l - 1, l - 2].map((k) => makeSouris(k, "hard").blocks[0]!.r)).size).toBeGreaterThan(1);
    }
    expect(doors.size).toBeGreaterThanOrEqual(5);
    expect(makeSouris(1, "hard").moves).toBeGreaterThan(makeSouris(10).moves);
    expect(makeSouris(HARD_COUNT, "hard").moves).toBeGreaterThan(makeSouris(LEVEL_COUNT).moves);
  });

  it("the blocks never overlap and stay on the board", () => {
    for (const [size, count] of SIZES) for (let l = 1; l <= count; l++) {
      const seen = new Set<number>();
      const { n, blocks } = makeSouris(l, size);
      for (const b of blocks) {
        for (let k = 0; k < b.len; k++) {
          const r = b.h ? b.r : b.r + k;
          const c = b.h ? b.c + k : b.c;
          expect(r).toBeLessThan(n);
          expect(c).toBeLessThan(n);
          expect(seen.has(r * n + c)).toBe(false);
          seen.add(r * n + c);
        }
      }
    }
  });

  it("is the same for the same level, and asks for more slides as the levels go up", () => {
    expect(makeSouris(7)).toEqual(makeSouris(7));
    expect(makeSouris(40).moves).toBeGreaterThan(makeSouris(1).moves);
    expect(makeSouris(LEVEL_COUNT).moves).toBeGreaterThanOrEqual(26);
    for (let l = 2; l <= LEVEL_COUNT; l++) expect(makeSouris(l).moves).toBeGreaterThanOrEqual(makeSouris(l - 1).moves);
  });

  it("a block slides only as far as the others let it", () => {
    const blocks = [
      { h: true, len: 2, r: 2, c: 0 },
      { h: false, len: 2, r: 0, c: 3 },
    ];
    const pos = positionsOf(blocks);
    expect(slideRange(6, blocks, pos, 0)).toEqual([0, 4]); // the vertical block stands in rows 0-1, not row 2
    expect(slideRange(6, blocks, pos, 1)).toEqual([0, 4]);
  });

  it("neighbouring levels are different boards, not one board nudged", () => {
    for (const [size, count] of SIZES) {
    const key = (l: number) => makeSouris(l, size).blocks.map((b) => `${b.h ? "h" : "v"}${b.len}${b.r}${b.c}`);
    const seen = new Set<string>();
    let shared = 0;
    for (let l = 1; l <= count; l++) {
      const cur = key(l);
      expect(seen.has(cur.join(" "))).toBe(false);
      seen.add(cur.join(" "));
      if (l > 1) {
        const prev = new Set(key(l - 1));
        const n = cur.filter((c) => prev.has(c)).length;
        expect(n).toBeLessThanOrEqual(6);
        shared += n;
      }
    }
    expect(shared / (count - 1)).toBeLessThan(2.5);
    }
  });
});
