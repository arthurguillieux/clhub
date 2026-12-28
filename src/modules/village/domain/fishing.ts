import { JETTY } from "./wild";

/**
 * Fishing at the pond, from its jetty; through the ice when it is frozen. Nothing is won, counted or kept: one waits, looks
 * at what came up, and gives it back. Now and then it is a bottle, with a word in it (data/bottles.ts).
 */
export interface Place {
  /** The cell one gets up to, and where one sits, on the edge of the boards. */
  cell: [number, number];
  seat: [number, number];
  /** Which way the line goes. */
  a: number;
}
const [X] = JETTY[0]!;
const END = Math.min(...JETTY.map((c) => c[1]));
const EDGE = 0.34;
export const PLACES: readonly Place[] = [
  { cell: [X, END], seat: [X, END - EDGE], a: Math.PI },
  ...[END + 1, END + 2, END + 3, END + 4].map((y): Place => ({ cell: [X, y], seat: [X - EDGE, y], a: -Math.PI / 2 })),
];
/** How far the float is from whoever holds the rod. */
export const CAST = 2.1;
/** Where the float of that place is, on the water. */
export const floatOf = ({ seat: [x, y], a }: Place): [number, number] => [x + 0.5 + Math.sin(a) * CAST, y + 0.5 + Math.cos(a) * CAST];

/** Before something bites, in ms; and how long one has to pull then. */
export const WAITS = [5000, 14_000] as const;
export const BITES_MS = 3500;
export const waitFor = (dice: number) => WAITS[0] + dice * (WAITS[1] - WAITS[0]);

export interface Catch {
  k: string;
  n: string;
  text: string;
  /** What comes of a kiss; without one, it is a thing. */
  kiss?: string;
  /** Only by night, or only through the ice. */
  when?: "nuit" | "glace";
  /** One time in twenty. */
  rare?: true;
  /** How it is drawn: back, belly, how long and how high (engine/fishing.js). */
  look?: { c: string; b: string; l: number; h: number; more?: "raies" | "taches" | "moustaches" | "dents" | "echarpe" | "lumiere" };
}
export const CATCHES: readonly Catch[] = [
  { k: "gardon", n: "Un gardon timide", text: "Il regarde ailleurs. On dirait que c'est toi qui le déranges.", kiss: "Il est devenu tout rouge. Enfin, un peu plus.", look: { c: "#8fa9b8", b: "#e9eef0", l: 0.5, h: 0.2 } },
  { k: "perche", n: "Une perche", text: "Tu la lui tends, elle ne la saisit pas.", kiss: "Elle pique. Elle t'avait pourtant prévenu avec ses rayures.", look: { c: "#7f9a4a", b: "#efe3b0", l: 0.55, h: 0.24, more: "raies" } },
  { k: "carpe", n: "Une très vieille carpe", text: "Elle a connu la mare avant la mare. Elle soupire.", kiss: "Elle ferme les yeux. Ça ne lui était pas arrivé depuis 1987.", look: { c: "#b98a3e", b: "#f0d79c", l: 0.72, h: 0.32, more: "moustaches" } },
  { k: "brochet", n: "Un brochet de mauvaise humeur", text: "Il voudrait parler à un responsable.", kiss: "Tu as encore ton nez ? Alors tout va bien.", look: { c: "#5d7a45", b: "#dfe6b8", l: 0.9, h: 0.17, more: "dents" } },
  { k: "vairon", n: "Un vairon minuscule", text: "Il insiste pour que tu racontes qu'il était énorme.", kiss: "Tu as failli l'avaler. Il a adoré.", look: { c: "#6d8fa6", b: "#f3e8d2", l: 0.26, h: 0.1 } },
  { k: "rouge", n: "Un poisson rouge en vacances", text: "Il t'explique qu'il rentre dimanche. Il t'explique qu'il rentre dimanche.", kiss: "Il ne s'en souviendra pas. Toi, si.", look: { c: "#f0803c", b: "#ffd19a", l: 0.4, h: 0.24 } },
  { k: "silure", n: "Un silure poli", text: "Il a essuyé ses moustaches avant de sortir de l'eau.", kiss: "Ça chatouille.", look: { c: "#4d5566", b: "#cfd3dc", l: 0.85, h: 0.24, more: "moustaches" } },
  { k: "truite", n: "Une truite à pois", text: "Elle demande si les pois la grossissent. Réponds bien.", kiss: "Elle te trouve charmant. Elle le dit à tout le monde.", look: { c: "#8a9d6b", b: "#f4dcc6", l: 0.55, h: 0.2, more: "taches" } },
  { k: "lune", n: "Un poisson de lune", text: "Il ne sort que la nuit, et il éclaire un peu.", kiss: "Il brille plus fort. C'est de toi qu'il s'agit.", when: "nuit", look: { c: "#8fb4ff", b: "#fff6c8", l: 0.44, h: 0.4, more: "lumiere" } },
  { k: "omble", n: "Un omble en écharpe", text: "Il fait quatre degrés là-dessous, et personne ne lui a demandé son avis.", kiss: "Tes lèvres sont restées collées une seconde. Ne le répète pas.", when: "glace", look: { c: "#5f86a8", b: "#f6b8a0", l: 0.55, h: 0.22, more: "echarpe" } },
  { k: "botte", n: "Une botte", text: "La gauche. La droite court toujours." },
  { k: "theiere", n: "Une théière", text: "Elle est encore tiède. Tu préfères ne pas savoir." },
  { k: "canard", n: "Un canard en plastique", text: "Il s'est enfui d'une baignoire. Il ne veut pas y retourner." },
  { k: "chaussette", n: "Une chaussette toute seule", text: "Voilà donc où elles vont." },
  { k: "ecaille", n: "Une écaille qui brille", text: "Elle est chaude, et trop grande pour les poissons d'ici. Le professeur aimerait sûrement voir ça. Elle t'a glissé des doigts avant.", rare: true },
];
/** What comes up, by those two dice; never `last` twice in a row. */
export function catchOf(kind: number, dice: number, now: { night: boolean; ice: boolean; last?: string | null }): Catch {
  const may = CATCHES.filter((c) => c.k !== now.last && (c.when !== "nuit" || now.night) && (c.when !== "glace" || now.ice));
  const rare = may.filter((c) => c.rare);
  if (rare.length && kind < 0.05) return rare[Math.floor(dice * rare.length)]!;
  // A fish three times out of four.
  const some = may.filter((c) => !c.rare && !!c.look === kind < 0.75);
  return some[Math.floor(dice * some.length)]!;
}
