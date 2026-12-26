import type { Festivity } from "./domain/catalog";
import type { House } from "./domain/house";
import type { Look } from "./domain/look";

export type Season = "noel" | "nye" | "hall" | "janv" | "ete";
/** Who may see the village: nobody, the admins (to try it), or the whole club. */
export type VillageMode = "closed" | "admins" | "open";

export interface VillageKid {
  id: string;
  /** Their first name; « Le fils », « La fille » when the parents left it empty. */
  name: string;
  named: boolean;
  baby: boolean;
  look: Look;
  mine: boolean;
}

export interface VillageHome {
  /** The household's id, or the member's. */
  id: string;
  members: string[];
  /** Which plot it stands on (domain/lots.ts). */
  plot: number;
  house: House;
  /** How many times the house was saved: sent back with the next change. */
  rev: number;
  kids: VillageKid[];
}

export interface Trophy {
  icon: string;
  label: string;
  /** 1 to 3 on an arcade podium; none: a badge. */
  rank?: number;
}

/** What /api/village answers: the village without what changes every minute (who is here comes from the presence). */
export interface VillageData {
  me: string;
  people: { id: string; name: string; look: Look; made: boolean }[];
  homes: VillageHome[];
  trophies: Record<string, Trophy[]>;
  /** I live with someone, and whether I took a house of my own. */
  household: string[];
  ownHouse: boolean;
  /** The feast of the moment, whose decorations can be put out. */
  festivity: Festivity | null;
}

/** What the engine is given (engine/village.js › update). */
export interface VillageWorld extends Pick<VillageData, "me" | "homes" | "trophies"> {
  season: Season;
  people: { id: string; name: string; look: Look; online: boolean; doing: string | null }[];
}

export type Scene = "band" | "village" | "agora" | "home";

/** What was touched, for the page to open the right panel. */
export type Opened =
  | { kind: "home"; home: string }
  | { kind: "piece"; piece: string; who: string | null; home: string }
  | { kind: "asleep"; home: string; who: string | null; kid: string | null }
  | { kind: "corner"; corner: string };
