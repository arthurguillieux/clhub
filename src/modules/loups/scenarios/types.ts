/**
 * What a « scénario spécial » is made of: a base (zones, doors, terminals), what the village can do
 * each day, its powers, the media the projection computer brings, day events, faults, texts. The
 * engine (engine.ts) plays any of them; Antarctica is the first.
 */

export interface TerminalFile {
  id: string;
  /** As listed on the terminal, « LOG_871220.VID ». */
  name: string;
  meta: string;
  /** text: words typed on the tube (from the preparation); registry: the subjects, built from the players. */
  kind: "video" | "audio" | "recording" | "image" | "text" | "registry";
  /** The media slot that holds the file (projection computer), when it has one. */
  media?: string;
  date: string;
  time: string;
  subs: string[];
  /** Hidden until this fault is triggered. */
  fault?: string;
}

export interface Terminal {
  id: string;
  label: string;
  hint: string;
  /** The zone that must be open for the terminal to be reached ("hall": lit). */
  room: string;
  /** Where the camera zooms, in plan units (1600 × 820). */
  hot: { x: number; y: number };
  boot: string;
  files: TerminalFile[];
}

/**
 * What the village holds once found: not a player's item, a flag of the whole team (V1.5, R-29 to R-32:
 * the access badge, level 0 under the reception keyboard, raised to level 1 by the password at the
 * security room; level 2 not placed yet; the generators' code and the power, set aside).
 */
export type Flag = "badge0" | "badge1" | "badge2" | "code" | "power";

/** What a door asks: a flag of the village, an elected chief (Δ, R-26), or nothing. */
export type Requirement = Flag | "chief";

export interface Door {
  id: string;
  /** Its letter on the plan; empty for the airlock's outer door and the storeroom (no letter in the lore). */
  letter: string;
  label: string;
  hint: string;
  /** What opens it; none: free. */
  requires?: Requirement;
  /** By day only (Β, R-29: fuel saving); the arrival counts as night until the first day. */
  dayOnly?: boolean;
  /** Never opens: « Tenter » only. */
  locked?: boolean;
}

/** A door's lock as set in the preparation (V1.5 §1.7: adjustable until the narrative plan). */
export type LockSetting = "free" | "never" | "chief" | "badge0" | "badge0day" | "badge1" | "badge2" | "code" | "power";

/** One thing the village does with its day: a door to go through, and what lies behind it. */
export interface DayAction {
  id: string;
  label: string;
  /** Under the door, on the projection. */
  sentence: string;
  /** The door it goes through ("hall": the hall must be lit). */
  zone: string;
  requires?: Flag;
  /** Flags found there. */
  gives?: Flag[];
  /** Items found there (the meneur then names who carries them). */
  finds?: string[];
  /** The text to read on entering (« Textes à lire »). */
  text?: string;
}

export interface MediaSlot {
  id: string;
  label: string;
  kind: "video" | "audio" | "image";
  /** The file name the projection computer looks for in its folder. */
  file: string;
  /** A sound of the pupitre: its category, and whether it loops (ambiances). */
  category?: "Bus" | "Nuit" | "Jour" | "Ambiances" | "Scénario";
  /** Needed for the evening (a missing one is flagged on the projection's list); sounds are optional. */
  required?: boolean;
  loop?: boolean;
}

export interface DayEvent {
  id: string;
  name: string;
  rule: string;
  /** blizzard: snow; dark: a lamp's beam only; gauge: the fuel; quarantine: two protected players; parity: even rooms; confinement: the base cut in two. */
  effect?: "blizzard" | "aurora" | "gauge" | "dark" | "quarantine" | "parity" | "confinement";
  /** The text read when it's played (« Textes à lire »). */
  text?: string;
}

export interface Fault {
  id: string;
  title: string;
  /** The loops it belongs to (suggested order follows the list). */
  loops: number[];
  kind: "terminalFile" | "glitch" | "tracker" | "image" | "text";
  /** terminalFile: the terminal and file it reveals and plays. */
  terminal?: string;
  file?: string;
  /** image: the media slot shown full screen. text: the words shown. */
  media?: string;
  text?: string;
  /** The zone that must be open before it can go off. */
  zone?: string;
  /** For the bad ending: what the players missed, in one line. */
  missed: string;
}

export interface ScenarioParams {
  loops: number;
  contagionNights: number;
  packMax: number;
  /** Switches A to D: up (true) or down. */
  circuit: [boolean, boolean, boolean, boolean];
  /** Events the dead choose between (two since V1.2). */
  eventsProposed: number;
  hallLitLoop2: boolean;
  /** How long the generators' gauge lasts, in seconds. */
  gaugeSeconds: number;
  /** Hiding places one may open per visit of a room (V1.4: 1 by default; 0 = as many as they like). */
  searchesPerVisit?: number;
  /** An heir of the chief's medal who is healthy can't be contaminated either (V1.5 §1.5; Arthur: yes, by default). */
  heirImmune?: boolean;
  /** The vote by moving: a door, the dead's moment, the election (seconds). */
  voteDoorSeconds?: number;
  voteDeadSeconds?: number;
  voteChiefSeconds?: number;
  confinementSeconds?: number;
}

/** public: handed out in front of everyone; room: a power of a room, once per loop; secret: a hidden holder. */
export interface Item {
  id: string;
  name: string;
  family: "public" | "room" | "secret";
  /** seer: the security room's key, its holder has a room revealed each night (V1.5, R-25). */
  effect: "life" | "death" | "pistol" | "seer" | "test" | "radio";
}

/** The playground: the station a scenario is played in, the same whatever the game. */
export interface BaseDef {
  id: string;
  /** « STATION ANTARCTICA »: the phone's header and the room's welcome screen. */
  name: string;
  /** The ambiance that goes with the welcome screen (the wind): plays while it's shown. */
  welcomeSound?: string;
}

export interface ScenarioDef {
  id: string;
  title: string;
  /** The scenario's own name, as loaded into the station: « Sang-froid ». */
  short?: string;
  /** The station it is played in. */
  base: BaseDef;
  subtitle: string;
  /** SHA-256 of the scenario's password, in hex: the password itself is never in the code. */
  passwordSha256: string;
  header: string;
  /** The in-world date of the HUD, and the real one shown by a fault. */
  worldDate: string;
  realDate: string;
  /** The outside temperature shown, around which it wavers. */
  temperature: number;
  defaults: ScenarioParams;
  doors: Door[];
  dayActions: DayAction[];
  /** The two doors suggested each day, by « loop-day »; the rest follows `dayActions`' order. */
  dayPlan: Record<string, string[]>;
  terminals: Terminal[];
  items: Item[];
  media: MediaSlot[];
  events: DayEvent[];
  faults: Fault[];
  texts: {
    goodEnd: string;
    badEnd: string;
    reboot: string;
    welcome: string;
    /** V1.5: what the screen says — the seer's room (« SUJET {n} · {nom} », then « SAIN » / « CONTAMINÉ »), Β by night, Δ's box. */
    seer?: { title: string; healthy: string; infected: string };
    dayOnly?: string;
    chiefBox?: { ask: string; confirm: string };
  };
  /**
   * What the scenario puts in the station's sandbox (station.ts), V1.4: behind each hiding place (a
   * gesture's key, « ordi.clavier ») what one finds — a line of story, maybe a thing for the group's
   * inventory, the text to read; the things and what they unlock (a flag, the items to hand out); the
   * locked terminals and their password, its hint and the meneur's aids; the codes (the generators').
   */
  sandbox?: {
    cachettes: Record<string, { contenu: string; objet: string | null; texte: string; faille?: boolean }>;
    objets: Record<string, { name: string; flag?: Flag; items?: string[]; secret?: boolean }>;
    /** `also`: other spellings accepted (« LYSSA-ALPHA »); `gives`: the flag it raises (the security room's: badge 1). */
    passwords: Record<string, { word: string; also?: string[]; gives?: Flag; hint?: string; aids?: string[]; texts?: string[] }>;
    codes?: Record<string, string>;
  };
}

/** What the browser gets of a scenario: everything but its password's hash. */
export type PublicScenario = Omit<ScenarioDef, "passwordSha256">;
