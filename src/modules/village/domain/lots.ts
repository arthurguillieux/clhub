/** The ground plan of the village: plots of 12 cells on a grid of 14, roads between them, the Agora in the middle. */
export const PLOT = 12;
export const STEP = 14;

export interface Lot {
  x: number;
  y: number;
}

/** The first plots, in the order the club fills them: around the Agora, then to its sides. */
const FIRST: Lot[] = (
  [
    [29, 29],
    [1, 29],
    [29, 1],
    [15, 29],
    [29, 15],
    [1, 15],
    [15, 1],
    [1, 1],
    [43, 15],
    [-13, 15],
    [43, 29],
    [-13, 29],
    [43, 1],
    [-13, 1],
  ] as const
).map(([x, y]) => ({ x, y }));

/** `n` plots: the first ones, then row after row to the south. */
export function lots(n: number): Lot[] {
  const all = FIRST.slice(0, n);
  for (let y = 43; all.length < n; y += STEP) for (const x of [15, 1, 29, 43, -13]) if (all.length < n) all.push({ x, y });
  return all;
}

/** Plots south of the Agora open to the north, the others to the south: always onto a road. */
export const opensNorth = (lot: Lot) => lot.y >= 29;
/** The first of the two cells of a plot's gate. */
export const gateOf = (lot: Lot): [number, number] => [6, opensNorth(lot) ? 0 : PLOT - 1];

/** The roads running east to west; two more, 13 and 27, run north to south. */
export const roads = (all: Lot[]) => [13, 27, ...new Set(all.filter((l) => l.y >= 43).map((l) => l.y - 2))];
