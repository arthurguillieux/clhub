export type Festivity = "noel" | "hall";

/** What can stand in a house or a garden: its name and the cells it takes. The engine draws each `key` (engine/furniture.js, engine/yard.js). */
export interface Piece {
  /** Its name; none for what only the Agora has. */
  n?: string;
  w: number;
  d: number;
  /** It comes in colours: `c`, one of PIECE_COLORS. */
  col?: boolean;
  /** It has a colour of its own, and can be painted another: `t`. What is painted: these colours of its drawing, the first one giving the tone. */
  tint?: string[];
  /** Part of it is wood, whose shade can be chosen: `b`, one of WOODS. */
  wood?: true;
  /** It comes in several styles: `s`, one of STYLE_NAMES. */
  sty?: true;
  /** It hangs on a wall, and leaves the floor free. */
  wall?: true;
  /** One walks over it (a rug, a terrace). */
  flat?: boolean;
  /** Where it touches the ground, when one walks beneath the rest: x, y, width, depth. */
  feet?: [number, number, number, number][];
  /** From this height it covers all its cells; below, only its feet, or nothing when it hangs on a wall. */
  over?: number;
  /** A floor to stand on, this high. */
  deck?: number;
  /** It opens something when one comes near. */
  use?: boolean;
  /** A house has only one. */
  one?: boolean;
  /** Of Christmas or Halloween: only there in its season (domain/seasonal.ts). */
  dec?: Festivity;
  /** Won at the arcade or with badges (domain/prizes.ts). */
  prize?: boolean;
  /** Offered in a chest (domain/chests.ts): only for the homes that have opened it. */
  gift?: boolean;
  /** Made by hand in L'Atelier (domain/gnomes.ts): each one looks its own way, `n`. */
  made?: boolean;
  /** Where its light is: x, y, height. */
  l?: [number, number, number];
}

/** At both ends of three cells. */
const FEET: [number, number, number, number][] = [[0, 0.25, 0.35, 0.5], [2.65, 0.25, 0.35, 0.5]];

export const FURNITURE = {
  canape: { n: "Canapé", w: 2, d: 1, col: true, sty: true },
  fauteuil: { n: "Fauteuil", w: 1, d: 1, col: true, sty: true },
  table: { n: "Table basse", w: 1, d: 1, wood: true, sty: true },
  manger: { n: "Grande table", w: 3, d: 1, wood: true, sty: true },
  biblio: { n: "Bibliothèque", w: 2, d: 1, use: true, wood: true, sty: true },
  borne: { n: "Borne d'arcade", w: 1, d: 1, col: true, use: true, one: true },
  tableau: { n: "Étagère à trophées", w: 3, d: 1, use: true, over: 0.55, wood: true },
  liege: { n: "Panneau de liège", w: 2, d: 1, use: true, wood: true },
  lit: { n: "Lit", w: 2, d: 3, col: true, wood: true, sty: true },
  berceau: { n: "Berceau", w: 1, d: 1, col: true, wood: true },
  bureau: { n: "Bureau", w: 2, d: 1, tint: ["#2b2b3a"], wood: true, sty: true },
  chem: { n: "Cheminée", w: 2, d: 1, l: [1, 1, 0.7], tint: ["#d9c9b5", "#c9b8a4"], wood: true },
  lampe: { n: "Lampe", w: 1, d: 1, l: [0.5, 0.5, 1.7], tint: ["#ffe3a0", "#ffe08a"], sty: true },
  // One climbs it: at r = 0 its first step is to the south, and it comes out to the north. Upstairs, the well it comes out of (domain/storey.ts).
  escalier: { n: "Escalier", w: 1, d: 4, use: true, one: true, wood: true },
  tremie: { w: 1, d: 4, use: true, one: true, wood: true },
  plante: { n: "Plante verte", w: 1, d: 1, tint: ["#e08a5a"] },
  monstera: { n: "Monstera", w: 1, d: 1, tint: ["#d8b483"] },
  figuier: { n: "Figuier lyre", w: 1, d: 1, tint: ["#c9a070"] },
  oiseau: { n: "Oiseau de paradis", w: 1, d: 1, tint: ["#33334a"] },
  palmier: { n: "Palmier", w: 1, d: 1, tint: ["#e3d3b4"] },
  fougere: { n: "Fougère", w: 1, d: 1, tint: ["#7fb0a4"], wood: true },
  calathea: { n: "Calathéa", w: 1, d: 1, tint: ["#c97b8a"] },
  oxalis: { n: "Oxalis", w: 1, d: 1, tint: ["#7b3f98", "#6a3488"], wood: true },
  pilea: { n: "Piléa", w: 1, d: 1, tint: ["#e8b04a"], wood: true },
  orchidee: { n: "Orchidée", w: 1, d: 1, tint: ["#e88ac8", "#f4a9d8"], wood: true },
  sanse: { n: "Sansevière", w: 1, d: 1, tint: ["#f1ece0"] },
  cactus: { n: "Cactus", w: 1, d: 1, tint: ["#d9774e"] },
  grasses: { n: "Petites grasses", w: 1, d: 1, wood: true },
  pothos: { n: "Pothos suspendu", w: 1, d: 1, tint: ["#f1ece0"], wood: true, wall: true, over: 1.12 },
  tapis: { n: "Tapis", w: 3, d: 3, col: true, flat: true },
  pouf: { n: "Pouf", w: 1, d: 1, col: true },
  tv: { n: "Télévision", w: 2, d: 1, wood: true },
  piano: { n: "Piano", w: 2, d: 1, tint: ["#26242b"] },
  bocal: { n: "Bocal à poissons", w: 1, d: 1, wood: true },
  aqua: { n: "Aquarium", w: 2, d: 1, wood: true },
  grandaqua: { n: "Grand aquarium", w: 3, d: 1, wood: true },
  photo: { n: "Appareil photo sur pied", w: 1, d: 1 },
  fourneau: { n: "Cuisinière", w: 2, d: 1, tint: ["#eef2f7"] },
  frigo: { n: "Réfrigérateur", w: 1, d: 1, col: true },
  lavevaisselle: { n: "Lave-vaisselle", w: 1, d: 1, tint: ["#eef2f7"], wood: true },
  microondes: { n: "Micro-ondes", w: 1, d: 1, tint: ["#3a3a46"], wood: true },
  cafegrains: { n: "Machine à café à grains", w: 1, d: 1, tint: ["#34343f"], wood: true },
  cafedosettes: { n: "Machine à dosettes", w: 1, d: 1, tint: ["#d9343f"], wood: true },
  cafefiltre: { n: "Cafetière à filtre", w: 1, d: 1, tint: ["#f4f1ea"], wood: true },
  cafeitalienne: { n: "Cafetière italienne", w: 1, d: 1, tint: ["#c9ced8"], wood: true },
  percolateur: { n: "Percolateur de bistrot", w: 2, d: 1, tint: ["#a5303a"], wood: true },
  bouilloire: { n: "Bouilloire", w: 1, d: 1, tint: ["#4f9d94"], wood: true },
  grillepain: { n: "Grille-pain", w: 1, d: 1, tint: ["#e8404d"], wood: true },
  robotpatissier: { n: "Robot pâtissier", w: 1, d: 1, tint: ["#e79ab0"], wood: true },
  ilot: { n: "Îlot de cuisine", w: 2, d: 1, col: true, wood: true },
  recettes: { n: "Livre de recettes", w: 1, d: 1, use: true, tint: ["#e8404d"], wood: true },
  ardoise: { n: "Ardoise des potlucks", w: 1, d: 1, use: true, tint: ["#2f4a44"], wood: true },
  armoire: { n: "Armoire", w: 2, d: 1, col: true, sty: true },
  commode: { n: "Table de chevet", w: 1, d: 1, l: [0.5, 0.38, 1.2], tint: ["#ffe3a0"], wood: true, sty: true },
  baignoire: { n: "Baignoire", w: 2, d: 1, tint: ["#ffffff"] },
  douche: { n: "Douche", w: 2, d: 1, tint: ["#ffffff"] },
  lavabo: { n: "Lavabo", w: 1, d: 1, tint: ["#ffffff"], wood: true },
  wc: { n: "Toilettes", w: 1, d: 1, tint: ["#ffffff", "#e9e9f0"] },
  machine: { n: "Lave-linge", w: 1, d: 1, tint: ["#ffffff"] },
  sechelinge: { n: "Sèche-linge", w: 1, d: 1, tint: ["#ffffff"] },
  panier: { n: "Panier en palettes", w: 2, d: 1, col: true, wood: true },
  gamelle: { n: "Gamelles", w: 1, d: 1, wood: true },
  // The one of the tea room. In the homes, cats are adopted (domain/pets.ts), never placed.
  chat: { n: "Le chat", w: 1, d: 1, made: true, tint: ["#c04d6a"] },
  sapin: { n: "Sapin de Noël", w: 1, d: 1, dec: "noel", l: [0.5, 1, 1.4] },
  cadeaux: { n: "Cadeaux", w: 1, d: 1, dec: "noel" },
  bougies: { n: "Bougies", w: 1, d: 1, dec: "noel" },
  lutin: { n: "Lutin", w: 1, d: 1, dec: "noel" },
  bonh: { n: "Bonhomme de neige", w: 1, d: 1, dec: "noel" },
  citr: { n: "Citrouille", w: 1, d: 1, dec: "hall" },
  fant: { n: "Fantôme", w: 1, d: 1, dec: "hall" },
  chaud: { n: "Chaudron", w: 1, d: 1, dec: "hall" },
  chaussettes: { n: "Chaussettes à remplir", w: 2, d: 1, dec: "noel" },
  train: { n: "Petit train", w: 2, d: 2, dec: "noel" },
  rennep: { n: "Renne en bois", w: 1, d: 1, dec: "noel" },
  toile: { n: "Toile d'araignée", w: 1, d: 1, dec: "hall" },
  squel: { n: "Squelette", w: 1, d: 1, dec: "hall" },
  neon: { n: "Néon d'arcade", w: 2, d: 1, prize: true, l: [1, 1, 1.2] },
  juke: { n: "Juke-box", w: 1, d: 1, prize: true, l: [0.5, 1, 1] },
  facettes: { n: "Boule à facettes", w: 1, d: 1, prize: true, l: [0.5, 0.5, 1.6] },
  trone: { n: "Trône doré", w: 1, d: 1, prize: true },
  lave: { n: "Lampe à lave", w: 1, d: 1, prize: true, l: [0.5, 0.5, 1.2] },
  telescope: { n: "Télescope", w: 1, d: 1, prize: true },
  epee: { n: "Épée dans son socle", w: 1, d: 1, prize: true, l: [0.5, 0.5, 1.2] },
  maquette: { n: "Maquette du village", w: 2, d: 1, gift: true, wood: true },
  cage: { n: "Cage aux oiseaux", w: 1, d: 1, gift: true, tint: ["#e2b04a"] },
  nain: { n: "Nain de jardin", w: 1, d: 1, made: true },
  cadres: { n: "Cadres", w: 2, d: 1, wood: true, sty: true, wall: true, over: 1.12 },
  etagere: { n: "Étagère murale", w: 2, d: 1, wood: true, sty: true, wall: true, over: 1.12 },
  miroir: { n: "Miroir", w: 1, d: 1, wood: true, sty: true, wall: true, over: 1.12 },
  rideaux: { n: "Rideaux", w: 2, d: 1, tint: ["#d9774e"], wood: true, sty: true, wall: true, over: 1.2, feet: [[0, 0, 2, 0.3]] },
  horloge: { n: "Horloge", w: 1, d: 1, wood: true, sty: true, wall: true, over: 1.12 },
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
  boule26: { w: 1, d: 1 },
} satisfies Record<string, Piece>;

export const GARDEN = {
  sapin: { n: "Sapin", w: 1, d: 1 },
  arbre: { n: "Arbre", w: 1, d: 1 },
  buisson: { n: "Buisson", w: 1, d: 1 },
  banc: { n: "Banc", w: 2, d: 1, wood: true },
  terrasse: { n: "Terrasse en bois", w: 3, d: 2, flat: true, wood: true, deck: 0.13 },
  salonext: { n: "Salon de jardin", w: 2, d: 2, col: true, wood: true },
  bassin: { n: "Piscine", w: 4, d: 2, tint: ["#e6ded0"] },
  potager: { n: "Potager", w: 2, d: 2, wood: true },
  lanterne: { n: "Lanterne", w: 1, d: 1 },
  barbecue: { n: "Barbecue", w: 1, d: 1, tint: ["#26242b"] },
  balancoire: { n: "Balançoire", w: 2, d: 1, tint: ["#d9343f"], wood: true },
  voiture: { n: "Voiture", w: 2, d: 3, col: true },
  niche: { n: "Niche", w: 1, d: 1, tint: ["#b5402e"], wood: true },
  bonh: { n: "Bonhomme de neige", w: 1, d: 1, dec: "noel" },
  traineau: { n: "Traîneau", w: 3, d: 2, dec: "noel" },
  renne: { n: "Renne lumineux", w: 2, d: 1, dec: "noel" },
  sucre: { n: "Sucres d'orge", w: 1, d: 1, dec: "noel" },
  paquets: { n: "Cadeaux", w: 1, d: 1, dec: "noel" },
  arche: { n: "Arche lumineuse", w: 3, d: 1, dec: "noel", feet: FEET, over: 1.7 },
  citrouilles: { n: "Citrouilles", w: 2, d: 1, dec: "hall" },
  fantome: { n: "Fantôme", w: 1, d: 1, dec: "hall" },
  tombe: { n: "Pierre tombale", w: 1, d: 1, dec: "hall" },
  epouvantail: { n: "Épouvantail", w: 1, d: 1, dec: "hall" },
  toiles: { n: "Grande toile d'araignée", w: 2, d: 1, dec: "hall" },
  fontaine: { n: "Fontaine", w: 2, d: 2, prize: true },
  dindonor: { n: "Dindon en or", w: 1, d: 1, prize: true },
  lampions: { n: "Guirlande de lampions", w: 3, d: 1, prize: true, feet: FEET, over: 1.5 },
  fusee: { n: "Fusée", w: 2, d: 2, prize: true },
  epee: { n: "Épée dans son socle", w: 1, d: 1, prize: true },
  drapeau: { n: "Drapeau du CLHUB", w: 1, d: 1, gift: true, tint: ["#39ffb0"] },
  paillasson: { n: "Paillasson", w: 1, d: 1, gift: true, flat: true, tint: ["#a9713f"] },
  nichoir: { n: "Nichoir", w: 1, d: 1, gift: true, tint: ["#4a90d9"], wood: true },
  mangeoire: { n: "Mangeoire à oiseaux", w: 1, d: 1, gift: true, wood: true },
  nain: { n: "Nain de jardin", w: 1, d: 1, made: true },
  bainoiseaux: { n: "Bain d'oiseaux", w: 1, d: 1, gift: true, tint: ["#d9d4ca"] },
} satisfies Record<string, Piece>;

export const furniture = (key: string): Piece | undefined => (Object.hasOwn(FURNITURE, key) ? (FURNITURE as Record<string, Piece>)[key] : undefined);
export const garden = (key: string): Piece | undefined => (Object.hasOwn(GARDEN, key) ? (GARDEN as Record<string, Piece>)[key] : undefined);

/** What stops one's steps: the furniture, and what is as large as it. */
const STOPS = {
  in: "canape fauteuil table manger biblio borne tableau lit berceau bureau chem tv piano bocal aqua grandaqua fourneau frigo ilot armoire commode baignoire douche lavabo wc machine sechelinge lavevaisselle microondes cafegrains cafedosettes cafefiltre cafeitalienne percolateur bouilloire grillepain robotpatissier juke trone comptoir outils ecran duel gradin panneau grand",
  out: "banc salonext bassin barbecue balancoire voiture niche traineau fontaine fusee",
};
const STOPPING = { in: new Set(STOPS.in.split(" ")), out: new Set(STOPS.out.split(" ")) };
/** One walks through the rest, plants, trees and decorations: a stroll never ends against a pumpkin. They keep their cells when one arranges the place. */
export const stopsOne = (where: "in" | "out", key: string): boolean => STOPPING[where].has(key);

/** The colours of what comes in colours. */
export const PIECE_COLORS = ["#e8404d", "#2f9e6b", "#3f7fe0", "#8f57c9", "#f0a93a", "#2b2b3a", "#f1ece0", "#e79ab0", "#6fb7b2", "#8a5a35"];
export const PIECE_COLOR_NAMES = ["Rouge", "Vert", "Bleu", "Violet", "Ocre", "Noir", "Blanc", "Rose", "Turquoise", "Bois"];

/** The styles of furniture; the first one is the village's own, and goes without saying. */
export const STYLE_NAMES = ["Classique", "Moderne", "Rétro", "Campagne", "Enfant"];
/** What can be painted in each style, and what has wood (engine/styles.js; engine/styles.test.ts checks the drawings). */
const PAINTED = [
  "",
  "canape fauteuil lit armoire rideaux",
  "canape fauteuil biblio lit bureau armoire commode rideaux",
  "canape fauteuil manger biblio lit bureau armoire commode cadres etagere miroir rideaux horloge",
  "canape fauteuil lit armoire rideaux",
];
const WOODEN = [
  "",
  "table manger biblio lit bureau commode etagere",
  "table biblio lit bureau commode cadres etagere rideaux horloge",
  "table manger biblio lit bureau commode cadres etagere miroir rideaux horloge",
  "",
];
/** What can be chosen for this piece as it stands: one of PIECE_COLORS (`c`), another colour than its own (`t`), its wood (`b`). */
export function choicesOf(where: "in" | "out", o: { k: string; s?: number }): { c: boolean; t: boolean; b: boolean } {
  const p = where === "in" ? furniture(o.k) : garden(o.k);
  if (o.s && p?.sty) return { c: false, t: PAINTED[o.s]!.split(" ").includes(o.k), b: WOODEN[o.s]!.split(" ").includes(o.k) };
  return { c: !!p?.col, t: !!p?.tint, b: !!p?.wood };
}

/** The papers of the cork board. */
/** The board of the Agora, where a home's id is expected: everyone's. */
export const AGORA_BOARD = "agora";
export const NOTE_COLORS = ["#fff3a8", "#ffd0dc", "#cdeeff", "#d3f5cf", "#fffaf0"];
export const NOTE_COLOR_NAMES = ["Jaune", "Rose", "Bleu", "Vert", "Blanc"];

/** The shades of wood: its name, what it looks like, and how each colour of the drawing is turned (0: as drawn). */
export const WOODS = ["#d8b283", "#6b4429", "#f1ece0", "#33302f"];
export const WOOD_NAMES = ["Clair", "Foncé", "Blanc", "Noir"];
/** The colours that stand for wood in the drawings. */
export const WOOD_TONES = ["#a8703f", "#d09a63", "#8a5a35", "#c98f5a", "#d9b48a", "#b98a55", "#c79a64", "#a97b48", "#d9a86c", "#c08a4e", "#6b4226", "#9a6a42", "#7a5230", "#b57a48", "#c2864f"];

/** The dogs' coats: main colour, highlights, dark parts. */
export const COATS = [
  ["#1d1c22", "#34323d", "#26252d"],
  ["#6b4226", "#8a5a38", "#553219"],
  ["#d69a4e", "#f0d3a0", "#b97f38"],
  ["#f1ece0", "#ffffff", "#d9cfbd"],
  ["#8d92a0", "#b9bdc9", "#70757f"],
];
export const COAT_NAMES = ["Noir", "Marron", "Sable", "Blanc", "Gris"];
