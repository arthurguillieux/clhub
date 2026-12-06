import { describe, expect, it } from "vitest";
import { MINES, newBoard, minesLeft, reveal, toggleFlag } from "./minesweeper";

/** A deterministic « random ». */
const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

describe("démineur", () => {
  it("lays exactly 10 mines and never under the first click or its neighbours", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const first = (seed * 7) % 81;
      const b = reveal(newBoard(), first, seeded(seed));
      expect(b.cells.filter((c) => c.mine)).toHaveLength(MINES);
      expect(b.cells[first]!.mine).toBe(false);
      expect(b.status).not.toBe("lost");
      expect(b.cells[first]!.open).toBe(true);
    }
  });

  it("opens a whole area when the cell has no mine around it", () => {
    const b = reveal(newBoard(), 40, seeded(3));
    expect(b.cells.filter((c) => c.open).length).toBeGreaterThan(1);
  });

  it("loses on a mine, showing them all", () => {
    let b = reveal(newBoard(), 40, seeded(5));
    const mine = b.cells.findIndex((c) => c.mine);
    b = reveal(b, mine, seeded(5));
    expect(b.status).toBe("lost");
    expect(b.boom).toBe(mine);
    expect(b.cells.filter((c) => c.mine).every((c) => c.open)).toBe(true);
  });

  it("wins when every safe cell is open", () => {
    let b = reveal(newBoard(), 40, seeded(9));
    for (let i = 0; i < 81 && b.status === "playing"; i++) if (!b.cells[i]!.mine) b = reveal(b, i, seeded(9));
    expect(b.status).toBe("won");
  });

  it("flags and unflags, counts what's left, and won't open a flagged cell", () => {
    let b = reveal(newBoard(), 40, seeded(2));
    const closed = b.cells.findIndex((c) => !c.open);
    b = toggleFlag(b, closed);
    expect(minesLeft(b)).toBe(MINES - 1);
    expect(reveal(b, closed, seeded(2)).cells[closed]!.open).toBe(false);
    b = toggleFlag(b, closed);
    expect(minesLeft(b)).toBe(MINES);
  });
});
