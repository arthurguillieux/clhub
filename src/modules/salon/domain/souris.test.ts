import { describe, expect, it } from "vitest";
import { EXIT_ROW, N, isWon, makeSouris, positionsOf, slideRange, solveMoves } from "./souris";
import { LEVEL_COUNT } from "./sourisLevels";

describe("La souris", () => {
  it("every level is solvable, the mouse starts on its row and away from the door", { timeout: 120_000 }, () => {
    for (let l = 1; l <= LEVEL_COUNT; l++) {
      const { blocks, moves } = makeSouris(l);
      expect(blocks[0]).toMatchObject({ h: true, len: 2, r: EXIT_ROW });
      expect(isWon(positionsOf(blocks))).toBe(false);
      expect(solveMoves(blocks)).toBe(moves);
      expect(moves).toBeGreaterThanOrEqual(1);
    }
  });

  it("the blocks never overlap and stay on the board", () => {
    for (let l = 1; l <= LEVEL_COUNT; l++) {
      const seen = new Set<number>();
      for (const b of makeSouris(l).blocks) {
        for (let k = 0; k < b.len; k++) {
          const r = b.h ? b.r : b.r + k;
          const c = b.h ? b.c + k : b.c;
          expect(r).toBeLessThan(N);
          expect(c).toBeLessThan(N);
          expect(seen.has(r * N + c)).toBe(false);
          seen.add(r * N + c);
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
    expect(slideRange(blocks, pos, 0)).toEqual([0, 4]); // the vertical block stands in rows 0-1, not row 2
    expect(slideRange(blocks, pos, 1)).toEqual([0, 4]);
  });

  it("neighbouring levels are different boards, not one board nudged", () => {
    const key = (l: number) => makeSouris(l).blocks.map((b) => `${b.h ? "h" : "v"}${b.len}${b.r}${b.c}`);
    const seen = new Set<string>();
    let shared = 0;
    for (let l = 1; l <= LEVEL_COUNT; l++) {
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
    expect(shared / (LEVEL_COUNT - 1)).toBeLessThan(2.5);
  });
});
