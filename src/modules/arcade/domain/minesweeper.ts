/** Démineur 9 × 9, 10 mines. The first reveal is always safe (and so are its neighbours). Pure. */
export const W = 9;
export const H = 9;
export const MINES = 10;

export interface Cell {
  mine: boolean;
  open: boolean;
  flag: boolean;
  /** Mines around, once the board is laid. */
  n: number;
}

export interface Board {
  cells: Cell[];
  /** false until the first reveal lays the mines. */
  laid: boolean;
  status: "playing" | "won" | "lost";
  /** The mine that went off. */
  boom: number | null;
}

const idx = (x: number, y: number) => y * W + x;
function around(i: number): number[] {
  const x = i % W;
  const y = Math.floor(i / W);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H) out.push(idx(nx, ny));
    }
  return out;
}

export const newBoard = (): Board => ({ cells: Array.from({ length: W * H }, () => ({ mine: false, open: false, flag: false, n: 0 })), laid: false, status: "playing", boom: null });

function lay(cells: Cell[], safe: number, rand: () => number): Cell[] {
  const out = cells.map((c) => ({ ...c }));
  const forbidden = new Set([safe, ...around(safe)]);
  const spots = out.map((_, i) => i).filter((i) => !forbidden.has(i));
  for (let k = spots.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [spots[k], spots[j]] = [spots[j]!, spots[k]!];
  }
  for (const i of spots.slice(0, MINES)) out[i]!.mine = true;
  out.forEach((c, i) => {
    c.n = around(i).filter((j) => out[j]!.mine).length;
  });
  return out;
}

/** Opens a cell (and, on a zero, everything it frees). A flagged or open cell is left alone. */
export function reveal(board: Board, i: number, rand: () => number): Board {
  if (board.status !== "playing") return board;
  let cells = board.laid ? board.cells.map((c) => ({ ...c })) : lay(board.cells, i, rand);
  const target = cells[i]!;
  if (target.open || target.flag) return { ...board, cells, laid: true };
  if (target.mine) {
    cells = cells.map((c) => (c.mine ? { ...c, open: true } : c));
    return { cells, laid: true, status: "lost", boom: i };
  }
  const stack = [i];
  while (stack.length) {
    const k = stack.pop()!;
    const c = cells[k]!;
    if (c.open || c.flag) continue;
    c.open = true;
    if (c.n === 0) stack.push(...around(k));
  }
  const won = cells.every((c) => c.mine || c.open);
  return { cells, laid: true, status: won ? "won" : "playing", boom: null };
}

export function toggleFlag(board: Board, i: number): Board {
  if (board.status !== "playing" || board.cells[i]!.open) return board;
  return { ...board, cells: board.cells.map((c, k) => (k === i ? { ...c, flag: !c.flag } : c)) };
}

/** Mines left to flag (can go below zero). */
export const minesLeft = (board: Board) => MINES - board.cells.filter((c) => c.flag).length;
