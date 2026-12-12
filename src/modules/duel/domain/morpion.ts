/**
 * Le morpion : 3 × 3, deux joueurs, trois pions alignés. Pur : ni base de données ni écran, pour que les règles se
 * testent seules. Celui qui lance la partie joue les X et commence.
 */
export type Mark = "X" | "O";

export interface MorpionState {
  /** Les neuf cases, de gauche à droite puis de haut en bas. */
  cells: (Mark | null)[];
  /** Qui joue ensuite. */
  next: Mark;
  /** Les trois cases alignées, quand quelqu'un a gagné. */
  line: number[] | null;
  /** Plus aucun coup possible : gagné ou plein. */
  over: boolean;
}

export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const newMorpion = (): MorpionState => ({ cells: Array<Mark | null>(9).fill(null), next: "X", line: null, over: false });

/** Les trois cases alignées d'un même pion, s'il y en a. */
export function lineOf(cells: readonly (Mark | null)[]): number[] | null {
  for (const [a, b, c] of LINES) {
    const m = cells[a];
    if (m && m === cells[b] && m === cells[c]) return [a, b, c];
  }
  return null;
}

/** Joue une case. Renvoie le nouvel état, ou null si le coup n'est pas permis (case prise, partie finie, hors grille). */
export function playMorpion(s: MorpionState, cell: number): MorpionState | null {
  if (s.over || !Number.isInteger(cell) || cell < 0 || cell > 8 || s.cells[cell] !== null) return null;
  const cells = s.cells.slice();
  cells[cell] = s.next;
  const line = lineOf(cells);
  const full = cells.every((c) => c !== null);
  return { cells, next: s.next === "X" ? "O" : "X", line, over: line !== null || full };
}

/** Le gagnant, ou null (partie en cours, ou match nul : voir `over`). */
export const winnerOf = (s: MorpionState): Mark | null => (s.line ? s.cells[s.line[0]!]! : null);

/** Relit un état venu de la base : une valeur abîmée donne une partie neuve, jamais une erreur. */
export function parseMorpion(raw: unknown): MorpionState {
  const v = raw as Partial<MorpionState> | null;
  if (!v || !Array.isArray(v.cells) || v.cells.length !== 9 || !v.cells.every((c) => c === null || c === "X" || c === "O")) return newMorpion();
  const cells = v.cells as (Mark | null)[];
  const x = cells.filter((c) => c === "X").length;
  const o = cells.filter((c) => c === "O").length;
  if (x < o || x > o + 1) return newMorpion(); // des pions qui n'ont pas pu être posés à tour de rôle
  const line = lineOf(cells);
  return { cells, next: x === o ? "X" : "O", line, over: line !== null || cells.every((c) => c !== null) };
}
