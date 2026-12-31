import type { Place } from "@/core/presence/places";

/**
 * Where someone who is busy elsewhere in the club stands in the village: the corner of the Agora that goes with it
 * (engine/scenes.js › CORNERS), or the square, at a table or before a shop (domain/square.ts › OUTSIDE). Null: in the streets or at home, for what has no corner
 * there, and for « dans le CLHUB », which must give nothing away. AT_HOME is no corner: in their own house.
 */
export const AT_HOME = "maison";
const CORNER_OF: [href: string, corner: string][] = [
  ["/jeux/salon", "the"],
  ["/jeux/arcade", "bar"],
  ["/jeux/arene", "bar"],
  ["/jeux/plouf", "bar"],
  ["/jeux/quiz", "bar"],
  ["/jouer", "bar"],
  ["/bibliotheque", "the"],
  ["/recos", "the"],
  ["/recettes", "the"],
  ["/pretotheque", "atelier"],
  ["/dons", "atelier"],
  ["/partager", "atelier"],
  ["/agenda", "affiche"],
  ["/caisse", "affiche"],
  ["/se-retrouver", "affiche"],
  ["/celebrer", "fete"],
  ["/celebrer/nouvel-an", "fete"],
  ["/repas", "affiche"],
];

/** The places of the village itself all lead to its page: told apart by their picture. */
const IN_VILLAGE: Record<string, string> = { "🛋️": AT_HOME, "🏠": AT_HOME, "🏛️": "fete", "🖼️": "fete", "🔥": "fete", "📚": "fete", "🫖": "the", "🍹": "bar", "🧰": "atelier", "🔬": "labo" };
export const cornerOf = (place: Place | null | undefined): string | null =>
  (place?.href === "/village" ? IN_VILLAGE[place.emoji] : CORNER_OF.find(([href]) => href === place?.href)?.[1]) ?? null;
