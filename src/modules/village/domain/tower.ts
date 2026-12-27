/**
 * The tower of the east: its rules, and nothing of how it looks. Turn by turn, one reads what each foe is about to do,
 * and answers with a weapon, a guard or a power; between two floors, a chest, then a door.
 *
 * What makes up a floor (who waits there, the chest, the doors) is drawn from the run's seed: on the day's challenge,
 * everyone climbs the same tower. What happens in a fight is drawn as it comes.
 */

export type Element = "feu" | "eau" | "nat" | "neu";
export const ELEMENTS: Record<Element, string> = { feu: "Feu", eau: "Eau", nat: "Nature", neu: "Neutre" };
const BEATS: Partial<Record<Element, Element>> = { feu: "nat", nat: "eau", eau: "feu" };
/** What an attack is worth against someone: twice, half, or neither. */
export const effect = (a: Element, d: Element): number => (BEATS[a] === d ? 2 : BEATS[d] === a || (a === d && a !== "neu") ? 0.5 : 1);

export interface Weapon {
  n: string;
  ty: Element;
  /** One foe, all of them, or arrows that choose for themselves. */
  t: "one" | "all" | "rand";
  m: number;
  cd: number;
  d: string;
  shots?: number;
  burn?: number;
  heal?: number;
  selfheal?: number;
  steal?: number;
  acc?: number;
  crit?: number;
  critx?: number;
  charge?: number;
  /** What it was before it changed: its picture is the same. */
  was?: WeaponKey;
}
export type WeaponKey = "epee" | "baton" | "masse" | "arc" | "lasso" | "hache" | "dague" | "grimoire" | "gardien" | "phenix" | "sceptre" | "chene" | "sang" | "titan" | "croc" | "infini";
/** Their order matters: the chests are drawn from it. */
export const WEAPONS: Record<WeaponKey, Weapon> = {
  epee: { n: "Épée", ty: "neu", t: "one", m: 1, cd: 0, d: "Frappe une cible. Neutre : brise la garde et interrompt les charges." },
  baton: { n: "Bâton de feu", ty: "feu", t: "one", m: 0.9, cd: 0, burn: 0.25, d: "Frappe et brûle la cible pendant 3 tours." },
  masse: { n: "Masse des marées", ty: "eau", t: "one", m: 0.85, cd: 0, heal: 0.05, d: "Frappe et te soigne de 5 %." },
  arc: { n: "Arc", ty: "nat", t: "rand", shots: 2, m: 0.6, cd: 0, d: "Deux flèches, sur des cibles au hasard." },
  lasso: { n: "Lasso", ty: "neu", t: "all", m: 0.75, cd: 1, d: "Fouette tous les ennemis. Neutre : brise la garde et interrompt les charges." },
  hache: { n: "Hache ardente", ty: "feu", t: "one", m: 2.4, cd: 2, acc: 0.8, d: "Un coup très lourd, qui touche 8 fois sur 10." },
  dague: { n: "Dague des abysses", ty: "eau", t: "one", m: 1.1, cd: 1, crit: 0.35, d: "Un coup vif : 35 % de chances de critique en plus." },
  grimoire: { n: "Grimoire des ronces", ty: "nat", t: "all", m: 1.1, cd: 2, d: "Des ronces frappent tous les ennemis." },
  gardien: { n: "Lame du gardien", was: "epee", ty: "neu", t: "one", m: 2.6, cd: 0, selfheal: 0.08, d: "Frappe et te soigne de 8 %." },
  phenix: { n: "Bâton du phénix", was: "baton", ty: "feu", t: "all", m: 1.7, cd: 0, burn: 0.4, d: "Embrase tous les ennemis." },
  sceptre: { n: "Sceptre des marées", was: "masse", ty: "eau", t: "one", m: 2.3, cd: 0, heal: 0.12, d: "Frappe et te soigne de 12 %." },
  chene: { n: "Arc du vieux chêne", was: "arc", ty: "nat", t: "rand", shots: 4, m: 1.1, cd: 0, acc: 2, d: "Quatre flèches qui ne ratent jamais." },
  sang: { n: "Lasso de sang", was: "lasso", ty: "neu", t: "all", m: 1.6, cd: 1, steal: 0.25, d: "Frappe tous les ennemis et te rend un quart des dégâts." },
  titan: { n: "Hache du titan", was: "hache", ty: "feu", t: "one", m: 5, cd: 2, acc: 0.9, d: "Un coup dévastateur, qui touche 9 fois sur 10." },
  croc: { n: "Croc des abysses", was: "dague", ty: "eau", t: "one", m: 2.1, cd: 0, crit: 0.6, critx: 2.5, d: "60 % de chances de critique en plus, et des critiques bien plus forts." },
  infini: { n: "Grimoire infini", was: "grimoire", ty: "nat", t: "all", m: 1.8, cd: 1, charge: 1, d: "Frappe tous les ennemis et charge ton pouvoir deux fois plus vite." },
};

export type CharmKey = "braise" | "ecume" | "seve" | "echo" | "armure" | "trefle" | "coeur" | "anneau" | "couronne" | "sablier";
export const CHARMS: Record<CharmKey, { n: string; d: (l: number) => string }> = {
  braise: { n: "Braise", d: (l) => `Tes attaques de feu brûlent (${15 + 5 * l} % de ta force par tour)` },
  ecume: { n: "Écume", d: (l) => `Tes attaques d'eau te donnent un bouclier (${10 + 5 * l} % des dégâts)` },
  seve: { n: "Sève", d: (l) => `Tes attaques de nature te soignent (${5 + 3 * l} % des dégâts)` },
  echo: { n: "Écho", d: (l) => `Tes attaques neutres ont ${10 + 8 * l} % de chances de frapper deux fois` },
  armure: { n: "Armure", d: (l) => `${6 * l} % de dégâts subis en moins` },
  trefle: { n: "Trèfle", d: (l) => `${6 * l} % de chances de critique en plus` },
  coeur: { n: "Cœur noir", d: (l) => `Toutes tes attaques te rendent ${3 * l} % des dégâts` },
  anneau: { n: "Anneau vital", d: (l) => `${10 * l} % de PV en plus` },
  couronne: { n: "Couronne", d: (l) => `${15 * l} % d'expérience et de score en plus` },
  sablier: { n: "Sablier", d: (l) => `Ton pouvoir est prêt en ${4 - +(l >= 3) - +(l >= 5)} actions` },
};
/** At its highest level, and with this charm, a weapon becomes another. */
export const BECOMES: [WeaponKey, CharmKey, WeaponKey][] = [
  ["epee", "armure", "gardien"],
  ["baton", "braise", "phenix"],
  ["masse", "couronne", "sceptre"],
  ["arc", "seve", "chene"],
  ["lasso", "coeur", "sang"],
  ["hache", "anneau", "titan"],
  ["dague", "ecume", "croc"],
  ["grimoire", "sablier", "infini"],
];

export type HeroKey = "bran" | "ysolde" | "maelle" | "nolwenn";
export const HEROES: Record<HeroKey, { name: string; is: string; hp: number; w: WeaponKey; power: string; says: string }> = {
  bran: { name: "Bran", is: "Chevalier", hp: 170, w: "epee", power: "Rempart", says: "Soin de 15 %, et 60 % de dégâts subis en moins pendant 2 tours." },
  ysolde: { name: "Ysolde", is: "Mage", hp: 115, w: "baton", power: "Météore", says: "De gros dégâts à tous les ennemis." },
  maelle: { name: "Maëlle", is: "Prêtresse", hp: 135, w: "masse", power: "Prière", says: "Soin de 40 %, et plus de poison ni de brûlure." },
  nolwenn: { name: "Nolwenn", is: "Rôdeuse", hp: 135, w: "arc", power: "Pluie de flèches", says: "Frappe deux fois tous les ennemis." },
};

export type FoeKey = "slime" | "bat" | "flamme" | "skel" | "shroom" | "golem" | "boss";
export const FOES: Record<FoeKey, { n: string; ty: Element; hp: number; atk: number; xp: number }> = {
  slime: { n: "Gluant", ty: "eau", hp: 30, atk: 6, xp: 6 },
  bat: { n: "Chauve-souris", ty: "neu", hp: 22, atk: 4, xp: 6 },
  flamme: { n: "Flammèche", ty: "feu", hp: 26, atk: 5, xp: 7 },
  skel: { n: "Squelette", ty: "feu", hp: 40, atk: 8, xp: 8 },
  shroom: { n: "Champimort", ty: "nat", hp: 34, atk: 5, xp: 8 },
  golem: { n: "Golem moussu", ty: "nat", hp: 70, atk: 7, xp: 12 },
  boss: { n: "Gardien de l'étage", ty: "neu", hp: 165, atk: 10, xp: 50 },
};

export type PactKey = "robuste" | "feroce" | "horde" | "jeune" | "nuit" | "fragile" | "garde";
/** More danger, and a score multiplied by `m`. */
export const PACTS: Record<PactKey, { n: string; d: string; m: number; max: number }> = {
  robuste: { n: "Pacte de la pierre", d: "Les ennemis ont 30 % de PV en plus", m: 1.3, max: 3 },
  feroce: { n: "Pacte du croc", d: "Les ennemis font 25 % de dégâts en plus", m: 1.35, max: 3 },
  horde: { n: "Pacte de la horde", d: "Un ennemi de plus à chaque combat", m: 1.4, max: 1 },
  jeune: { n: "Pacte du jeûne", d: "Plus aucun soin en fin d'étage", m: 1.4, max: 1 },
  nuit: { n: "Pacte de la nuit", d: "Tu ne vois plus ce que préparent les ennemis", m: 1.5, max: 1 },
  fragile: { n: "Pacte de verre", d: "15 % de PV en moins", m: 1.3, max: 2 },
  garde: { n: "Pacte du rempart", d: "Les ennemis commencent chaque combat en garde", m: 1.25, max: 1 },
};

export const MAX_WEAPONS = 4,
  MAX_CHARMS = 4,
  MAX_LEVEL = 5;

export type IntentKey = "atk" | "dbl" | "guard" | "charge" | "big" | "poison" | "burn" | "heal" | "stun" | "wave";
/** What a foe is about to do; `ch`: a neutral weapon can stop it. */
export interface Intent {
  k: IntentKey;
  v?: number;
  ch?: true;
}
export interface Foe {
  id: string;
  k: FoeKey;
  ty: Element;
  elite: boolean;
  lv: number;
  hp: number;
  hpMax: number;
  atk: number;
  xp: number;
  burn: number;
  burnP: number;
  shield: number;
  dead: boolean;
  turn: number;
  charged: boolean;
  next: Intent;
}
export type Room = "fight" | "elite" | "boss" | "rest";
export const ROOMS: Record<Room, { n: string; d: string }> = {
  fight: { n: "Combat", d: "Des ennemis normaux. Coffre de 3 trésors." },
  elite: { n: "Élite", d: "Des ennemis bien plus forts. Coffre de 4 trésors, score doublé." },
  rest: { n: "Feu de camp", d: "Pas de combat : soigne-toi, ou améliore un objet." },
  boss: { n: "Gardien", d: "Le gardien de l'étage. Coffre de 4 trésors et 500 points." },
};
type Item = { kind: "w"; id: WeaponKey } | { kind: "p"; id: CharmKey };
export type Offer = { k: "evo"; w: WeaponKey; p: CharmKey; to: WeaponKey } | { k: "w"; id: WeaponKey } | { k: "p"; id: CharmKey } | { k: "up"; o: Item } | { k: "pact"; id: PactKey } | { k: "refuse" } | { k: "potion" } | { k: "gold" };

/** Someone's climb, whole: kept as it is between two visits. */
export interface Run {
  v: 1;
  hero: HeroKey;
  /** The day of the challenge, or null for a climb of one's own. */
  day: string | null;
  seed: string;
  floor: number;
  room: Room;
  phase: "fight" | "up" | "chest" | "door" | "rest" | "over";
  score: number;
  combo: number;
  kills: number;
  lvl: number;
  xp: number;
  xpN: number;
  /** Improvements still to be chosen. */
  pts: number;
  w: { id: WeaponKey; lv: number; cd: number }[];
  pas: { id: CharmKey; lv: number }[];
  /** Weapons that became others: they are not found again. */
  gone: WeaponKey[];
  pacts: Partial<Record<PactKey, number>>;
  foes: Foe[];
  offers: Offer[];
  doors: Room[];
  base: number;
  hp: number;
  hpMax: number;
  charge: number;
  guard: number;
  parry: boolean;
  poison: number;
  burn: number;
  burnP: number;
  shield: number;
  /** Damage taken, and turns, on this floor. */
  hurt: number;
  turns: number;
}

type Roll = () => number;
/** The same draw from the same words, everywhere. */
export function seeded(words: string): Roll {
  let h = 1779033703 ^ words.length;
  for (let i = 0; i < words.length; i++) {
    h = Math.imul(h ^ words.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const drawn = <V>(a: V[], roll: Roll): V => a[Math.floor(roll() * a.length)]!;
function shuffled<V>(a: V[], roll: Roll): V[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
const round1 = (v: number) => Math.round(v * 10) / 10;

export const charm = (r: Run, id: CharmKey): number => r.pas.find((p) => p.id === id)?.lv ?? 0;
const pact = (r: Run, id: PactKey): number => r.pacts[id] ?? 0;
/** What the pacts multiply the score by. */
export const pactsOf = (r: Run): number => (Object.entries(r.pacts) as [PactKey, number][]).reduce((m, [k, c]) => m * PACTS[k].m ** c, 1);
export const chargeNeeded = (r: Run): number => 4 - +(charm(r, "sablier") >= 3) - +(charm(r, "sablier") >= 5);
const strength = (r: Run) => 10 + 3 * (r.lvl - 1);
const evolved = (id: WeaponKey) => !!WEAPONS[id].was;
const worth = (id: WeaponKey, lv: number) => WEAPONS[id].m * (evolved(id) ? 1 : 1 + 0.2 * (lv - 1));
export const damageOf = (r: Run, id: WeaponKey, lv: number): number => Math.round(strength(r) * worth(id, lv));
/** Turns before it can be used again. */
export const restOf = (id: WeaponKey, lv: number): number => (evolved(id) ? WEAPONS[id].cd : Math.max(0, WEAPONS[id].cd - +(lv >= 3) - +(lv >= 5)));
const armour = (r: Run) => Math.min(0.3, 0.06 * charm(r, "armure"));
export const standing = (r: Run): Foe[] => r.foes.filter((f) => !f.dead);
/** What an intent says, with what it will really cost. Null: hidden by a pact. */
export function told(r: Run, f: Foe): string | null {
  if (pact(r, "nuit")) return null;
  const { k, v = 0 } = f.next,
    n = Math.max(1, Math.round(v * (1 - armour(r))));
  return { atk: `Attaque ${n}`, dbl: `Attaque ${n} × 2`, guard: `Se protège ${v}`, charge: "Charge…", big: `Grosse frappe ${n}`, poison: `Poison ${n}`, burn: `Brûlure ${n}`, heal: "Soigne", stun: "Perd son tour", wave: `Onde de choc ${n}` }[k];
}

// ───────── What happens, step by step ─────────

/** Above someone's head: « me » or a foe. */
export interface Mark {
  on: string;
  text: string;
  tone: "dmg" | "crit" | "hurt" | "heal" | "note";
}
/** One moment of a turn: who acts and how, what is said, what shows, and how things stand after it. */
export interface Beat {
  by: string | null;
  act: WeaponKey | "parry" | "power" | IntentKey | "end" | null;
  says: string[];
  marks: Mark[];
  shake: boolean;
  run: Run;
}
class Turn {
  beats: Beat[] = [];
  now: Omit<Beat, "run"> = Turn.blank();
  constructor(
    readonly r: Run,
    readonly roll: Roll,
  ) {}
  static blank = (): Omit<Beat, "run"> => ({ by: null, act: null, says: [], marks: [], shake: false });
  begin(by: string | null, act: Beat["act"]) {
    this.now = { ...Turn.blank(), by, act };
  }
  say(s: string) {
    this.now.says.push(s);
  }
  mark(on: string, text: string, tone: Mark["tone"]) {
    this.now.marks.push({ on, text, tone });
  }
  end() {
    this.beats.push({ ...this.now, run: structuredClone(this.r) });
    this.now = Turn.blank();
  }
}

const comboUp = (r: Run, v: number) => void (r.combo = Math.min(5, round1(r.combo + v)));
function addScore(r: Run, v: number): number {
  const x = Math.round(v * (1 + 0.15 * charm(r, "couronne")) * r.combo * pactsOf(r));
  r.score += x;
  return x;
}
/** The most HP one can have now; what is gained is there at once. */
function refresh(r: Run) {
  const m = Math.round(r.base * (1 + 0.1 * charm(r, "anneau")) * (1 - 0.15 * pact(r, "fragile")));
  r.hp = Math.max(1, r.hp + m - r.hpMax);
  r.hpMax = m;
}
function heal(t: Turn, a: number) {
  const v = Math.min(t.r.hpMax - t.r.hp, Math.round(a));
  if (v <= 0) return;
  t.r.hp += v;
  t.mark("me", `+${v}`, "heal");
}

// ───────── A floor ─────────

const wild = (floor: number): FoeKey[] => ["slime", "bat", "flamme", ...(floor >= 3 ? (["skel", "shroom"] as const) : []), ...(floor >= 5 ? (["golem"] as const) : [])];
function foe(r: Run, k: FoeKey, n: number, roll: Roll): Foe {
  const F = FOES[k],
    f = r.floor,
    elite = r.room === "elite",
    // After the twentieth floor, the tower runs away with itself.
    more = Math.max(0, f - 20),
    hp = Math.round(F.hp * (1 + 0.25 * (f - 1)) * (elite ? 1.8 : 1) * (1 + 0.3 * pact(r, "robuste")) * 1.08 ** more),
    atk = F.atk * (1 + 0.09 * (f - 1)) * (elite ? 1.35 : 1) * (1 + 0.25 * pact(r, "feroce")) * 1.05 ** more,
    lv = f + (k === "boss" ? 3 : elite ? 2 : Math.floor(roll() * 2));
  return { id: `f${n}`, k, ty: F.ty, elite, lv, hp, hpMax: hp, atk, xp: F.xp * (elite ? 2 : 1), burn: 0, burnP: 0, shield: pact(r, "garde") ? Math.round(atk * 2) : 0, dead: false, turn: 0, charged: false, next: { k: "atk" } };
}
function people(r: Run, roll: Roll): Foe[] {
  const f = r.floor;
  let ks: FoeKey[] = [];
  if (r.room === "boss") {
    ks = f >= 20 ? ["boss", drawn(wild(f), roll)] : ["boss"];
    if (pact(r, "horde")) ks.push(drawn(wild(f), roll));
  } else {
    let n = f === 1 ? 1 : Math.min(3, Math.max(f >= 6 ? 2 : 1, 1 + Math.floor(roll() * (1 + Math.floor(f / 3)))));
    if (r.room === "elite") n = Math.max(1, Math.min(2, n));
    n = Math.min(4, n + pact(r, "horde"));
    for (let i = 0; i < n; i++) ks.push(drawn(wild(f), roll));
  }
  const all = ks.map((k, i) => foe(r, k, i, roll));
  if (r.room === "boss") all[0]!.ty = (["feu", "eau", "nat"] as const)[(f / 10 - 1) % 3]!;
  return all;
}
/** What it will do next, each after its own nature. */
function plan(r: Run, e: Foe, roll: Roll): Intent {
  const a = e.atk,
    n = ((): Intent => {
      switch (e.k) {
        case "slime":
          return roll() < 0.3 ? { k: "guard", v: a * 1.6 } : { k: "atk", v: a };
        case "bat":
          return { k: "dbl", v: a };
        case "flamme":
          return e.turn % 2 ? { k: "atk", v: a } : { k: "burn", v: a * 0.8 };
        case "skel":
          return e.charged ? { k: "big", v: a * 2.5, ch: true } : e.turn % 3 === 2 ? { k: "charge", ch: true } : { k: "atk", v: a };
        case "shroom":
          if (standing(r).some((x) => x !== e && x.hp > 0 && x.hp < x.hpMax * 0.7) && roll() < 0.6) return { k: "heal" };
          return roll() < 0.5 ? { k: "poison", v: a * 0.8 } : { k: "atk", v: a };
        case "golem":
          return e.turn % 2 === 0 ? { k: "guard", v: a * 2 } : { k: "big", v: a * 2 };
        case "boss":
          return [{ k: "atk", v: a } as Intent, { k: "charge", ch: true } as Intent, { k: "wave", v: a * 2.2, ch: true } as Intent][e.turn % 3]!;
      }
    })();
  return n.v ? { ...n, v: Math.max(1, Math.round(n.v)) } : n;
}
function myTurn(r: Run, roll: Roll) {
  r.turns++;
  r.phase = "fight";
  r.parry = false;
  for (const w of r.w) w.cd = Math.max(0, w.cd - 1);
  for (const f of standing(r)) f.next = plan(r, f, roll);
}
function enter(t: Turn, room: Room) {
  const { r } = t;
  Object.assign(r, { room, parry: false, shield: 0, guard: 0, offers: [], doors: [] });
  t.begin(null, null);
  if (room === "rest") {
    Object.assign(r, { foes: [], phase: "rest" });
    t.say(`Étage ${r.floor}. Un feu de camp crépite.`);
    return t.end();
  }
  Object.assign(r, { hurt: 0, turns: 0 });
  for (const w of r.w) w.cd = 0;
  r.foes = people(r, seeded(`${r.seed}|s${r.floor}${room}`));
  if (r.floor === 21) t.say("La tour s'emballe : les ennemis grandissent de plus en plus vite !");
  t.say(room === "boss" ? `Étage ${r.floor}. Le gardien de l'étage barre le passage !` : room === "elite" ? `Étage ${r.floor}. Des ennemis d'élite t'attendent !` : r.foes.length > 1 ? `Étage ${r.floor}. Des ennemis surgissent !` : `Étage ${r.floor}. ${FOES[r.foes[0]!.k].n} en vue !`);
  myTurn(r, t.roll);
  t.end();
}
/** A new climb. `day`: that day's challenge, the same tower for all. */
export function begin(hero: HeroKey, day: string | null, roll: Roll = Math.random): { run: Run; beats: Beat[] } {
  const { hp, w } = HEROES[hero];
  const run: Run = { v: 1, hero, day, seed: day ? `D${day}` : `L${roll()}`, floor: 1, room: "fight", phase: "fight", score: 0, combo: 1, kills: 0, lvl: 1, xp: 0, xpN: 10, pts: 0, w: [{ id: w, lv: 1, cd: 0 }], pas: [], gone: [], pacts: {}, foes: [], offers: [], doors: [], base: hp, hp, hpMax: hp, charge: 0, guard: 0, parry: false, poison: 0, burn: 0, burnP: 0, shield: 0, hurt: 0, turns: 0 };
  const t = new Turn(run, roll);
  enter(t, "fight");
  return { run, beats: t.beats };
}

// ───────── My turn ─────────

interface Blow {
  effects: number[];
  crit: boolean;
  broke: boolean;
  stopped: string[];
}
function strike(t: Turn, w: Run["w"][number], e: Foe, b: Blow) {
  const { r, roll } = t,
    W = WEAPONS[w.id];
  if (roll() > Math.min(1, W.acc ?? 0.95)) return t.mark(e.id, "Raté", "note");
  const ef = effect(W.ty, e.ty);
  b.effects.push(ef);
  let d = strength(r) * worth(w.id, w.lv) * ef * (0.92 + roll() * 0.16);
  const crit = roll() < 0.05 + 0.06 * charm(r, "trefle") + (W.crit ?? 0);
  if (crit) {
    d *= W.critx ?? 1.6;
    b.crit = t.now.shake = true;
  }
  d = Math.max(1, Math.round(d));
  const neutral = W.ty === "neu";
  if (e.shield > 0) {
    if (neutral) {
      e.shield = 0;
      b.broke = true;
      t.mark(e.id, "Garde brisée", "note");
    } else {
      const a = Math.min(e.shield, d);
      e.shield -= a;
      d -= a;
    }
  }
  if (neutral && e.next.ch && e.hp - d > 0) {
    e.next = { k: "stun" };
    e.charged = false;
    b.stopped.push(FOES[e.k].n);
    t.mark(e.id, "Interrompu", "note");
  }
  e.hp = Math.max(0, e.hp - d);
  t.mark(e.id, `-${d}${ef > 1 ? " ×2" : ef < 1 ? " ×½" : ""}`, crit || ef > 1 ? "crit" : "dmg");
  const burns = (W.burn ?? 0) + (W.ty === "feu" && charm(r, "braise") ? 0.15 + 0.05 * charm(r, "braise") : 0);
  if (burns && d > 0) {
    e.burn = 3;
    e.burnP = Math.max(e.burnP, Math.round(strength(r) * burns));
  }
  if (W.ty === "eau" && charm(r, "ecume") && d > 0) r.shield += Math.round(d * (0.1 + 0.05 * charm(r, "ecume")));
  const back = 0.03 * charm(r, "coeur") + (W.steal ?? 0) + (W.ty === "nat" && charm(r, "seve") ? 0.05 + 0.03 * charm(r, "seve") : 0);
  if (back) heal(t, d * back);
}
function strikeWith(t: Turn, i: number, at: Foe | undefined) {
  const { r, roll } = t,
    w = r.w[i]!,
    W = WEAPONS[w.id],
    b: Blow = { effects: [], crit: false, broke: false, stopped: [] },
    up = () => standing(r).filter((e) => e.hp > 0);
  w.cd = restOf(w.id, w.lv) + 1;
  t.begin("me", w.id);
  t.say(`${W.n} !`);
  const once = () => {
    if (W.t === "one") {
      if (at && at.hp > 0) strike(t, w, at, b);
    } else if (W.t === "all") up().forEach((e) => strike(t, w, e, b));
    else
      for (let k = 0; k < (W.shots ?? 1); k++) {
        const left = up();
        if (!left.length) break;
        strike(t, w, drawn(left, roll), b);
      }
  };
  once();
  if (W.ty === "neu" && charm(r, "echo") && roll() < 0.1 + 0.08 * charm(r, "echo") && (W.t !== "one" || (at && at.hp > 0)) && up().length) {
    once();
    t.say("Écho : l'attaque frappe encore !");
  }
  if (W.selfheal) heal(t, r.hpMax * W.selfheal);
  if (W.heal) heal(t, r.hpMax * W.heal);
  if (b.stopped.length) t.say(`${b.stopped.join(", ")} : concentration perdue !`);
  else if (b.broke) t.say("La garde ennemie vole en éclats !");
  if (b.effects.some((x) => x > 1)) t.say("C'est super efficace !");
  else if (b.effects.length && b.effects.every((x) => x < 1)) t.say("Ce n'est pas très efficace…");
  else if (b.crit) t.say("Coup critique !");
  const more = (b.effects.some((x) => x > 1) ? 0.1 : 0) + (b.broke ? 0.2 : 0) + 0.3 * b.stopped.length;
  if (more) comboUp(r, more);
  r.charge = Math.min(chargeNeeded(r), r.charge + 1 + (W.charge ?? 0));
}
function parry(t: Turn) {
  const { r } = t;
  t.begin("me", "parry");
  r.parry = true;
  r.charge = Math.min(chargeNeeded(r), r.charge + 1);
  t.say("Tu te mets en garde.");
  t.mark("me", "En garde", "note");
  if (!pact(r, "nuit") && standing(r).some((e) => e.next.k === "big" || e.next.k === "wave")) {
    comboUp(r, 0.3);
    t.say("Parade parfaite ! Série +0,3.");
  }
}
function power(t: Turn) {
  const { r, roll } = t;
  t.begin("me", "power");
  t.now.shake = true;
  r.charge = 0;
  t.say(`${HEROES[r.hero].power} !`);
  const all = (k: number, tone: Mark["tone"]) => {
    for (const e of standing(r)) {
      if (e.hp <= 0) continue;
      let d = Math.round(strength(r) * k * (0.9 + roll() * 0.2));
      const a = Math.min(e.shield, d);
      e.shield -= a;
      d -= a;
      e.hp = Math.max(0, e.hp - d);
      t.mark(e.id, `-${d}`, tone);
    }
  };
  if (r.hero === "bran") {
    r.guard = 2;
    heal(t, r.hpMax * 0.15);
  } else if (r.hero === "ysolde") all(2.5, "crit");
  else if (r.hero === "maelle") {
    r.poison = r.burn = 0;
    heal(t, r.hpMax * 0.4);
  } else {
    all(1, "dmg");
    all(1, "crit");
  }
}
/** Those who have just fallen, and what they leave. */
function falls(t: Turn) {
  const { r } = t;
  let n = 0;
  for (const e of r.foes) {
    if (e.hp > 0 || e.dead) continue;
    e.dead = true;
    n++;
    comboUp(r, 0.1);
    r.kills++;
    addScore(r, e.k === "boss" ? 500 : e.elite ? 25 : 10);
    r.xp += Math.round(e.xp * (1 + 0.15 * charm(r, "couronne")) * (1 + 0.05 * (r.floor - 1)));
    while (r.xp >= r.xpN) {
      r.xp -= r.xpN;
      r.pts++;
      r.lvl++;
      r.base = Math.round(r.base * 1.06);
      refresh(r);
      r.xpN = Math.round(r.xpN * 1.06 + 2);
    }
    t.say(`${FOES[e.k].n} : hors de combat !`);
  }
  if (n < 2) return;
  comboUp(r, 0.2 * (n - 1));
  t.say(`Coup multiple ! Série +${(0.1 * n + 0.2 * (n - 1)).toFixed(1).replace(".", ",")}.`);
}

// ───────── Theirs ─────────

function hurt(t: Turn, raw: number, k: IntentKey): number {
  const { r } = t;
  let d = Math.max(1, Math.round(raw * (1 - armour(r)) * (r.guard > 0 ? 0.4 : 1) * (r.parry ? 0.5 : 1)));
  if (r.shield > 0) {
    const a = Math.min(r.shield, d);
    r.shield -= a;
    d -= a;
    if (!d) {
      t.mark("me", "Bloqué", "note");
      return 0;
    }
  }
  r.hp = Math.max(0, r.hp - d);
  r.hurt += d;
  t.mark("me", `-${d}`, "hurt");
  t.now.shake = true;
  if (!r.parry && r.combo > 1) {
    const big = k === "big" || k === "wave";
    r.combo = Math.max(1, round1(big ? 1 + (r.combo - 1) / 2 : r.combo - 0.2));
    if (big) t.say("Coup encaissé : ta série est coupée en deux !");
  }
  return d;
}
function foeActs(t: Turn, e: Foe) {
  const { r } = t,
    { k, v = 0 } = e.next,
    n = FOES[e.k].n;
  e.shield = 0;
  e.turn++;
  switch (k) {
    case "atk":
      t.say(`${n} attaque !`);
      return void hurt(t, v, k);
    case "dbl":
      t.say(`${n} attaque deux fois !`);
      hurt(t, v, k);
      if (r.hp > 0) hurt(t, v, k);
      return;
    case "guard":
      e.shield = v;
      t.say(`${n} se protège.`);
      return t.mark(e.id, "En garde", "note");
    case "stun":
      return t.say(`${n} reprend ses esprits.`);
    case "charge":
      e.charged = true;
      return t.say(`${n} rassemble ses forces…`);
    case "big":
      e.charged = false;
      t.say(`${n} frappe de toutes ses forces !`);
      return void hurt(t, v, k);
    case "poison":
      t.say(`${n} lance des spores !`);
      if (hurt(t, v, k) && !r.poison) {
        r.poison = 3;
        t.say("Le poison te gagne.");
      }
      return;
    case "burn":
      t.say(`${n} crache des flammes !`);
      if (hurt(t, v, k)) Object.assign(r, { burn: 3, burnP: Math.max(1, Math.round(v * 0.5)) });
      return;
    case "heal": {
      const weak = standing(r)
          .filter((x) => x.hp > 0)
          .sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0]!,
        w = Math.min(weak.hpMax - weak.hp, Math.round(weak.hpMax * 0.25));
      weak.hp += w;
      t.mark(weak.id, `+${w}`, "heal");
      return t.say(weak === e ? `${n} se soigne.` : `${n} soigne ${FOES[weak.k].n}.`);
    }
    case "wave":
      t.say(`${n} lance une onde de choc !`);
      hurt(t, v, k);
  }
}
/** Everyone else's turn, until it is mine again, or until one side is down. */
function theirs(t: Turn) {
  const { r } = t;
  for (const e of standing(r)) {
    if (e.dead) continue;
    if (e.burn > 0) {
      t.begin(e.id, null);
      e.burn--;
      e.hp = Math.max(0, e.hp - e.burnP);
      t.mark(e.id, `-${e.burnP}`, "dmg");
      t.say(`${FOES[e.k].n} brûle encore.`);
      falls(t);
      t.end();
      if (e.dead) {
        if (!standing(r).length) return won(t);
        continue;
      }
    }
    t.begin(e.id, e.next.k);
    foeActs(t, e);
    if (r.hp <= 0) {
      r.phase = "over";
      t.say("Tu es à terre.");
      return t.end();
    }
    t.end();
  }
  t.begin(null, "end");
  const ache = (d: number) => {
    r.hp = Math.max(1, r.hp - d);
    r.hurt += d;
    t.mark("me", `-${d}`, "hurt");
  };
  if (r.poison > 0) {
    r.poison--;
    ache(Math.max(1, Math.round(r.hpMax * 0.04)));
  }
  if (r.burn > 0) {
    r.burn--;
    ache(r.burnP);
  }
  if (r.guard > 0) r.guard--;
  myTurn(r, t.roll);
  t.end();
}

// ───────── Between two floors ─────────

function won(t: Turn) {
  const { r } = t,
    f = r.floor;
  t.begin(null, "end");
  let g = addScore(r, 100 * f * (r.room === "elite" ? 2 : 1)),
    said = `Étage ${f} terminé ! +`;
  if (!r.hurt) {
    g += addScore(r, 50 * f);
    said = "Sans une égratignure ! +";
  }
  t.say(`${said}${g} points.`);
  if (r.turns <= 3) {
    t.say(`Éclair : +${addScore(r, 40 * f * (4 - r.turns))} !`);
    comboUp(r, 0.2);
  }
  if (!r.hurt) comboUp(r, 0.3);
  if (!pact(r, "jeune")) heal(t, r.hpMax * 0.25);
  Object.assign(r, { poison: 0, burn: 0, guard: 0, shield: 0, parry: false });
  spend(r, true);
  t.end();
}
/** What can still be improved, in the order it is shown. */
export const improvable = (r: Run): Item[] => [...r.w.filter((w) => !evolved(w.id) && w.lv < MAX_LEVEL).map((w): Item => ({ kind: "w", id: w.id })), ...r.pas.filter((p) => p.lv < MAX_LEVEL).map((p): Item => ({ kind: "p", id: p.id }))];
export const levelOf = (r: Run, o: Item): number => (o.kind === "w" ? r.w.find((w) => w.id === o.id) : r.pas.find((p) => p.id === o.id))?.lv ?? 0;
function improve(r: Run, o: Item) {
  const it = o.kind === "w" ? r.w.find((w) => w.id === o.id) : r.pas.find((p) => p.id === o.id);
  if (it) it.lv++;
  if (o.id === "anneau") refresh(r);
}
/** Improvements first, then the chest (or, after a rest, the doors). */
function spend(r: Run, chest: boolean) {
  if (r.pts > 0 && improvable(r).length) return void (r.phase = "up");
  if (r.pts > 0) {
    addScore(r, 60 * r.floor * r.pts);
    r.pts = 0;
  }
  if (!chest) return openDoors(r);
  r.offers = offers(r, r.room === "elite" || r.room === "boss" ? 4 : 3, seeded(`${r.seed}|c${r.floor}`));
  r.phase = "chest";
}
function offers(r: Run, n: number, roll: Roll): Offer[] {
  const out: Offer[] = [],
    pool: Offer[] = [];
  for (const [w, p, to] of BECOMES) if (levelOf(r, { kind: "w", id: w }) >= MAX_LEVEL && charm(r, p)) out.push({ k: "evo", w, p, to });
  if (r.w.length < MAX_WEAPONS) for (const id of Object.keys(WEAPONS) as WeaponKey[]) if (!evolved(id) && !r.w.some((w) => w.id === id) && !r.gone.includes(id)) pool.push({ k: "w", id });
  if (r.pas.length < MAX_CHARMS) for (const id of Object.keys(CHARMS) as CharmKey[]) if (!charm(r, id)) pool.push({ k: "p", id });
  shuffled(pool, roll);
  while (out.length < n && pool.length) out.push(pool.pop()!);
  if (out.length < n) {
    const ups = shuffled(improvable(r), roll);
    while (out.length < n - 1 && ups.length) out.push({ k: "up", o: ups.pop()! });
  }
  const left = (Object.keys(PACTS) as PactKey[]).filter((k) => pact(r, k) < PACTS[k].max);
  if (!out.length && !improvable(r).length && r.w.length >= MAX_WEAPONS && r.pas.length >= MAX_CHARMS && left.length)
    return [
      ...shuffled(left, roll)
        .slice(0, 3)
        .map((id): Offer => ({ k: "pact", id })),
      { k: "refuse" },
    ];
  if (out.length < n) out.push({ k: "potion" });
  if (out.length < n) out.push({ k: "gold" });
  const res = out.slice(0, n);
  if (r.floor >= 20 && left.length) res[res.length - 1] = { k: "pact", id: drawn(left, roll) };
  return res;
}
function openDoors(r: Run) {
  const next = r.floor + 1,
    roll = seeded(`${r.seed}|d${r.floor}`);
  let ds: Room[] = ["boss"];
  if (next % 10) {
    ds = ["fight"];
    if (next >= 3 && roll() < 0.8) ds.push("elite");
    if (next >= 2 && r.room !== "rest" && roll() < 0.7) ds.push("rest");
    if (ds.length < 2 && next >= 3) ds.push("elite");
  }
  Object.assign(r, { doors: ds, offers: [], phase: "door" });
}
function take(t: Turn, o: Offer) {
  const { r } = t;
  switch (o.k) {
    case "evo": {
      const w = r.w.find((x) => x.id === o.w)!;
      Object.assign(w, { id: o.to, lv: MAX_LEVEL });
      r.gone.push(o.w);
      t.say(`${WEAPONS[o.w].n} devient ${WEAPONS[o.to].n} !`);
      break;
    }
    case "w":
      r.w.push({ id: o.id, lv: 1, cd: 0 });
      break;
    case "p":
      r.pas.push({ id: o.id, lv: 1 });
      if (o.id === "anneau") refresh(r);
      break;
    case "up":
      improve(r, o.o);
      break;
    case "pact":
      r.pacts[o.id] = pact(r, o.id) + 1;
      if (o.id === "fragile") refresh(r);
      t.say(`${PACTS[o.id].n} scellé : score ×${pactsOf(r).toFixed(2).replace(".", ",")} !`);
      break;
    case "refuse":
      addScore(r, 100 * r.floor);
      break;
    case "potion":
      heal(t, r.hpMax * 0.5);
      break;
    case "gold":
      addScore(r, 200 + 50 * r.floor);
  }
  openDoors(r);
}

// ───────── What one does ─────────

export type Move = { t: "arme"; i: number; foe?: string } | { t: "parer" } | { t: "pouvoir" } | { t: "choix"; i: number };
/** Plays one move. Null when it isn't possible now: nothing changed. The run given is left as it was. */
export function play(was: Run, m: Move, roll: Roll = Math.random): { run: Run; beats: Beat[] } | null {
  const r = structuredClone(was),
    t = new Turn(r, roll);
  if (m.t === "choix") {
    t.begin(null, null);
    if (r.phase === "up") {
      const o = improvable(r)[m.i];
      if (!o) return null;
      improve(r, o);
      r.pts--;
      spend(r, r.room !== "rest");
    } else if (r.phase === "chest") {
      const o = r.offers[m.i];
      if (!o) return null;
      take(t, o);
    } else if (r.phase === "rest") {
      if (m.i !== 0 && m.i !== 1) return null;
      addScore(r, 50 * r.floor);
      if (m.i === 0) {
        heal(t, r.hpMax * 0.4);
        openDoors(r);
      } else {
        r.pts++;
        spend(r, false);
      }
    } else if (r.phase === "door") {
      const d = r.doors[m.i];
      if (!d) return null;
      r.floor++;
      enter(t, d);
      return { run: r, beats: t.beats };
    } else return null;
    t.end();
    return { run: r, beats: t.beats };
  }
  if (r.phase !== "fight") return null;
  if (m.t === "arme") {
    const w = r.w[m.i];
    if (!w || w.cd > 0) return null;
    const left = standing(r),
      at = left.length === 1 ? left[0] : left.find((e) => e.id === m.foe);
    if (WEAPONS[w.id].t === "one" && !at) return null;
    strikeWith(t, m.i, at);
  } else if (m.t === "parer") parry(t);
  else {
    if (r.charge < chargeNeeded(r)) return null;
    power(t);
  }
  falls(t);
  t.end();
  if (standing(r).length) theirs(t);
  else won(t);
  return { run: r, beats: t.beats };
}

// ───────── Kept between two visits ─────────

const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 2_000_000_000;
const listed = (v: unknown, most: number, ok: (o: Record<string, unknown>) => boolean) => Array.isArray(v) && v.length <= most && v.every((o) => typeof o === "object" && o !== null && ok(o as Record<string, unknown>));
const has = (o: object, k: unknown) => typeof k === "string" && Object.hasOwn(o, k);
/** A climb as it was kept, or null when it makes no sense: one starts again rather than being stuck in it. */
export function readRun(v: unknown): Run | null {
  if (typeof v !== "object" || v === null) return null;
  const r = v as Record<string, unknown>;
  const ok =
    r.v === 1 &&
    has(HEROES, r.hero) &&
    (r.day === null || (typeof r.day === "string" && /^\d{4}-\d\d-\d\d$/.test(r.day))) &&
    typeof r.seed === "string" &&
    r.seed.length < 60 &&
    has(ROOMS, r.room) &&
    ["fight", "up", "chest", "door", "rest", "over"].includes(r.phase as string) &&
    ["floor", "score", "combo", "kills", "lvl", "xp", "xpN", "pts", "base", "hp", "hpMax", "charge", "guard", "poison", "burn", "burnP", "shield", "hurt", "turns"].every((k) => isCount(r[k])) &&
    typeof r.parry === "boolean" &&
    listed(r.w, MAX_WEAPONS, (o) => has(WEAPONS, o.id) && isCount(o.lv) && isCount(o.cd)) &&
    (r.w as unknown[]).length > 0 &&
    listed(r.pas, MAX_CHARMS, (o) => has(CHARMS, o.id) && isCount(o.lv)) &&
    listed(r.foes, 4, (o) => typeof o.id === "string" && has(FOES, o.k) && has(ELEMENTS, o.ty) && isCount(o.hp) && isCount(o.hpMax) && typeof o.next === "object" && o.next !== null) &&
    listed(r.offers, 4, (o) => typeof o.k === "string") &&
    Array.isArray(r.doors) &&
    r.doors.length <= 3 &&
    r.doors.every((d) => has(ROOMS, d)) &&
    Array.isArray(r.gone) &&
    typeof r.pacts === "object" &&
    r.pacts !== null &&
    Object.keys(r.pacts).every((k) => has(PACTS, k));
  return ok ? (v as Run) : null;
}
/** Today's challenge, by the clock of the club. */
export const challengeDay = (now = new Date()): string => now.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
