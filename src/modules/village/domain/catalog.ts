/** What can stand in a house or a garden: its name and the cells it takes. The engine draws each `key` (engine/furniture.js, engine/yard.js). */
export interface Piece {
  /** Its name; none for what only the Agora has. */
  n?: string;
  w: number;
  d: number;
  /** It comes in colours. */
  col?: boolean;
  /** One walks over it (a rug, a terrace). */
  flat?: boolean;
  /** It opens something when one comes near. */
  use?: boolean;
  /** A decoration of Christmas or Halloween. */
  dec?: "noel" | "hall";
  /** Where its light is: x, y, height. */
  l?: [number, number, number];
}

export const FURNITURE = {
  canape: { n: "Canapé", w: 2, d: 1, col: true },
  fauteuil: { n: "Fauteuil", w: 1, d: 1, col: true },
  table: { n: "Table basse", w: 1, d: 1 },
  manger: { n: "Grande table", w: 3, d: 1 },
  biblio: { n: "Bibliothèque", w: 2, d: 1, use: true },
  borne: { n: "Borne d'arcade", w: 1, d: 1, col: true, use: true },
  tableau: { n: "Tableau de chasse", w: 3, d: 1, use: true },
  lit: { n: "Lit", w: 2, d: 3, col: true },
  berceau: { n: "Berceau", w: 1, d: 1, col: true },
  bureau: { n: "Bureau", w: 2, d: 1 },
  chem: { n: "Cheminée", w: 2, d: 1, l: [1, 1, 0.7] },
  lampe: { n: "Lampe", w: 1, d: 1, l: [0.5, 0.5, 1.7] },
  plante: { n: "Plante", w: 1, d: 1 },
  tapis: { n: "Tapis", w: 3, d: 3, col: true, flat: true },
  pouf: { n: "Pouf", w: 1, d: 1, col: true },
  tv: { n: "Télévision", w: 2, d: 1 },
  piano: { n: "Piano", w: 2, d: 1 },
  aqua: { n: "Aquarium", w: 2, d: 1 },
  photo: { n: "Appareil photo sur pied", w: 1, d: 1 },
  fourneau: { n: "Cuisinière", w: 2, d: 1 },
  frigo: { n: "Réfrigérateur", w: 1, d: 1, col: true },
  ilot: { n: "Îlot de cuisine", w: 2, d: 1, col: true },
  recettes: { n: "Livre de recettes", w: 1, d: 1, use: true },
  ardoise: { n: "Ardoise des potlucks", w: 1, d: 1, use: true },
  armoire: { n: "Armoire", w: 2, d: 1, col: true },
  commode: { n: "Table de chevet", w: 1, d: 1, l: [0.5, 0.38, 1.2] },
  baignoire: { n: "Baignoire", w: 2, d: 1 },
  douche: { n: "Douche", w: 2, d: 1 },
  lavabo: { n: "Lavabo", w: 1, d: 1 },
  wc: { n: "Toilettes", w: 1, d: 1 },
  machine: { n: "Lave-linge", w: 1, d: 1 },
  panier: { n: "Panier en palettes", w: 2, d: 1, col: true },
  gamelle: { n: "Gamelles", w: 1, d: 1 },
  chat: { n: "Le chat", w: 1, d: 1 },
  sapin: { n: "Sapin de Noël", w: 1, d: 1, dec: "noel", l: [0.5, 1, 1.4] },
  cadeaux: { n: "Cadeaux", w: 1, d: 1, dec: "noel" },
  bougies: { n: "Bougies", w: 1, d: 1, dec: "noel" },
  lutin: { n: "Lutin", w: 1, d: 1, dec: "noel" },
  bonh: { n: "Bonhomme de neige", w: 1, d: 1, dec: "noel" },
  citr: { n: "Citrouille", w: 1, d: 1, dec: "hall" },
  fant: { n: "Fantôme", w: 1, d: 1, dec: "hall" },
  chaud: { n: "Chaudron", w: 1, d: 1, dec: "hall" },
  // The Agora's own
  comptoir: { w: 3, d: 1 },
  outils: { w: 2, d: 1 },
  ecran: { w: 4, d: 1 },
  presentoir: { w: 1, d: 1 },
  duel: { w: 2, d: 2 },
  gradin: { w: 4, d: 1 },
  panneau: { w: 1, d: 3 },
  champ: { w: 1, d: 1 },
  grand: { w: 2, d: 2 },
} satisfies Record<string, Piece>;

export const GARDEN = {
  sapin: { n: "Sapin", w: 1, d: 1 },
  arbre: { n: "Arbre", w: 1, d: 1 },
  buisson: { n: "Buisson", w: 1, d: 1 },
  banc: { n: "Banc", w: 2, d: 1 },
  terrasse: { n: "Terrasse en bois", w: 3, d: 2, flat: true },
  salonext: { n: "Salon de jardin", w: 2, d: 2, col: true },
  bassin: { n: "Piscine", w: 4, d: 2 },
  potager: { n: "Potager", w: 2, d: 2 },
  lanterne: { n: "Lanterne", w: 1, d: 1 },
  barbecue: { n: "Barbecue", w: 1, d: 1 },
  balancoire: { n: "Balançoire", w: 2, d: 1 },
  voiture: { n: "Voiture", w: 2, d: 3, col: true },
  niche: { n: "Niche", w: 1, d: 1 },
  bonh: { n: "Bonhomme de neige", w: 1, d: 1, dec: "noel" },
} satisfies Record<string, Piece>;

export const furniture = (key: string): Piece | undefined => (Object.hasOwn(FURNITURE, key) ? (FURNITURE as Record<string, Piece>)[key] : undefined);
export const garden = (key: string): Piece | undefined => (Object.hasOwn(GARDEN, key) ? (GARDEN as Record<string, Piece>)[key] : undefined);

/** The colours of what comes in colours. */
export const PIECE_COLORS = ["#e8404d", "#2f9e6b", "#3f7fe0", "#8f57c9", "#f0a93a", "#2b2b3a", "#f1ece0", "#e79ab0", "#6fb7b2", "#8a5a35"];
export const PIECE_COLOR_NAMES = ["Rouge", "Vert", "Bleu", "Violet", "Ocre", "Noir", "Blanc", "Rose", "Turquoise", "Bois"];
