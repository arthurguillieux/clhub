/**
 * The vegetable garden everyone shares, between the two roads to the north. It grows in real days, by itself; water makes
 * it quicker, and nothing ever withers: a gesture, never a chore. What is picked goes into
 * the big pot beside it, by the straw hut where one sits down to eat the soup.
 */
export const KINDS = {
  radis: { n: "Radis", of: "de radis", the: "les radis", need: 4 },
  carotte: { n: "Carottes", of: "de carottes", the: "les carottes", need: 8 },
  pois: { n: "Petits pois", of: "de petits pois", the: "les petits pois", need: 8 },
  poireau: { n: "Poireaux", of: "de poireaux", the: "les poireaux", need: 10 },
  chou: { n: "Choux", of: "de choux", the: "les choux", need: 10 },
  patate: { n: "Pommes de terre", of: "de pommes de terre", the: "les pommes de terre", need: 10 },
  tomate: { n: "Tomates", of: "de tomates", the: "les tomates", need: 12 },
  citrouille: { n: "Citrouilles", of: "de citrouilles", the: "les citrouilles", need: 14 },
} as const satisfies Record<string, { n: string; of: string; the: string; need: number }>;
export type KindKey = keyof typeof KINDS;
export const isKind = (k: unknown): k is KindKey => typeof k === "string" && Object.hasOwn(KINDS, k);

/** The ground it takes, in cells; and each bed, two cells wide and one deep, its north-west corner. */
export const GARDEN = { x0: 17, y0: -14, x1: 28, y1: -8 } as const;
export const BEDS: [number, number][] = [-13, -10].flatMap((y) => [17, 20, 23, 26].map((x): [number, number] => [x, y]));
/** The water butt, and the scarecrow. */
export const BUTT: [number, number] = [22, -13];
export const SCARECROW: [number, number] = [22, -10];
/** Where nobody walks. */
export const gardenBlocks = (): string[] => [...BEDS.flatMap(([x, y]) => [`${x},${y}`, `${x + 1},${y}`]), BUTT + "", SCARECROW + ""];
/** The straw hut, between the garden and the pond: the ground it covers, and its long table. */
export const HUT = { x0: 18, y0: -18, x1: 24, y1: -14 } as const;
export const TABLE = { x0: 19, x1: 23, y: -16 } as const;
/** The pot, beside the hut; and where one stands to look into it. */
export const POT = { x: 26, y: -16, at: [26, -15] } as const;
/** A place to eat: on the benches of the long table, or on a stump by the fire. `to`: where one stands before sitting; `seat`: where one sits. */
export interface PicnicSeat {
  k: "pique";
  x: number;
  y: number;
  r: number;
  /** Which way one looks. */
  a: number;
  to: [number, number];
  seat: [number, number];
  stump?: true;
}
export const PICNIC: PicnicSeat[] = [
  ...[19, 20, 21, 22].flatMap((x): PicnicSeat[] => [
    { k: "pique", x, y: -15, r: 2, a: Math.PI, to: [x, -14], seat: [x, -15.12] },
    { k: "pique", x, y: -17, r: 0, a: 0, to: [x, -18], seat: [x, -16.88] },
  ]),
  { k: "pique", x: 28, y: -16, r: 3, a: -Math.PI / 2, to: [27, -16], seat: [28, -16], stump: true },
  { k: "pique", x: 26, y: -18, r: 0, a: 0, to: [26, -17], seat: [26, -18], stump: true },
];
/** The posts, the table, the benches, the stumps, the pot. */
export const hutBlocks = (): string[] => [
  ...["18,-18", "23,-18", "18,-15", "23,-15"],
  ...[19, 20, 21, 22].map((x) => `${x},${TABLE.y}`),
  ...PICNIC.map((s) => `${s.x},${s.y}`),
  `${POT.x},${POT.y}`,
];

const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
/** One for each night it has spent there, one more for each day it was watered. */
export const growthOf = (sownOn: string, watered: number, today: string) => Math.max(0, dayNumber(today) - dayNumber(sownOn)) + watered;
/** From 0, just sown, to 1, ready to be picked. */
export const ripeness = (kind: KindKey, growth: number) => Math.min(1, growth / KINDS[kind].need);
/** What one sees of it. */
export const stageOf = (r: number): 0 | 1 | 2 | 3 => (r >= 1 ? 3 : r >= 0.55 ? 2 : r > 0.15 ? 1 : 0);
export const SAYS = ["Tout juste semé", "Ça sort de terre", "Ça pousse bien", "C'est prêt à cueillir !"] as const;
/** How many days it still needs if nobody waters it any more. */
export const daysLeft = (kind: KindKey, growth: number) => Math.max(0, KINDS[kind].need - growth);

/** As many baskets as it takes for a soup; it stays hot that day and the next. */
export const SOUP = 6;
export interface Pick {
  kind: KindKey;
  /** The day it was picked. */
  day: string;
  /** Who had a hand in it: sowed, watered or picked. */
  by: string[];
}
export interface Soup {
  /** What is in the pot, waiting for the rest. */
  inside: KindKey[];
  /** The soup of the moment. */
  ready: { kinds: KindKey[]; by: string[] } | null;
}
/** `total`: how many baskets since the first one; `last`: the latest ones, the oldest first, two soups' worth at least. */
export function soupOf(total: number, last: Pick[], today: string): Soup {
  const n = total % SOUP;
  const inside = n ? last.slice(-n) : [];
  const done = last.slice(0, last.length - n).slice(-SOUP);
  const end = done.at(-1);
  const hot = done.length === SOUP && !!end && dayNumber(today) - dayNumber(end.day) <= 1;
  return { inside: inside.map((p) => p.kind), ready: hot ? { kinds: [...new Set(done.map((p) => p.kind))], by: [...new Set(done.flatMap((p) => p.by))].sort((a, b) => a.localeCompare(b, "fr")) } : null };
}
/** « Soupe de carottes, de radis et de poireaux ». */
export function nameOfSoup(kinds: KindKey[]): string {
  const of = kinds.map((k) => KINDS[k].of);
  return "Soupe " + (of.length > 1 ? `${of.slice(0, -1).join(", ")} et ${of.at(-1)}` : (of[0] ?? "du jardin"));
}
