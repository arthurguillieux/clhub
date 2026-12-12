import { newMorpion, parseMorpion, playMorpion, winnerOf, type MorpionState } from "./morpion";

/** Dans un duel, celui qui lance le défi est « host », l'invité est « guest ». */
export type Side = "host" | "guest";

export type DuelGame = "morpion";

export const DUEL_GAMES: Record<DuelGame, { name: string; tagline: string }> = {
  morpion: { name: "Morpion", tagline: "Trois pions alignés. Simple, et on y revient." },
};

export const isDuelGame = (g: unknown): g is DuelGame => typeof g === "string" && g in DUEL_GAMES;

export interface MoveResult {
  state: unknown;
  /** La partie est finie avec ce coup. */
  over: boolean;
  /** Le gagnant ; null avec `over` = match nul. */
  winner: Side | null;
}

/** Ce qu'il faut à un jeu pour se jouer en duel : un état de départ et un coup qui change cet état. */
export interface Engine {
  initial(): unknown;
  /** Le coup de `side`, ou null s'il n'est pas permis (pas son tour, case prise, partie finie). */
  apply(state: unknown, move: unknown, side: Side): MoveResult | null;
  /** Qui doit jouer, pour un état donné (null une fois la partie finie). */
  turn(state: unknown): Side | null;
}

const MARK: Record<Side, "X" | "O"> = { host: "X", guest: "O" };

const morpion: Engine = {
  initial: newMorpion,
  turn(raw) {
    const s = parseMorpion(raw);
    return s.over ? null : s.next === "X" ? "host" : "guest";
  },
  apply(raw, move, side) {
    const s: MorpionState = parseMorpion(raw);
    if (s.next !== MARK[side]) return null;
    const next = typeof move === "number" ? playMorpion(s, move) : null;
    if (!next) return null;
    const w = winnerOf(next);
    return { state: next, over: next.over, winner: w ? (w === "X" ? "host" : "guest") : null };
  },
};

export const ENGINES: Record<DuelGame, Engine> = { morpion };
