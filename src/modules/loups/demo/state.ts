/**
 * The demonstration station: an invented base (« Station témoin »), to show people who will also PLAY
 * what the room's screen can do. It shares nothing with the real scenario: its own plan, its own finds,
 * its own rules (here, in full). Nothing in it may hint at Antarctica's story. Pure: the phone, the
 * screen (which can also run alone, from its keyboard) and the server all apply the same gestures.
 */
export const ROOMS = ["dome", "obs", "serre", "meteo", "refec", "forage", "garage"] as const;
export type Room = (typeof ROOMS)[number];
export type Wing = Exclude<Room, "dome">;
export const WINGS = ROOMS.filter((r): r is Wing => r !== "dome");

export const ROOM_NAMES: Record<Room, string> = {
  dome: "Dôme",
  obs: "Observatoire",
  serre: "Serre",
  meteo: "Météo",
  refec: "Réfectoire",
  forage: "Forage",
  garage: "Garage",
};
const THE: Record<Room, string> = {
  dome: "le dôme",
  obs: "l’observatoire",
  serre: "la serre",
  meteo: "la station météo",
  refec: "le réfectoire",
  forage: "la salle de forage",
  garage: "le garage",
};

export type Find = "lampe" | "jumelles" | "thermos" | "barometre" | "corde" | "casque" | "radio";
export const FIND_NAMES: Record<Find, string> = {
  lampe: "Une lampe torche",
  jumelles: "Des jumelles",
  thermos: "Un thermos tiède",
  barometre: "Un baromètre",
  corde: "Une corde",
  casque: "Un casque",
  radio: "Un talkie-walkie",
};

export interface Spot {
  /** `serre.2`: the room, and the place's number on the screen. */
  id: string;
  room: Room;
  label: string;
  /** From the room's centre, on the 1920 × 1080 plan. */
  dx: number;
  dy: number;
  line: string;
  find?: Find;
}
const spots = (room: Room, list: [label: string, dx: number, dy: number, line: string, find?: Find][]): Spot[] =>
  list.map(([label, dx, dy, line, find], i) => ({ id: `${room}.${i + 1}`, room, label, dx, dy, line, find }));

export const SPOTS: Spot[] = [
  ...spots("dome", [
    ["La table ronde", 0, 24, "SUR LA TABLE, UN TALKIE-WALKIE. IL GRÉSILLE ENCORE.", "radio"],
    ["Le portemanteau", -80, -28, "SEPT MANTEAUX. HUIT CROCHETS."],
    ["Le tableau de service", 80, -28, "LE MÉNAGE : C’ÉTAIT LE TOUR DE PERSONNE."],
  ]),
  ...spots("obs", [
    ["Le télescope", 0, 6, "IL EST RÉGLÉ SUR L’HORIZON. PAS SUR LE CIEL."],
    ["Le tiroir", -66, 40, "AU FOND DU TIROIR, DES JUMELLES.", "jumelles"],
    ["Le tabouret", 66, 40, "IL EST ENCORE CHAUD. NON. C’EST LE RADIATEUR."],
  ]),
  ...spots("serre", [
    ["Sous le bac", -108, 62, "DE LA TERRE, DES GANTS, UN SÉCATEUR ROUILLÉ."],
    ["L’arrosoir", 28, 62, "IL EST PLEIN. QUELQU’UN S’EN OCCUPE ENCORE."],
    ["L’étagère", 112, -42, "DERRIÈRE LES POTS, SUR L’ÉTAGÈRE : UNE LAMPE TORCHE.", "lampe"],
  ]),
  ...spots("meteo", [
    ["L’écran", -79, -2, "MÉTÉO DE DEMAIN : LA MÊME, EN PIRE."],
    ["Le cadran", 74, 16, "L’AIGUILLE TREMBLE. LA PRESSION CHUTE."],
    ["La boîte", 15, 51, "DANS LA BOÎTE, UN BAROMÈTRE BIEN EMBALLÉ.", "barometre"],
  ]),
  ...spots("refec", [
    ["La première table", -104, -3, "UNE PARTIE DE CARTES, ARRÊTÉE EN PLEIN MILIEU."],
    ["Le comptoir", 0, 76, "SUR LE COMPTOIR, UN THERMOS. IL EST ENCORE TIÈDE.", "thermos"],
    ["Le menu", 104, -3, "AU MENU : TARTIFLETTE. ENCORE."],
  ]),
  ...spots("forage", [
    ["Le puits", 0, 10, "TROIS MILLE MÈTRES DE GLACE. ON N’EN VOIT PAS LE FOND."],
    ["Le crochet", -62, 26, "UN CASQUE. UN PRÉNOM EST ÉCRIT DEDANS, ILLISIBLE.", "casque"],
    ["La manette", 62, 26, "ELLE EST SUR « ARRÊT ». TANT MIEUX."],
  ]),
  ...spots("garage", [
    ["La première chenillette", -92, 8, "PAS DE CLÉ SUR LE CONTACT. ÉVIDEMMENT."],
    ["La deuxième chenillette", 92, 8, "LE RÉSERVOIR EST PLEIN. LA BATTERIE EST MORTE."],
    ["L’établi", -116, 81, "SOUS L’ÉTABLI, TRENTE MÈTRES DE CORDE.", "corde"],
  ]),
];
export const spotsIn = (room: Room) => SPOTS.filter((s) => s.room === room);

export type Weather = "calme" | "blizzard" | "aurore";
export type Tone = "ok" | "bad" | "ice";

export interface DemoState {
  power: boolean;
  /** The doors open between the dome and the other rooms. */
  doors: Wing[];
  /** Where the group stands, and whether the screen looks at that room or at the whole plan. */
  at: Room;
  near: boolean;
  weather: Weather;
  searched: string[];
  /** The last thing found, shown large until the next gesture. */
  card: Find | null;
  intruder: { from: Wing; penguin: boolean } | null;
  /** The sentence at the bottom of the screen. */
  line: string;
  banner: { text: string; tone: Tone } | null;
  /** One more at each gesture: the screen plays a gesture's effects once. */
  n: number;
}
export type DemoView = DemoState & { version: number };

export const START: DemoState = {
  power: false,
  doors: [],
  at: "dome",
  near: false,
  weather: "calme",
  searched: [],
  card: null,
  intruder: null,
  line: "… RECHERCHE DU SIGNAL",
  banner: null,
  n: 0,
};

export type DemoAction =
  | { t: "power"; on: boolean }
  | { t: "door"; room: Wing }
  | { t: "go"; room: Room }
  | { t: "plan" }
  | { t: "search"; spot: string }
  | { t: "weather"; weather: Weather }
  | { t: "intrude"; from: Wing }
  | { t: "penguin" }
  | { t: "gone" }
  | { t: "say"; text: string }
  | { t: "reset" };

export const SAY_MAX = 60;
const WEATHER: Record<Weather, { line: string; banner: DemoState["banner"] }> = {
  calme: { line: "LE VENT TOMBE. −45 °C DEHORS.", banner: null },
  blizzard: { line: "ALERTE MÉTÉO : LE BLIZZARD EST SUR NOUS", banner: { text: "BLIZZARD", tone: "ice" } },
  aurore: { line: "LE VENT TOMBE. LE CIEL S’OUVRE.", banner: null },
};

/** One gesture. Always answers with a new state, so the screen reacts even to a refusal. */
export function applyDemo(s: DemoState, a: DemoAction): DemoState {
  const next: DemoState = { ...s, n: s.n + 1, banner: null, card: null };
  const up = (room: Room) => THE[room].toUpperCase();
  switch (a.t) {
    case "reset":
      return { ...START, n: s.n + 1 };
    case "power":
      return { ...next, power: a.on, line: a.on ? "COURANT RÉTABLI · MISE SOUS TENSION DES MODULES" : "COUPURE DE COURANT" };
    case "door": {
      const open = !s.doors.includes(a.room);
      // Shutting the door behind the group would lock them in: they come back to the dome first.
      const back = !open && s.at === a.room;
      return {
        ...next,
        doors: open ? [...s.doors, a.room] : s.doors.filter((d) => d !== a.room),
        ...(back ? { at: "dome" as const, near: false } : {}),
        line: `${ROOM_NAMES[a.room].toUpperCase()} : ${open ? "ACCÈS AUTORISÉ" : "PORTE VERROUILLÉE"}`,
        banner: open ? { text: "PORTE OUVERTE", tone: "ok" } : { text: "PORTE FERMÉE", tone: "ice" },
      };
    }
    case "go":
      if (a.room !== "dome" && !s.doors.includes(a.room)) return { ...next, line: `${up(a.room)} : LA PORTE RÉSISTE`, banner: { text: "ACCÈS REFUSÉ", tone: "bad" } };
      return { ...next, at: a.room, near: true, line: `VOUS ENTREZ DANS ${up(a.room)}. QUE FAITES-VOUS ?` };
    case "plan":
      return { ...next, near: false, line: "RETOUR AU PLAN" };
    case "search": {
      const spot = SPOTS.find((x) => x.id === a.spot);
      if (!spot || spot.room !== s.at) return s;
      return { ...next, near: true, searched: s.searched.includes(spot.id) ? s.searched : [...s.searched, spot.id], line: spot.line, card: spot.find ?? null };
    }
    case "weather":
      return { ...next, weather: a.weather, ...WEATHER[a.weather] };
    case "intrude":
      return { ...next, near: false, doors: s.doors.includes(a.from) ? s.doors : [...s.doors, a.from], intruder: { from: a.from, penguin: false }, line: `MOUVEMENT DÉTECTÉ : ${ROOM_NAMES[a.from].toUpperCase()}`, banner: { text: "INTRUSION", tone: "bad" } };
    case "penguin":
      return s.intruder ? { ...next, near: false, intruder: { ...s.intruder, penguin: true }, line: "IDENTIFICATION TERMINÉE. C’EST UN MANCHOT.", banner: { text: "FAUSSE ALERTE", tone: "ok" } } : s;
    case "gone":
      return s.intruder ? { ...next, intruder: null, line: "PLUS AUCUN MOUVEMENT" } : s;
    case "say": {
      const text = a.text.trim().slice(0, SAY_MAX).toUpperCase();
      return text ? { ...next, line: text, banner: { text, tone: "ice" } } : s;
    }
  }
}

/**
 * The screen's own keyboard, if the phone or the network lets go mid-demonstration: 0 the dome, 1 to 6
 * the rooms (opens the door, then goes in), F searches the next place, and a letter per effect.
 */
export function keyToAction(key: string, s: DemoState): DemoAction | null {
  const k = key.toLowerCase();
  if (/^[1-6]$/.test(k)) {
    const room = WINGS[Number(k) - 1]!;
    return s.doors.includes(room) ? { t: "go", room } : { t: "door", room };
  }
  if (k === "0") return { t: "go", room: "dome" };
  if (k === "l") return { t: "power", on: !s.power };
  if (k === "p" || k === "escape") return { t: "plan" };
  if (k === "b") return { t: "weather", weather: s.weather === "blizzard" ? "calme" : "blizzard" };
  if (k === "a") return { t: "weather", weather: s.weather === "aurore" ? "calme" : "aurore" };
  if (k === "i") return !s.intruder ? { t: "intrude", from: "garage" } : s.intruder.penguin ? { t: "gone" } : { t: "penguin" };
  if (k === "f") {
    const spot = spotsIn(s.at).find((x) => !s.searched.includes(x.id));
    return spot ? { t: "search", spot: spot.id } : null;
  }
  return null;
}
