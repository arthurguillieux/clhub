import { seedOf } from "./look";

/**
 * Now and then a child of the village dresses up, and speaks and plays accordingly. Nothing is saved: it depends on the
 * child and on the hour, so everybody sees the same costume at the same moment.
 */
export interface Costume {
  /** « Lou, en héros des bois » */
  n: string;
  /** Said to whoever says hello. */
  hello: string[];
  /** Said while playing, to nobody in particular. */
  alone: string[];
}
export const COSTUMES: Costume[] = [
  {
    n: "en héros des bois",
    hello: ["🗡️ C'est dangereux tout seul. Viens avec moi !", "🛡️ Je protège le village !", "🗝️ Tu n'aurais pas vu une petite clé ?"],
    alone: ["Hyaaa !", "Un coffre ! … Ah non, un caillou.", "Je vais trouver le trésor.", "Chut, j'écoute la forêt."],
  },
  {
    n: "en dieu du tonnerre",
    hello: ["⚡ Je suis le tonnerre !", "🔨 Essaie de soulever mon marteau, pour voir.", "⛈️ L'orage, hier ? C'était moi."],
    alone: ["BADABOUM !", "Mon marteau revient toujours. Enfin, presque.", "Qui a fait gronder le ciel ? Moi !", "Même pas peur des éclairs."],
  },
  {
    n: "en héros araignée",
    hello: ["🕸️ Tchip ! Je t'ai attrapé !", "🕷️ Chut, c'est une identité secrète.", "🕸️ Je veille sur le quartier."],
    alone: ["Tchip, tchip !", "Je pourrais grimper là-haut.", "Personne ne sait qui je suis.", "Mes toiles tiennent super bien."],
  },
];

/** How long one keeps a costume on. */
export const WORN_FOR = 45 * 60_000;
/** The costume a child wears at that moment (an index in COSTUMES), or null: their own clothes, more often than not. */
export function costumeOf(id: string, ms: number): number | null {
  // Each at their own minute: they don't all change at once.
  const seed = Math.imul(seedOf(id), 0x9e3779b1) >>> 0;
  let n = (seed ^ Math.imul(Math.floor((ms + (seed % WORN_FOR)) / WORN_FOR), 0x9e3779b1)) >>> 0;
  n = Math.imul(n ^ (n >>> 15), 0x85ebca6b) >>> 0;
  n = (n ^ (n >>> 13)) >>> 0;
  const k = n % 8;
  return k < COSTUMES.length ? k : null;
}
