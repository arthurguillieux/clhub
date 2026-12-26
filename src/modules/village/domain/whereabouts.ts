import type { Place } from "@/core/presence/places";

/**
 * Where someone who is busy elsewhere in the club stands in the village: the corner of the Agora that goes with it
 * (engine/scenes.js › CORNERS, and « borne » for the arcade). Null: in the streets or at home, for what has no corner
 * there, and for « dans le CLHUB », which must give nothing away.
 */
const CORNER_OF: [href: string, corner: string][] = [
  ["/jeux/salon", "salon"],
  ["/jeux/arcade", "borne"],
  ["/jeux/arene", "arene"],
  ["/jeux/quiz", "arene"],
  ["/jouer", "table"],
  ["/bibliotheque", "media"],
  ["/recos", "media"],
  ["/recettes", "media"],
  ["/pretotheque", "pret"],
  ["/dons", "pret"],
  ["/partager", "pret"],
  ["/agenda", "affiche"],
  ["/caisse", "affiche"],
  ["/se-retrouver", "affiche"],
  ["/celebrer", "fete"],
  ["/celebrer/nouvel-an", "fete"],
  ["/repas", "affiche"],
];

export const cornerOf = (place: Place | null | undefined): string | null => CORNER_OF.find(([href]) => href === place?.href)?.[1] ?? null;
