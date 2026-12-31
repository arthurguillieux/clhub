import { FREE, FUSE, FLOODED, Ground, HIGH, WIDE, type Balloon, type Bonus, type Walker } from "./ground";
import type { Said } from "./round";
import { turned, type Hand, type State } from "./wire";

/**
 * A round as one page shows it. Its own member obeys at once; the others go on the way they were going until the club says where
 * they are, and glide there; balloons and water are the club's.
 */
export interface Shown extends Walker {
  buoy: boolean;
  safe: number;
  wait: number;
  most: number;
  reach: number;
  /** What is left to glide after a correction. */
  ex: number;
  ey: number;
}
export type Held = Balloon & { age: number };
const { abs, hypot, max, round } = Math;
/** Farther than this from what the club says, and for that long: the club is right. */
const FAR = 1.3;
const FAR_FOR = 0.5;

export class View extends Ground {
  t = 0;
  ps: Shown[] = [];
  declare bombs: Held[];
  items = new Map<number, { k: Bonus; at: number }>();
  /** Cell → when it is dry. */
  wet = new Map<number, number>();
  /** Cell → when the water took it. */
  risen = new Map<number, number>();
  over = false;
  winner: number | null = null;
  said: Said[] = [];
  /** My balloons the club hasn't confirmed: said in which message. */
  private mine: (Held & { n: number })[] = [];
  private drops: [number, number][] = [];
  private soaked = false;
  private told = -9;
  private lost = 0;
  private n = 0;
  private started = false;

  /** `me`: my seat, -1 when I only watch; `tall`: a phone held upright. */
  constructor(
    readonly me: number,
    readonly tall: boolean,
  ) {
    super(tall ? HIGH : WIDE, tall ? WIDE : HIGH);
  }
  get mySelf(): Shown | null {
    return this.ps[this.me] ?? null;
  }
  take(raw: State, ack = 0): void {
    const s = this.tall ? turned(raw, WIDE) : raw;
    const first = !this.started;
    // An answer that took longer on its way than the next one.
    if (!first && s.t < this.t - 1.5) return;
    this.started = true;
    this.t = s.t;
    for (let i = 0; i < s.g.length; i++) {
      const v = Number(s.g[i]);
      if (v === FLOODED && this.g[i] !== FLOODED && !first) this.risen.set(i, s.t);
      this.g[i] = v;
    }
    this.mine = this.mine.filter((b) => b.n > ack && !s.b.some((o) => o.x === b.x && o.y === b.y));
    const before = this.bombs;
    this.bombs = [...s.b.map((b) => ({ ...b, age: before.find((o) => o.x === b.x && o.y === b.y && !!o.from === !!b.from)?.age ?? (first ? 1 : 0) })), ...this.mine];
    this.items = new Map(s.i.map(([i, k]) => [i, { k, at: this.items.get(i)?.at ?? (first ? s.t - 1 : s.t) }]));
    this.wet = new Map(s.w.map(([i, left]) => [i, s.t + left]));
    s.p.forEach((q, i) => {
      const p = this.ps[i];
      if (!p) return void (this.ps[i] = { ...q, moves: false, ex: 0, ey: 0 });
      const { x, y, dx, dy, a, ...rest } = q;
      const falls = rest.out && !p.out;
      Object.assign(p, rest);
      const own = i === this.me;
      if (own && !falls) {
        this.lost = hypot(p.x - x, p.y - y) > FAR ? this.lost : 0;
        return;
      }
      if (!own) Object.assign(p, { dx, dy, a });
      // Soaked: one flies to the side, the picture sees to it.
      const near = !falls && hypot(p.x - x, p.y - y) < 2.5;
      [p.ex, p.ey] = near ? [p.x + p.ex - x, p.y + p.ey - y] : [0, 0];
      [p.x, p.y] = [x, y];
    });
    this.said.push(...s.e);
    for (const e of s.e) if (e.k === "end") [this.over, this.winner] = [true, e.p];
    this.club = this.me >= 0 ? s.p[this.me]! : null;
  }
  private club: { x: number; y: number } | null = null;

  /** Between two words from the club. */
  step(dt: number): void {
    this.t += dt;
    for (const b of this.bombs) {
      b.t = max(0, b.t - dt);
      b.age += dt;
    }
    for (const p of this.ps) {
      if (!this.over) this.walk(p, dt);
      const k = Math.exp(-dt * 12);
      p.ex *= k;
      p.ey *= k;
      p.safe = max(0, p.safe - dt);
      p.wait = max(0, p.wait - dt);
    }
    const p = this.mySelf;
    if (!p || this.over) return;
    if (this.club && hypot(p.x - this.club.x, p.y - this.club.y) > FAR && (this.lost += dt) > FAR_FOR) {
      [p.ex, p.ey] = [p.x + p.ex - this.club.x, p.y + p.ey - this.club.y];
      [p.x, p.y] = [this.club.x, this.club.y];
      this.lost = 0;
    }
    const i = round(p.y) * this.w + round(p.x);
    if (!p.out && p.safe <= 0 && ((this.wet.get(i) ?? -1) > this.t || this.g[i] === FLOODED) && this.t - this.told > 0.3) {
      this.soaked = true;
      this.told = this.t;
    }
  }
  /** Which way my member goes: of the two asked for, the one that is open. */
  steer(x: number, y: number): void {
    const p = this.mySelf;
    if (!p) return;
    if (hypot(x, y) < 0.3) return void ([p.dx, p.dy] = [0, 0]);
    const h: [number, number] = [Math.sign(x), 0];
    const v: [number, number] = [0, Math.sign(y)];
    const [cx, cy] = [round(p.x), round(p.y)];
    const first = abs(abs(x) - abs(y)) < 0.25 ? (this.was === "h" ? [v, h] : [h, v]) : abs(x) > abs(y) ? [h, v] : [v, h];
    const can = ([a, b]: [number, number]) => p.out || this.free(cx + a, cy + b) || abs(a ? p.x - cx : p.y - cy) > 0.1;
    const both = abs(x) > 0.3 && abs(y) > 0.3;
    const d = both && !can(first[0]!) ? first[1]! : first[0]!;
    [p.dx, p.dy] = d;
    if (hypot(p.x - cx, p.y - cy) < 0.12) this.was = d[0] ? "h" : "v";
  }
  private was = "";
  /** A balloon at my feet, or thrown from the side. False: not now. */
  drop(): boolean {
    const p = this.mySelf;
    if (!p || this.over) return false;
    const cell: [number, number] = [round(p.x), round(p.y)];
    if (p.out) {
      if (p.wait > 0) return false;
      this.drops.push([max(0, cell[0]), max(0, cell[1])]);
      return true;
    }
    if (this.at(...cell) !== FREE || this.bombAt(...cell) || this.bombs.filter((b) => b.by === this.me && !b.from).length >= p.most) return false;
    const b = { id: -1, x: cell[0], y: cell[1], t: FUSE, r: p.reach, by: this.me, age: 0, n: Infinity };
    this.mine.push(b);
    this.bombs.push(b);
    this.drops.push(cell);
    return true;
  }
  /** Something that can't wait? */
  get pressing(): boolean {
    return this.soaked || this.drops.length > 0;
  }
  /** What to say to the club now. */
  hand(now = Date.now()): Hand | null {
    const p = this.mySelf;
    if (!p) return null;
    const n = (this.n = max(this.n + 1, now));
    for (const b of this.mine) if (b.n === Infinity) b.n = n;
    const h: Hand = { n, x: p.x, y: p.y, dx: p.dx, dy: p.dy, drop: this.drops.splice(0, 6), wet: this.soaked };
    this.soaked = false;
    return this.tall ? { ...h, x: h.y, y: h.x, dx: h.dy, dy: h.dx, drop: h.drop.map(([a, b]) => [b, a]) } : h;
  }
}
