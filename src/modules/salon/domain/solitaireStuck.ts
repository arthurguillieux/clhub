import { isWon, type Game } from "./solitaire";

/**
 * Is there still a way forward? Every position one can reach is looked at, the whole stock included, for one that
 * turns a face-down card or sends one more card up. Without either, the game can't be won: moving cards around, or
 * taking them down again, changes nothing. « unknown » when there is too much to look at: then the player isn't told anything.
 */
export type Outlook = "alive" | "stuck" | "unknown";

/** The most positions looked at. */
const MAX_POSITIONS = 40_000;
/** A pause every so many positions, so that the page stays smooth. */
const SLICE = 100;

/** A position, small: cards are numbers (suit × 13 + rank), the stock and the waste one row in the order they are drawn. */
interface Position {
  /** The face-up run of each pile; `down`: face-down cards lie under it. */
  piles: { down: boolean; run: number[] }[];
  /** How many cards on each foundation. */
  up: number[];
  row: number[];
  /** How many cards of the row are on the waste. */
  drawn: number;
}

const suit = (c: number) => Math.floor((c - 1) / 13);
const rank = (c: number) => ((c - 1) % 13) + 1;
const red = (c: number) => suit(c) === 1 || suit(c) === 2;
const fits = (c: number, run: number[]) => {
  const last = run[run.length - 1];
  return last === undefined ? rank(c) === 13 : rank(last) === rank(c) + 1 && red(last) !== red(c);
};
const total = (up: number[]) => up.reduce((a, b) => a + b, 0);

/** The places in the row whose card can be brought to the top of the waste, by drawing and turning the waste over at will. */
function within(p: Position, draw: number): number[] {
  const n = p.row.length;
  const out = new Set<number>();
  for (const from of [p.drawn, 0]) for (let k = from; ; k = Math.min(k + draw, n)) {
    if (k > 0) out.add(k - 1);
    if (k >= n) break;
  }
  return [...out];
}

/** Two positions that offer the same have the same key: the order of the piles doesn't matter, nor the stock's place when it changes nothing. */
function keyOf(p: Position, draw: number): string {
  const text = (cards: number[]) => String.fromCharCode(...cards.map((c) => c + 64));
  const place = p.drawn % draw === 0 || p.drawn === p.row.length ? 0 : p.drawn;
  return `${p.piles.map((x) => (x.down ? "!" : ".") + text(x.run)).sort().join("/")}|${p.up.join()}|${text(p.row)}|${place}`;
}

/** The search itself, in slices: it pauses at each `yield`, and returns what it found. */
export function* lookAhead(g: Game, max = MAX_POSITIONS): Generator<void, Outlook> {
  if (isWon(g)) return "alive";
  const num = (c: { s: number; r: number }) => c.s * 13 + c.r;
  const start: Position = {
    piles: g.tableau.map((pile) => ({ down: pile.some((c) => !c.up), run: pile.filter((c) => c.up).map(num) })),
    up: g.foundations.map((f) => f.length),
    row: [...g.waste, ...[...g.stock].reverse()].map(num),
    drawn: g.waste.length,
  };
  const goal = total(start.up);
  const seen = new Set([keyOf(start, g.draw)]);
  const queue = [start];
  const add = (p: Position) => {
    const key = keyOf(p, g.draw);
    if (seen.has(key)) return;
    seen.add(key);
    queue.push(p);
  };

  for (let at = 0; at < queue.length; at++) {
    if (seen.size > max) return "unknown";
    if (at % SLICE === SLICE - 1) yield;
    const p = queue[at]!;
    const goesUp = (c: number) => p.up[suit(c)] === rank(c) - 1;
    const raised = (c: number) => p.up.map((n, s) => (s === suit(c) ? n + 1 : n));
    const onto = (piles: Position["piles"], to: number, cards: number[]) => piles.map((x, i) => (i === to ? { down: x.down, run: [...x.run, ...cards] } : x));

    // From the stock and the waste.
    for (const i of within(p, g.draw)) {
      const c = p.row[i]!;
      const rest = { row: p.row.filter((_, k) => k !== i), drawn: i };
      if (goesUp(c)) {
        if (total(p.up) + 1 > goal) return "alive";
        add({ piles: p.piles, up: raised(c), ...rest });
      }
      p.piles.forEach((x, to) => {
        if (fits(c, x.run)) add({ piles: onto(p.piles, to, [c]), up: p.up, ...rest });
      });
    }

    p.piles.forEach((from, a) => {
      // The last card up.
      const last = from.run[from.run.length - 1];
      if (last !== undefined && goesUp(last) && !(from.down && from.run.length === 1)) add({ ...p, piles: p.piles.map((x, i) => (i === a ? { down: x.down, run: x.run.slice(0, -1) } : x)), up: raised(last) });
    });
    for (let a = 0; a < p.piles.length; a++) {
      const from = p.piles[a]!;
      const last = from.run[from.run.length - 1];
      if (last !== undefined && goesUp(last) && (total(p.up) + 1 > goal || (from.down && from.run.length === 1))) return "alive";
      // A run onto another pile.
      for (let i = 0; i < from.run.length; i++) {
        for (let b = 0; b < p.piles.length; b++) {
          const to = p.piles[b]!;
          if (a === b || !fits(from.run[i]!, to.run)) continue;
          if (i === 0 && from.down) return "alive";
          if (i === 0 && to.run.length === 0) continue; // a king from one empty place to another
          add({ ...p, piles: onto(p.piles, b, from.run.slice(i)).map((x, k) => (k === a ? { down: x.down, run: x.run.slice(0, i) } : x)) });
        }
      }
    }
    // A card down from its foundation (an ace would help nothing there).
    p.up.forEach((n, s) => {
      if (n < 2) return;
      const c = s * 13 + n;
      p.piles.forEach((x, to) => {
        if (fits(c, x.run)) add({ ...p, piles: onto(p.piles, to, [c]), up: p.up.map((m, k) => (k === s ? m - 1 : m)) });
      });
    });
  }
  return "stuck";
}

/** The answer in one go (for the tests). */
export function outlook(g: Game, max?: number): Outlook {
  const it = lookAhead(g, max);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}
