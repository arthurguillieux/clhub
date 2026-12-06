import { describe, expect, it } from "vitest";
import { move, newGrid, type Grid } from "./deuxmille";

const g = (cells: number[]): Grid => ({ cells, merged: [], status: "playing", moves: 0 });
const first = () => 0; // spawns a 2 in the first free square

describe("2048", () => {
  it("starts with two tiles", () => {
    expect(newGrid(Math.random).cells.filter(Boolean)).toHaveLength(2);
  });
  it("slides and merges once per tile", () => {
    const r = move(g([2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), "left", first);
    expect(r.cells.slice(0, 4)).toEqual([4, 4, 2, 0]);
  });
  it("does nothing when no tile can move", () => {
    const grid = g([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(move(grid, "left", first)).toBe(grid);
  });
  it("slides in every direction", () => {
    const grid = g([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4]);
    expect(move(grid, "up", () => 0.99).cells[3]).toBe(4);
    expect(move(grid, "left", () => 0.99).cells[12]).toBe(4);
  });
  it("wins on 2048", () => {
    const r = move(g([1024, 1024, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), "left", first);
    expect(r.status).toBe("won");
    expect(r.cells[0]).toBe(2048);
  });
  it("loses when stuck", () => {
    const grid = g([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 0, 8, 16, 4]);
    const r = move(grid, "left", first);
    expect(r.cells.slice(12)).toEqual([8, 16, 4, 2]);
    expect(r.status).toBe("lost");
  });
});
