import type { Balloon, Bonus } from "./ground";
import { EDGE } from "./ground";
import type { Round, Said } from "./round";

/** What the club tells the pages several times a second: the whole ground each time, so that nothing is ever missing. */
export interface Seen {
  x: number;
  y: number;
  dx: number;
  dy: number;
  a: number;
  out: boolean;
  buoy: boolean;
  safe: number;
  /** Outside: seconds before they may throw again. */
  wait: number;
  most: number;
  reach: number;
  speed: number;
}
export interface State {
  t: number;
  /** One figure a cell. */
  g: string;
  b: Balloon[];
  /** Cell, what lies there. */
  i: [number, Bonus][];
  /** Cell, seconds before it is dry. */
  w: [number, number][];
  p: Seen[];
  /** What has happened since the last one. */
  e: Said[];
}
const cut = (v: number) => Math.round(v * 1000) / 1000;
export const stateOf = (R: Round, said: Said[]): State => ({
  t: cut(R.t),
  g: R.g.join(""),
  b: R.bombs.map((b) => ({ ...b, t: cut(b.t) })),
  i: [...R.items].map(([i, o]) => [i, o.k]),
  w: [...R.wet].filter(([i]) => R.isWet(i)).map(([i, dry]) => [i, cut(dry - R.t)]),
  p: R.ps.map((p) => ({ x: cut(p.x), y: cut(p.y), dx: p.dx, dy: p.dy, a: cut(p.a), out: p.out, buoy: p.buoy, safe: cut(Math.max(0, p.safe)), wait: cut(Math.max(0, p.wait)), most: p.most, reach: p.reach, speed: p.speed })),
  e: said,
});

/** The same, the ground turned: what was across goes down, for a phone held upright. `w`: how wide the ground was. */
export function turned(s: State, w: number): State {
  const h = s.g.length / w;
  const cell = (i: number) => (i % w) * h + ((i / w) | 0);
  return {
    ...s,
    g: Array.from({ length: s.g.length }, (_, j) => s.g[(j % h) * w + ((j / h) | 0)]).join(""),
    b: s.b.map((b) => ({ ...b, x: b.y, y: b.x, ...(b.from ? { from: [b.from[1], b.from[0]] as [number, number] } : {}) })),
    i: s.i.map(([i, k]) => [cell(i), k]),
    w: s.w.map(([i, t]) => [cell(i), t]),
    p: s.p.map((p) => ({ ...p, x: p.y, y: p.x, dx: p.dy, dy: p.dx, a: Math.PI / 2 - p.a })),
    e: s.e.map((e) => ("cells" in e ? { ...e, x: e.y, y: e.x, cells: e.cells.map(([x, y, n]) => [y, x, n]) } : "x" in e ? { ...e, x: e.y, y: e.x } : e)),
  };
}

/** What a page says of its member. `n`: counts what it says; `drop`: the balloons put down since. */
export interface Hand {
  n: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  drop: [number, number][];
  /** The water has just touched them. */
  wet: boolean;
}
const isWay = (v: unknown): v is number => v === 0 || v === 1 || v === -1;
const isPlace = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= EDGE.low && v < 30;
/** Read with care: it comes from outside. */
export function handFrom(raw: unknown): Hand | null {
  if (!raw || typeof raw !== "object") return null;
  const { n, x, y, dx, dy, drop, wet } = raw as Record<string, unknown>;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0 || !isPlace(x) || !isPlace(y) || !isWay(dx) || !isWay(dy)) return null;
  const drops = Array.isArray(drop) ? drop.slice(0, 6) : [];
  if (!drops.every((d): d is [number, number] => Array.isArray(d) && d.length === 2 && d.every((v) => Number.isInteger(v) && isPlace(v)))) return null;
  return { n, x, y, dx, dy, drop: drops, wet: wet === true };
}

export type Terrain = "jardin" | "neige";
export interface Seat {
  /** Null: played by the club. */
  member: string | null;
  name: string;
  look: import("@/modules/village/domain/look").Look;
  crowns: number;
}
export type Phase = "lobby" | "count" | "play" | "end";
/** A game as the pages see it between two rounds, and at each change of who is there. */
export interface Room {
  id: string;
  terrain: Terrain;
  bots: number;
  sharp: boolean;
  phase: Phase;
  /** Those who are there; the ones the club plays come last. */
  seats: Seat[];
  /** Those of the round being played, in the order of its players; empty in the lobby. */
  playing: Seat[];
  /** Before it begins, in milliseconds. */
  wait: number;
  winner: number | null;
}
/** What comes by the line: who is there, or the round (`n`: the last word heard from each). */
export type Told = { id: string } & ({ room: Room; s?: undefined } | { s: State; n: Record<string, number>; room?: undefined });
