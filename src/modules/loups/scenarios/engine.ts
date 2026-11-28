/**
 * A scenario evening, played from its journal: every gesture of the console is an action, and the
 * state is rebuilt from the list. « Annuler » removes the last action; nothing else can go stale.
 * Pure functions on plain values: the console proposes, the meneur confirms (and can force anything).
 */
import { PROPS, SPACES, spaceOfZone, type SpaceId } from "./station";
import type { DayEvent, Door, Fault, Flag, LockSetting, Requirement, ScenarioDef, ScenarioParams } from "./types";

export interface Setup {
  players: { id: string; name: string }[];
  params: ScenarioParams;
  events: DayEvent[];
  extraFaults: Fault[];
  /** Per terminal file: the name and date shown, a text file's words, subtitles (« 0:03 Réplique » per line). */
  files?: Record<string, { name?: string; date?: string; text?: string; subs?: string }>;
  /** The HUD's in-world date and the real one a fault shows. */
  dates?: { world?: string; real?: string };
  /** V1.5 §1.7: each door's lock, changed in the preparation (else the scenario's). */
  locks?: Record<string, LockSetting>;
  /** « Textes à lire »: an imported file, and the hand edits on top. */
  texts?: {
    imported?: {
      textes: { id: string; partie: string; titre: string; quand: string; texte: string; gestes?: string[]; questions?: string[]; carrefour?: { choix: string; vers: string }[]; ensuite?: string | null; statut?: string }[];
      version?: string;
    };
    edited?: Record<string, string>;
  };
}

export type Phase = "welcome" | "bus" | "arrival" | "night" | "day" | "loopEnd" | "good" | "bad";
// « handover » and « tapes » are kept for the journals written before V1.5 (no step uses them any more).
export type NightStepId = "pz" | "handover" | "panic" | "tapes" | "seer" | "infect" | "victim" | "items" | "dead";
export type VoteKind = "door" | "dead" | "chief";

export type Action =
  // The station before any game: the scenario is loaded (the room sees it load), or put away; the room's screen.
  | { t: "load" }
  | { t: "unload" }
  // « loading »: the scenario's loading screen, shown by hand only (V1.4 §1.1: the room never sees it by itself).
  | { t: "screen"; mode: "accueil" | "plan" | "loading" }
  // « Redémarrer la station »: before the game, everything back as at the start (players and journal kept).
  | { t: "reset" }
  // The sandbox: where the group is, the furniture it searches, a computer's password, a door opened with
  // what they found, the room's overview of the whole base.
  | { t: "go"; space: string }
  | { t: "prop"; id: string | null }
  | { t: "gesture"; key: string; on: boolean }
  // The meneur swaps, in secret, what two hiding places of a room hold (V1.4 §2.2).
  | { t: "swap"; a: string; b: string }
  // A locked terminal's password, as the players dictate it (the archives', V1.4 §3).
  | { t: "password"; prop: string; text: string }
  | { t: "unlock"; door: string }
  | { t: "overview"; on: boolean }
  | { t: "start" }
  | { t: "arrive" }
  | { t: "patientZero"; player: string }
  | { t: "light"; on: boolean }
  | { t: "cut" }
  | { t: "door"; door: string; open: boolean; force?: boolean }
  | { t: "terminal"; id: string | null }
  | { t: "play"; file: string; force?: boolean }
  | { t: "circuit"; show: boolean }
  | { t: "switch"; index: number; up: boolean }
  | { t: "power" }
  | { t: "glitch" }
  | { t: "blizzard"; on: boolean }
  | { t: "dark"; on: boolean }
  | { t: "aurora"; on: boolean }
  | { t: "gauge"; seconds: number | null }
  | { t: "timer"; which: "gauge" | "main"; cmd: "start" | "pause" | "resume" | "plus" | "minus" | "stop"; seconds?: number; label?: string }
  | { t: "faultToggle"; id: string | null; on: boolean }
  | { t: "stop" }
  | { t: "neutral"; mode: "plan" | "black" | null }
  | { t: "media"; cmd: "play" | "pause" | "restart" | "back" | "forward" }
  | { t: "jump"; phase: Phase }
  | { t: "room"; player: string; room: number }
  | { t: "intrusion"; text: string | null }
  // Marga draws on the room's screen: strokes as flat [x, y, x, y…] lists in units of 1000 × 562 (null: take it away).
  | { t: "drawing"; strokes: number[][] | null }
  | { t: "sound"; slot: string }
  | { t: "stopSound"; slot: string | null }
  | { t: "record" }
  // A fault is switched on and off like a sound: it stays on the room's screen until it is taken away.
  | { t: "fault"; id: string; on?: boolean }
  | { t: "night" }
  | { t: "panic"; player: string | null }
  | { t: "tapes"; target: string | null }
  | { t: "infect"; player: string | null }
  | { t: "victim"; player: string | null }
  | { t: "useItem"; item: string; target: string | null }
  | { t: "giveItem"; item: string; player: string | null }
  | { t: "propose"; events: string[] }
  | { t: "deadChoose"; event: string | null }
  | { t: "skip"; step: NightStepId }
  | { t: "dawn" }
  // The meneur's moment: the night's dead appear on the room's screen only when they choose (suspense).
  | { t: "reveal" }
  | { t: "exile"; player: string | null }
  | { t: "kill"; player: string }
  | { t: "revive"; player: string }
  | { t: "setInfected"; player: string; infected: boolean }
  | { t: "endLoop"; winner: "village" | "meute" }
  | { t: "reboot" }
  | { t: "goodEnd" }
  | { t: "badEnd" }
  // V1.2
  | { t: "vote"; kind: VoteKind; options: string[] }
  | { t: "voteResult"; choice: string | null }
  | { t: "dayAction"; id: string }
  | { t: "labForce" }
  // `heir`: the medal passed on at a death (R-28), not an election.
  | { t: "chief"; player: string | null; heir?: boolean }
  | { t: "chiefConfirm" }
  | { t: "shoot"; target: string }
  | { t: "bloodTest"; target: string }
  | { t: "radio" }
  | { t: "quarantine"; players: string[] }
  | { t: "confinement"; on: boolean }
  | { t: "flag"; flag: Flag; on: boolean }
  // V1.5: the base's own message on the screen (not Marga), the seer's room shown (R-25), the wind by hand
  // (R-34), Δ's box asking for a chief (R-26).
  | { t: "message"; text: string | null }
  | { t: "seerRoom"; room: number | null }
  | { t: "wind"; level: number }
  | { t: "deltaBox"; show: boolean };

/** A countdown: running until `endsAt` (ms), or paused with `remaining` seconds left. */
export interface Timer {
  label: string;
  total: number;
  endsAt: number | null;
  remaining: number | null;
}

/** Seconds left on a timer at `now` (ms). */
export function timeLeft(t: Timer, now: number): number {
  return Math.max(0, t.endsAt !== null ? (t.endsAt - now) / 1000 : (t.remaining ?? 0));
}

function runTimer(t: Timer | null, cmd: "start" | "pause" | "resume" | "plus" | "minus" | "stop", when: number, seconds?: number, label?: string): Timer | null {
  if (cmd === "stop") return null;
  if (cmd === "start") {
    const total = Math.max(1, seconds ?? t?.total ?? 60);
    return { label: label ?? t?.label ?? "", total, endsAt: when + total * 1000, remaining: null };
  }
  if (!t) return null;
  const left = timeLeft(t, when);
  if (cmd === "pause") return t.endsAt === null ? t : { ...t, endsAt: null, remaining: left };
  if (cmd === "resume") return t.endsAt !== null ? t : { ...t, endsAt: when + left * 1000, remaining: null };
  const step = seconds ?? 60;
  const next = Math.max(0, left + (cmd === "plus" ? step : -step));
  return t.endsAt !== null ? { ...t, endsAt: when + next * 1000, total: Math.max(t.total, next) } : { ...t, remaining: next, total: Math.max(t.total, next) };
}

export interface PlayerState {
  id: string;
  name: string;
  room: number;
  status: "alive" | "dead" | "exiled";
  infected: boolean;
  /** « Boucle 1 · Nuit 2 », or « patient zéro ». */
  infectedAt: string | null;
  /** The pack that night, by name. */
  infectedBy: string | null;
  /** When they died or were exiled in this loop: « Boucle 1 · Nuit 2 ». */
  diedAt: string | null;
}

/** How long the room watches the scenario load before « Lancer la partie » (ms). */
export const LOADING_MS = 9000;

/** The scenario in the station, before the game: none, loading (since when), loaded. */
export function protocolOf(s: Pick<State, "phase" | "loadingAt">, now: number): "none" | "loading" | "ready" | "running" {
  if (s.phase !== "welcome") return "running";
  if (s.loadingAt === null) return "none";
  return now - s.loadingAt >= LOADING_MS ? "ready" : "loading";
}

export interface State {
  phase: Phase;
  /** An intrusion drawn by the meneur's finger, shown on the room's screen until taken away. */
  drawing: { strokes: number[][]; key: number } | null;
  /** The sandbox (station.ts): the space the group is in, the furniture shown close up, the gestures
   * done (« ordi.clavier »), what the group found (its inventory), the computers opened, the overview. */
  at: SpaceId;
  prop: string | null;
  gestures: string[];
  inventory: string[];
  unlocked: string[];
  pwTries: number;
  overview: boolean;
  /** What each hiding place opened gave (after any secret swap), and what this visit has opened. */
  opened: Record<string, { contenu: string; objet: string | null; texte: string }>;
  visitSearched: string[];
  /** The meneur's secret swaps: hiding place → the one whose content it now holds. Never on the projection. */
  swaps: Record<string, string>;
  /** When the scenario started loading into the station (null: the station runs on its own). */
  loadingAt: number | null;
  /** Before the game, what the room's screen shows: the welcome image, or the base's plan. */
  screen: "accueil" | "plan" | "loading";
  loop: number;
  /** Nights (and days) of this loop: night n is followed by day n. */
  round: number;
  players: PlayerState[];
  patientZero: string | null;
  light: boolean;
  doors: Record<string, boolean>;
  /** Rooms sealed by the base's memory: room number → the name of who died there in an earlier loop. */
  sealed: Record<number, string>;
  terminal: string | null;
  playing: string | null;
  circuitShown: boolean;
  switches: [boolean, boolean, boolean, boolean];
  panicReady: boolean;
  /** The last « Mettre sous tension »: whether the combination was right. */
  lastPower: boolean | null;
  blizzard: boolean;
  aurora: boolean;
  /** Délestage: the base nearly black, a lamp's beam only. */
  dark: boolean;
  /** Tour de garde: the even rooms lit. */
  parity: boolean;
  /** The base cut in two (odd / even rooms). */
  confinement: boolean;
  /** V1.5: the base's message on the room's screen, in the terminals' letters (not an intrusion). */
  message: string | null;
  /** The room whose occupant the seer's reading shows (healthy or contaminated), until hidden. */
  seerRoom: number | null;
  /** The wind of the whole base: 0, 0.5 or 1; set by the airlock's doors and the group's place, unless set by hand. */
  wind: number;
  windManual: boolean;
  /** Δ's box shown on the room's screen: « IDENTIFICATION DU CHEF D'ÉQUIPE REQUISE ». */
  deltaBox: boolean;
  /** The chief elected in this part (immune to contamination, R-27), as opposed to an heir of the medal. */
  chiefElected: string | null;
  /** The generators' gauge, and the evening's main timer (votes, debate…). */
  gauge: Timer | null;
  timer: Timer | null;
  /** Faults switched off: they can't be triggered, even by mistake. */
  faultsOff: string[];
  /** The faults on the room's screen right now (switched on, not yet taken away). */
  faultsOn: string[];
  /** « Écran neutre »: the plan alone, or black, whatever was going on. */
  neutral: "plan" | "black" | null;
  intrusion: string | null;
  /** Looping sounds playing on the projection. */
  ambiances: string[];
  items: Record<string, { holder: string | null; used: boolean }>;
  /** Items found (they stay found from one loop to the next), and those found today (to hand over tonight). */
  found: string[];
  foundToday: string[];
  /** What the village holds: the key, the badges, the code, the power. */
  flags: Record<Flag, boolean>;
  /** Day actions done, for the whole evening (« une action déjà faite n'est plus proposée »). */
  actionsDone: string[];
  /** Today's door, once chosen. */
  lastAction: string | null;
  /** A vote by moving on the projection: a door, the dead's event, the chief. */
  vote: { kind: VoteKind; options: string[] } | null;
  chief: string | null;
  /** The chief who just died or was exiled: the texts still name them while the successor is chosen. */
  formerChief: string | null;
  /** Loop 1's chief, to confirm at the start of loop 2. */
  chiefB1: string | null;
  chiefToConfirm: boolean;
  /** The chief already resisted the pack's first attack this loop. */
  chiefResisted: boolean;
  /** A healthy chief was exiled: every power of the village is locked until the end of the loop. */
  locked: boolean;
  /** Shooters who hit a contaminated target: « de confiance ». */
  trusted: string[];
  lastShot: { shooter: string; target: string; infected: boolean } | null;
  lastTest: { target: string; positive: boolean } | null;
  lastRadio: number | null;
  /** Room powers, once per loop. */
  roomUsed: { test: boolean; radio: boolean };
  /** Quarantine: protected from the pack the next night. */
  quarantine: string[];
  /** The village's choice for tonight's panic room. */
  panicNext: string | null;
  tonight: {
    panic: string | null;
    infect: string | null;
    victim: string | null;
    life: string | null;
    death: string | null;
    /** The surveillance tapes: who was watched, and their side at the start of the night. */
    tapes: { target: string; infected: boolean } | null;
    proposed: string[];
    chosen: string | null;
    done: NightStepId[];
  };
  /** Today's event, chosen by the dead last night. */
  event: string | null;
  /** Events already played this evening: each one is played once at most. */
  eventsPlayed: string[];
  /** Deaths announced this morning, for the projection. */
  announced: string[];
  /** Whether this morning's dead (and the day's event) have been revealed to the room yet. */
  revealed: boolean;
  lastExile: { player: string; chief: boolean; healthy: boolean } | null;
  faults: { id: string; at: string }[];
  /** The loops gone by: who died or was exiled, and when (for SUJETS.DAT). */
  past: { loop: number; players: { id: string; status: PlayerState["status"]; at: string | null }[] }[];
  winner: "village" | "meute" | null;
  log: { at: string; text: string }[];
}

const emptyNight = (): State["tonight"] => ({ panic: null, infect: null, victim: null, life: null, death: null, tapes: null, proposed: [], chosen: null, done: [] });
const noFlags = (): Record<Flag, boolean> => ({ badge0: false, badge1: false, badge2: false, code: false, power: false });

export function initialState(def: ScenarioDef, setup: Setup): State {
  return {
    phase: "welcome",
    drawing: null,
    at: "hall",
    prop: null,
    gestures: [],
    inventory: [],
    unlocked: [],
    pwTries: 0,
    overview: false,
    opened: {},
    visitSearched: [],
    swaps: {},
    loadingAt: null,
    screen: "accueil",
    loop: 1,
    round: 0,
    players: setup.players.map((p, i) => ({ id: p.id, name: p.name, room: i + 1, status: "alive", infected: false, infectedAt: null, infectedBy: null, diedAt: null })),
    patientZero: null,
    light: false,
    doors: Object.fromEntries(def.doors.map((d) => [d.id, false])),
    sealed: {},
    terminal: null,
    playing: null,
    circuitShown: false,
    switches: [false, false, false, false],
    panicReady: false,
    lastPower: null,
    blizzard: false,
    aurora: false,
    dark: false,
    parity: false,
    confinement: false,
    message: null,
    seerRoom: null,
    wind: 0,
    windManual: false,
    deltaBox: false,
    chiefElected: null,
    gauge: null,
    timer: null,
    faultsOff: [],
    faultsOn: [],
    neutral: null,
    intrusion: null,
    ambiances: [],
    items: Object.fromEntries(def.items.map((i) => [i.id, { holder: null, used: false }])),
    found: [],
    foundToday: [],
    flags: noFlags(),
    actionsDone: [],
    lastAction: null,
    vote: null,
    chief: null,
    formerChief: null,
    chiefB1: null,
    chiefToConfirm: false,
    chiefResisted: false,
    locked: false,
    trusted: [],
    lastShot: null,
    lastTest: null,
    lastRadio: null,
    roomUsed: { test: false, radio: false },
    quarantine: [],
    panicNext: null,
    tonight: emptyNight(),
    event: null,
    eventsPlayed: [],
    announced: [],
    revealed: true,
    lastExile: null,
    faults: [],
    past: [],
    winner: null,
    log: [],
  };
}

/** « Boucle 1 · Nuit 2 », « Boucle 2 · Jour 1 ». */
export function momentOf(s: Pick<State, "phase" | "loop" | "round">): string {
  const loop = `Boucle ${s.loop}`;
  if (s.phase === "night") return `${loop} · Nuit ${s.round}`;
  if (s.phase === "day") return `${loop} · Jour ${s.round}`;
  if (s.phase === "arrival") return `${loop} · Arrivée`;
  if (s.phase === "bus") return s.loop === 1 ? "Prologue du bus" : `${loop} · Le bus`;
  if (s.phase === "loopEnd") return `${loop} · Fin de boucle`;
  if (s.phase === "good") return "Bonne fin";
  if (s.phase === "bad") return "Mauvaise fin";
  return "Accueil";
}

export const alive = (s: State) => s.players.filter((p) => p.status === "alive");
export const pack = (s: State) => alive(s).filter((p) => p.infected);

/** Whether the pack still contaminates tonight: the first N nights only, and under the pack's ceiling. */
export function contagionActive(s: State, params: ScenarioParams): boolean {
  return s.round <= params.contagionNights && pack(s).length < params.packMax;
}

const holderAlive = (s: State, id: string) => {
  const held = s.items[id];
  return !!held && !held.used && !!held.holder && s.players.find((p) => p.id === held.holder)?.status === "alive";
};

/** V1.5: every object is public, handed over by day; nothing is given in secret any more. */
export const secretFoundToday = (def: Pick<ScenarioDef, "items">, s: State) =>
  s.foundToday.filter((id) => def.items.find((i) => i.id === id)?.family === "secret");

/**
 * The steps of tonight's wizard, in order (V1.5, R-12): the patient zero (night 1), the panic room, the
 * seer (the security room key's holder), the contagion (nights 1 to 3), the victim, the witch (the
 * first-aid kit's holder), the dead's moment (once someone is dead).
 */
export function nightSteps(s: State, params: ScenarioParams, def?: Pick<ScenarioDef, "items">): NightStepId[] {
  void def;
  const steps: NightStepId[] = [];
  if (s.round === 1) steps.push("pz");
  if (s.panicReady && s.tonight.panic && !s.locked) steps.push("panic");
  if (!s.locked && holderAlive(s, "cle")) steps.push("seer");
  if (contagionActive(s, params)) steps.push("infect");
  steps.push("victim");
  if (!s.locked && (holderAlive(s, "vie") || holderAlive(s, "mort"))) steps.push("items");
  // The dead's moment: only when someone is already dead (tonight's victim doesn't vote).
  if (s.players.some((p) => p.status !== "alive")) steps.push("dead");
  return steps;
}

/**
 * The chief can't be contaminated (R-27): the pack can't choose them, as everyone knows who they are.
 * The elected chief always; an heir of the medal too if they were healthy and the setting says so.
 */
export function immune(s: Pick<State, "chief" | "chiefElected" | "players">, params: Pick<ScenarioParams, "heirImmune">, id: string | null): boolean {
  if (!id || s.chief !== id) return false;
  if (s.players.find((p) => p.id === id)?.infected) return false;
  return id === s.chiefElected || params.heirImmune !== false;
}

/** A door as the evening sets it: the scenario's, changed in the preparation (V1.5 §1.7). */
export function doorsOf(def: Pick<ScenarioDef, "doors">, setup: Pick<Setup, "locks">): Door[] {
  const locks = setup.locks ?? {};
  return def.doors.map((d) => {
    const l = locks[d.id];
    if (!l) return d;
    const base = { ...d, requires: undefined, dayOnly: undefined, locked: undefined } as Door;
    if (l === "free") return base;
    if (l === "never") return { ...base, locked: true };
    if (l === "badge0day") return { ...base, requires: "badge0", dayOnly: true };
    return { ...base, requires: l };
  });
}

/** The lock of a door as the preparation shows it. */
export const lockOf = (d: Door): LockSetting => (d.locked ? "never" : d.requires === "badge0" && d.dayOnly ? "badge0day" : (d.requires ?? "free"));

/** The base's ambient wind slot: it follows the airlock's doors (R-34). */
export const WIND = "son-vent";

/**
 * The wind of the whole base (R-34): outside, at its loudest; in the airlock with the outer door shut,
 * half; inside with both doors shut, silence; the inner door open again, half; both open, at its loudest.
 */
export function windFor(s: Pick<State, "at" | "doors">): number {
  const outer = !!s.doors.sas_ext;
  const inner = !!s.doors.sas;
  if (s.at === "dehors") return 1;
  if (s.at === "sas") return outer ? 1 : 0.5;
  if (outer && inner) return 1;
  return inner ? 0.5 : 0;
}

const AIRLOCK = new Set(["sas", "sas_ext"]);

/** Whether the pack's attack on this player fails tonight: panic room, quarantine, the chief's first resistance. */
function shielded(s: State, id: string | null, resisted: boolean): "panic" | "quarantine" | "chief" | null {
  if (!id) return null;
  if (s.tonight.panic === id && s.panicReady && !s.locked) return "panic";
  if (s.quarantine.includes(id)) return "quarantine";
  if (s.chief === id && !resisted) return "chief";
  return null;
}

/** Who dies at dawn: the victim (unless protected or saved), the death syringe's target. */
export function dawnDeaths(s: State): string[] {
  const n = s.tonight;
  const out: string[] = [];
  // Two attacks on the chief the same night count as one: the resistance holds against both (V1.3).
  if (n.victim && !shielded(s, n.victim, s.chiefResisted) && n.victim !== n.life) out.push(n.victim);
  if (n.death && !out.includes(n.death)) out.push(n.death);
  return out.filter((id) => s.players.find((p) => p.id === id)?.status === "alive");
}

/** The side the console suggests has won; the meneur confirms. */
export function suggestedWinner(s: State): "village" | "meute" | null {
  if (s.phase !== "day" && s.phase !== "night") return null;
  const a = alive(s);
  const p = a.filter((x) => x.infected).length;
  if (!s.patientZero) return null;
  if (p === 0) return "village";
  if (p >= a.length - p) return "meute";
  return null;
}

/** The events to propose to the dead: two not played yet, turning with the nights. */
export function proposals(s: State, setup: Setup): string[] {
  const n = Math.max(1, Math.min(setup.events.length, setup.params.eventsProposed));
  const pool = setup.events.filter((e) => !s.eventsPlayed.includes(e.id));
  if (pool.length === 0) return [];
  const start = (s.round - 1 + (s.loop - 1) * 3) % pool.length;
  return [...pool.slice(start), ...pool.slice(0, start)].slice(0, n).map((e) => e.id);
}

/** Whether a day action can be done now: not done yet, and its access found. */
export function actionAvailable(def: Pick<ScenarioDef, "dayActions">, s: State, id: string): boolean {
  const a = def.dayActions.find((x) => x.id === id);
  if (!a || s.actionsDone.includes(id)) return false;
  if (a.zone === "hall" && !s.light) return false;
  return !a.requires || s.flags[a.requires];
}

/**
 * Today's two doors. The plan suggests them (Arthur's route), the rest follows; a door is only offered
 * if its access is found. With a single one, the other is « Fouiller ce qu'on connaît déjà ». Loop 2,
 * day 3: the laboratory, imposed. Loop 2, day 4: no door, the vote against the meneur.
 */
export function doorProposals(def: Pick<ScenarioDef, "dayActions" | "dayPlan">, s: State): string[] {
  if (s.loop >= 2 && s.round === 3) return ["labo"];
  if (s.loop >= 2 && s.round >= 4) return [];
  const plan = def.dayPlan[`${s.loop}-${s.round}`] ?? [];
  const order = [...new Set([...plan, ...def.dayActions.map((a) => a.id)])].filter((id) => id !== "labo" || plan.includes("labo"));
  const open = order.filter((id) => actionAvailable(def, s, id)).slice(0, 2);
  return open.length === 2 ? open : [...open, "fouiller"];
}

const nameOf = (s: State, id: string | null) => s.players.find((p) => p.id === id)?.name ?? "personne";

export const flagName = (f: Flag) => ({ badge0: "le badge d'accès", badge1: "le badge de niveau 1", badge2: "le badge de niveau 2", code: "le code des générateurs", power: "le courant" })[f];
export const requirementName = (r: Requirement) => (r === "chief" ? "un chef d'équipe" : flagName(r));
/** Night for the day-only doors: the night, and the arrival until the first day (Arthur, 28/11). */
export const isNightForDoors = (s: Pick<State, "phase">) => s.phase === "night" || s.phase === "arrival" || s.phase === "bus";
/** Whether the village holds what a door asks for. */
export const hasRequirement = (s: Pick<State, "flags" | "chief">, r: Requirement | undefined) => !r || (r === "chief" ? !!s.chief : !!s.flags[r]);

/** The meneur's choice of a day action, its effects on the base: doors, flags, items found. */
function doDayAction(def: ScenarioDef, s0: State, id: string, at: string): State {
  const log = (text: string): State["log"] => [...s0.log, { at, text }];
  if (id === "fouiller") return { ...s0, lastAction: "fouiller", visitSearched: [], log: log("Le village fouille ce qu'il connaît déjà.") };
  const a = def.dayActions.find((x) => x.id === id);
  if (!a) return s0;
  // The day's door leads the group into its room: a new visit (V1.4: one hiding place per visit).
  // The day the panic room is repaired (SALLE-04), the repair replaces the search.
  const s = { ...s0, at: spaceOfZone(a.zone), prop: null, visitSearched: id === "archives-panic" ? ["réparation"] : [] };
  const firstArchives = a.zone === "beta" && !s.actionsDone.some((x) => def.dayActions.find((y) => y.id === x)?.zone === "beta");
  const flags = { ...s.flags };
  for (const f of a.gives ?? []) flags[f] = true;
  const itemName = (f: string) => (f === "seringues" ? "les seringues" : (def.items.find((i) => i.id === f)?.name ?? f));
  return {
    ...s,
    flags,
    found: [...new Set([...s.found, ...(a.finds ?? [])])],
    foundToday: [...new Set([...s.foundToday, ...(a.finds ?? [])])],
    doors: a.zone === "hall" || !(a.zone in s.doors) ? s.doors : { ...s.doors, [a.zone]: true },
    actionsDone: [...new Set([...s.actionsDone, id])],
    lastAction: id,
    // The first entry into the archives wakes their terminal (log 2) — behind its password if it has one (V1.4 §3).
    terminal: firstArchives ? "beta" : s.terminal,
    playing: firstArchives && !(def.sandbox?.passwords.beta && !s.unlocked.includes("beta")) ? "log2" : s.playing,
    circuitShown: id === "archives-panic" && !firstArchives ? true : s.circuitShown,
    log: log(`Le village choisit : ${a.label}.${a.finds?.length ? ` Trouvé : ${a.finds.map(itemName).join(", ")}.` : ""}${a.gives?.length ? ` Acquis : ${a.gives.map(flagName).join(", ")}.` : ""}`),
  };
}

/** Gestures the room has to see: on the station alone, they take the screen off the welcome image. */
const SHOWN_ON_PLAN = new Set<Action["t"]>(["light", "cut", "door", "terminal", "play", "circuit", "switch", "power", "glitch", "blizzard", "dark", "aurora", "gauge"]);

/** One action applied. Unknown or impossible actions leave the state as it was. */
export function apply(def: ScenarioDef, setup: Setup, s: State, a: Action, when = 0): State {
  let next = applyAction(def, setup, s, a, when);
  // Touching the base shows its plan to the room (loaded scenario or not: its loading is never shown by itself, V1.4 §1.1).
  if (next.phase === "welcome" && next.screen === "accueil" && SHOWN_ON_PLAN.has(a.t)) next = { ...next, screen: "plan" };
  return s.chief && !next.chief && next !== s ? { ...next, formerChief: s.chief } : next;
}

/** A gesture made from the BASE face during the game: décor or correction, it validates nothing (V1.4 §1.2). */
const decorOf = (a: Action) => (a as { decor?: boolean }).decor === true;

/** A co-organizer's first name, on the gestures sent from their console (Rémi at the sounds). */
const whoOf = (a: Action) => (a as { who?: string }).who;

function applyAction(def: ScenarioDef, setup: Setup, s: State, a: Action, when: number): State {
  const next = applyActionRaw(def, setup, s, a, when);
  if (next.log.length === s.log.length) return next;
  // Noted as such in the journal; the rules of the game don't run on it. And signed, when it is a co-organizer's.
  const decor = decorOf(a) && s.phase !== "welcome";
  const who = whoOf(a);
  if (!decor && !who) return next;
  return { ...next, log: [...s.log, ...next.log.slice(s.log.length).map((l) => ({ ...l, text: `${who ? `${who} · ` : ""}${l.text}${decor ? " (décor)" : ""}` }))] };
}

function applyActionRaw(def: ScenarioDef, setup: Setup, s: State, a: Action, when: number): State {
  const at = momentOf(s);
  const log = (text: string): State["log"] => [...s.log, { at, text }];
  const setPlayer = (id: string, change: Partial<PlayerState>) => s.players.map((p) => (p.id === id ? { ...p, ...change } : p));
  const dropChief = (id: string) => (s.chief === id ? null : s.chief);
  const params = setup.params;
  switch (a.t) {
    case "load":
      return s.phase === "welcome" && s.loadingAt === null ? { ...s, loadingAt: when, log: log(`Chargement du scénario : ${def.short ?? def.title}.`) } : s;
    case "unload":
      return s.phase === "welcome" && s.loadingAt !== null ? { ...s, loadingAt: null, log: log("Scénario retiré : la station tourne seule.") } : s;
    case "screen":
      return { ...s, screen: a.mode, neutral: null };
    case "go": {
      const space = SPACES.find((x) => x.id === a.space);
      if (!space) return s;
      // Another room: a new visit, and what was left open in the last one (a terminal, the panic room's box) closes.
      const moved = space.id !== s.at;
      const windy = moved && (["dehors", "sas", "hall"] as string[]).includes(space.id);
      return {
        ...s,
        at: space.id,
        ...(windy ? { wind: windFor({ at: space.id, doors: s.doors }), windManual: false } : {}),
        prop: null,
        visitSearched: moved ? [] : s.visitSearched,
        ...(moved ? { terminal: null, playing: null, circuitShown: false } : {}),
        screen: s.phase === "welcome" ? "plan" : s.screen,
        log: log(`Le groupe va : ${space.name.toLowerCase()}.`),
      };
    }
    case "prop": {
      if (a.id === null) return { ...s, prop: null };
      const prop = PROPS.find((p) => p.id === a.id && p.space === s.at);
      return prop ? { ...s, prop: prop.id, neutral: null, terminal: null, playing: null, screen: s.phase === "welcome" ? "plan" : s.screen, log: log(`Fouille : ${prop.name.charAt(0).toLowerCase()}${prop.name.slice(1)}.`) } : s;
    }
    case "gesture": {
      const [propId, gesture] = a.key.split(".");
      const prop = PROPS.find((p) => p.id === propId);
      const g = prop?.gestures.find((x) => x.id === gesture);
      if (!prop || !g) return s;
      const gestures = a.on ? [...new Set([...s.gestures, a.key])] : s.gestures.filter((x) => x !== a.key);
      const said = (a.on ? g.on : g.off).charAt(0).toLowerCase() + (a.on ? g.on : g.off).slice(1);
      const next = { ...s, gestures, log: log(`${prop.name} : ${said}.`) };
      // Putting back, a hiding place already opened, or nothing there: just the gesture.
      const content = a.on && !s.opened[a.key] ? def.sandbox?.cachettes[s.swaps[a.key] ?? a.key] : undefined;
      if (!content || decorOf(a)) return next;
      // In the game, one hiding place per visit (the setting says how many; 0: no limit).
      const limit = params.searchesPerVisit ?? 1;
      if (s.phase !== "welcome" && limit > 0 && s.visitSearched.length >= limit)
        return { ...s, log: log(`${prop.name} : ${limit === 1 ? "une seule cachette" : `${limit} cachettes`} par visite, déjà fouillée${limit > 1 ? "s" : ""} aujourd'hui.`) };
      const thing = content.objet ? def.sandbox?.objets[content.objet] : undefined;
      const fresh = !!content.objet && !s.inventory.includes(content.objet);
      const items = fresh ? (thing?.items ?? []) : [];
      return {
        ...next,
        opened: { ...s.opened, [a.key]: content },
        visitSearched: [...s.visitSearched, a.key],
        inventory: fresh ? [...s.inventory, content.objet!] : s.inventory,
        flags: fresh && thing?.flag ? { ...s.flags, [thing.flag]: true, ...(thing.flag === "badge0" && raisedBy(def, s) ? { badge1: true } : {}) } : s.flags,
        found: items.length ? [...new Set([...s.found, ...items])] : s.found,
        foundToday: items.length ? [...new Set([...s.foundToday, ...items])] : s.foundToday,
        log: [...next.log, { at, text: `Fouille (${content.texte}) : ${content.contenu}.` }],
      };
    }
    case "swap": {
      const [pa] = a.a.split(".");
      const [pb] = a.b.split(".");
      const ra = PROPS.find((p) => p.id === pa);
      const rb = PROPS.find((p) => p.id === pb);
      if (!ra || !rb || ra.space !== rb.space || a.a === a.b || s.opened[a.a] || s.opened[a.b]) return s;
      const holdsA = s.swaps[a.a] ?? a.a;
      const holdsB = s.swaps[a.b] ?? a.b;
      return { ...s, swaps: { ...s.swaps, [a.a]: holdsB, [a.b]: holdsA }, log: log(`(Secret) Contenus échangés : ${ra.name.toLowerCase()} et ${rb.name.toLowerCase()}.`) };
    }
    case "password": {
      const lock = def.sandbox?.passwords[a.prop];
      const term = def.terminals.find((t) => t.id === a.prop);
      if (!lock || !term) return s;
      const typed = a.text.trim().toUpperCase();
      const words = [lock.word, ...(lock.also ?? [])].map((w) => w.trim().toUpperCase());
      if (!words.includes(typed)) return { ...s, pwTries: s.pwTries + 1, log: log(`${term.label} : mot de passe refusé (« ${typed} »).`) };
      // The security room's password raises the group's badge to level 1 (R-30) — at once if the badge is found, else as soon as it is.
      const raise = lock.gives && (lock.gives !== "badge1" || s.flags.badge0);
      return {
        ...s,
        unlocked: [...new Set([...s.unlocked, a.prop])],
        pwTries: 0,
        flags: raise ? { ...s.flags, [lock.gives!]: true } : s.flags,
        log: [...log(`${term.label} : mot de passe accepté.`), ...(raise ? [{ at, text: `Le badge passe au niveau 1.` }] : [])],
      };
    }
    case "unlock": {
      const door = doorsOf(def, setup).find((d) => d.id === a.door);
      if (!door) return s;
      const name = `Porte ${door.letter ? `${door.letter} ` : ""}${door.label}`;
      if (door.locked) return { ...s, log: log(`${name} : accès refusé.`) };
      // Β by day only (R-29), and the arrival counts as night: on the station alone (no game), no such rule.
      if (door.dayOnly && s.phase !== "welcome" && isNightForDoors(s)) return { ...s, log: log(`${name} : ouverture de jour uniquement.`) };
      if (!hasRequirement(s, door.requires)) return { ...s, log: log(`${name} : il manque ${requirementName(door.requires!)}.`) };
      const doors = { ...s.doors, [door.id]: true };
      return {
        ...s,
        doors,
        deltaBox: door.requires === "chief" ? false : s.deltaBox,
        ...(AIRLOCK.has(door.id) ? { wind: windFor({ at: s.at, doors }), windManual: false } : {}),
        screen: s.phase === "welcome" ? "plan" : s.screen,
        log: log(`${name} : ouverte${door.requires ? ` avec ${requirementName(door.requires)}` : ""}.`),
      };
    }
    case "overview":
      return { ...s, overview: a.on };
    case "reset":
      return s.phase === "welcome" ? { ...initialState(def, setup), players: s.players, loadingAt: s.loadingAt, log: log("Station redémarrée : tout revient comme au départ.") } : s;
    case "start":
      // The game starts in the base the scenario expects (doors shut, hall dark…): what was tried
      // before, to set up or rehearse, doesn't follow. The players and the journal stay.
      // The group starts outside the base (V1.5: the airlock and the wind come with I1-03).
      return s.phase === "welcome" ? { ...initialState(def, setup), players: s.players, loadingAt: s.loadingAt, screen: "plan", phase: "bus", at: "dehors", log: log("Prologue du bus.") } : s;
    case "arrive":
      if (s.phase !== "bus") return s;
      return { ...s, phase: "arrival", round: 0, log: log("Arrivée à la base.") };
    case "patientZero":
      if (!s.players.some((p) => p.id === a.player)) return s;
      // Never the chief (R-08, R-27).
      if (immune(s, params, a.player)) return { ...s, log: log(`${nameOf(s, a.player)} est chef d'équipe : il ne peut pas être le patient zéro.`) };
      return {
        ...s,
        patientZero: a.player,
        tonight: s.phase === "night" ? { ...s.tonight, done: [...new Set([...s.tonight.done, "pz" as const])] } : s.tonight,
        players: s.players.map((p) => (p.id === a.player ? { ...p, infected: true, infectedAt: "patient zéro", infectedBy: null } : p.infectedAt === "patient zéro" ? { ...p, infected: false, infectedAt: null } : p)),
        log: log(`Patient zéro : ${nameOf(s, a.player)}.`),
      };
    case "light":
      return { ...s, light: a.on, log: log(a.on ? "Lumière : hall allumé." : "Lumière : hall éteint.") };
    case "cut":
      return { ...s, log: log("Coupure du générateur.") };
    case "door": {
      const door = doorsOf(def, setup).find((d) => d.id === a.door);
      if (!door) return s;
      const name = `${door.letter ? `${door.letter} ` : ""}${door.label}`;
      if (door.locked && !a.force) return { ...s, log: log(`Porte ${name} : accès refusé.`) };
      const doors = { ...s.doors, [a.door]: a.open };
      return {
        ...s,
        doors,
        ...(AIRLOCK.has(a.door) ? { wind: windFor({ at: s.at, doors }), windManual: false } : {}),
        log: log(`Porte ${a.open ? "ouverte" : "fermée"} : ${name}.`),
      };
    }
    case "terminal": {
      const term = def.terminals.find((x) => x.id === a.id);
      return { ...s, terminal: term ? term.id : null, playing: null, circuitShown: false, neutral: null, log: term ? log(`Terminal ouvert : ${term.label}.`) : s.log };
    }
    case "play": {
      const term = def.terminals.find((x) => x.id === s.terminal);
      const file = term?.files.find((f) => f.id === a.file);
      if (!file || !term) return s;
      // A locked terminal shows its files only once its password is given (the archives', V1.4 §3).
      if (def.sandbox?.passwords[term.id] && !s.unlocked.includes(term.id) && !a.force) return { ...s, log: log(`${term.label} : verrouillé, mot de passe d'abord.`) };
      return { ...s, playing: file.id, log: log(`Fichier lancé : ${setup.files?.[file.id]?.name || file.name}.`) };
    }
    case "circuit":
      return { ...s, circuitShown: a.show, terminal: a.show ? null : s.terminal, playing: null, neutral: a.show ? null : s.neutral };
    case "switch": {
      if (a.index < 0 || a.index > 3) return s;
      const switches = [...s.switches] as State["switches"];
      switches[a.index] = a.up;
      return { ...s, switches };
    }
    case "power": {
      const ok = s.switches.every((v, i) => v === params.circuit[i]);
      return { ...s, circuitShown: true, panicReady: s.panicReady || ok, lastPower: ok, log: log(ok ? "Circuit : panic room opérationnelle." : "Circuit : court-circuit.") };
    }
    case "glitch":
      return { ...s, log: log("Effet : faille.") };
    case "blizzard":
      return { ...s, blizzard: a.on };
    case "dark":
      return { ...s, dark: a.on, log: log(a.on ? "Délestage : la base tombe dans le noir." : "Délestage levé : l'éclairage revient.") };
    case "aurora":
      return { ...s, aurora: a.on };
    case "gauge":
      return { ...s, gauge: a.seconds ? runTimer(null, "start", when, a.seconds, "Carburant") : null };
    case "timer": {
      const next = runTimer(a.which === "gauge" ? s.gauge : s.timer, a.cmd, when, a.seconds, a.label);
      return a.which === "gauge" ? { ...s, gauge: next } : { ...s, timer: next };
    }
    case "faultToggle": {
      const all = [...def.faults, ...setup.extraFaults];
      const ids = a.id ? [a.id] : all.map((f) => f.id);
      const faultsOff = a.on ? s.faultsOff.filter((x) => !ids.includes(x)) : [...new Set([...s.faultsOff, ...ids])];
      return { ...s, faultsOff, faultsOn: s.faultsOn.filter((x) => !faultsOff.includes(x)), log: log(a.id ? `Faille ${a.on ? "activée" : "désactivée"} : ${all.find((f) => f.id === a.id)?.title ?? a.id}.` : `Toutes les failles ${a.on ? "activées" : "désactivées"}.`) };
    }
    case "stop":
      // Everything that plays or shows on the projection stops and closes (terminal, box, furniture,
      // faults); the base itself stays as it is (light, doors, load shedding).
      return { ...s, playing: null, terminal: null, circuitShown: false, prop: null, faultsOn: [], ambiances: [], wind: 0, windManual: true, message: null, seerRoom: null, deltaBox: false, gauge: null, timer: null, intrusion: null, drawing: null, blizzard: false, aurora: false, vote: null, log: log("Stop : tout s'arrête sur la projection.") };
    case "neutral":
      return { ...s, neutral: a.mode, ...(a.mode ? { terminal: null, playing: null, circuitShown: false, intrusion: null } : {}) };
    case "media":
      // Play, pause, rewind… happen on the projection only: the evening's state doesn't change.
      return s;
    case "jump": {
      // The meneur's « Sauter à »: no rule checked, the phase is simply set.
      const round = a.phase === "night" ? s.round + 1 : a.phase === "bus" || a.phase === "arrival" ? 0 : Math.max(1, s.round);
      const newDay = a.phase !== s.phase || round !== s.round;
      return {
        ...s,
        phase: a.phase,
        round,
        vote: null,
        lastAction: newDay ? null : s.lastAction,
        foundToday: newDay && a.phase !== "night" ? [] : s.foundToday,
        tonight: a.phase === "night" ? emptyNight() : s.tonight,
        log: log(`Saut à : ${momentOf({ ...s, phase: a.phase, round })}.`),
      };
    }
    case "room": {
      const p = s.players.find((x) => x.id === a.player);
      if (!p || a.room < 1 || a.room > s.players.length) return s;
      const other = s.players.find((x) => x.room === a.room);
      return {
        ...s,
        players: s.players.map((x) => (x.id === p.id ? { ...x, room: a.room } : other && x.id === other.id ? { ...x, room: p.room } : x)),
        log: log(`Correction : ${p.name} passe en chambre ${a.room}${other ? ` (${other.name} prend la ${p.room})` : ""}.`),
      };
    }
    case "drawing":
      return a.strokes?.length ? { ...s, drawing: { strokes: a.strokes, key: when }, neutral: null, log: log("Intrusion dessinée de Marga Berlioz.") } : { ...s, drawing: null };
    case "intrusion":
      return { ...s, intrusion: a.text, log: a.text ? log("Intrusion de Marga Berlioz dans la simulation.") : s.log };
    case "sound": {
      const slot = def.media.find((m) => m.id === a.slot);
      if (!slot) return s;
      if (slot.id === WIND) return { ...s, wind: 1, windManual: true };
      return slot.loop && !s.ambiances.includes(slot.id) ? { ...s, ambiances: [...s.ambiances, slot.id] } : s;
    }
    case "stopSound":
      if (a.slot === WIND) return { ...s, wind: 0, windManual: true };
      return { ...s, ambiances: a.slot ? s.ambiances.filter((x) => x !== a.slot) : [], ...(a.slot ? {} : { wind: 0, windManual: true }) };
    case "wind":
      return { ...s, wind: Math.max(0, Math.min(1, a.level)), windManual: true };
    case "message":
      return { ...s, message: a.text, neutral: a.text ? null : s.neutral, log: a.text ? log("Message de la base à l'écran.") : s.log };
    case "seerRoom": {
      if (a.room === null) return { ...s, seerRoom: null, log: s.seerRoom ? log(`Chambre ${s.seerRoom} cachée.`) : s.log };
      const p = s.players.find((x) => x.room === a.room);
      if (!p) return s;
      return {
        ...s,
        seerRoom: a.room,
        neutral: null,
        tonight: s.phase === "night" ? { ...s.tonight, done: [...new Set([...s.tonight.done, "seer" as const])] } : s.tonight,
        log: log(`Voyante : chambre ${a.room} révélée à l'écran (${p.name}, ${p.infected ? "contaminé" : "sain"}).`),
      };
    }
    case "deltaBox":
      return { ...s, deltaBox: a.show, neutral: a.show ? null : s.neutral };
    case "record":
      return { ...s, log: log("Enregistrement de la salle : 30 s.") };
    case "fault": {
      const fault = [...def.faults, ...setup.extraFaults].find((f) => f.id === a.id);
      if (!fault) return s;
      const title = `${fault.title.charAt(0).toLowerCase()}${fault.title.slice(1)}`;
      if (a.on === false) {
        // Taken away: off the screen, and its terminal closes if it is still showing it.
        if (!s.faultsOn.includes(fault.id)) return s;
        const shown = fault.kind === "terminalFile" && s.terminal === fault.terminal && (s.playing === fault.file || s.playing === null);
        return { ...s, faultsOn: s.faultsOn.filter((x) => x !== fault.id), ...(shown ? { terminal: null, playing: null } : {}), log: log(`Faille retirée : ${title}.`) };
      }
      // A fault switched off for the evening never goes off, not even by mistake.
      if (s.faultsOff.includes(fault.id) || s.faultsOn.includes(fault.id)) return s;
      const next = { ...s, neutral: null, faultsOn: [...s.faultsOn, fault.id], faults: [...s.faults, { id: fault.id, at }], log: log(`Faille : ${title}.`) };
      if (fault.kind === "terminalFile" && fault.terminal && fault.file) return { ...next, terminal: fault.terminal, playing: fault.file, circuitShown: false };
      return next;
    }
    case "night": {
      if (s.phase !== "arrival" && s.phase !== "day") return s;
      const round = s.round + 1;
      return {
        ...s,
        phase: "night",
        round,
        lastExile: null,
        terminal: null,
        playing: null,
        circuitShown: false,
        gauge: null,
        timer: null,
        vote: null,
        blizzard: false,
        aurora: false,
        dark: false,
        parity: false,
        confinement: false,
        event: null,
        announced: [],
        lastAction: null,
        tonight: { ...emptyNight(), panic: s.panicNext },
        panicNext: null,
        // One gesture (Arthur, 28/11): the game's night, and the base in the dark.
        light: false,
        log: [...s.log, { at: momentOf({ ...s, phase: "night", round }), text: "La nuit tombe." }],
      };
    }
    case "panic":
      // The village names who sleeps in the panic room during the day; the meneur can still change it at night.
      if (s.phase === "night") return { ...s, tonight: { ...s.tonight, panic: a.player, done: [...new Set([...s.tonight.done, "panic" as const])] } };
      return { ...s, panicNext: a.player, log: a.player ? log(`Panic room cette nuit : ${nameOf(s, a.player)}.`) : s.log };
    case "tapes":
      // The surveillance tapes are gone (V1.5: the seer reads a room, « seerRoom »); old journals replay as nothing.
      return s.phase === "night" ? { ...s, tonight: { ...s.tonight, done: [...new Set([...s.tonight.done, "tapes" as const])] } } : s;
    case "infect":
      return s.phase === "night" ? { ...s, tonight: { ...s.tonight, infect: a.player, done: [...new Set([...s.tonight.done, "infect" as const])] } } : s;
    case "victim":
      return s.phase === "night" ? { ...s, tonight: { ...s.tonight, victim: a.player, done: [...new Set([...s.tonight.done, "victim" as const])] } } : s;
    case "useItem": {
      const item = def.items.find((i) => i.id === a.item);
      const held = s.items[a.item];
      if (!item || !held || held.used || s.locked) return s;
      // The life syringe follows the witch's rule: it saves tonight's victim, and no one else.
      if (item.effect === "life" && (!s.tonight.victim || a.target !== s.tonight.victim || shielded(s, s.tonight.victim, s.chiefResisted))) return s;
      const items = { ...s.items, [a.item]: { ...held, used: true } };
      const by = nameOf(s, held.holder);
      const done = [...new Set([...s.tonight.done, "items" as const])];
      if (item.effect === "life") return { ...s, items, tonight: { ...s.tonight, life: a.target, done }, log: log(`${item.name} (${by}) sur ${nameOf(s, a.target)}.`) };
      if (item.effect === "death") return { ...s, items, tonight: { ...s.tonight, death: a.target, done }, log: log(`${item.name} (${by}) sur ${nameOf(s, a.target)}.`) };
      return { ...s, items, log: log(`${item.name} utilisé.`) };
    }
    case "giveItem": {
      // The first-aid kit holds both syringes: one holder for both, and it goes as it is (R-23).
      const kit = a.item === "trousse" || a.item === "seringues";
      const ids = kit ? ["vie", "mort"] : [a.item];
      if (!ids.every((id) => def.items.some((i) => i.id === id))) return s;
      const label = kit ? "La trousse de secours" : (def.items.find((i) => i.id === a.item)?.name ?? a.item);
      if (a.player) {
        // One thing per player, the chief's medal included (R-20); the pistol only if it hasn't fired (R-22).
        const holds = carried(def, s, a.player).filter((x) => x !== (kit ? "trousse" : a.item));
        if (holds.length) return { ...s, log: log(`${nameOf(s, a.player)} porte déjà ${holds[0]} : un seul objet par joueur.`) };
        if (a.item === "pistolet" && s.items.pistolet?.used) return { ...s, log: log("Le pistolet a tiré : il ne se transmet plus.") };
      }
      const items = { ...s.items };
      for (const id of ids) items[id] = { holder: a.player, used: s.items[id]?.used ?? false };
      return { ...s, items, found: [...new Set([...s.found, kit ? "trousse" : a.item])], log: log(a.player ? `${label} : ${nameOf(s, a.player)}.` : `${label} : plus personne.`) };
    }
    case "propose":
      return s.phase === "night" ? { ...s, tonight: { ...s.tonight, proposed: a.events } } : s;
    case "deadChoose":
      return s.phase === "night" ? { ...s, vote: null, timer: null, tonight: { ...s.tonight, chosen: a.event, done: [...new Set([...s.tonight.done, "dead" as const])] } } : s;
    case "skip":
      return s.phase === "night" ? { ...s, tonight: { ...s.tonight, done: [...new Set([...s.tonight.done, a.step])] } } : s;
    case "reveal":
      return s.phase === "day" && !s.revealed ? { ...s, revealed: true, log: log(s.announced.length ? `Révélé à la salle : ${s.announced.map((id) => nameOf(s, id)).join(", ")}.` : "Révélé à la salle : aucun mort cette nuit.") } : s;
    case "dawn": {
      if (s.phase !== "night") return s;
      const n = s.tonight;
      const deaths = dawnDeaths(s);
      // Whatever the pack aims at the chief tonight, contamination or death or both, fails once a loop.
      // (The panic room or the quarantine protect first: then the resistance isn't spent.)
      // Two attacks the same night count as one: the chief survives and loses his resistance (R-27).
      const chiefHit = !s.chiefResisted && !!n.victim && shielded(s, n.victim, false) === "chief";
      const resisted = s.chiefResisted || chiefHit;
      const notes: string[] = [];
      if (chiefHit) notes.push(`Le chef d'équipe ${nameOf(s, s.chief)} résiste à l'attaque : il perd sa résistance.`);
      let players = s.players.map((p) => (deaths.includes(p.id) ? { ...p, status: "dead" as const, diedAt: at } : p));
      if (n.infect) {
        const shield = immune(s, params, n.infect) ? "chief" : shielded(s, n.infect, true);
        if (shield === "chief") notes.push(`${nameOf(s, n.infect)} est chef d'équipe : il ne peut pas être contaminé.`);
        else if (shield) notes.push(`${nameOf(s, n.infect)} est protégé : la contamination échoue.`);
        else {
          // The pack bit together: whoever was in it (and not locked in the panic room) that night.
          const by = pack(s).filter((p) => p.id !== n.panic).map((p) => p.name).join(", ") || null;
          players = players.map((p) => (p.id === n.infect && p.status === "alive" ? { ...p, infected: true, infectedAt: momentOf(s), infectedBy: by } : p));
        }
      }
      const event = setup.events.find((e) => e.id === n.chosen) ?? null;
      const others = n.proposed.filter((id) => id !== n.chosen).map((id) => setup.events.find((e) => e.id === id)?.name).filter(Boolean);
      const line = [
        n.infect ? `Contamination : ${nameOf(s, n.infect)}.` : null,
        `Victime : ${nameOf(s, n.victim)}${n.victim && !deaths.includes(n.victim) ? " (sauvée)" : ""}.`,
        n.panic ? `Panic room : ${nameOf(s, n.panic)}.` : null,
        event ? `Les morts choisissent : ${event.name}${others.length ? ` (contre ${others.join(", ")})` : ""}.` : null,
        ...notes,
      ]
        .filter(Boolean)
        .join(" ");
      const day = { ...s, phase: "day" as const };
      const chiefDied = !!s.chief && deaths.includes(s.chief);
      return {
        ...s,
        phase: "day",
        players,
        chief: chiefDied ? null : s.chief,
        chiefResisted: resisted,
        // The day comes back with the light (Arthur, 28/11); the load shedding keeps only the lamp.
        light: true,
        event: event?.id ?? null,
        eventsPlayed: event ? [...s.eventsPlayed, event.id] : s.eventsPlayed,
        announced: deaths,
        revealed: false,
        blizzard: event?.effect === "blizzard",
        aurora: event?.effect === "aurora",
        dark: event?.effect === "dark",
        parity: event?.effect === "parity" || event?.effect === "confinement",
        quarantine: [],
        foundToday: [],
        vote: null,
        timer: null,
        lastTest: null,
        lastRadio: null,
        log: [
          ...s.log,
          { at, text: line },
          ...(chiefDied ? [{ at: momentOf(day), text: "Le chef est mort : il transmet sa médaille." }] : []),
          ...(event ? [{ at: momentOf(day), text: `Événement du jour : ${event.name}.` }] : []),
        ],
      };
    }
    case "exile": {
      if (s.phase !== "day") return s;
      if (!a.player) return { ...s, lastExile: null, log: log("Exil : personne.") };
      const p = s.players.find((x) => x.id === a.player);
      if (!p || p.status !== "alive") return s;
      const wasChief = s.chief === p.id;
      // A healthy chief exiled: « perte de confiance », every power locked until the end of the loop.
      const lockdown = wasChief && !p.infected;
      return {
        ...s,
        players: setPlayer(a.player, { status: "exiled", diedAt: at }),
        chief: dropChief(p.id),
        locked: s.locked || lockdown,
        lastExile: { player: p.id, chief: wasChief, healthy: !p.infected },
        log: [...log(`Exil : ${p.name} (${p.infected ? "contaminé" : "sain"}).`), ...(lockdown ? [{ at, text: "Le chef sain a été exilé : verrouillage général, le village perd tous ses objets jusqu'à la fin de la partie." }] : [])],
      };
    }
    case "kill":
      return { ...s, players: setPlayer(a.player, { status: "dead", diedAt: at }), chief: dropChief(a.player), log: log(`Correction : ${nameOf(s, a.player)} est mort.`) };
    case "revive":
      return { ...s, players: setPlayer(a.player, { status: "alive", diedAt: null }), log: log(`Correction : ${nameOf(s, a.player)} est en vie.`) };
    case "setInfected":
      return {
        ...s,
        players: setPlayer(a.player, { infected: a.infected, infectedAt: a.infected ? `${momentOf(s)} (corrigé)` : null }),
        log: log(`Correction : ${nameOf(s, a.player)} ${a.infected ? "contaminé" : "sain"}.`),
      };
    case "endLoop":
      if (s.phase !== "day" && s.phase !== "night") return s;
      return { ...s, phase: "loopEnd", winner: a.winner, terminal: null, playing: null, vote: null, timer: null, log: log(`Fin de boucle : victoire ${a.winner === "village" ? "du village" : "de la meute"}.`) };
    case "reboot": {
      if (s.phase !== "loopEnd") return s;
      if (s.loop >= params.loops) return { ...s, phase: "bad", log: log("Mauvaise fin.") };
      // The base remembers: the rooms of this loop's dead are sealed with their names; what was found stays found.
      const sealed = { ...s.sealed };
      for (const p of s.players) if (p.status !== "alive") sealed[p.room] = p.name;
      const chiefB1 = s.chief ?? s.chiefB1;
      return {
        ...s,
        phase: "bus",
        loop: s.loop + 1,
        round: 0,
        players: s.players.map((p) => ({ ...p, status: "alive", infected: false, infectedAt: null, infectedBy: null, diedAt: null })),
        past: [...s.past, { loop: s.loop, players: s.players.map((p) => ({ id: p.id, status: p.status, at: p.diedAt })) }],
        patientZero: null,
        sealed,
        light: params.hallLitLoop2,
        terminal: null,
        playing: null,
        circuitShown: false,
        // V1.5 (R-40): the objects are back in their hiding places — to find again; the inventory is empty,
        // the uses come back. The doors stay open; the passwords given stay accepted.
        items: Object.fromEntries(def.items.map((i) => [i.id, { holder: null, used: false }])),
        inventory: [],
        opened: {},
        gestures: [],
        visitSearched: [],
        swaps: {},
        found: [],
        flags: { ...s.flags, badge0: false, badge1: false, badge2: false },
        chiefElected: null,
        seerRoom: null,
        message: null,
        deltaBox: false,
        roomUsed: { test: false, radio: false },
        chiefB1,
        chief: null,
        chiefToConfirm: !!chiefB1,
        chiefResisted: false,
        locked: false,
        trusted: [],
        lastShot: null,
        lastTest: null,
        lastRadio: null,
        lastExile: null,
        quarantine: [],
        panicNext: null,
        foundToday: [],
        lastAction: null,
        tonight: emptyNight(),
        event: null,
        announced: [],
        gauge: null,
        timer: null,
        vote: null,
        blizzard: false,
        aurora: false,
        dark: false,
        parity: false,
        confinement: false,
        winner: null,
        log: log("Reboot de la simulation."),
      };
    }
    case "goodEnd":
      return { ...s, phase: "good", terminal: null, playing: null, intrusion: null, vote: null, timer: null, log: log("Le village vote contre le meneur : bonne fin.") };
    case "badEnd":
      return { ...s, phase: "bad", terminal: null, playing: null, vote: null, timer: null, log: log("Mauvaise fin.") };

    // ───────── V1.2 ─────────
    case "vote": {
      if (a.options.length === 0) return s;
      const seconds = a.kind === "door" ? (params.voteDoorSeconds ?? 60) : a.kind === "dead" ? (params.voteDeadSeconds ?? 60) : (params.voteChiefSeconds ?? 120);
      const label = a.kind === "door" ? "Choix de la porte" : a.kind === "dead" ? "Le moment des morts" : "Élection du chef de mission";
      const tonight = a.kind === "dead" ? { ...s.tonight, proposed: a.options } : s.tonight;
      return { ...s, vote: { kind: a.kind, options: a.options }, tonight, timer: runTimer(null, "start", when, seconds, label), neutral: null };
    }
    case "voteResult": {
      const kind = s.vote?.kind ?? (s.phase === "night" ? "dead" : "door");
      const base = { ...s, vote: null, timer: null };
      if (!a.choice) return { ...base, log: log("Vote annulé.") };
      if (kind === "door") return doDayAction(def, base, a.choice, at);
      if (kind === "dead")
        return { ...base, tonight: { ...s.tonight, chosen: a.choice, done: [...new Set([...s.tonight.done, "dead" as const])] }, log: log(`Les morts votent : ${setup.events.find((e) => e.id === a.choice)?.name ?? a.choice}.`) };
      return { ...base, chief: a.choice, chiefElected: a.choice, chiefToConfirm: false, chiefB1: s.loop === 1 ? a.choice : s.chiefB1, log: log(`Chef d'équipe élu : ${nameOf(s, a.choice)}.`) };
    }
    case "dayAction":
      return doDayAction(def, s, a.id, at);
    case "labForce":
      return { ...s, doors: { ...s.doors, labo: true }, actionsDone: [...new Set([...s.actionsDone, "labo"])], lastAction: "labo", vote: null, timer: null, log: log("Marga Berlioz force la porte du laboratoire.") };
    case "chief": {
      // An heir takes the medal of a dead chief (R-28): one thing per player, so only someone who carries nothing.
      if (a.player && a.heir) {
        const holds = carried(def, s, a.player);
        if (holds.length) return { ...s, log: log(`${nameOf(s, a.player)} porte déjà ${holds[0]} : un seul objet par joueur.`) };
      }
      return {
        ...s,
        chief: a.player,
        chiefElected: a.heir ? s.chiefElected : a.player,
        chiefToConfirm: false,
        chiefB1: s.loop === 1 && a.player && !a.heir ? a.player : s.chiefB1,
        log: log(a.player ? `${a.heir ? "La médaille passe à" : "Chef d'équipe :"} ${nameOf(s, a.player)}.` : "Plus de chef d'équipe."),
      };
    }
    case "chiefConfirm":
      if (!s.chiefB1) return s;
      return { ...s, chief: s.chiefB1, chiefElected: s.chiefB1, chiefToConfirm: false, log: log(`Chef d'équipe confirmé : ${nameOf(s, s.chiefB1)}.`) };
    case "shoot": {
      const gun = s.items.pistolet;
      const shooter = gun?.holder ?? null;
      const target = s.players.find((p) => p.id === a.target);
      // One cartridge per loop, by day only, from a living holder; the pistol is a power, locked too.
      if (s.phase !== "day" || !gun || gun.used || !shooter || s.locked || !target || target.status !== "alive" || target.id === shooter) return s;
      if (s.players.find((p) => p.id === shooter)?.status !== "alive") return s;
      const items = { ...s.items, pistolet: { holder: null, used: true } };
      if (target.infected) {
        return {
          ...s,
          items,
          players: setPlayer(target.id, { status: "dead", diedAt: at }),
          chief: dropChief(target.id),
          trusted: [...s.trusted, shooter],
          lastShot: { shooter, target: target.id, infected: true },
          log: log(`Tir du pistolet : ${nameOf(s, shooter)} abat ${target.name} (contaminé). Le tireur survit.`),
        };
      }
      return {
        ...s,
        items,
        players: s.players.map((p) => (p.id === target.id || p.id === shooter ? { ...p, status: "dead" as const, diedAt: at } : p)),
        chief: s.chief === target.id || s.chief === shooter ? null : s.chief,
        lastShot: { shooter, target: target.id, infected: false },
        log: log(`Tir du pistolet : ${nameOf(s, shooter)} abat ${target.name} (sain). Rongé par la culpabilité, le tireur part dans le froid.`),
      };
    }
    case "bloodTest": {
      const target = s.players.find((p) => p.id === a.target);
      if (!target || s.roomUsed.test || s.locked || !s.found.includes("test")) return s;
      // Incubation: contaminated last night, the test still comes out negative.
      const fresh = target.infectedAt === `Boucle ${s.loop} · Nuit ${s.round}`;
      const positive = target.infected && !fresh;
      return { ...s, roomUsed: { ...s.roomUsed, test: true }, lastTest: { target: target.id, positive }, log: log(`Test sanguin : ${target.name}, ${positive ? "positif" : "négatif"}.`) };
    }
    case "radio": {
      if (s.roomUsed.radio || s.locked || !s.found.includes("radio")) return s;
      const n = pack(s).length;
      return { ...s, roomUsed: { ...s.roomUsed, radio: true }, lastRadio: n, log: log(`Radio : contaminés en vie, ${n}.`) };
    }
    case "quarantine":
      return { ...s, quarantine: a.players.slice(0, 2), log: a.players.length ? log(`Quarantaine : ${a.players.map((id) => nameOf(s, id)).join(" et ")}.`) : s.log };
    case "confinement":
      return {
        ...s,
        confinement: a.on,
        timer: a.on ? runTimer(null, "start", when, params.confinementSeconds ?? 360, "Confinement") : s.timer?.label === "Confinement" ? null : s.timer,
        log: log(a.on ? "Confinement : la base est coupée en deux." : "Porte coupe-feu rouverte."),
      };
    case "flag":
      return { ...s, flags: { ...s.flags, [a.flag]: a.on }, log: log(`Correction : ${flagName(a.flag)} ${a.on ? "trouvé" : "retiré"}.`) };
  }
}

/** What a player carries (R-20): their object, or the chief's medal. */
export function carried(def: Pick<ScenarioDef, "items">, s: Pick<State, "items" | "chief">, playerId: string): string[] {
  const things: string[] = [];
  if (s.chief === playerId) things.push("la médaille du chef");
  if (s.items.vie?.holder === playerId || s.items.mort?.holder === playerId) things.push("trousse");
  for (const i of def.items) if (i.effect !== "life" && i.effect !== "death" && s.items[i.id]?.holder === playerId) things.push(i.id);
  return things.map((t) => (t === "trousse" ? "la trousse de secours" : t === "pistolet" ? "le pistolet" : t === "cle" ? "la clé du PC sécurité" : t));
}

/** Whether a password already given raises the badge as soon as it is found (R-30). */
function raisedBy(def: Pick<ScenarioDef, "sandbox">, s: Pick<State, "unlocked">): boolean {
  return Object.entries(def.sandbox?.passwords ?? {}).some(([id, p]) => p.gives === "badge1" && s.unlocked.includes(id));
}

export function replay(def: ScenarioDef, setup: Setup, actions: { action: Action; at: number }[]): State {
  return actions.reduce((s, a) => apply(def, setup, s, a.action, a.at), initialState(def, setup));
}

/** For the bad ending: every fault triggered, with its moment and what it was. */
export function missedClues(def: ScenarioDef, setup: Setup, s: State): { at: string; text: string }[] {
  const all = [...def.faults, ...setup.extraFaults];
  return s.faults.map((f) => ({ at: f.at, text: all.find((x) => x.id === f.id)?.missed ?? f.id }));
}

/** Who contaminated whom, loop by loop: the end-of-evening recap. */
export function recap(s: State): { name: string; room: number; status: PlayerState["status"]; infected: boolean; infectedAt: string | null; by: string | null }[] {
  return s.players.map((p) => ({ name: p.name, room: p.room, status: p.status, infected: p.infected, infectedAt: p.infectedAt, by: p.infectedBy }));
}

const session = (loop: number) => `SESSION ${String(loop).padStart(2, "0")}`;

/** « Boucle 1 · Nuit 2 » → « SESSION 01, NUIT 2 ». */
function whenOf(at: string | null): string {
  const m = at?.match(/Boucle (\d+) · (Nuit|Jour) (\d+)/);
  return m ? `${session(Number(m[1]))}, ${m[2]!.toUpperCase()} ${m[3]}` : (at ?? "").toUpperCase();
}

const statusLine = (status: PlayerState["status"], at: string | null) => (status === "alive" ? "ACTIF" : `${status === "dead" ? "DÉCÉDÉ" : "EXCLU "} (${whenOf(at)})`);

/**
 * SUJETS.DAT, built from the players: each one's status in this loop, and what became of them in the
 * loops before (that's where they understand they've been watched from the start). Never a side, never an item.
 */
export function registry(s: { loop: number; players: { id: string; name: string; room: number; status: PlayerState["status"]; diedAt: string | null }[]; past: State["past"] }): string[] {
  const width = Math.max(8, ...s.players.map((p) => p.name.length)) + 2;
  const lines = [`PROTOCOLE ALPHA — REGISTRE DES SUJETS — ${session(s.loop)}`, ""];
  for (const p of [...s.players].sort((a, b) => a.room - b.room)) {
    const n = String(p.room).padStart(2, "0");
    lines.push(`SUJET ${n}  CH.${n}  ${p.name.toUpperCase().padEnd(width)}STATUT : ${statusLine(p.status, p.diedAt)}`);
    for (const loop of s.past) {
      const then = loop.players.find((x) => x.id === p.id);
      if (then && then.status !== "alive") lines.push(`${" ".repeat(18 + width)}${session(loop.loop)} : ${statusLine(then.status, then.at)}`);
    }
  }
  return lines;
}
