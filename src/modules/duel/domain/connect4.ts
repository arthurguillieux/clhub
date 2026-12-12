/**
 * Puissance 4 : grille de 7 colonnes sur 6 rangées, on lâche un pion dans une colonne, il tombe tout en bas. Le premier
 * à aligner quatre pions (ligne, colonne ou diagonale) gagne. L'hôte joue les rouges et commence.
 * Les cases sont numérotées ligne par ligne, la rangée 0 étant tout en haut.
 */
export const COLS = 7;
export const ROWS = 6;
export type Disc = "R" | "Y";

export interface Connect4State {
  cells: (Disc | null)[];
  next: Disc;
  /** Les quatre pions (ou plus) alignés qui ont fait gagner. */
  line: number[] | null;
  over: boolean;
  /** La case du dernier pion posé. */
  last: number | null;
}

export const newConnect4 = (): Connect4State => ({ cells: Array<Disc | null>(COLS * ROWS).fill(null), next: "R", line: null, over: false, last: null });

/** Le pion de la case `c` et tous ceux qui s'alignent avec lui : quatre ou plus, ou null. */
function lineThrough(cells: (Disc | null)[], c: number): number[] | null {
  const disc = cells[c];
  if (!disc) return null;
  const r = Math.floor(c / COLS);
  const col = c % COLS;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]] as const) {
    const run = [c];
    for (const sign of [1, -1]) {
      for (let k = 1; ; k++) {
        const rr = r + dr * k * sign;
        const cc = col + dc * k * sign;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || cells[rr * COLS + cc] !== disc) break;
        run.push(rr * COLS + cc);
      }
    }
    if (run.length >= 4) return run.sort((a, b) => a - b);
  }
  return null;
}

/** La rangée où tombe un pion lâché dans la colonne, ou null si elle est pleine. */
export function dropRow(cells: (Disc | null)[], col: number): number | null {
  if (!Number.isInteger(col) || col < 0 || col >= COLS) return null;
  for (let r = ROWS - 1; r >= 0; r--) if (cells[r * COLS + col] === null) return r;
  return null;
}

/** Lâche un pion dans une colonne ; null si la colonne est pleine, inconnue, ou la partie finie. */
export function playConnect4(s: Connect4State, col: number): Connect4State | null {
  if (s.over) return null;
  const r = dropRow(s.cells, col);
  if (r === null) return null;
  const cells = [...s.cells];
  const c = r * COLS + col;
  cells[c] = s.next;
  const line = lineThrough(cells, c);
  const full = cells.every((x) => x !== null);
  return { cells, next: s.next === "R" ? "Y" : "R", line, over: line !== null || full, last: c };
}

export const winnerOf4 = (s: Connect4State): Disc | null => (s.line ? s.cells[s.line[0]!]! : null);

/** Un état abîmé redevient une partie neuve plutôt que de casser l'écran. */
export function parseConnect4(raw: unknown): Connect4State {
  const s = raw as Partial<Connect4State> | null;
  const ok = (x: unknown) => x === null || x === "R" || x === "Y";
  if (!s || !Array.isArray(s.cells) || s.cells.length !== COLS * ROWS || !s.cells.every(ok) || (s.next !== "R" && s.next !== "Y")) return newConnect4();
  const cells = s.cells as (Disc | null)[];
  const line = Array.isArray(s.line) && s.line.every((c) => Number.isInteger(c) && c >= 0 && c < cells.length) ? (s.line as number[]) : null;
  return { cells: [...cells], next: s.next, line, over: s.over === true, last: typeof s.last === "number" ? s.last : null };
}
