import { WILD, type Point } from "./wild";

export { HILLS, swell } from "./slopes";

/**
 * The Lost Woods, west of the village. From outside: a wall of tall trees, and one way in at the end of the road. Inside:
 * clearings that all look alike, each with four paths. One came by the first; one of the others leads on, the rest lead
 * back to where one started, or, here and there, to a dead end where something is.
 */

/** The end of the road, in cells: where one walks, and the way in, between two old trees. */
export const EDGE = { x0: -28, x1: -4, y0: 9, y1: 14 } as const;
export const GATE = { x: -29.2, y: 11.5 } as const;
/** In front of the way in. */
export const AT_GATE: Point = [-26, 11];
export const onEdge = (x: number, y: number) => x >= EDGE.x0 && x < EDGE.x1 && y >= EDGE.y0 && y < EDGE.y1;
/** Where the forest stands, whatever its trees: nothing else is planted there. */
export const inForest = (x: number, y: number) => x < -28 || (x < -13 && y < -8);

export interface TallTree {
  x: number;
  y: number;
  s: number;
  i: number;
  /** In the first rows: drawn with care. */
  front: boolean;
}
/** The trees seen from outside: close together, taller towards the inside. */
export const FOREST: TallTree[] = (() => {
  let seed = 9341;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const all: TallTree[] = [];
  // From the edge inwards, so that the edge is never bare.
  for (let i = 0; i < 3000; i++) {
    const x = -28.3 - dice() ** 1.5 * 30,
      y = -44 + dice() * 112,
      deep = -28.3 - x;
    grow(x, y, deep, i);
  }
  for (let i = 0; i < 700; i++) grow(-29 + dice() * 16, -8.6 - dice() ** 1.3 * 35, 4, i);
  function grow(x: number, y: number, deep: number, i: number) {
    // The way in, and what shows above it.
    if (Math.hypot(x - GATE.x, (y - GATE.y) * 0.8) < 3.3 || (x > -34 && Math.abs(y - GATE.y) < 2.6)) return;
    const apart = deep < 5 ? 1.75 : deep < 12 ? 2.2 : 3.3;
    if (all.some((t) => Math.abs(t.x - x) < apart && Math.hypot(t.x - x, t.y - y) < apart)) return;
    all.push({ x, y, s: 1.45 + dice() * 0.7 + Math.min(0.9, deep * 0.07), i, front: deep < 5 });
  }
  return all;
})();

// ───────── The mist ─────────

/**
 * Whoever leaves the grass for the trees, anywhere along the forest, walks into the mist: a few steps, and one comes out by the
 * way in, lost. How far into the trees one is, in cells; 0 or less: still on the grass.
 */
export const deepIn = (x: number, y: number) => Math.max(-28 - x, Math.min(-13 - x, -8 - y));
/** As deep as one gets. */
export const LOST_AT = 5;
/** How thick it is there, from 0 to 1. */
export const mistAt = (x: number, y: number) => {
  const u = Math.min(1, Math.max(0, (deepIn(x, y) + 0.5) / (LOST_AT + 0.5)));
  return u * u * (3 - 2 * u);
};
/** One may walk there: the grass between the last houses and the trees, then the trees themselves, but not round the back of the way in. */
export const towardsTrees = (x: number, y: number, south: number) =>
  x < -4 && y >= WILD.y0 && y < south && deepIn(x, y) <= LOST_AT + 1 && !(x < -28 && Math.abs(y - GATE.y) < 4) && !(y < WILD.y1 && x >= WILD.x0);

// ───────── Inside ─────────

/** The sides of a clearing, as the compass gives them. */
export type Side = "n" | "e" | "s" | "w";
export const SIDES: Side[] = ["n", "e", "s", "w"];
export const facing: Record<Side, Side> = { n: "s", s: "n", e: "w", w: "e" };
export type Find = "mousse" | "borne" | "porte";

/** One came by `from`; `on` leads further; `dead`, if any, to a dead end and what is there. */
export interface Clearing {
  from: Side;
  on: Side;
  dead?: Side;
  find?: Find;
}
export const CLEARINGS: Clearing[] = [
  { from: "e", on: "n" },
  { from: "s", on: "w", dead: "n", find: "mousse" },
  { from: "e", on: "w" },
  { from: "e", on: "s", dead: "w", find: "borne" },
  { from: "n", on: "w" },
  { from: "e", on: "n", dead: "s", find: "porte" },
];
/** Beyond the last clearing, where the sword is. */
export const HEART = CLEARINGS.length;

/** What waits there. Kept with the souvenirs, without being in the album (data/souvenirs.ts). */
export const SWORD = "epee";

/** Where one is: in the clearing `n`, or in the dead end beyond it. */
export interface Lost {
  n: number;
  dead: boolean;
}
/** By which side one comes into there, from the way that leads on. */
export const cameBy = ({ n, dead }: Lost): Side => (dead ? facing[CLEARINGS[n]!.dead!] : n === HEART ? facing[CLEARINGS[n - 1]!.on] : CLEARINGS[n]!.from);
/** The paths that leave from there. */
export const pathsOf = (at: Lost): Side[] => (at.dead || at.n === HEART ? [cameBy(at)] : SIDES);
/** Where that path leads, and by which side one arrives; null: out of the woods. */
export function leadsTo(at: Lost, side: Side): (Lost & { by: Side; back: boolean }) | null {
  const arrive = (n: number, dead = false) => ({ n, dead, back: false });
  if (at.dead) return { ...arrive(at.n), by: CLEARINGS[at.n]!.dead! };
  if (side === cameBy(at)) return at.n === 0 ? null : { ...arrive(at.n - 1), by: CLEARINGS[at.n - 1]!.on };
  const c = CLEARINGS[at.n]!;
  if (side === c.on) return { ...arrive(at.n + 1), by: facing[side] };
  if (side === c.dead) return { ...arrive(at.n, true), by: facing[side] };
  return { ...arrive(0), by: CLEARINGS[0]!.from, back: true };
}
