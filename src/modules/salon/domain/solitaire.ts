/**
 * Klondike, the solitaire everyone knows: seven piles, four foundations, a stock to draw from. Pure rules, no screen.
 * A game is a state; every move gives a new one (or null when it is not allowed), so undoing is keeping the old one.
 */
export type Suit = 0 | 1 | 2 | 3; // ♠ ♥ ♦ ♣
export const SUITS = ["♠", "♥", "♦", "♣"] as const;
export const SUIT_NAMES = ["pique", "cœur", "carreau", "trèfle"] as const;
export const isRed = (s: Suit) => s === 1 || s === 2;
export const RANK_LABELS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "V", "D", "R"] as const;
export const RANK_NAMES = ["", "as", "2", "3", "4", "5", "6", "7", "8", "9", "10", "valet", "dame", "roi"] as const;

export interface Card {
  s: Suit;
  /** 1 (ace) to 13 (king). */
  r: number;
}
export interface TCard extends Card {
  up: boolean;
}

export interface Game {
  seed: number;
  /** 1 or 3 cards drawn at a time. */
  draw: 1 | 3;
  tableau: TCard[][];
  /** foundations[s] holds suit s, from the ace up. */
  foundations: Card[][];
  /** The face-down stock: the card to draw is the last one. */
  stock: Card[];
  /** The face-up waste: the card in play is the last one. */
  waste: Card[];
}

export type Src = { k: "waste" } | { k: "tab"; p: number; i: number } | { k: "found"; f: number };
export type Dst = { k: "tab"; p: number } | { k: "found"; f: number };

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const freshDeck = (): Card[] => ([0, 1, 2, 3] as Suit[]).flatMap((s) => Array.from({ length: 13 }, (_, k) => ({ s, r: k + 1 })));

/** A new deal: the same seed always gives the same cards. */
export function deal(seed: number, draw: 1 | 3 = 1): Game {
  const deck = freshDeck();
  const rand = rng(seed);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  const tableau: TCard[][] = [];
  let k = 0;
  for (let p = 0; p < 7; p++) {
    const pile: TCard[] = [];
    for (let i = 0; i <= p; i++) pile.push({ ...deck[k++]!, up: i === p });
    tableau.push(pile);
  }
  return { seed, draw, tableau, foundations: [[], [], [], []], stock: deck.slice(k), waste: [] };
}

const top = <T,>(a: T[]): T | undefined => a[a.length - 1];

/** A card goes on a pile of the tableau: a king on an empty pile, otherwise one rank lower and the other colour. */
export function fitsTableau(card: Card, pile: TCard[]): boolean {
  const t = top(pile);
  if (!t) return card.r === 13;
  return t.up && t.r === card.r + 1 && isRed(t.s) !== isRed(card.s);
}

/** A card goes on its foundation: the ace first, then each rank in turn. */
export const fitsFoundation = (card: Card, found: Card[]): boolean => card.r === found.length + 1 && card.s === (found[0]?.s ?? card.s);

/** The card(s) a source lifts: the waste's top, a foundation's top, or a pile from a face-up card down to the bottom. */
export function lifted(g: Game, src: Src): Card[] | null {
  if (src.k === "waste") {
    const c = top(g.waste);
    return c ? [c] : null;
  }
  if (src.k === "found") {
    const c = top(g.foundations[src.f] ?? []);
    return c ? [c] : null;
  }
  const pile = g.tableau[src.p];
  const c = pile?.[src.i];
  if (!pile || !c || !c.up) return null;
  return pile.slice(src.i).map(({ s, r }) => ({ s, r }));
}

/** Plays a move, or returns null when the rules do not allow it. */
export function move(g: Game, src: Src, dst: Dst): Game | null {
  const cards = lifted(g, src);
  if (!cards) return null;
  if (dst.k === "found") {
    if (cards.length !== 1) return null;
    const f = g.foundations[dst.f];
    if (!f || cards[0]!.s !== dst.f || !fitsFoundation(cards[0]!, f)) return null;
  } else {
    const pile = g.tableau[dst.p];
    if (!pile || (src.k === "tab" && src.p === dst.p) || !fitsTableau(cards[0]!, pile)) return null;
  }

  // Take the cards from where they were…
  let tableau = g.tableau;
  let foundations = g.foundations;
  let waste = g.waste;
  if (src.k === "waste") waste = waste.slice(0, -1);
  else if (src.k === "found") foundations = foundations.map((f, i) => (i === src.f ? f.slice(0, -1) : f));
  else {
    tableau = tableau.map((pile, i) => {
      if (i !== src.p) return pile;
      const rest = pile.slice(0, src.i);
      const last = top(rest);
      return last && !last.up ? [...rest.slice(0, -1), { ...last, up: true }] : rest;
    });
  }
  // …and put them down.
  if (dst.k === "found") foundations = foundations.map((f, i) => (i === dst.f ? [...f, cards[0]!] : f));
  else tableau = tableau.map((pile, i) => (i === dst.p ? [...pile, ...cards.map((c) => ({ ...c, up: true }))] : pile));
  return { ...g, tableau, foundations, waste };
}

/** A tap on the stock: draw one or three cards onto the waste; with the stock empty, the waste turns back into the stock. */
export function drawStock(g: Game): Game | null {
  if (g.stock.length === 0) {
    if (g.waste.length === 0) return null;
    return { ...g, stock: [...g.waste].reverse(), waste: [] };
  }
  const n = Math.min(g.draw, g.stock.length);
  const taken = g.stock.slice(-n).reverse();
  return { ...g, stock: g.stock.slice(0, -n), waste: [...g.waste, ...taken] };
}

/** Every place a lifted card could go, to light them up. */
export function destinations(g: Game, src: Src): Dst[] {
  const cards = lifted(g, src);
  if (!cards) return [];
  const out: Dst[] = [];
  for (let f = 0; f < 4; f++) if (move(g, src, { k: "found", f })) out.push({ k: "found", f });
  for (let p = 0; p < 7; p++) if (move(g, src, { k: "tab", p })) out.push({ k: "tab", p });
  return out;
}

/** The quick move (a double tap): up to a foundation when the card can go there. */
export function autoUp(g: Game, src: Src): Game | null {
  const cards = lifted(g, src);
  if (!cards || cards.length !== 1) return null;
  return move(g, src, { k: "found", f: cards[0]!.s });
}

export const isWon = (g: Game): boolean => g.foundations.every((f) => f.length === 13);

/** Nothing is face down any more and nothing is left to draw: the rest is a matter of going up. */
export const canFinish = (g: Game): boolean => !isWon(g) && g.stock.length === 0 && g.waste.length === 0 && g.tableau.every((p) => p.every((c) => c.up));

/** One step of « Tout monter »: the first card, anywhere, that can go to its foundation. */
export function finishStep(g: Game): Game | null {
  for (let p = 0; p < 7; p++) {
    const pile = g.tableau[p]!;
    if (pile.length) {
      const next = autoUp(g, { k: "tab", p, i: pile.length - 1 });
      if (next) return next;
    }
  }
  return autoUp(g, { k: "waste" });
}

/** True when there is still something to do: a move, or a card to draw. Used to say « plus de coups » kindly. */
export function hasMoves(g: Game): boolean {
  if (g.stock.length > 0 || g.waste.length > 0) {
    // Drawing can always change something while the stock turns; stop only if a full tour would change nothing (rare, left to the player).
    return true;
  }
  const srcs: Src[] = [];
  g.tableau.forEach((pile, p) => pile.forEach((c, i) => c.up && srcs.push({ k: "tab", p, i })));
  g.foundations.forEach((_, f) => srcs.push({ k: "found", f }));
  return srcs.some((s) => destinations(g, s).length > 0);
}

/** What the phone kept, read back with distrust (a bad value starts a new deal). */
export function readGame(raw: unknown, fallbackSeed: number): Game {
  const bad = () => deal(fallbackSeed);
  if (typeof raw !== "object" || raw === null) return bad();
  const o = raw as Partial<Game>;
  if (!Array.isArray(o.tableau) || o.tableau.length !== 7 || !Array.isArray(o.foundations) || o.foundations.length !== 4 || !Array.isArray(o.stock) || !Array.isArray(o.waste)) return bad();
  const all: Card[] = [...o.tableau.flat(), ...o.foundations.flat(), ...o.stock, ...o.waste] as Card[];
  const ok = all.length === 52 && all.every((c) => c && Number.isInteger(c.s) && c.s >= 0 && c.s <= 3 && Number.isInteger(c.r) && c.r >= 1 && c.r <= 13) && new Set(all.map((c) => c.s * 13 + c.r)).size === 52;
  if (!ok) return bad();
  return { seed: typeof o.seed === "number" ? o.seed : fallbackSeed, draw: o.draw === 3 ? 3 : 1, tableau: o.tableau as TCard[][], foundations: o.foundations as Card[][], stock: o.stock, waste: o.waste };
}
