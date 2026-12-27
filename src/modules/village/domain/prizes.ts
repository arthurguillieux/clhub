import type { Where } from "./edit";
import type { SiteKey } from "./sites";

/** What a member has done, whenever it was: what is won stays won, even once the crown is lost. */
export interface Feats {
  /** Arcade games they were first at one day, on the podium of one day, and have tried. */
  crowns: string[];
  podiums: string[];
  games: string[];
  badges: number;
  /** They brought back the sword of the Lost Woods. */
  sword: boolean;
}
interface Prize {
  where: Where;
  k: string;
  /** How far they are, out of how many. */
  of: number;
  done: (f: Feats) => number;
  how: string;
  /** Only shown once that place is open (domain/sites.ts), or to who leads the works. */
  site?: SiteKey;
}

/** What the arcade and the badges bring for the house. To add one: here, in the catalogue (`prize`) and in engine/prizes.js. */
export const PRIZES: Prize[] = [
  { where: "in", k: "neon", of: 3, done: (f) => f.games.length, how: "Essaie 3 jeux de la borne d'arcade" },
  { where: "in", k: "juke", of: 8, done: (f) => f.games.length, how: "Essaie 8 jeux de la borne d'arcade" },
  { where: "in", k: "facettes", of: 1, done: (f) => f.podiums.length, how: "Monte sur le podium d'un jeu" },
  { where: "in", k: "trone", of: 1, done: (f) => f.crowns.length, how: "Prends la couronne d'or d'un jeu" },
  { where: "in", k: "lave", of: 3, done: (f) => f.badges, how: "Gagne 3 badges" },
  { where: "in", k: "telescope", of: 8, done: (f) => f.badges, how: "Gagne 8 badges" },
  { where: "out", k: "fontaine", of: 3, done: (f) => f.podiums.length, how: "Monte sur le podium de 3 jeux" },
  { where: "out", k: "dindonor", of: 1, done: (f) => +f.podiums.includes("dindon"), how: "Monte sur le podium de la Course du Dindon" },
  { where: "out", k: "lampions", of: 5, done: (f) => f.badges, how: "Gagne 5 badges" },
  { where: "out", k: "fusee", of: 3, done: (f) => f.crowns.length, how: "Prends la couronne d'or de 3 jeux" },
  { where: "in", k: "epee", of: 1, done: (f) => +f.sword, how: "Trouve l'épée des Bois perdus", site: "bois" },
  { where: "out", k: "epee", of: 1, done: (f) => +f.sword, how: "Trouve l'épée des Bois perdus", site: "bois" },
];
/** How far a home is on each prize (« in:trone »): what one of its people won is for the whole house. */
export type Progress = Record<string, number>;
export const prizeKey = (where: string, k: string) => `${where}:${k}`;
export const isWon = (p: Prize, progress: Progress | null) => (progress?.[prizeKey(p.where, p.k)] ?? 0) >= p.of;
export const prizeOf = (where: Where, k: string) => PRIZES.find((p) => p.where === where && p.k === k);

/** Reads every score in the order they were made: who was first, who was on a podium, at that moment. `low`: the games where less is better. */
export function featsFrom(scores: { game: string; memberId: string; score: number }[], low: (game: string) => boolean): Map<string, Omit<Feats, "badges" | "sword">> {
  const out = new Map<string, Omit<Feats, "badges" | "sword">>();
  const boards = new Map<string, Map<string, number>>();
  const add = (list: string[], game: string) => void (list.includes(game) || list.push(game));
  for (const { game, memberId, score } of scores) {
    if (!out.has(memberId)) out.set(memberId, { crowns: [], podiums: [], games: [] });
    const mine = out.get(memberId)!;
    if (!boards.has(game)) boards.set(game, new Map());
    const board = boards.get(game)!;
    add(mine.games, game);
    const value = low(game) ? -score : score;
    if (value <= (board.get(memberId) ?? -Infinity)) continue;
    board.set(memberId, value);
    // Whoever made the same score before stays ahead.
    const ahead = [...board].filter(([id, v]) => id !== memberId && v >= value).length;
    if (ahead < 3) add(mine.podiums, game);
    if (!ahead) add(mine.crowns, game);
  }
  return out;
}
