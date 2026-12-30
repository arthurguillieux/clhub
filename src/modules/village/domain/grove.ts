import { doorstep, houseCells, takenOutside, yardCellsOf, type Cell, type House } from "./house";
import { diceOf } from "./look";
import { lots, PLOT, ROAD, STEP, WAYS, type Lot } from "./lots";

/**
 * A wood of one's own: the plot beside a house, kept free of any other, where trees grow; they come up to the walls of
 * the house, wherever its garden leaves room.
 */
export const SIDES = { est: [1, 0], ouest: [-1, 0], nord: [0, -1], sud: [0, 1] } as const;
export type Side = keyof typeof SIDES;
export const isSide = (v: unknown): v is Side => typeof v === "string" && Object.hasOwn(SIDES, v);

/** The plot that lies on that side; to the east, one more than those where houses go. */
export function besideOf(lot: Lot, side: Side): Lot {
  const [dx, dy] = SIDES[side];
  return { x: lot.x + dx * STEP, y: lot.y + dy * STEP };
}
const EAST_MOST = 70;
const same = (a: Lot, b: Lot) => a.x === b.x && a.y === b.y;
/** The sides where nothing stands: not the Agora, nor `taken`, nor beyond the edges of the village. */
export const openSides = (lot: Lot, taken: Lot[]): Side[] =>
  (Object.keys(SIDES) as Side[]).filter((side) => {
    const l = besideOf(lot, side);
    return l.x >= -25 && l.x <= EAST_MOST && l.y >= -6 && !same(l, { x: 13, y: 13 }) && !taken.some((t) => same(t, l));
  });
/** Its number among the plots one may settle on; none for the one further east. */
export function numberOf(lot: Lot): number | null {
  const n = lots(120).findIndex((l) => same(l, lot));
  return n < 0 ? null : n;
}
/** The plots the woods keep, by their number: nobody settles there. */
export const keptByWoods = (homes: { lot: Lot; wood: Side | null }[]): number[] => homes.flatMap((h) => (h.wood ? (numberOf(besideOf(h.lot, h.wood)) ?? []) : []));

export interface Tree {
  x: number;
  y: number;
  /** Its height, about; a fir, or a round one; its shade. */
  s: number;
  fir: boolean;
  c: number;
}
export interface Grove {
  /** Among the trees of the wood, and around the house. */
  wood: Tree[];
  garden: Tree[];
  /** The glade in the middle of the wood. */
  glade: [number, number];
}
/** How far apart they stand: in the wood, in the garden. */
const APART = { wood: 2.25, garden: 2.1 };
const GLADE = 2.6;

/** Every tree, seen from the corner of the house's plot. `others`: the plots where someone lives; `roads`: the first of the three cells of each road that runs east to west. */
export function groveOf(h: House, gate: Cell, lot: Lot, side: Side, others: Lot[], roads: number[], seed: number): Grove {
  const wood = besideOf({ x: 0, y: 0 }, side),
    [dx, dy] = SIDES[side],
    glade: [number, number] = [wood.x + PLOT / 2, wood.y + PLOT / 2],
    dice = diceOf(seed + 77),
    r = () => dice(1000) / 1000;
  // What the garden holds, whatever lies flat on it too, and a way to the door.
  const busy = [...takenOutside(h, gate)].map((k) => k.split(",").map(Number) as Cell).concat(h.yard.flatMap(yardCellsOf), houseCells(h));
  const [door] = doorstep(h);
  for (let i = 0; i <= 12; i++) busy.push([gate[0] + 0.5 + ((door[0] - gate[0] - 0.5) * i) / 12, gate[1] + ((door[1] - gate[1]) * i) / 12]);
  const free = (x: number, y: number) => busy.every(([a, b]) => Math.hypot(a + 0.5 - x, b + 0.5 - y) > 1.35);
  const onRoad = (x: number, y: number) =>
    WAYS.some((a) => x + lot.x > a - 0.9 && x + lot.x < a + ROAD + 0.9) || roads.some((a) => y + lot.y > a - 0.9 && y + lot.y < a + ROAD + 0.9);
  const within = (x: number, y: number, l: Lot, off: number) => x > l.x - off && y > l.y - off && x < l.x + PLOT + off && y < l.y + PLOT + off;
  const next = others.filter((o) => !same(o, lot)).map((o) => ({ x: o.x - lot.x, y: o.y - lot.y })).concat({ x: 13 - lot.x, y: 13 - lot.y });
  /** The path from the garden to the glade winds a little. */
  const onPath = (x: number, y: number) => {
    const along = (x - PLOT / 2) * dx + (y - PLOT / 2) * dy,
      across = (x - PLOT / 2) * dy + (y - PLOT / 2) * dx;
    return along > 0 && along < STEP && Math.abs(across - Math.sin(along * 0.55) * 1.1) < 1.15;
  };
  const out: Grove = { wood: [], garden: [], glade };
  const plant = (to: Tree[], apart: number, x0: number, y0: number, x1: number, y1: number, ok: (x: number, y: number) => boolean, size: () => number) => {
    for (let j = 0, y = y0; y < y1; j++, y += apart * 0.87)
      for (let x = x0 + (j % 2) * (apart / 2); x < x1; x += apart) {
        const u = x + (r() - 0.5) * 0.9,
          v = y + (r() - 0.5) * 0.8,
          tree = { x: Math.round(u * 100) / 100, y: Math.round(v * 100) / 100, s: Math.round(size() * 100) / 100, fir: r() < 0.55, c: dice(3) };
        if (v + lot.y < -6.6 || onRoad(u, v) || onPath(u, v) || next.some((l) => within(u, v, l, 0.9)) || !ok(u, v)) continue;
        to.push(tree);
      }
  };
  const own = { x: 0, y: 0 };
  plant(out.garden, APART.garden, 0.8, 0.8, PLOT - 0.5, PLOT - 0.5, (x, y) => within(x, y, own, -0.6) && free(x, y), () => 0.8 + r() * 0.5);
  // All around both plots, and between them.
  plant(
    out.wood,
    APART.wood,
    Math.min(0, wood.x) - 2.4,
    Math.min(0, wood.y) - 2.4,
    Math.max(0, wood.x) + PLOT + 2.4,
    Math.max(0, wood.y) + PLOT + 2.4,
    (x, y) => !within(x, y, own, 0.8) && Math.hypot(x - glade[0], y - glade[1]) > GLADE,
    () => 1.1 + r() * 0.85,
  );
  return out;
}
