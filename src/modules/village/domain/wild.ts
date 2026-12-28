import { GARDEN, HUT } from "./garden";
import { MEADOW } from "./goats";
import { swell } from "./slopes";
import { cleared, onPlatform, PLATFORM } from "./train";

/**
 * The nature north of the village, where nobody will ever have a plot: a forest and its glade, a pond, a hill from which
 * one sees everything. The same for all, in every season; engine/wild.js draws it.
 */
export type Point = readonly [number, number];

/** Where one can walk, in cells, beyond the village. */
export const WILD = { x0: -12, y0: -46, x1: 52, y1: -6 } as const;
export const GLADE = { x: -2, y: -28, r: 4.6 } as const;
export const POND = { x: 17.5, y: -27, rx: 9.2, ry: 7.2 } as const;
export const HILL = { x: 40, y: -28, r: 11, top: 3.4 } as const;
/** The boards that go out over the water: its cells. */
export const JETTY: Point[] = [-20, -21, -22, -23, -24, -25].map((y) => [17, y]);
/** The boat tied to it. */
export const BOAT = { x0: 18.75, x1: 19.85, y0: -23.6, y1: -21.2 } as const;

/** The paths, from one bend to the next: from each road of the village, and all the way round. */
export const PATHS: Point[][] = [
  [[11.6, -7.5], [11.2, -11], [6.5, -15], [1.5, -19.5], [-0.8, -24]],
  [[11.6, -10], [15, -14.5], [17.5, -18.2], [24.5, -18.6], [30.5, -21], [35.5, -23.6], [38.8, -26.8]],
  [[30.6, -7.5], [30.8, -12], [29.4, -17], [30.5, -21]],
  [[0.8, -30.5], [5.5, -34.2], [12.5, -35.6], [20, -35.6], [27.6, -32.6], [29.4, -25.5], [30.5, -21]],
  // To the crossing of the station.
  [[5.5, -34.2], [1.5, -35.2], [-2.5, -37.2]],
];
/** What lives or lies there, off the paths. */
export const DENS = { fox: [6, -26], hedgehog: [-5, -25], owl: [-5, -32] } as const satisfies Record<string, Point>;

/** A curve through these points, one every half cell or so. */
export function along(points: Point[]): Point[] {
  const out: Point[] = [];
  points.slice(0, -1).forEach((b, i) => {
    const a = points[i - 1] ?? b,
      c = points[i + 1]!,
      d = points[i + 2] ?? c;
    const n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) * 2));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  });
  out.push(points.at(-1)!);
  return out;
}
export const WALKS: Point[][] = PATHS.map(along);

/** How high the ground is there: the hill, gently, and flat at its top. */
export function rise(x: number, y: number): number {
  if (onPlatform(x, y)) return PLATFORM.z;
  const d = Math.hypot(x - HILL.x, y - HILL.y);
  // Under the trees of the west, the first slopes of the hills behind.
  if (d >= HILL.r) return swell(x, y);
  const u = Math.max(0, (d - 2) / (HILL.r - 2));
  return HILL.top * (0.5 + 0.5 * Math.cos(u * Math.PI));
}

const inPond = (x: number, y: number, more = 0) => ((x - POND.x) / (POND.rx + more)) ** 2 + ((y - POND.y) / (POND.ry + more)) ** 2 < 1;
/** One can't walk on the water, except on the jetty; on the ice, one can. */
export const wet = (x: number, y: number) => inPond(x + 0.5, y + 0.5, 0.2) && !JETTY.some((c) => c[0] === x && c[1] === y);

export interface Tree {
  x: number;
  y: number;
  /** Its size, and a number for its shape and colour. */
  s: number;
  i: number;
}
/** The trees: close together in the forest, scattered elsewhere, and never between the eye (to the south-east) and a path. */
export const TREES: Tree[] = (() => {
  let seed = 4177;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const all: Tree[] = [];
  const walks = WALKS.flat();
  const clears = [...Object.values(DENS)];
  const hides = (x: number, y: number) =>
    [0, 1, 2, 3].some((k) => {
      const [u, v] = [x - k, y - k];
      return (
        [GARDEN, HUT, MEADOW].some((r) => u > r.x0 - 1 && u < r.x1 + 1 && v > r.y0 - 1 && v < r.y1 + 1) ||
        walks.some((p) => Math.hypot(p[0] - u, p[1] - v) < 1.35) ||
        clears.some((p) => Math.hypot(p[0] - u, p[1] - v) < 1.7) ||
        Math.hypot(u - GLADE.x, v - GLADE.y) < GLADE.r ||
        inPond(u, v, 1.2) ||
        (k < 3 && cleared(u, v)) ||
        Math.hypot(u - HILL.x, v - HILL.y) < HILL.r - 1.5
      );
    });
  for (let i = 0; i < 3000; i++) {
    const x = WILD.x0 + 0.6 + dice() * (WILD.x1 - WILD.x0 - 1.2),
      y = WILD.y0 + 0.6 + dice() * (WILD.y1 - WILD.y0 - 5),
      s = 1 + dice() * 0.75,
      forest = x < 10 && y < -12;
    if (!forest && dice() > 0.16) continue;
    if (hides(x, y) || all.some((t) => Math.hypot(t.x - x, t.y - y) < (forest ? 1.75 : 2.6))) continue;
    all.push({ x, y, s, i });
  }
  return all;
})();
/** The cells of the trees, « x,y »: one can walk through them, but nobody is sent there. */
export const treeCells = (): string[] => TREES.map((t) => `${Math.floor(t.x)},${Math.floor(t.y)}`);
/** The cells nobody walks through. `frozen`: the pond is ice. */
export function wildBlocks(frozen: boolean): string[] {
  const out: string[] = [];
  out.push("-3,-29", "-2,-29", "-3,-28", "-2,-28", `${Math.floor(DENS.owl[0])},${Math.floor(DENS.owl[1])}`);
  // The boat, on the water as in the ice.
  for (let y = -24; y < -21; y++) out.push(`18,${y}`, `19,${y}`);
  if (!frozen) for (let x = 7; x < 29; x++) for (let y = -36; y < -18; y++) if (wet(x, y)) out.push(`${x},${y}`);
  return out;
}
export const inWild = (x: number, y: number) => x >= WILD.x0 && x < WILD.x1 && y >= WILD.y0 && y < WILD.y1;

/** The places one goes to: their name, and where one stands. */
export const PLACES = [
  { n: "La clairière", at: [-1, -25], x: GLADE.x, y: GLADE.y, z: 2.6 },
  { n: "La mare", at: [17, -21], x: POND.x, y: POND.y, z: 1.6 },
  { n: "La gare d'Illumis", at: [6, -41], x: 6.2, y: -43.5, z: 7.2 },
  { n: "La colline", at: [39, -27], x: HILL.x, y: HILL.y, z: HILL.top + 2.4 },
] as const;
