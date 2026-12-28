/** The square before the Agora: who has their shop there, the tables outside, and what one walks round. In cells of the village. */

/** What can be sat on: a chair on either side of a table (`tx`, `ty`: its middle), in front of the tea room or of the bar. */
export interface Seat {
  k: "terrasse";
  z: "the" | "bar";
  x: number;
  y: number;
  r: number;
  side: -1 | 1;
  tx: number;
  ty: number;
  shaded: boolean;
}
const TABLES: { z: Seat["z"]; x: number; y: number; shaded: boolean }[] = [
  { z: "the", x: 18, y: 22, shaded: true },
  { z: "the", x: 18, y: 24, shaded: false },
  { z: "bar", x: 18, y: 26, shaded: false },
  { z: "bar", x: 18, y: 28, shaded: true },
];
export const SEATS: Seat[] = TABLES.flatMap(({ x, y, ...t }) =>
  ([-1, 1] as const).map((side) => ({ k: "terrasse" as const, ...t, x: x + side, y, r: side < 0 ? 1 : 3, side, tx: x + 0.5, ty: y + 0.5 })),
);
/** The cells one may stand on to sit there: before the chair, or behind it. */
export const besideSeat = (s: Seat): [number, number][] => [[s.x, s.y - 1], [s.x, s.y + 1]];

/** The door of the Agora, at the top of its steps, and where one stands before it. */
export const AGORA_DOOR: [number, number] = [21, 20];

/** The shops, their door on the square. */
export const SHOPS = {
  atelier: { n: "L'Atelier", at: [16, 20], z: 4.1 },
  the: { n: "Le salon de thé", at: [16, 23], z: 4.1 },
  bar: { n: "Le bar à jeux", at: [16, 26], z: 4.1 },
} as const satisfies Record<string, { n: string; at: [number, number]; z: number }>;

/** The town's notice board: its left end, and where one stands to read it. */
export const NOTICES = { x: 23.7, y: 21.05, s: 0.85, at: [24, 22] as [number, number] };

const box = (x0: number, x1: number, y0: number, y1: number) =>
  Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, (_, i): [number, number] => [x0 + (i % (x1 - x0 + 1)), y0 + Math.floor(i / (x1 - x0 + 1))]);
/** Where nobody walks: the palace, the shops and what stands before them, the tables, the kiosk. */
export const WALLED: [number, number][] = [
  ...box(13, 28, 13, 18),
  ...box(13, 15, 19, 28),
  [16, 19], [16, 21],
  ...box(17, 24, 19, 19),
  ...box(24, 25, 21, 21),
  ...SEATS.map((s): [number, number] => [s.x, s.y]),
  ...TABLES.map((t): [number, number] => [t.x, t.y]),
  ...box(26, 27, 21, 23),
  [27, 25], [27, 26],
];
/** Those who are busy elsewhere in the club and whose corner is out here, on the square, rather than in the Agora. */
export const OUTSIDE = ["the", "bar", "atelier", "affiche"];
