import type { Bedtime } from "./domain/bedtime";
import type { EastWay } from "./domain/east";
import type { Founder } from "./domain/founders";
import type { ShelfItem } from "@/modules/recos/data/library";
import type { Festivity } from "./domain/catalog";
import type { Chest } from "./domain/chests";
import type { KindKey, Soup } from "./domain/garden";
import type { Gnome } from "./domain/gnomes";
import type { Goat } from "./domain/goats";
import type { Side } from "./domain/grove";
import type { House } from "./domain/house";
import type { Look } from "./domain/look";
import type { SiteKey } from "./domain/sites";
import type { HeroKey } from "./domain/tower";
import type { PlateKey } from "./domain/south";

export type Season = "noel" | "nye" | "hall" | "janv" | "ete";
/** Who may see the village: nobody, the admins (to try it), or the whole club. */
export type VillageMode = "closed" | "admins" | "open";

export interface VillageKid {
  id: string;
  /** Their first name; « Le fils », « La fille » when the parents left it empty. */
  name: string;
  named: boolean;
  baby: boolean;
  /** Old enough to go and play on their own (modules/children/domain.ts). */
  alone?: boolean;
  look: Look;
  /** When they are in bed, as their parents have set it. */
  bed: Bedtime | null;
  mine: boolean;
}

export interface VillageHome {
  /** The household's id, or the member's. */
  id: string;
  members: string[];
  /** The house stands: someone who lives there has chosen its plot. Otherwise it is nowhere in the village. */
  up: boolean;
  /** Which plot it stands on (domain/lots.ts); null until it stands. */
  plot: number | null;
  /** The side where the plot beside it is their wood (domain/grove.ts). */
  wood: Side | null;
  house: House;
  /** How many times the house was saved: sent back with the next change. */
  rev: number;
  kids: VillageKid[];
}

export interface Trophy {
  /** The game it was won at: its logo makes the trophy. */
  game?: string;
  icon: string;
  label: string;
  /** 1 to 3 on an arcade podium; none: a badge. */
  rank?: number;
}

/** What /api/village answers: the village without what changes every minute (who is here comes from the presence). */
export interface VillageData {
  me: string;
  /** The plot of the park, where nobody lives (data/park.ts). */
  park: number;
  /** The plot of the children's park, where nobody lives either. */
  play: number;
  people: { id: string; name: string; look: Look; made: boolean; /** They have been to the village. */ came: boolean }[];
  homes: VillageHome[];
  trophies: Record<string, Trophy[]>;
  /** I live with someone, and whether I took a house of my own. */
  household: string[];
  ownHouse: boolean;
  /** The feast of the moment, whose decorations can be put out. */
  festivity: Festivity | null;
  /** The chests that wait at my door, and what those opened at home have brought (« in:cage »). */
  chests: Chest[];
  granted: string[];
  /** The garden gnomes made at home (data/gnomes.ts), the last one first. */
  gnomes: HomeGnome[];
  /** By home: the papers on its cork board, the last ones first (NOTE_COLORS). */
  notes: Record<string, number[]>;
  /** By home: its last word, readable from afar. */
  words: Record<string, Word>;
  /** The board of the square has news of the club I haven't read (the « Nouveautés »). */
  news: boolean;
  /** How many words at home I haven't read. */
  unread: number;
  /** My album: what I found, and on which day. */
  souvenirs: { k: string; day: string }[];
  /** Today's snowman: who put each part, in order. */
  snowman: string[];
  /** Whose portraits hang in the founders' wing of the museum, in order. */
  founders: Founder[];
  /** I am one of the women of the club: her grimoire lets me write (data/women.ts). */
  woman: boolean;
  /** I lead the works: the « en construction » signs let me through (domain/sites.ts). */
  builder: boolean;
  /** The tower of the east: how far I may go, and the stone by its gate (data/east.ts). */
  east: { way: EastWay; plaque: string };
  /** The meadow and the garden everybody looks after (data/commons.ts); null: not open to me yet. */
  commons: Commons | null;
  /** Whose birthday it is today. */
  birthdays: string[];
  /** By home: the plants that would like some water today (domain/plants.ts). */
  thirsty: Record<string, string[]>;
}
export interface HomeGnome extends Gnome {
  /** Made by me, and not by someone I live with. */
  mine: boolean;
}
/** What grows in a bed of the garden. */
export interface Bed {
  bed: number;
  kind: KindKey;
  /** From 0, just sown, to 1, ready. */
  ripe: number;
  stage: 0 | 1 | 2 | 3;
  /** Days left without any more water. */
  left: number;
  /** Nobody has watered it today, and it would grow quicker. */
  dry: boolean;
  /** Who sowed it; I did. */
  by: string;
  mine: boolean;
}
export interface Commons {
  goats: Goat[];
  beds: Bed[];
  soup: Soup;
}
export interface Word {
  text: string;
  author: string;
  color: number;
}

export interface PreviewItem {
  title: string;
  sub?: string | null;
  image?: string | null;
  icon?: string;
  href: string;
}
export interface PreviewGroup {
  title: string;
  look: "covers" | "lines";
  items: PreviewItem[];
  /** Said when there is nothing. */
  empty?: string;
}
export interface BookRecipe {
  id: string;
  title: string;
  author: string;
  rating: string | null;
  servings: number | null;
  minutes: number | null;
  ingredients: string;
  instructions: string;
  /** Not all of it is here. */
  cut: boolean;
}
/** What a piece of furniture shows of its section (/api/village/apercu). */
export interface Preview {
  groups: PreviewGroup[];
  recipes?: BookRecipe[];
  news?: { day: string; entries: string[] }[];
  library?: { owner: string; total: number; shelves: { id: string; name: string; faceOut: boolean; items: ShelfItem[] }[] };
}

/** A word on a cork board, for whoever reads it. */
export interface Note {
  id: string;
  author: string;
  /** I wrote it. */
  mine: boolean;
  /** I may take it down: I wrote it, or it is my board. */
  removable: boolean;
  text: string;
  color: number;
  /** ISO */
  at: string;
}

/** What the engine is given (engine/village.js › update). */
export interface VillageWorld extends Pick<VillageData, "me" | "homes" | "trophies" | "notes" | "words" | "unread" | "snowman" | "birthdays" | "founders" | "thirsty" | "builder" | "east" | "commons" | "news"> {
  /** The souvenirs I have. */
  found: string[];
  season: Season;
  /** A chest waits at my door. */
  chest: boolean;
  people: { id: string; name: string; look: Look; came: boolean; online: boolean; doing: string | null; /** The corner of the Agora they are in (domain/whereabouts.ts). */ corner: string | null }[];
}

export type Scene = "band" | "village" | "agora" | "home" | "musee" | "bois" | "sud" | "est" | "tour" | "salle" | "train" | "livres";

/** What was touched, for the page to open the right panel. */
export type Opened =
  | { kind: "home"; home: string }
  | { kind: "piece"; piece: string; who: string | null; home: string; /** The board of the square: which part of it (ui/ClubBoard.tsx). */ part?: "mots" | "dates" }
  | { kind: "asleep"; home: string; who: string | null; kid: string | null }
  | { kind: "corner"; corner: string }
  /** Straight to a page of the club: a game taken from its table (domain/rooms.ts). */
  | { kind: "link"; href: string }
  | { kind: "chest" }
  /** The plots one may choose from; one of them. */
  | { kind: "raise"; plot?: number }
  /** The sign of what is being built (domain/sites.ts). */
  | { kind: "site"; site: SiteKey }
  /** What is written on a sign or a door of the southern road (domain/south.ts). */
  | { kind: "plate"; plate: PlateKey }
  /** One of the goats, or the sign of their meadow; a bed of the garden; the big pot. */
  | { kind: "goat"; goat: string }
  | { kind: "meadow" }
  | { kind: "bed"; bed: number }
  | { kind: "pot" }
  /** At the foot of the tower of the east: its gate, the stone beside it, one of the four statues. */
  | { kind: "tower" }
  | { kind: "stone" }
  /** The aura has just pushed me back. */
  | { kind: "aura" }
  | { kind: "hero"; hero: HeroKey }
  /** A frame of the museum; or an empty one, for something more in that place; the little sign of a hall. */
  | { kind: "work"; work: string }
  | { kind: "hang"; place?: string }
  | { kind: "hall"; hall: string }
  | { kind: "founder"; who: string }
  /** A picture of the wing of Sekhmet; her grimoire. */
  | { kind: "picture"; picture: string }
  | { kind: "grimoire" }
  /** In the library, what one sees of the village between two shelves. */
  | { kind: "between"; view: number }
  /** At the Source: to lay a light on the water, those that are there, one of them. */
  | { kind: "circle" }
  | { kind: "lay" }
  | { kind: "lights" }
  | { kind: "light"; light: string }
  /** The bottles of the pond: mine and those I have found; the one that hangs at the end of my line. */
  | { kind: "bottles" }
  | { kind: "bottle"; bottle: string }
  /** The rooms of the museum still being built. */
  | { kind: "works" }
  /** A wing of the Agora that is still being built. */
  | { kind: "wing"; wing: string; inside?: boolean }
  /** Another villager; `wave`: say hello at once. */
  | { kind: "person"; who: string; wave?: boolean };
