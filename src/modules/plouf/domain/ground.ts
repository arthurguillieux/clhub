/**
 * « Plouf ! »: a water fight on a ground of cells. What the club and each phone both need to know: where one may walk, and how.
 * Cells: 0 free, 1 a shrub in its pot, 2 a crate, 3 under water. Someone stands at x, y (in cells).
 */
export const FREE = 0;
export const SHRUB = 1;
export const CRATE = 2;
export const FLOODED = 3;
/** The ground as the club knows it; a phone held upright turns it (wire.ts). */
export const WIDE = 13;
export const HIGH = 11;
export const SEATS = 6;
/** Seconds before a balloon bursts, and how long the water stays. */
export const FUSE = 2.3;
export const WET = 0.5;
export const STEP = 1 / 60;
export type Bonus = 0 | 1 | 2 | 3;
/** As far as they go: balloons at a time, reach, pace. Everyone begins with three balloons. */
export const FIRST = { most: 3, reach: 2, speed: 3.5 };
export const TOP = { most: 6, reach: 7, speed: 5.6 };

export interface Balloon {
  id: number;
  x: number;
  y: number;
  /** Seconds left. */
  t: number;
  /** How far it splashes. */
  r: number;
  /** The seat of whoever put it there. */
  by: number;
  /** Thrown from the side: from where. */
  from?: [number, number];
}
export interface Walker {
  x: number;
  y: number;
  /** Which way they go: one of the two is 0. */
  dx: number;
  dy: number;
  /** Which way they look. */
  a: number;
  speed: number;
  /** Soaked: outside, with their towel. */
  out: boolean;
  moves: boolean;
}
const { abs, max, min, round, sign } = Math;

/** Someone who is out walks around the ground, on this line. */
export const EDGE = { low: -1.3, over: 0.3 };

export class Ground {
  g: Uint8Array;
  bombs: Balloon[] = [];
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.g = new Uint8Array(w * h);
  }
  at(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? SHRUB : this.g[y * this.w + x]!;
  }
  bombAt(x: number, y: number): Balloon | undefined {
    return this.bombs.find((b) => b.x === x && b.y === y);
  }
  free(x: number, y: number): boolean {
    return this.at(x, y) === FREE && !this.bombAt(x, y);
  }
  /** Where someone who is out looks: the cell before the first one, and the way in. */
  facing(p: Pick<Walker, "x" | "y">): [x: number, y: number, dx: number, dy: number] {
    if (p.y < -0.5) return [round(p.x), -1, 0, 1];
    if (p.y > this.h - 0.5) return [round(p.x), this.h, 0, -1];
    return p.x < 0 ? [-1, round(p.y), 1, 0] : [this.w, round(p.y), -1, 0];
  }
  walk(p: Walker, dt: number): void {
    const { dx, dy } = p;
    const step = p.speed * dt;
    p.moves = !!(dx || dy);
    if (!p.moves) return;
    p.a = Math.atan2(dx, dy);
    if (p.out) {
      // Round the outside, turning at the corners.
      const X = [EDGE.low, this.w + EDGE.over] as const;
      const Y = [EDGE.low, this.h + EDGE.over] as const;
      if (dx && (p.y <= Y[0] || p.y >= Y[1])) p.x = min(X[1], max(X[0], p.x + dx * step));
      else if (dy && (p.x <= X[0] || p.x >= X[1])) p.y = min(Y[1], max(Y[0], p.y + dy * step));
      return;
    }
    const along = dx ? "x" : "y";
    const across = dx ? "y" : "x";
    const d = dx || dy;
    const ca = round(p[along]);
    const cc = round(p[across]);
    const open = (a: number, c: number) => (dx ? this.free(a, c) : this.free(c, a));
    const off = p[across] - cc;
    if (open(ca + d, cc)) {
      p[across] -= sign(off) * min(abs(off), step);
      if (abs(off) < 0.42) p[along] += d * step;
      return;
    }
    const left = (ca - p[along]) * d;
    if (left > 0) p[along] += d * min(left, step);
    // Against a corner, one slips round it.
    else if (abs(off) > 0.08 && open(ca + d, cc + sign(off)) && open(ca, cc + sign(off))) p[across] += sign(off) * step;
  }
}
