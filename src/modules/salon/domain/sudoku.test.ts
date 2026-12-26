import { describe, expect, it } from "vitest";
import { LEVELS, PEERS, conflicts, countSolutions, emptyCount, enter, gradeGrid, gridOf, helpCell, isDone, newSudoku, pencil, placed, reveal, wrongCells } from "./sudoku";
import { GRIDS_PER_LEVEL, SUDOKU_GRIDS } from "./sudokuGrids";

describe("the thirty grids of each level", () => {
  const kinds = ["naked", "singles", "hard"] as const;

  it("there are three levels of thirty grids", () => {
    expect(LEVELS).toHaveLength(3);
    expect(SUDOKU_GRIDS).toHaveLength(3);
    SUDOKU_GRIDS.forEach((l) => expect(l).toHaveLength(GRIDS_PER_LEVEL));
  });

  it("every grid has one solution, a valid one that holds all its clues, and asks the technique of its level", () => {
    for (let level = 0; level < 3; level++) {
      for (let n = 1; n <= GRIDS_PER_LEVEL; n++) {
        const s = newSudoku(level, n);
        expect(countSolutions(s.puzzle)).toBe(1);
        expect(s.solution.every((d) => d >= 1 && d <= 9)).toBe(true);
        expect(conflicts(s.solution).size).toBe(0);
        s.puzzle.forEach((d, i) => d && expect(d).toBe(s.solution[i]));
        expect(gradeGrid(s.puzzle).kind, `niveau ${level} grille ${n}`).toBe(kinds[level]);
      }
    }
  });

  it("no grid is twice in the game, and within a level they go from the gentlest to the most demanding", () => {
    const seen = new Set<string>();
    for (let level = 0; level < 3; level++) {
      let last = -1;
      for (let n = 1; n <= GRIDS_PER_LEVEL; n++) {
        const { puzzle } = newSudoku(level, n);
        const key = puzzle.join("");
        expect(seen.has(key)).toBe(false);
        seen.add(key);
        const score = gradeGrid(puzzle).score;
        expect(score).toBeGreaterThanOrEqual(last);
        last = score;
      }
    }
  });

  it("the levels are well apart: the medium ones ask for the second technique, the hard ones leave cells stuck", () => {
    const hiddenOf = (n: number) => gradeGrid(newSudoku(1, n).puzzle).hidden;
    expect(hiddenOf(1)).toBeLessThan(hiddenOf(GRIDS_PER_LEVEL));
    expect(hiddenOf(GRIDS_PER_LEVEL)).toBeGreaterThan(10);
    for (let n = 1; n <= GRIDS_PER_LEVEL; n++) expect(gradeGrid(newSudoku(2, n).puzzle).left).toBeGreaterThanOrEqual(10);
    // the easy ones have more clues than the medium ones, which have more than the hard ones, on average
    const avg = (level: number) => Array.from({ length: GRIDS_PER_LEVEL }, (_, k) => newSudoku(level, k + 1).puzzle.filter(Boolean).length).reduce((a, b) => a + b) / GRIDS_PER_LEVEL;
    expect(avg(0)).toBeGreaterThan(avg(1));
    expect(avg(1)).toBeGreaterThan(avg(2));
  });

  it("a grid is always the same, and a number out of range gives the nearest one", () => {
    expect(newSudoku(1, 7)).toEqual(newSudoku(1, 7));
    expect(newSudoku(1, 7).puzzle).not.toEqual(newSudoku(1, 8).puzzle);
    expect(newSudoku(0, 99).n).toBe(GRIDS_PER_LEVEL);
    expect(newSudoku(9, 0)).toMatchObject({ level: 2, n: 1 });
  });

  it("is quick enough to be made on a phone", () => {
    const t = Date.now();
    for (let level = 0; level < 3; level++) newSudoku(level, GRIDS_PER_LEVEL);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});

describe("playing", () => {
  const s0 = newSudoku(1, 3);
  const empty = s0.puzzle.findIndex((d) => !d);

  it("writes a digit, never over a clue, and erases", () => {
    const given = s0.puzzle.findIndex(Boolean);
    expect(enter(s0, given, 5)).toBeNull();
    const s1 = enter(s0, empty, 4)!;
    expect(gridOf(s1)[empty]).toBe(4);
    expect(enter(s1, empty, 0)!.entries[empty]).toBe(0);
    expect(enter(s1, empty, 4)).toBeNull();
  });

  it("a note is kept in an empty cell only; writing a digit clears its notes and the same digit from its peers' notes", () => {
    const peer = PEERS[empty]!.find((p) => !s0.puzzle[p])!;
    let s = pencil(pencil(s0, peer, 4)!, peer, 7)!;
    expect(s.notes[peer]).toBe((1 << 4) | (1 << 7));
    s = pencil(s, peer, 4)!;
    expect(s.notes[peer]).toBe(1 << 7);
    s = pencil(s, peer, 4)!;
    s = pencil(s, empty, 2)!;
    s = enter(s, empty, 4)!;
    expect(s.notes[empty]).toBe(0);
    expect(s.notes[peer]).toBe(1 << 7); // the 4 left the peer's notes
    expect(pencil(s, empty, 3)).toBeNull(); // not in a filled cell
  });

  it("finishes when every cell is the right one; a wrong digit is found, a hint fixes a cell", () => {
    let s = s0;
    expect(isDone(s)).toBe(false);
    const wrong = (s.solution[empty]! % 9) + 1;
    s = enter(s, empty, wrong)!;
    expect(wrongCells(s)).toEqual([empty]);
    s = reveal(s, empty)!;
    expect(wrongCells(s)).toEqual([]);
    for (let i = 0; i < 81; i++) if (!s.puzzle[i]) s = enter(s, i, s.solution[i]!) ?? s;
    expect(isDone(s)).toBe(true);
    expect(emptyCount(s)).toBe(0);
    expect(placed(s).slice(1).every((n) => n === 9)).toBe(true);
  });

  it("always finds a cell to help with, chosen or not, to the end of the grid", () => {
    let s = newSudoku(2, 5);
    const empty = s.puzzle.lastIndexOf(0);
    const given = s.puzzle.findIndex(Boolean);
    expect(helpCell(s, empty)).toBe(empty);
    expect(s.puzzle[helpCell(s, given)!]).toBe(0);
    // A wrong digit comes first when nothing is chosen.
    const wrong = enter(s, empty, (s.solution[empty]! % 9) + 1)!;
    expect(helpCell(wrong, null)).toBe(empty);
    const turns = emptyCount(s);
    for (let k = 0; k < turns; k++) s = reveal(s, helpCell(s, null)!)!;
    expect(isDone(s)).toBe(true);
    expect(helpCell(s, null)).toBeNull();
  });

  it("shows a digit repeated in a row, a column or a box", () => {
    const g = Array<number>(81).fill(0);
    g[0] = 5;
    g[8] = 5;
    g[40] = 5;
    expect([...conflicts(g)].sort((a, b) => a - b)).toEqual([0, 8]);
  });
});
