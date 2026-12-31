import { CRATE, EDGE, FIRST, FLOODED, FREE, FUSE, Ground, SHRUB, STEP, TOP, WET, type Balloon, type Bonus, type Walker } from "./ground";
import { decide } from "./players";

/**
 * A round, as the club runs it: the same start and the same gestures give the same round. Nobody is ever « dead »: soaked, they go
 * and stand outside, from where they throw a balloon now and then.
 */
/** Seconds before the fountain overflows, then for each cell the water takes; and between two throws from the side. */
export const FLOOD = 55;
export const RISE = 0.34;
export const EDGE_WAIT = 4.5;
/** Someone at the end of a slow line has that long to say that the water touched them, before the club says it for them. */
const DOUBT = 0.32;
/** How long after the water has gone a page may still say it touched someone. */
const LATE = 0.45;
export const HOMES = (w: number, h: number): [number, number][] => [[0, 0], [w - 1, h - 1], [w - 1, 0], [0, h - 1], [(w - 1) / 2, 0], [(w - 1) / 2, h - 1]];
export const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Played by the club: 0 no one's (a member), 1 easy, 2 sharp. */
export type Bot = 0 | 1 | 2;

export interface Player extends Walker {
  i: number;
  bot: Bot;
  most: number;
  reach: number;
  buoy: boolean;
  /** Seconds during which nothing wets them; before they may throw again. */
  safe: number;
  wait: number;
  /** How long the water has been on them, unsaid by their page. */
  under: number;
  think: number;
  path: number[];
}
/** What has just happened, for the ears and the eyes. `p`: a seat. */
export type Said =
  | { k: "drop" | "throw" | "buoy" | "soaked"; p: number }
  | { k: "bonus"; p: number; b: Bonus }
  | { k: "crate" | "rise"; x: number; y: number }
  /** `cells`: x, y, how far from the balloon. */
  | { k: "burst"; x: number; y: number; cells: [number, number, number][] }
  | { k: "flood" }
  | { k: "end"; p: number | null };

const { abs, hypot, imul, max, min, round } = Math;
export function dice(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = imul(s ^ (s >>> 15), 1 | s);
    t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Round extends Ground {
  t = 0;
  ps: Player[];
  /** Cell → when it is dry again. */
  wet = new Map<number, number>();
  items = new Map<number, { k: Bonus; at: number }>();
  said: Said[] = [];
  /** When it ended; 0: it goes on. */
  over = 0;
  winner: number | null = null;
  rnd: () => number;
  private hidden = new Map<number, Bonus>();
  spiral: number[] = [];
  flooded = 0;
  private ids = 0;

  constructor(w: number, h: number, seed: number, bots: Bot[]) {
    super(w, h);
    this.rnd = dice(seed);
    const homes = HOMES(w, h);
    this.ps = bots.map((bot, i) => ({ i, bot, x: homes[i]![0], y: homes[i]![1], dx: 0, dy: 0, a: homes[i]![1] ? Math.PI : 0, ...FIRST, buoy: false, safe: 0, out: false, wait: 0, under: 0, moves: false, think: this.rnd() * 0.3, path: [] }));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const room = homes.some(([a, b]) => abs(a - x) + abs(b - y) < 3);
        this.g[y * w + x] = x % 2 && y % 2 ? SHRUB : !room && this.rnd() < 0.74 ? CRATE : FREE;
      }
    // Under which crates something waits, decided at once.
    this.g.forEach((v, i) => {
      if (v === CRATE && this.rnd() < 0.36) this.hidden.set(i, ([0, 0, 1, 1, 1, 2, 2, 3, 3] as const)[(this.rnd() * 9) | 0]!);
    });
    // The fountain overflows from the outside in.
    for (let k = 0; k < min(w, h) / 2; k++) {
      for (let x = k; x < w - k; x++) this.spiral.push(k * w + x);
      for (let y = k + 1; y < h - k; y++) this.spiral.push(y * w + w - 1 - k);
      for (let x = w - 2 - k; x >= k; x--) this.spiral.push((h - 1 - k) * w + x);
      for (let y = h - 2 - k; y > k; y--) this.spiral.push(y * w + k);
    }
  }
  private put(b: Omit<Balloon, "id">) {
    this.bombs.push({ id: ++this.ids, ...b });
  }
  isWet(i: number, late = 0): boolean {
    return (this.wet.get(i) ?? -1) > this.t - late;
  }

  /** Their hand: a balloon at their feet (or in the cell where their page saw them), or thrown from outside. */
  act(p: Player, cell?: [number, number]): boolean {
    if (this.over) return false;
    if (p.out) {
      if (p.wait > 0) return false;
      const [x, y, u, v] = this.facing(p);
      for (let n = 2; n < max(this.w, this.h); n++) {
        const [a, b] = [x + u * n, y + v * n];
        if (a < 0 || b < 0 || a >= this.w || b >= this.h) break;
        if (!this.free(a, b)) continue;
        this.put({ x: a, y: b, t: FUSE, r: 2, by: p.i, from: [p.x, p.y] });
        p.wait = EDGE_WAIT;
        this.said.push({ k: "throw", p: p.i });
        return true;
      }
      return false;
    }
    const [x, y] = cell ?? [round(p.x), round(p.y)];
    if (hypot(x - p.x, y - p.y) > 1.6 || !this.free(x, y) || this.bombs.filter((b) => b.by === p.i && !b.from).length >= p.most) return false;
    this.put({ x, y, t: FUSE, r: p.reach, by: p.i });
    this.said.push({ k: "drop", p: p.i });
    return true;
  }
  /** Their page says the water has just touched them. Believed when there was water about. */
  touched(p: Player): void {
    if (this.over || p.out || p.safe > 0) return;
    const near = [...this.wet].some(([i, dry]) => dry > this.t - LATE && hypot((i % this.w) - p.x, ((i / this.w) | 0) - p.y) < 1.6);
    const deep = WAYS.some(([u, v]) => this.at(round(p.x) + u, round(p.y) + v) === FLOODED) || this.at(round(p.x), round(p.y)) === FLOODED;
    if (near || deep) this.splashed(p);
  }
  private burst(b: Balloon) {
    this.bombs.splice(this.bombs.indexOf(b), 1);
    const cells: [number, number, number][] = [[b.x, b.y, 0]];
    const chain: Balloon[] = [];
    this.wet.set(b.y * this.w + b.x, this.t + WET);
    for (const [u, v] of WAYS)
      for (let n = 1; n <= b.r; n++) {
        const [x, y] = [b.x + u * n, b.y + v * n];
        const what = this.at(x, y);
        if (what === SHRUB || what === FLOODED) break;
        const i = y * this.w + x;
        this.wet.set(i, this.t + WET);
        cells.push([x, y, n]);
        if (what === CRATE) {
          this.g[i] = FREE;
          this.said.push({ k: "crate", x, y });
          if (this.hidden.has(i)) this.items.set(i, { k: this.hidden.get(i)!, at: this.t });
          break;
        }
        if ((this.items.get(i)?.at ?? Infinity) < this.t - 0.05) this.items.delete(i);
        const other = this.bombAt(x, y);
        if (other) {
          chain.push(other);
          break;
        }
      }
    this.said.push({ k: "burst", x: b.x, y: b.y, cells });
    for (const o of chain) if (this.bombs.includes(o)) this.burst(o);
  }
  private rise() {
    const n = Math.floor((this.t - FLOOD) / RISE);
    for (; this.flooded <= n && this.flooded < this.spiral.length; this.flooded++) {
      const i = this.spiral[this.flooded]!;
      if (!this.flooded) this.said.push({ k: "flood" });
      this.g[i] = FLOODED;
      this.items.delete(i);
      this.bombs = this.bombs.filter((b) => b.y * this.w + b.x !== i);
      this.said.push({ k: "rise", x: i % this.w, y: (i / this.w) | 0 });
    }
  }
  step(dt = STEP): void {
    this.t += dt;
    for (const p of this.ps) {
      p.wait -= dt;
      p.safe -= dt;
      if (p.bot && !this.over) decide(this, p, dt);
      this.walk(p, dt);
    }
    for (const b of [...this.bombs]) if (this.bombs.includes(b) && (b.t -= dt) <= 0) this.burst(b);
    for (const [i, dry] of this.wet) if (dry < this.t - LATE) this.wet.delete(i);
    if (!this.over) this.rise();
    for (const p of this.ps) {
      if (p.out) continue;
      const i = round(p.y) * this.w + round(p.x);
      const found = this.items.get(i);
      if (found) {
        this.items.delete(i);
        if (found.k === 0) p.most = min(TOP.most, p.most + 1);
        if (found.k === 1) p.reach = min(TOP.reach, p.reach + 1);
        if (found.k === 2) p.speed = min(TOP.speed, p.speed + 0.45);
        if (found.k === 3) p.buoy = true;
        this.said.push({ k: "bonus", p: p.i, b: found.k });
      }
      if (this.over) continue;
      if (!((this.isWet(i) && p.safe <= 0) || this.g[i] === FLOODED)) p.under = 0;
      else if (p.bot || (p.under += dt) > DOUBT) this.splashed(p);
    }
    const dry = this.ps.filter((p) => !p.out);
    if (!this.over && dry.length < 2) {
      this.over = this.t;
      this.winner = dry[0]?.i ?? null;
      this.said.push({ k: "end", p: this.winner });
    }
  }
  private splashed(p: Player) {
    p.under = 0;
    if (p.buoy && this.at(round(p.x), round(p.y)) !== FLOODED) {
      p.buoy = false;
      p.safe = 1.6;
      this.said.push({ k: "buoy", p: p.i });
    } else this.soak(p);
  }
  /** Out: to the nearest side. */
  soak(p: Player): void {
    if (p.out) return;
    Object.assign(p, { out: true, wait: 2, path: [], buoy: false });
    this.said.push({ k: "soaked", p: p.i });
    const { w, h } = this;
    const d = [p.x, w - 1 - p.x, p.y, h - 1 - p.y];
    const k = d.indexOf(min(...d));
    if (k < 2) p.x = k ? w + EDGE.over : EDGE.low;
    else p.y = k === 3 ? h + EDGE.over : EDGE.low;
  }
  /** Where a page says its member is: believed if they could have walked there since (`since`, in seconds). */
  placed(p: Player, x: number, y: number, dx: number, dy: number, since: number): void {
    const far = hypot(x - p.x, y - p.y) > p.speed * (since + 0.15) * 1.3 + 0.35;
    const edge = x === EDGE.low || y === EDGE.low || x === this.w + EDGE.over || y === this.h + EDGE.over;
    const stands = p.out ? edge && x >= EDGE.low && y >= EDGE.low && x <= this.w + EDGE.over && y <= this.h + EDGE.over : [FREE, FLOODED].includes(this.at(round(x), round(y)));
    if (!far && stands) [p.x, p.y] = [x, y];
    [p.dx, p.dy] = [dx, dx ? 0 : dy];
    if (dx || dy) p.a = Math.atan2(p.dx, p.dy);
  }
}
