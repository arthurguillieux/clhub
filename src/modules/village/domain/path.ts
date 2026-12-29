import { garden } from "./catalog";
import { deckAt, doorstep, houseShapes, partsOf, shapeOf, takenOutside, type Cell, type House } from "./house";
import { PLOT } from "./lots";
import { overlaps, slimmer, type Shape } from "./shape";

/**
 * The slabs from the front door to the gate. They go around what stands in the garden, and make way for it: where one
 * would run under the edge of a terrace, it is moved a little, or smaller, or left out. But an arch one walks beneath
 * is put down on the path as it is: the path doesn't move for it. Pure.
 */
export type Slab = Shape;

const SIDE: [number, number] = [0.72, 0.68];
/** Where a slab may go in its cell: in the middle first. */
const NUDGES = [0, 0.13, 0.24].flatMap((far) => (far ? [[1, 0], [0, 1], [-1, 0], [0, -1], [0.7, 0.7], [-0.7, 0.7], [-0.7, -0.7], [0.7, -0.7]] : [[0, 0]]).map(([x, y]) => [x! * far, y! * far] as const));
const inPlot = ([x, y]: Cell) => x >= 0 && y >= 0 && x < PLOT && y < PLOT;
const key = (c: Cell) => c.join();
/** The same as a number: far quicker to look up. */
const id = ([x, y]: Cell) => (x + 8) * 64 + y + 8;
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** What touches the ground: feet rather than what they carry. */
export const footings = (h: Pick<House, "yard">): Shape[] => h.yard.flatMap((o) => (garden(o.k)?.flat ? [shapeOf(o)] : partsOf(o).filter((p) => p.from < 0.12).map(({ x, y, w, d, r }) => ({ x, y, w, d, r }))));

export function slabsOf(whole: House, gate: Cell): Slab[] {
  const h = { ...whole, yard: whole.yard.filter((o) => !garden(o.k)?.feet) };
  const around = [...footings(h), ...houseShapes(h)].map((s) => slimmer(s, 0.03));
  const place = ([x, y]: Cell, n: number): Slab | null => {
    // On a terrace, one walks on its boards.
    if (deckAt(h, x + 0.5, y + 0.5)) return null;
    for (const size of [1, 0.72])
      for (const [dx, dy] of NUDGES) {
        const slab = { x: x + 0.5 + dx, y: y + 0.5 + dy, w: SIDE[0] * size, d: SIDE[1] * size, r: n * 0.13 };
        if (!around.some((s) => overlaps(s, slab))) return slab;
      }
    return null;
  };
  const shut = takenOutside(h, gate);
  const start = doorstep(h)[0];
  const open = new Set([key(gate), ...doorstep(h).map(key)]);
  // Looked at again and again: whether one may walk there, and what it costs, is worked out once for each cell.
  const steps = new Map<number, number>();
  const step = (c: Cell): number => {
    const known = steps.get(id(c));
    if (known) return known;
    const slab = { x: c[0] + 0.5, y: c[1] + 0.5, w: SIDE[0], d: SIDE[1], r: 0 };
    const is = !inPlot(c) || (shut.has(key(c)) && !open.has(key(c))) ? Infinity : around.some((s) => overlaps(s, slab)) ? 3 : 1;
    steps.set(id(c), is);
    return is;
  };
  // The shortest way, unless a small detour finds clear ground.
  const cost = new Map([[id(start), 0]]);
  const from = new Map<number, Cell>();
  const queue: Cell[] = [start];
  while (queue.length) {
    queue.sort((a, b) => cost.get(id(a))! - cost.get(id(b))!);
    const a = queue.shift()!;
    if (id(a) === id(gate)) break;
    for (const [dx, dy] of WAYS) {
      const c: Cell = [a[0] + dx, a[1] + dy];
      const at = cost.get(id(a))! + step(c);
      if (at >= (cost.get(id(c)) ?? Infinity)) continue;
      cost.set(id(c), at);
      from.set(id(c), a);
      if (!queue.some((q) => id(q) === id(c))) queue.push(c);
    }
  }
  const way: Cell[] = [];
  if (from.has(id(gate))) for (let c: Cell | undefined = gate; c; c = from.get(id(c))) way.unshift(c);
  else way.push(start);
  return way.map(place).filter((s) => !!s);
}

/** The letterbox: on the line of the fence, beside the gate, where nothing of the garden can stand. */
export const letterboxOf = (gate: Cell): [number, number] => [gate[0] - 0.5, gate[1] ? PLOT + 0.1 : -0.1];
