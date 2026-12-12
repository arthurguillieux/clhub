import { describe, expect, it } from "vitest";
import { applyMoves, isSolved, parseMoves, solvedCube } from "./cube";
import { STEPS, demoOf, lit } from "./cubeTutorial";

describe("Le Cube : le tutoriel", () => {
  it("has seven steps, each with a move that parses cleanly", () => {
    expect(STEPS).toHaveLength(7);
    for (const s of STEPS) {
      expect(s.alg.split(/\s+/).length).toBe(parseMoves(s.alg).length);
      expect(s.title.length).toBeGreaterThan(3);
    }
  });

  it("every demo starts from a mixed cube and the move puts it right", () => {
    for (const s of STEPS) {
      const { start, moves, end } = demoOf(s);
      expect(isSolved(start)).toBe(false);
      expect(isSolved(applyMoves(start, moves))).toBe(true);
      expect(isSolved(end)).toBe(true);
    }
  });

  it("the classic moves are the real ones: repeated, they come back to the start", () => {
    const order = (alg: string, n: number) => isSolved(applyMoves(solvedCube(), parseMoves(Array.from({ length: n }, () => alg).join(" "))));
    expect(order("R U R' U R U U R'", 6)).toBe(true); // the « sune »
    expect(order("R U R' U R U U R'", 3)).toBe(false);
    expect(order("R U' R U R U R U' R' U' R R", 3)).toBe(true); // three edges turning
    expect(order("F R U R' U' F'", 6)).toBe(true);
    expect(order("R' D' R D", 6)).toBe(true);
    expect(order("U R U' R' U' F' U F", 1)).toBe(false);
  });

  it("the second-layer move only moves the pieces it should: the white layer and the other middle edge stay", () => {
    const after = applyMoves(solvedCube(), parseMoves("U R U' R' U' F' U F"));
    const stay = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => after.find((s) => s.p.join() === [x, y, z].join() && s.n.join() === [nx, ny, nz].join())!;
    // the back middle edges are untouched
    expect(stay(1, 0, -1, 1, 0, 0).c).toBe("R");
    expect(stay(-1, 0, -1, -1, 0, 0).c).toBe("O");
    // and the bottom layer is untouched
    expect(stay(0, -1, 0, 0, -1, 0).c).toBe("Y");
  });

  it("lights the right pieces", () => {
    const c = solvedCube();
    const count = (which: Parameters<typeof lit>[1]) => c.filter(lit(c, which)).length;
    expect(count("centres")).toBe(6);
    expect(count("whiteEdges")).toBe(8); // 4 edges, 2 stickers each
    expect(count("whiteCorners")).toBe(12); // 4 corners, 3 stickers each
    expect(count("middleEdges")).toBe(8);
    expect(count("yellowEdges")).toBe(8);
    expect(count("yellowCorners")).toBe(12);
  });
});
