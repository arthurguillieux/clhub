import { describe, expect, it } from "vitest";
import { lineOf, newMorpion, parseMorpion, playMorpion, winnerOf, type MorpionState } from "./morpion";

const play = (cells: number[]): MorpionState => cells.reduce<MorpionState>((s, c) => playMorpion(s, c)!, newMorpion());

describe("le morpion", () => {
  it("commence par les X, puis alterne", () => {
    const s = newMorpion();
    expect(s.next).toBe("X");
    const a = playMorpion(s, 4)!;
    expect(a.cells[4]).toBe("X");
    expect(a.next).toBe("O");
    expect(playMorpion(a, 0)!.cells[0]).toBe("O");
  });

  it("refuse une case prise, une case hors grille, un coup après la fin", () => {
    const a = playMorpion(newMorpion(), 4)!;
    expect(playMorpion(a, 4)).toBeNull();
    expect(playMorpion(a, 9)).toBeNull();
    expect(playMorpion(a, -1)).toBeNull();
    expect(playMorpion(a, 1.5)).toBeNull();
    const won = play([0, 3, 1, 4, 2]); // X : 0 1 2
    expect(won.over).toBe(true);
    expect(playMorpion(won, 8)).toBeNull();
  });

  it("repère les huit lignes", () => {
    expect(winnerOf(play([0, 3, 1, 4, 2]))).toBe("X");
    expect(winnerOf(play([0, 3, 1, 4, 8, 5]))).toBe("O"); // O : 3 4 5
    expect(winnerOf(play([0, 1, 4, 2, 8]))).toBe("X"); // diagonale
    expect(winnerOf(play([2, 0, 4, 1, 6]))).toBe("X"); // anti-diagonale
    expect(play([0, 3, 1, 4, 2]).line).toEqual([0, 1, 2]);
  });

  it("sait finir sur un match nul", () => {
    // X O X / X O O / O X X : personne n'aligne
    const nul = play([0, 1, 2, 4, 3, 5, 7, 6, 8]);
    expect(nul.over).toBe(true);
    expect(winnerOf(nul)).toBeNull();
    expect(nul.line).toBeNull();
  });

  it("la dernière case peut gagner : pas un nul", () => {
    // X : 0 2 4 7 8 : la diagonale 0 4 8 se ferme à la neuvième case
    const s = play([0, 1, 2, 3, 4, 5, 7, 6, 8]);
    expect(s.cells.every((c) => c !== null)).toBe(true);
    expect(winnerOf(s)).toBe("X");
    expect(s.line).toEqual([0, 4, 8]);
  });

  it("relit un état abîmé comme une partie neuve", () => {
    expect(parseMorpion(null)).toEqual(newMorpion());
    expect(parseMorpion({ cells: [1, 2, 3] })).toEqual(newMorpion());
    expect(parseMorpion({ cells: ["O", "O", "O", null, null, null, null, null, null] })).toEqual(newMorpion()); // trois O sans X
    const s = play([0, 4, 1]);
    expect(parseMorpion(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it("lineOf ne voit rien sur une grille vide", () => {
    expect(lineOf(newMorpion().cells)).toBeNull();
  });
});
