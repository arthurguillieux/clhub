import { lotOf, PLOT } from "./lots";

/**
 * The park, just west of the square: a fountain in the middle, a bandstand, benches, the bell, the snowman when it snows,
 * and three bicycles for everyone. It takes a whole plot, chosen once for good (data/park.ts). In cells of that plot.
 */

/** The plots it may take, the best first: nobody moves for it. */
const WISHES = [5, 9, 11, 7, 13];
/** The first of them that nobody lives on; further away, the first free one. */
export function parkPlot(taken: number[]): number {
  const wish = WISHES.find((n) => !taken.includes(n));
  if (wish !== undefined) return wish;
  let n = 0;
  while (taken.includes(n)) n++;
  return n;
}
/** Its north-west corner. */
export const parkAt = (plot: number) => lotOf(plot);

type Spot = readonly [number, number];
export const FOUNTAIN = { x: 8, y: 8, r: 1.8 } as const;
/** The bandstand: its middle; one climbs up by the south or by the east. */
export const STAND = { x: 3.5, y: 3.5, r: 2.15, up: 0.36 } as const;
export const BELL: Spot = [3, 11];
export const SNOWMAN: Spot = [12, 3];
/** The three bicycles, side by side, and where one stands to take one. */
export const RACK = { cells: [[11, 12], [12, 12], [13, 12]] as Spot[], at: [12, 11] as Spot } as const;
export const BIKES = RACK.cells.length;
/** Where one arrives when one comes to see it: the bicycles are within reach. */
export const ENTRANCE: Spot = [10, 11];

/** A place on a bench: its cell, the one before it, which way one looks. */
export interface BenchSeat {
  k: "banc";
  x: number;
  y: number;
  r: number;
  a: number;
  to: [number, number];
}
/** The benches: their middle, and which way they look (0: south, 1: east, 2: north). */
export const BENCHES: { x: number; y: number; to: 0 | 1 | 2 }[] = [
  { x: 12, y: 5.5, to: 0 },
  { x: 5.5, y: 12, to: 1 },
  { x: 12, y: 10.5, to: 2 },
];
const benchCells = (b: (typeof BENCHES)[number]): Spot[] => (b.to === 1 ? [[Math.floor(b.x), b.y - 1], [Math.floor(b.x), b.y]] : [[b.x - 1, Math.floor(b.y)], [b.x, Math.floor(b.y)]]);
const WAY = [[0, 1], [1, 0], [0, -1]] as const;
/** On the ground of the village. */
export const benchSeats = (plot: number): BenchSeat[] => {
  const o = parkAt(plot);
  return BENCHES.flatMap((b) => benchCells(b).map(([x, y]) => ({ k: "banc" as const, x: o.x + x, y: o.y + y, r: b.to, a: (b.to * Math.PI) / 2, to: [o.x + x + WAY[b.to][0], o.y + y + WAY[b.to][1]] as [number, number] })));
};

/** How high one stands there: on the bandstand, or on its steps. */
export function parkRise(x: number, y: number): number {
  const d = Math.hypot(x - STAND.x, y - STAND.y);
  if (d < 1.75) return STAND.up;
  return d < 2.75 && ((Math.abs(x - STAND.x) < 0.75 && y > STAND.y) || (Math.abs(y - STAND.y) < 0.75 && x > STAND.x)) ? STAND.up / 2 : 0;
}
/** The openings of the hedge, in the middle of each side. */
export const isOpening = (n: number) => n >= 6 && n <= 9;

/** The cells nobody walks through, on its own plot. */
export function parkCells(): Spot[] {
  const out: Spot[] = [];
  for (let x = 0; x < PLOT; x++)
    for (let y = 0; y < PLOT; y++) {
      const edge = x === 0 || y === 0 || x === PLOT - 1 || y === PLOT - 1;
      const [u, v] = [x + 0.5, y + 0.5];
      const far = Math.hypot(u - STAND.x, v - STAND.y);
      const steps = (x === 3 && y === 5) || (x === 5 && y === 3);
      if ((edge && !isOpening(x) && !isOpening(y)) || Math.hypot(u - FOUNTAIN.x, v - FOUNTAIN.y) < 2 || (far > 1.7 && far < 2.4 && !steps)) out.push([x, y]);
    }
  return [...out, ...RACK.cells, ...BENCHES.flatMap(benchCells)];
}
export const parkBlocks = (plot: number): string[] => {
  const o = parkAt(plot);
  return parkCells().map(([x, y]) => `${o.x + x},${o.y + y}`);
};

/** What one hears after throwing a small coin: no wish is ever counted. */
export const WISHES_SAID = ["Plouf. C'est noté.", "Le vœu est parti. Chut, ne le dis à personne.", "La pièce a fait trois ronds. C'est bon signe.", "Une carpe imaginaire t'a fait un clin d'œil.", "Vœu bien reçu. Délai de traitement : la vie."];
