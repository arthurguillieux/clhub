import { describe, expect, it } from "vitest";
import { COLS, KINDS, ROWS, cells, collides, fallDelay, hardDrop, landingY, levelOf, move, newGame, rotate, softDrop, tick, type TruckState } from "./demenagement";

const rand = () => 0.3;
const seeded = () => {
  let s = 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

describe("Le Déménagement", () => {
  it("every box has four cells, and four turns bring it back", () => {
    for (const k of KINDS) {
      expect(cells(k, 0)).toHaveLength(4);
      expect(cells(k, 4)).toEqual(cells(k, 0));
      for (let r = 0; r < 4; r++) expect(new Set(cells(k, r).map((c) => c.join(","))).size).toBe(4);
    }
  });

  it("the bag serves each kind once before repeating", () => {
    let s = newGame(seeded());
    const seen = [s.piece.kind, s.next];
    const r = seeded();
    for (let i = 0; i < 12; i++) {
      s = hardDrop(s, r);
      if (!s.alive) break;
      seen.push(s.next);
    }
    const first7 = seen.slice(0, 7);
    expect(new Set(first7).size).toBe(7);
  });

  it("moves sideways but stops at the walls", () => {
    let s = newGame(rand);
    for (let i = 0; i < 12; i++) s = move(s, -1);
    const left = Math.min(...cells(s.piece.kind, s.piece.rot).map(([x]) => s.piece.x + x));
    expect(left).toBe(0);
    for (let i = 0; i < 20; i++) s = move(s, 1);
    const right = Math.max(...cells(s.piece.kind, s.piece.rot).map(([x]) => s.piece.x + x));
    expect(right).toBe(COLS - 1);
  });

  it("turns next to a wall by nudging off it", () => {
    let s = newGame(rand);
    s = { ...s, piece: { kind: "I", rot: 1, x: -2, y: 5 } }; // vertical I against the left wall
    const t = rotate(s);
    expect(collides(t.board, t.piece)).toBe(false);
    expect(t.piece.rot).toBe(2);
  });

  it("a hard drop lands on the floor and scores 2 a row", () => {
    const s = newGame(rand);
    const y = landingY(s);
    const t = hardDrop(s, rand);
    expect(t.score).toBe(2 * (y - s.piece.y));
    expect(t.board.flat().filter((c) => c !== 0)).toHaveLength(4);
    expect(t.board[ROWS - 1]!.some((c) => c !== 0) || t.board[ROWS - 2]!.some((c) => c !== 0)).toBe(true);
  });

  it("a soft drop scores a point a row, and gravity none", () => {
    const s = newGame(rand);
    expect(softDrop(s, rand).score).toBe(1);
    expect(tick(s, rand).score).toBe(0);
  });

  it("loads a full row, scores it and drops what is above", () => {
    const base = newGame(rand);
    const board = base.board.map((r) => [...r]);
    // Bottom row full but columns 0-3 (a flat I will fill them); one lone cell above.
    for (let x = 4; x < COLS; x++) board[ROWS - 1]![x] = 2;
    board[ROWS - 2]![9] = 3;
    const s: TruckState = { ...base, board, piece: { kind: "I", rot: 0, x: 0, y: 0 } };
    const t = hardDrop(s, rand);
    expect(t.lines).toBe(1);
    expect(t.board[ROWS - 1]![9]).toBe(3); // the lone cell fell one row
    expect(t.board[ROWS - 1]!.filter((c) => c !== 0)).toHaveLength(1);
    expect(t.score).toBe(2 * (ROWS - 2 - 0) + 100);
  });

  it("four rows at once pay 800 × level", () => {
    const base = newGame(rand);
    const board = base.board.map((r) => [...r]);
    for (let y = ROWS - 4; y < ROWS; y++) for (let x = 0; x < COLS - 1; x++) board[y]![x] = 2;
    const s: TruckState = { ...base, board, piece: { kind: "I", rot: 1, x: COLS - 3, y: 0 } };
    const t = hardDrop(s, rand);
    expect(t.lines).toBe(4);
    expect(t.score).toBeGreaterThanOrEqual(800);
    expect(t.board.flat().every((c) => c === 0)).toBe(true);
  });

  it("ends when the truck is full", () => {
    let s = newGame(rand);
    for (let i = 0; i < 40 && s.alive; i++) s = hardDrop(s, rand);
    expect(s.alive).toBe(false);
    const after = move(s, 1);
    expect(after).toBe(s);
  });

  it("speeds up every ten rows", () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(9)).toBe(1);
    expect(levelOf(10)).toBe(2);
    expect(fallDelay(10)).toBeLessThan(fallDelay(0));
    expect(fallDelay(5)).toBeLessThan(fallDelay(4));
    expect(fallDelay(0)).toBeLessThanOrEqual(480);
    expect(fallDelay(999)).toBeGreaterThanOrEqual(60);
  });
});
