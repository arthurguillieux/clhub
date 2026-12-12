/**
 * Perudo (le « dé menteur »), de 2 à 4 joueurs. Chacun a cinq dés qu'il lance en secret sous son gobelet. À son tour,
 * on annonce « au moins N dés de la valeur V sur toute la table » en surenchérissant sur l'annonce précédente, ou on
 * la conteste. Les as (1) sont des jokers : ils comptent pour n'importe quelle valeur, sauf quand on annonce des as.
 *
 *   - « Dudo ! » : on pense que l'annonce est fausse. On compte tous les dés. S'il y en a assez, celui qui conteste perd
 *     un dé ; sinon c'est l'auteur de l'annonce.
 *   - « Calza ! » : on pense que l'annonce est EXACTE. Si c'est le cas, on gagne un dé (cinq au plus) ; sinon on en perd un.
 *   - Qui perd la manche ouvre la suivante (ou, s'il est éliminé, le joueur suivant). Sans dé, on est éliminé ; le dernier
 *     joueur en vie gagne.
 *
 * Les places (« seats ») vont de 0 à seats - 1 dans l'ordre de la table ; on joue dans le sens croissant.
 */
export const START_DICE = 5;
export const MAX_SEATS = 4;
export const MIN_SEATS = 2;

export interface Bid {
  qty: number;
  face: number;
}

export interface Reveal {
  kind: "dudo" | "calza";
  round: number;
  caller: number;
  bidder: number;
  bid: Bid;
  /** Combien de dés comptent pour cette annonce (les as comptent, sauf si on annonçait des as). */
  count: number;
  /** Les dés de tout le monde, dévoilés. */
  dice: number[][];
  /** L'annonce était-elle juste (dudo : au moins N ; calza : exactement N) ? */
  correct: boolean;
  /** Qui perd un dé, qui en gagne un. */
  loser: number | null;
  gainer: number | null;
}

export interface PerudoState {
  seats: number;
  /** Les dés de chaque place ; un tableau vide = éliminé (ou parti). */
  dice: number[][];
  turn: number;
  bid: (Bid & { seat: number }) | null;
  round: number;
  last: Reveal | null;
  over: boolean;
  winner: number | null;
}

export type PerudoMove = { t: "bid"; qty: number; face: number } | { t: "dudo" } | { t: "calza" };

export type Rng = () => number;

const roll = (n: number, rng: Rng) => Array.from({ length: n }, () => 1 + Math.floor(rng() * 6));
export const alive = (s: PerudoState, seat: number) => (s.dice[seat]?.length ?? 0) > 0;
export const total = (s: PerudoState) => s.dice.reduce((n, d) => n + d.length, 0);

/** La place suivante encore en vie après `from` (en tournant), ou null s'il n'y en a pas d'autre. */
export function nextAlive(s: PerudoState, from: number): number | null {
  for (let k = 1; k <= s.seats; k++) {
    const seat = (from + k) % s.seats;
    if (alive(s, seat)) return seat;
  }
  return null;
}

export function newPerudo(seats: number, rng: Rng = Math.random): PerudoState {
  const n = Math.min(MAX_SEATS, Math.max(MIN_SEATS, Math.floor(seats)));
  return { seats: n, dice: Array.from({ length: n }, () => roll(START_DICE, rng)), turn: 0, bid: null, round: 1, last: null, over: false, winner: null };
}

/** Les dés de la table qui comptent pour `face` : les as sont jokers, sauf pour une annonce d'as. */
export function countFace(dice: number[][], face: number): number {
  let n = 0;
  for (const d of dice) for (const v of d) if (v === face || (face !== 1 && v === 1)) n++;
  return n;
}

/** Une annonce est-elle permise après `prev` (null = première annonce de la manche), avec `max` dés sur la table ? */
export function validBid(prev: Bid | null, next: Bid, max: number): boolean {
  const { qty, face } = next;
  if (!Number.isInteger(qty) || !Number.isInteger(face) || qty < 1 || qty > max || face < 1 || face > 6) return false;
  if (!prev) return face !== 1; // on n'ouvre pas la manche sur des as
  if (prev.face !== 1 && face !== 1) return qty > prev.qty || (qty === prev.qty && face > prev.face);
  if (prev.face !== 1 && face === 1) return qty >= Math.ceil(prev.qty / 2); // passer aux as : la moitié suffit
  if (prev.face === 1 && face !== 1) return qty >= prev.qty * 2 + 1; // revenir des as : le double, plus un
  return qty > prev.qty; // as sur as
}

/**
 * L'annonce la plus sage après `prev` : la plus petite surenchère sur des valeurs ordinaires (ou sur des as, si on
 * vient d'en annoncer). Null quand il n'y a plus rien à annoncer : on ne peut plus que contester.
 */
export function minimumBid(prev: Bid | null, max: number): Bid | null {
  const passes = prev?.face === 1 ? [[1], [2, 3, 4, 5, 6]] : [[2, 3, 4, 5, 6], [1]];
  for (const faces of passes) for (let qty = 1; qty <= max; qty++) for (const face of faces) if (validBid(prev, { qty, face }, max)) return { qty, face };
  return null;
}

export const canAct = (s: PerudoState, seat: number) => !s.over && s.turn === seat && alive(s, seat);

/** Une nouvelle manche : tout le monde relance ses dés, `starter` ouvre. S'il ne reste qu'un joueur, la partie est finie. */
function nextRound(s: PerudoState, starter: number | null, rng: Rng): PerudoState {
  const left = s.dice.map((_, i) => i).filter((i) => alive(s, i));
  if (left.length <= 1 || starter === null) return { ...s, over: true, winner: left[0] ?? null, bid: null };
  return { ...s, dice: s.dice.map((d) => (d.length ? roll(d.length, rng) : [])), bid: null, turn: starter, round: s.round + 1 };
}

/** Un coup d'une place : une annonce, un dudo ou un calza. Null s'il n'est pas permis. */
export function playPerudo(s: PerudoState, move: unknown, seat: number, rng: Rng = Math.random): PerudoState | null {
  if (!canAct(s, seat) || typeof move !== "object" || move === null) return null;
  const m = move as { t?: unknown; qty?: unknown; face?: unknown };
  if (m.t === "bid") {
    const next = { qty: m.qty as number, face: m.face as number };
    if (!validBid(s.bid, next, total(s))) return null;
    return { ...s, bid: { seat, ...next }, turn: nextAlive(s, seat) ?? seat };
  }
  if ((m.t === "dudo" || m.t === "calza") && s.bid) {
    const bid = { qty: s.bid.qty, face: s.bid.face };
    const count = countFace(s.dice, bid.face);
    const dice = s.dice.map((d) => [...d]);
    const base = { kind: m.t, round: s.round, caller: seat, bidder: s.bid.seat, bid, count, dice } as const;
    let loser: number | null = null;
    let gainer: number | null = null;
    let correct: boolean;
    if (m.t === "dudo") {
      correct = count >= bid.qty; // l'annonce tenait : celui qui conteste a tort
      loser = correct ? seat : s.bid.seat;
    } else {
      correct = count === bid.qty;
      if (correct) gainer = seat;
      else loser = seat;
    }
    const after = s.dice.map((d, i) => (i === loser ? d.slice(1) : i === gainer && d.length < START_DICE ? [...d, 1] : d));
    const stepped: PerudoState = { ...s, dice: after, last: { ...base, correct, loser, gainer } };
    const starter = loser !== null ? (alive(stepped, loser) ? loser : nextAlive(stepped, loser)) : seat;
    return nextRound(stepped, starter, rng);
  }
  return null;
}

/** Une place quitte la table : ses dés disparaissent et on repart sur une nouvelle manche. */
export function leavePerudo(s: PerudoState, seat: number, rng: Rng = Math.random): PerudoState | null {
  if (s.over || !alive(s, seat)) return null;
  const gone: PerudoState = { ...s, dice: s.dice.map((d, i) => (i === seat ? [] : d)) };
  return nextRound(gone, nextAlive(gone, seat), rng);
}

/** Ce que voit une place : ses dés, le nombre de dés des autres, et la dernière manche dévoilée. Jamais les dés des autres. */
export interface PerudoView {
  seats: number;
  seat: number;
  round: number;
  turn: number;
  bid: PerudoState["bid"];
  myDice: number[];
  counts: number[];
  total: number;
  last: Reveal | null;
  over: boolean;
  winner: number | null;
  /** C'est à moi de jouer. */
  myTurn: boolean;
  /** Je peux encore surenchérir (sinon : contester seulement). */
  canRaise: boolean;
}

export function viewPerudo(s: PerudoState, seat: number): PerudoView {
  const max = total(s);
  return {
    seats: s.seats,
    seat,
    round: s.round,
    turn: s.turn,
    bid: s.bid,
    myDice: s.dice[seat] ?? [],
    counts: s.dice.map((d) => d.length),
    total: max,
    last: s.last,
    over: s.over,
    winner: s.winner,
    myTurn: canAct(s, seat),
    canRaise: minimumBid(s.bid, max) !== null,
  };
}

/** Un état abîmé ou inconnu : on ne devine pas, on renvoie null et l'appelant décide. */
export function parsePerudo(raw: unknown): PerudoState | null {
  const s = raw as Partial<PerudoState> | null;
  if (!s || typeof s.seats !== "number" || s.seats < MIN_SEATS || s.seats > MAX_SEATS || !Array.isArray(s.dice) || s.dice.length !== s.seats) return null;
  const ok = s.dice.every((d) => Array.isArray(d) && d.length <= START_DICE && d.every((v) => Number.isInteger(v) && v >= 1 && v <= 6));
  if (!ok || typeof s.turn !== "number" || typeof s.round !== "number") return null;
  return s as PerudoState;
}
