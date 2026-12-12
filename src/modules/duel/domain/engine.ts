import { newMorpion, parseMorpion, playMorpion, winnerOf } from "./morpion";
import { canAct as navalCanAct, newNaval, other, parseNaval, playNaval, viewNaval } from "./naval";

/** Dans un duel, celui qui lance le défi est « host », l'invité est « guest ». */
export type Side = "host" | "guest";

export type DuelGame = "morpion" | "bataille";

export const DUEL_GAMES: Record<DuelGame, { name: string; /** « au morpion », « à la bataille navale » */ at: string; tagline: string }> = {
  morpion: { name: "Morpion", at: "au morpion", tagline: "Trois pions alignés. Simple, et on y revient." },
  bataille: { name: "Bataille navale", at: "à la bataille navale", tagline: "Chacun cache sa flotte, puis on tire à l'aveugle. Premier à tout couler." },
};

export const isDuelGame = (g: unknown): g is DuelGame => typeof g === "string" && g in DUEL_GAMES;

export interface MoveResult {
  state: unknown;
  /** La partie est finie avec ce coup. */
  over: boolean;
  /** Le gagnant ; null avec `over` = match nul. */
  winner: Side | null;
}

/** Ce qu'il faut à un jeu pour se jouer en duel. */
export interface Engine {
  initial(): unknown;
  /** Ce côté peut-il jouer maintenant ? (Parfois les deux à la fois, par exemple quand chacun place sa flotte.) */
  canAct(state: unknown, side: Side): boolean;
  /** Le coup de `side`, ou null s'il n'est pas permis (pas son tour, case prise, partie finie). */
  apply(state: unknown, move: unknown, side: Side): MoveResult | null;
  /** Ce que `side` a le droit de voir de la partie : jamais l'état entier si le jeu a des secrets. */
  view(state: unknown, side: Side): unknown;
  /** La partie telle qu'elle est quand `loser` abandonne : finie, pour que tout se dévoile. */
  concede(state: unknown, loser: Side): unknown;
}

const MARK: Record<Side, "X" | "O"> = { host: "X", guest: "O" };

const morpion: Engine = {
  initial: newMorpion,
  canAct(raw, side) {
    const s = parseMorpion(raw);
    return !s.over && s.next === MARK[side];
  },
  apply(raw, move, side) {
    const s = parseMorpion(raw);
    if (s.over || s.next !== MARK[side]) return null;
    const next = typeof move === "number" ? playMorpion(s, move) : null;
    if (!next) return null;
    const w = winnerOf(next);
    return { state: next, over: next.over, winner: w ? (w === "X" ? "host" : "guest") : null };
  },
  view: (raw) => parseMorpion(raw),
  concede: (raw) => ({ ...parseMorpion(raw), over: true }),
};

const bataille: Engine = {
  initial: newNaval,
  canAct: (raw, side) => navalCanAct(parseNaval(raw), side),
  apply(raw, move, side) {
    const next = playNaval(parseNaval(raw), move, side);
    if (!next) return null;
    return { state: next, over: next.phase === "over", winner: next.winner };
  },
  view: (raw, side) => viewNaval(parseNaval(raw), side),
  concede: (raw, loser) => ({ ...parseNaval(raw), phase: "over", winner: other(loser) }),
};

export const ENGINES: Record<DuelGame, Engine> = { morpion, bataille };

/** Celui qui doit jouer quand il n'y en a qu'un (sinon null : personne, ou les deux à la fois). */
export function soleActor(engine: Engine, state: unknown): Side | null {
  const who = (["host", "guest"] as const).filter((s) => engine.canAct(state, s));
  return who.length === 1 ? who[0]! : null;
}

export { other };
