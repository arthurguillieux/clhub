/**
 * The little train of the station, north of the village: a ride of a minute and a half, twelve seats, and the professor at
 * the controls. The first to get on starts the countdown; the club tells everyone (data/train.ts), and each page works out
 * where the train is from the moment it leaves.
 */
export const WAGONS = 3;
export const PLACES_EACH = 4;
export const PLACES = WAGONS * PLACES_EACH;
export const BOARDING_MS = 20_000;
/** From the platform to the tunnel of the east; and from the tunnel of the west back to the platform. */
export const LEAVES_MS = 9000;
export const RETURNS_MS = 9000;

/** Where it stands along its way: `t` seconds after the first tunnel, and how fast it then goes, in cells a second. */
type Pace = readonly [t: number, speed: number];
/** What happens at a moment of the ride, for the scenery (engine/ride.js). */
export type Fright = "yeux" | "planche" | "bouh" | "oreilles" | "frein";
interface Line {
  t: number;
  /** One of them, the same for everyone aboard. */
  says: readonly string[];
}
export interface Route {
  n: string;
  /** How long one is away, between the two tunnels. */
  ms: number;
  pace: readonly Pace[];
  frights: Readonly<Record<Fright, number>>;
  lines: readonly Line[];
}

/** Where it can go. A second one only has to be written here, and drawn. */
export const ROUTES = {
  frissons: {
    n: "Le tour des frissons",
    ms: 80_000,
    pace: [[0, 9], [4, 8], [6, 6], [21, 6], [26, 17], [29, 15], [32, 7], [36, 6], [37.5, 0.6], [40, 0.6], [42.5, 9], [46, 7], [61, 6.5], [63, 4.2], [67, 4.2], [69, 15], [71, 23], [74, 22], [76, 17], [78.5, 11], [80, 10]],
    frights: { yeux: 15, planche: 37.5, bouh: 53, oreilles: 59, frein: 67.5 },
    lines: [
      { t: 1, says: ["Mesdames, messieurs, attachez vos ceintures. … Il n'y a pas de ceintures ? Ah. Alors accrochez-vous à votre voisin.", "Bienvenue à bord. En cas de problème, les sorties de secours se trouvent… à la gare.", "Bienvenue à bord ! J'ai mon permis train depuis ce matin. Je l'ai fait moi-même, il est très joli."] },
      { t: 7.5, says: ["À votre gauche, des cristaux vieux de dix mille ans. Dix mille et trois, en fait : je suis arrivé il y a trois ans.", "Admirez ces cristaux. Ne léchez pas les bleus. Ne me demandez pas comment je le sais.", "Que dit une stalactite à une autre ? « Je tombe de sommeil. » … Je l'ai répétée toute la matinée."] },
      { t: 14, says: ["Tiens. Ces deux lumières n'étaient pas là hier.", "Ne bougez plus. Quelque chose nous regarde.", "Chut… Vous voyez ce que je vois ? Dites-moi que non."] },
      { t: 18.5, says: ["Ah, non : ce sont mes lanternes. Je me demandais où je les avais laissées. Qui les a allumées, en revanche…", "Fausse alerte, deux lanternes ! Je dis « fausse alerte » pour vous rassurer. Et moi aussi."] },
      { t: 22.5, says: ["Et maintenant, une légère accélération. Légèèèèère !", "La pédale de droite, c'est bien pour freiner ? … Non ? Ah bon.", "On va prendre un peu d'élan, le pont préfère quand on ne s'attarde pas."] },
      { t: 31, says: ["Le grand viaduc ! Construit en 1912. Il tenait très bien, en 1912.", "Ne regardez pas en bas. Voilà, maintenant tout le monde a regardé en bas.", "Ce pont supporte exactement douze voyageurs. Quelqu'un a mangé un éclair ce matin ?"] },
      { t: 37.8, says: ["Vous avez entendu ? On a perdu une planche. C'est normal, on en perd une par voyage.", "Ce craquement ? C'est le pont. Ou mon genou. Prions pour mon genou."] },
      { t: 42.5, says: ["On repart ! Doucement. Enfin, vite. Mais doucement.", "Allez, on ne reste pas là. Le pont non plus, d'ailleurs."] },
      { t: 47, says: ["La forêt, la nuit. J'ai demandé qu'on laisse le jour allumé, on ne m'écoute jamais.", "Ici, le silence est total. … Je parle, donc il l'est moins. Pardon.", "Regardez, des lucioles ! Je les connais toutes. Celle-ci, c'est Mireille."] },
      { t: 53.4, says: ["AAAAAH ! … Hum. C'est du carton. Je l'ai peint moi-même. Je m'étonne à chaque fois.", "BOUH ! … Vous avez eu peur ? Moi, oui. Et c'est moi qui tire la ficelle."] },
      { t: 58.6, says: ["Euh… ces oreilles-là, en revanche, je ne les ai pas peintes.", "Tiens, un buisson qui me regarde. Je n'ai rien vu. Vous n'avez rien vu. N'en parlons plus.", "Ne notez pas ça. C'est… un lapin. Un lapin qui brille. Continuons."] },
      { t: 63, says: ["Tac, tac, tac… Ce bruit, c'est la montée. La descente, elle, fait surtout le bruit des passagers.", "Petite question sans importance : quelqu'un sait à quoi sert ce levier ? Il m'est resté dans la main."] },
      { t: 67.8, says: ["JE N'AI PLUS DE FREIIIIINS !", "LEVEZ LES BRAAAAAS ! PAS MOI, JE CONDUIIIIIS !", "J'AI OUBLIÉ DE VOUS PARLER DE LA DESCEEEENTE !"] },
      { t: 75, says: ["Ah si, j'ai des freins. Ils étaient dans ma poche.", "Et voilà. Tout le monde est là ? Comptez-vous. Recomptez-vous.", "Je tiens à le dire : tout était parfaitement maîtrisé. Qui a crié si fort ? C'était moi."] },
    ],
  },
} as const satisfies Record<string, Route>;
export type RouteKey = keyof typeof ROUTES;
export const routeOf = (k: RouteKey): Route => ROUTES[k];

/** What the club says of it to a page. */
export interface Train {
  route: RouteKey;
  /** Before it leaves, in ms, when this was told; negative: it has left. */
  left: number;
  /** The same for everyone on that ride: what the professor will say. */
  seed: number;
  /** Who is aboard, and where: 0 to 11, from the locomotive back. Those who chose not to be shown aren't told. */
  seats: Record<string, number>;
  /** How many are really taken. */
  taken: number;
  /** Who started it, for the others. */
  by: string | null;
  /** To be said on every page of the club; otherwise in the village only. */
  loud: boolean;
}

export type Phase = "boards" | "leaves" | "rides" | "returns" | "home";
/** `t`: ms since it left the platform. */
export function phaseAt(t: number, route: RouteKey): Phase {
  if (t < 0) return "boards";
  if (t < LEAVES_MS) return "leaves";
  if (t < LEAVES_MS + ROUTES[route].ms) return "rides";
  return t < tripMs(route) ? "returns" : "home";
}
export const tripMs = (route: RouteKey) => LEAVES_MS + ROUTES[route].ms + RETURNS_MS;

const pieces = (pace: readonly Pace[], t: number, each: (from: Pace, to: Pace, k: number) => void) => {
  for (let i = 1; i < pace.length; i++) {
    const [a, b] = [pace[i - 1]!, pace[i]!];
    if (t <= a[0]) return;
    each(a, b, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  }
};
/** How far it has gone, `t` seconds into the ride. */
export function gone(route: RouteKey, t: number): number {
  let s = 0;
  pieces(ROUTES[route].pace, t, (a, b, k) => (s += (b[0] - a[0]) * k * (a[1] + ((b[1] - a[1]) * k) / 2)));
  return s;
}
export function speedAt(route: RouteKey, t: number): number {
  let v: number = ROUTES[route].pace[0]![1];
  pieces(ROUTES[route].pace, t, (a, b, k) => (v = a[1] + (b[1] - a[1]) * k));
  return v;
}

/** The words of the professor at that moment (`t`: seconds into the ride), or none. */
export function lineAt(route: RouteKey, seed: number, t: number): string | null {
  const { lines }: Route = ROUTES[route];
  const i = lines.findLastIndex((l) => l.t <= t);
  const line = lines[i];
  if (!line) return null;
  const text = line.says[Math.floor(seed / (i + 1)) % line.says.length]!;
  // The time to read it, and a little more.
  return t - line.t < 2.2 + text.length * 0.055 ? text : null;
}

// ───────── In the village ─────────

/** The middle of its track, and where the back of its locomotive stands at the platform. */
export const TRACK = { y: -39, x0: -10, x1: 51.5, stop: 8.4 } as const;
/** How large it is drawn: those who sit in it are a little smaller in the village than elsewhere. */
export const SCALE = 1.17;
/** From one wagon to the next, before that. */
export const PITCH = 2.86;
export const PLATFORM = { x0: -1.5, x1: 17.5, y0: -42, y1: -39.9, z: 0.3 } as const;
export const onPlatform = (x: number, y: number) => x > PLATFORM.x0 && x < PLATFORM.x1 && y > PLATFORM.y0 && y < PLATFORM.y1;
/** The boards by which one crosses the track. */
export const CROSSING = { x0: -4, x1: -2 } as const;
/** The door of the professor, on the platform: his laboratory is behind the hall. */
export const LAB_DOOR: [number, number] = [6, -42];
/** Where one stands to get on, and where one gets off, wagon by wagon. */
export const DOORSTEP = (seat: number): [number, number] => {
  const wagon = Math.floor(seat / PLACES_EACH),
    x = Math.round(TRACK.stop - (wagon + 0.6) * PITCH * SCALE);
  // Side by side, and the fourth behind, beside the bench: nobody on somebody else's feet.
  return seat % PLACES_EACH === 3 ? [x + (wagon === 1 ? 2 : 0), -42] : [x + [0, 1, -1][seat % PLACES_EACH]!, -41];
};

/** The back of the locomotive, `t` ms after it left; null: it is away. */
export function lociAt(t: number, route: RouteKey): number | null {
  const out = TRACK.x1 + 14 - TRACK.stop,
    back = TRACK.stop - (TRACK.x0 - 6);
  switch (phaseAt(t, route)) {
    case "leaves":
      return TRACK.stop + out * (t / LEAVES_MS) ** 2;
    case "rides":
      return null;
    case "returns": {
      const k = 1 - (t - LEAVES_MS - ROUTES[route].ms) / RETURNS_MS;
      return TRACK.stop - back * k ** 1.8;
    }
    default:
      return TRACK.stop;
  }
}
/** The cells nobody walks through: the track but for its crossing, the walls of the station, the two tunnels. */
export function stationBlocks(): string[] {
  const out: string[] = [];
  for (let x = -12; x < 52; x++) if (x < CROSSING.x0 || x > CROSSING.x1) out.push(`${x},-40`, `${x},-39`);
  for (let y = -46; y < -42; y++) for (let x = 2; x < 17; x++) out.push(`${x},${y}`);
  for (const x of [3, 4, 11, 12]) out.push(`${x},-42`);
  for (let y = -43; y < -35; y++) for (const x of [-12, -11, -10, -9]) out.push(`${x},${y}`);
  for (let y = -42; y < -36; y++) for (const x of [48, 49, 50, 51]) out.push(`${x},${y}`);
  return [...new Set(out)];
}
/** Nothing grows there: the station and its track, and what one must see of them from the south-east. */
export const cleared = (x: number, y: number) => (x > -5 && x < 19 && y < -36.6) || (x > -13 && x < 53 && y > -42.5 && y < -36.6);
