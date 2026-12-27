/** The ground plan of the village: plots of 16 cells on a grid of 18, roads between them, the Agora on the plot in the middle (13, 13). */
export const PLOT = 16;
export const STEP = 18;
/** The two roads running each way around the Agora: the first of their two cells. */
export const WAYS = [11, 29] as const;

export interface Lot {
  x: number;
  y: number;
}

/** The first plots, in the order the club fills them: around the Agora, then to its sides. */
const FIRST: Lot[] = (
  [
    [31, 31],
    [-5, 31],
    [31, -5],
    [13, 31],
    [31, 13],
    [-5, 13],
    [13, -5],
    [-5, -5],
    [49, 13],
    [-23, 13],
    [49, 31],
    [-23, 31],
    [49, -5],
    [-23, -5],
  ] as const
).map(([x, y]) => ({ x, y }));

/** `n` plots: the first ones, then row after row to the south. */
export function lots(n: number): Lot[] {
  const all = FIRST.slice(0, n);
  for (let y = 49; all.length < n; y += STEP) for (const x of [13, -5, 31, 49, -23]) if (all.length < n) all.push({ x, y });
  return all;
}

/** The plots one may choose from: the nearest to the Agora that nobody lives on. */
export function freeLots(taken: number[], most = 6): number[] {
  const out: number[] = [];
  for (let n = 0; out.length < most; n++) if (!taken.includes(n)) out.push(n);
  return out;
}
/** Plot number `n`; without one yet, a house is thought out for the first. */
export const lotOf = (n: number | null) => lots((n ?? 0) + 1)[n ?? 0]!;
/** Where a plot is, seen from the Agora: « au sud-est de l'Agora ». */
export function whereIs({ x, y }: Lot): string {
  const [a, b] = [y < 13 ? "nord" : y > 13 ? "sud" : "", x < 13 ? "ouest" : x > 13 ? "est" : ""];
  const way = a && b ? `${a}-${b}` : a || b;
  return `${Math.max(Math.abs(x - 13), Math.abs(y - 13)) > STEP ? "plus loin " : ""}${/^[eo]/.test(way) ? "à l'" : "au "}${way} de l'Agora`;
}
/** Those that share a side, a road at most between them. */
export const nextTo = (a: Lot, b: Lot) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === STEP;

/** Plots south of the Agora open to the north, the others to the south: always onto a road. */
export const opensNorth = (lot: Lot) => lot.y >= 31;
/** The first of the two cells of a plot's gate. */
export const gateOf = (lot: Lot): [number, number] => [PLOT / 2, opensNorth(lot) ? 0 : PLOT - 1];

/** The roads running east to west; two more, WAYS, run north to south. */
export const roads = (all: Lot[]) => [...WAYS, ...new Set(all.filter((l) => l.y >= 49).map((l) => l.y - 2))];
