import { CRATE, FREE, FUSE, WET, type Balloon } from "./ground";
import { FLOOD, RISE, WAYS, type Player, type Round } from "./round";

/** Those the club plays: they keep dry first, then open crates and look for the others. */
const { abs, hypot, max, min, round, sign } = Math;

/** When each cell gets wet, chains included; `extra`: if that one were there too. */
export function danger(R: Round, extra?: Omit<Balloon, "id">): Float32Array {
  const { w, h } = R;
  const D = new Float32Array(w * h).fill(Infinity);
  const all = [...R.bombs.map((b) => ({ ...b })), ...(extra ? [{ id: 0, ...extra }] : [])];
  const cells = (b: Balloon) => {
    const l: [number, number][] = [[b.x, b.y]];
    for (const [u, v] of WAYS)
      for (let n = 1; n <= b.r; n++) {
        const [x, y] = [b.x + u * n, b.y + v * n];
        if (R.at(x, y) !== FREE) break;
        l.push([x, y]);
        if (all.some((o) => o !== b && o.x === x && o.y === y)) break;
      }
    return l;
  };
  for (let turn = 0; turn < 3; turn++) for (const b of all) for (const [x, y] of cells(b)) for (const o of all) if (o !== b && o.x === x && o.y === y) o.t = min(o.t, b.t);
  for (const b of all) for (const [x, y] of cells(b)) D[y * w + x] = min(D[y * w + x]!, b.t);
  for (const i of R.wet.keys()) if (R.isWet(i)) D[i] = 0;
  if (R.t > FLOOD - 3) for (let k = R.flooded; k < min(R.spiral.length, R.flooded + 14); k++) D[R.spiral[k]!] = min(D[R.spiral[k]!]!, (k - R.flooded) * RISE + max(0, FLOOD - R.t));
  return D;
}
type Ways = Map<number, { n: number; by: number }>;
/** Where they can get to, dry: for each cell, how many steps and which one before. */
function reach(R: Round, p: Player, D: Float32Array, margin: number): Ways {
  const from = round(p.y) * R.w + round(p.x);
  const seen: Ways = new Map([[from, { n: 0, by: -1 }]]);
  const queue = [from];
  for (const i of queue) {
    const n = seen.get(i)!.n + 1;
    for (const [u, v] of WAYS) {
      const [x, y] = [(i % R.w) + u, ((i / R.w) | 0) + v];
      const j = y * R.w + x;
      if (!R.free(x, y) || seen.has(j)) continue;
      const [come, go, d] = [(n - 0.6) / p.speed, (n + 0.7) / p.speed, D[j]!];
      if (d !== Infinity && go > d - margin && come < d + WET + margin * 0.5) continue;
      seen.set(j, { n, by: i });
      queue.push(j);
    }
  }
  return seen;
}
const arrived = (R: Round, p: Player) => hypot(p.x - (p.path[0]! % R.w), p.y - ((p.path[0]! / R.w) | 0)) < 0.09;
function follow(R: Round, p: Player): void {
  if (p.out) return;
  while (p.path.length && arrived(R, p)) p.path.shift();
  const i = p.path[0];
  // Nowhere to go: in the middle of the cell, out of the way of what comes past.
  const [x, y] = i == null ? [round(p.x) - p.x, round(p.y) - p.y] : [(i % R.w) - p.x, ((i / R.w) | 0) - p.y];
  if (i == null) [p.dx, p.dy] = abs(x) > 0.09 ? [sign(x), 0] : abs(y) > 0.09 ? [0, sign(y)] : [0, 0];
  else [p.dx, p.dy] = abs(x) > abs(y) ? [sign(x), 0] : [0, sign(y)];
}
function go(R: Round, p: Player, ways: Ways, to: number | null): void {
  p.path = [];
  for (let i = to; i != null && (ways.get(i)?.by ?? -1) >= 0; i = ways.get(i)!.by) p.path.unshift(i);
  follow(R, p);
}
export function decide(R: Round, p: Player, dt: number): void {
  const { w } = R;
  if ((p.think -= dt) > 0 && !(p.path.length && arrived(R, p))) return follow(R, p);
  const easy = p.bot === 1;
  p.think = easy ? 0.3 : 0.12;
  if (p.out) {
    // Along the side, then a throw when someone is in front.
    const [x, y, u] = R.facing(p);
    const prey = R.ps.some((q) => !q.out && (u ? abs(q.y - y) < 0.6 : abs(q.x - x) < 0.6));
    if (p.wait <= 0 && prey) {
      p.dx = p.dy = 0;
      R.act(p);
    } else if (R.rnd() < 0.12 || !(p.dx || p.dy)) {
      const s = R.rnd() < 0.5 ? 1 : -1;
      [p.dx, p.dy] = u ? [0, s] : [s, 0];
    }
    return;
  }
  const here = round(p.y) * w + round(p.x);
  const D = danger(R);
  // Nobody judges a balloon right every time: they come too close now and then, the easy ones more often.
  const margin = R.rnd() < (easy ? 0.22 : 0.05) ? -0.3 : easy ? 0.1 : 0.2;
  const ways = reach(R, p, D, margin);
  let best: number | null = null;
  let top = -Infinity;
  const better = (v: number, i: number) => {
    if (v > top) [top, best] = [v, i];
  };
  if (D[here] !== Infinity) {
    for (const [i, s] of ways) if (D[i] === Infinity) better(-s.n + (R.items.has(i) ? 2 : 0), i);
    // Nowhere to go: as late as possible.
    if (best == null) for (const [i] of ways) better(D[i]!, i);
    return go(R, p, ways, best);
  }
  const mine = R.bombs.filter((b) => b.by === p.i && !b.from).length;
  const foes = R.ps.filter((q) => !q.out && q !== p);
  const isAt = (q: Player, x: number, y: number) => round(q.x) === x && round(q.y) === y;
  const worth = (i: number) => {
    const [x, y] = [i % w, (i / w) | 0];
    let v = foes.some((q) => isAt(q, x, y)) ? 4 : 0;
    for (const [a, b] of WAYS)
      for (let n = 1; n <= p.reach; n++) {
        const c = R.at(x + a * n, y + b * n);
        if (c === CRATE) v += 2;
        if (c !== FREE) break;
        if (foes.some((q) => isAt(q, x + a * n, y + b * n))) v += easy ? 1.5 : 5 - n * 0.4;
      }
    return v;
  };
  // Three at once from the start: the easy ones keep to one, unless they have found more.
  const holds = mine < p.most - (easy ? 2 : 0);
  for (const [i, s] of ways) {
    if (D[i] !== Infinity) continue;
    const nearest = foes.reduce((m, f) => min(m, abs(f.x - (i % w)) + abs(f.y - ((i / w) | 0))), 99);
    better(-s.n * 0.55 + R.rnd() * 0.5 + (R.items.has(i) ? 7 : 0) + (holds ? worth(i) : 0) - nearest * (easy ? 0.08 : 0.35), i);
  }
  // Someone near with nowhere left to go, were a balloon put here: the sharp ones see it.
  const corners = () => {
    const near = foes.filter((q) => abs(q.x - p.x) + abs(q.y - p.y) < 6);
    if (easy || !holds || !near.length) return false;
    const after = danger(R, { x: here % w, y: (here / w) | 0, t: FUSE, r: p.reach, by: p.i });
    return near.some((q) => after[round(q.y) * w + round(q.x)] !== Infinity && ![...reach(R, q, after, 0).keys()].some((i) => after[i] === Infinity));
  };
  if ((best === here || corners()) && holds && worth(here) > 0 && !(easy && R.rnd() < 0.35)) {
    const after = danger(R, { x: here % w, y: (here / w) | 0, t: FUSE, r: p.reach, by: p.i });
    if ([...reach(R, p, after, max(0, margin) + 0.1).keys()].some((i) => after[i] === Infinity)) {
      R.act(p);
      p.think = 0;
      p.path = [];
      return;
    }
  }
  go(R, p, ways, best);
}
