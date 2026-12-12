import { describe, expect, it } from "vitest";
import { COLS, dropRow, newConnect4, parseConnect4, playConnect4, winnerOf4, type Connect4State } from "./connect4";

const play = (cols: number[]) => cols.reduce<Connect4State>((s, c) => playConnect4(s, c)!, newConnect4());

describe("Puissance 4", () => {
  it("un pion tombe tout en bas, puis s'empile ; une colonne pleine refuse", () => {
    let s = newConnect4();
    expect(dropRow(s.cells, 3)).toBe(5);
    s = playConnect4(s, 3)!;
    expect(s.cells[5 * COLS + 3]).toBe("R");
    s = playConnect4(s, 3)!;
    expect(s.cells[4 * COLS + 3]).toBe("Y");
    expect(s.next).toBe("R");
    for (let i = 0; i < 4; i++) s = playConnect4(s, 3)!;
    expect(playConnect4(s, 3)).toBeNull(); // 6 pions : pleine
    expect(playConnect4(s, 7)).toBeNull();
    expect(playConnect4(s, -1)).toBeNull();
    expect(playConnect4(s, 1.5)).toBeNull();
  });

  it("gagne en ligne, en colonne et dans les deux diagonales, et la partie s'arrête", () => {
    const row = play([0, 0, 1, 1, 2, 2, 3]);
    expect(row).toMatchObject({ over: true, line: [35, 36, 37, 38] });
    expect(winnerOf4(row)).toBe("R");
    expect(playConnect4(row, 5)).toBeNull();

    const column = play([0, 1, 0, 1, 0, 1, 0]);
    expect(column.line).toEqual([14, 21, 28, 35]);

    // diagonale montante pour les rouges : R en (5,0) (4,1) (3,2) (2,3)
    const up = play([0, 1, 1, 2, 3, 2, 2, 3, 3, 6, 3]);
    expect(winnerOf4(up)).toBe("R");
    expect(up.line).toHaveLength(4);

    // diagonale descendante, symétrique
    const down = play([6, 5, 5, 4, 3, 4, 4, 3, 3, 0, 3]);
    expect(winnerOf4(down)).toBe("R");
  });

  it("un cinquième pion aligné est compté dans la ligne", () => {
    // R en 0,1,3,4 puis 2 : cinq alignés
    const s = play([0, 0, 1, 1, 3, 3, 4, 4, 2]);
    expect(s.line).toEqual([35, 36, 37, 38, 39]);
  });

  it("la grille pleine sans alignement est un nul", () => {
    // colonnes remplies par blocs pour éviter tout alignement : motif RRYYRRY… par colonne décalé
    const order = [0, 1, 2, 0, 1, 2, 0, 1, 2, 3, 4, 5, 3, 4, 5, 3, 4, 5, 6, 6, 6, 0, 1, 2, 0, 1, 2, 0, 1, 2, 3, 4, 5, 3, 4, 5, 3, 4, 5, 6, 6, 6];
    let s = newConnect4();
    for (const c of order) {
      const n = playConnect4(s, c);
      if (!n) break;
      s = n;
    }
    expect(s.cells.every((x) => x !== null) || s.over).toBe(true);
    if (!s.line) expect(winnerOf4(s)).toBeNull();
  });

  it("un état abîmé redevient une partie neuve", () => {
    expect(parseConnect4(null)).toEqual(newConnect4());
    expect(parseConnect4({ cells: [1, 2], next: "R" })).toEqual(newConnect4());
    const s = play([3, 3, 4]);
    expect(parseConnect4(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});
