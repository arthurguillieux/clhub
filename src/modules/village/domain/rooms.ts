/** The tea room, the games bar and L'Atelier, behind their doors on the square: what stands where, in cells, and what each thing opens in the club. */

export type RoomKey = "the" | "bar" | "atelier";
export const isRoom = (k: unknown): k is RoomKey => k === "the" || k === "bar" || k === "atelier";

export interface Thing {
  k: string;
  /** Its middle, in cells, and how high its sign floats. */
  x: number;
  y: number;
  z: number;
  /** Where one stands for it, and from how far. */
  at: [number, number];
  rd?: number;
  mark: string;
  /** What the button says. */
  n: string;
  /** A panel (ui/places.ts), or straight to its page. */
  open?: string;
  href?: string;
}
/** A chair: the cell it is on, which way whoever sits there looks (0: south, 1: east, 2: north, 3: west), how high it is. */
export interface Chair {
  k: "siege";
  x: number;
  y: number;
  to: 0 | 1 | 2 | 3;
  seat: number;
}
/** Something of the catalogue (engine/furniture.js), as at home. */
export interface Stood {
  k: string;
  x: number;
  y: number;
  c: number;
  r: number;
}
export interface Room {
  n: string;
  w: number;
  h: number;
  exit: [number, number];
  /** Where one serves, and what one may ask for there. */
  counter: { at: [number, number]; n: string; card: string };
  things: Thing[];
  tables: { x: number; y: number; w?: number; d?: number }[];
  chairs: Chair[];
  items: Stood[];
  /** Where nobody walks, besides the tables, the chairs and the furniture. */
  walls: [number, number][];
}

const line = (x0: number, x1: number, y0: number, y1 = y0): [number, number][] =>
  Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, (_, i) => [x0 + (i % (x1 - x0 + 1)), y0 + Math.floor(i / (x1 - x0 + 1))]);
const chair = (x: number, y: number, to: Chair["to"], seat = 0.5): Chair => ({ k: "siege", x, y, to, seat });
/** On either side of a small table. */
const pair = (x: number, y: number): Chair[] => [chair(x - 1, y, 1), chair(x + 1, y, 3)];
const at = (k: string, x: number, y: number, r = 0, c = 0): Stood => ({ k, x, y, r, c });

export const ROOMS: Record<RoomKey, Room> = {
  the: {
    n: "Le salon de thé",
    w: 14,
    h: 11,
    exit: [6, 10],
    counter: { at: [11, 3], n: "Commander un thé", card: "Lire la carte" },
    things: [
      { k: "biblio", x: 0.6, y: 5, z: 2.9, at: [1, 5], rd: 1.3, mark: "📚", n: "Regarder ma bibliothèque", open: "biblio" },
      { k: "recos", x: 2.5, y: 3.5, z: 1.75, at: [3, 4], rd: 1.6, mark: "💡", n: "Feuilleter les recos", open: "recos" },
      { k: "pelote", x: 5.5, y: 1.5, z: 1, at: [5, 2], rd: 1.1, mark: "🧶", n: "Jouer à la pelote de laine", href: "/jeux/salon/pelote" },
      { k: "souris", x: 9.6, y: 0.3, z: 0.95, at: [9, 1], rd: 1.1, mark: "🐭", n: "Jouer à la souris", href: "/jeux/salon/souris" },
      { k: "recettes", x: 13.4, y: 2.5, z: 1.8, at: [13, 3], rd: 1, mark: "📖", n: "Ouvrir le livre de recettes", open: "recettes" },
      { k: "sudoku", x: 3.5, y: 6.5, z: 1.35, at: [3, 7], rd: 1.5, mark: "✏️", n: "Jouer au sudoku", href: "/jeux/salon/sudoku" },
      { k: "solitaire", x: 8.5, y: 5.5, z: 1.35, at: [8, 6], rd: 1.5, mark: "🃏", n: "Jouer au solitaire", href: "/jeux/salon/solitaire" },
      { k: "rubik", x: 3.5, y: 9, z: 1.35, at: [3, 8], rd: 1.1, mark: "🧊", n: "Jouer au Rubik's Clhub", href: "/jeux/salon/rubik" },
      { k: "flacons", x: 9.5, y: 8.5, z: 1.35, at: [9, 9], rd: 1.5, mark: "🧪", n: "Jouer aux flacons", href: "/jeux/salon/flacons" },
    ],
    tables: [{ x: 3, y: 6 }, { x: 8, y: 5 }, { x: 3, y: 9 }, { x: 9, y: 8 }, { x: 12, y: 6 }],
    chairs: [...pair(3, 6), ...pair(8, 5), ...pair(3, 9), ...pair(9, 8), ...pair(12, 6), chair(0, 8, 1, 0.46), chair(0, 9, 1, 0.46)],
    items: [at("chem", 6, 0), at("chat", 7, 1), at("fauteuil", 4, 2, 3, 2), at("fauteuil", 8, 2, 1, 2), at("fauteuil", 2, 1, 0, 4), at("lampe", 1, 1), at("figuier", 13, 9), at("monstera", 0, 10), at("pothos", 9, 0)],
    walls: [...line(0, 0, 0, 7), ...line(1, 3, 0), [2, 3], ...line(10, 13, 0, 2), [5, 1]],
  },
  bar: {
    n: "Le bar à jeux",
    w: 15,
    h: 12,
    exit: [7, 11],
    counter: { at: [3, 4], n: "Commander à boire", card: "Lire la carte des jeux" },
    things: [
      { k: "des", x: 6.4, y: 2.4, z: 1.7, at: [6, 3], rd: 1.1, mark: "🎲", n: "Lancer les dés", href: "/jeux/des" },
      { k: "borne", x: 9.5, y: 0.5, z: 2.5, at: [9, 1], rd: 1.8, mark: "🕹️", n: "Jouer à la borne d'arcade", open: "borne" },
      { k: "quiz", x: 13.5, y: 2.9, z: 1.75, at: [13, 4], rd: 1.6, mark: "🔔", n: "Quiz et buzzer", href: "/jeux/quiz" },
      { k: "arene", x: 5.5, y: 7.5, z: 1.5, at: [5, 8], rd: 1.5, mark: "⚔️", n: "Entrer dans l'arène", open: "arene" },
      { k: "jeux", x: 11.5, y: 7, z: 1.4, at: [11, 8], rd: 2.1, mark: "🃏", n: "Voir tous les jeux", href: "/jeux" },
      { k: "loups", x: 11.5, y: 10.5, z: 1.45, at: [11, 11], rd: 1.4, mark: "🐺", n: "Jouer aux Loups-garous", href: "/jeux/loups" },
      { k: "points", x: 0.3, y: 7.5, z: 2.75, at: [1, 7], rd: 1.1, mark: "🏅", n: "Compter les points", href: "/jeux/points" },
      { k: "killer", x: 0.3, y: 10, z: 2.75, at: [1, 10], rd: 1.1, mark: "🕵️", n: "Jouer au Killer", href: "/jeux/killer" },
    ],
    tables: [{ x: 5, y: 7 }, { x: 10, y: 6, w: 3, d: 2 }, { x: 11, y: 10 }],
    chairs: [
      ...[1, 2, 4, 5].map((x) => chair(x, 3, 2, 0.74)),
      ...pair(5, 7),
      chair(10, 5, 0), chair(12, 5, 0), chair(10, 8, 2), chair(12, 8, 2), chair(9, 6, 1), chair(13, 6, 3),
      ...pair(11, 10),
    ],
    items: [at("borne", 8, 0, 0, 0), at("borne", 9, 0, 0, 3), at("borne", 10, 0, 0, 5), at("juke", 12, 0)],
    walls: [...line(0, 6, 0, 2), ...line(13, 14, 1, 3)],
  },
  atelier: {
    n: "L'Atelier",
    w: 14,
    h: 11,
    exit: [6, 10],
    counter: { at: [11, 3], n: "Demander un outil", card: "Voir tout ce qu'on fait ici" },
    things: [
      { k: "pret", x: 2.5, y: 0.6, z: 3.1, at: [2, 1], rd: 1.8, mark: "🧰", n: "Regarder ce qui se prête", open: "pret" },
      { k: "cherche", x: 6, y: 0.1, z: 2.75, at: [6, 1], rd: 0.9, mark: "🔎", n: "Voir ce que les autres cherchent", href: "/pretotheque/recherches" },
      { k: "dons", x: 1.2, y: 6, z: 3.05, at: [2, 6], rd: 1.6, mark: "🎁", n: "Fouiller dans la cabane à dons", open: "dons" },
      { k: "casier", x: 0.5, y: 9, z: 2.6, at: [1, 9], rd: 1.1, mark: "🗝️", n: "Ouvrir mon casier", href: "/pretotheque/mine" },
      { k: "main", x: 6.5, y: 6, z: 1.6, at: [6, 7], rd: 1.9, mark: "🤝", n: "Demander un coup de main", href: "/pretotheque/coup-de-main" },
      { k: "garage", x: 12, y: 8, z: 1.75, at: [11, 9], rd: 1.6, mark: "🔦", n: "Faire le tour de mon garage", href: "/pretotheque/tour-du-garage" },
      { k: "nains", x: 11, y: 5.5, z: 1.75, at: [10, 6], rd: 1.5, mark: "🎨", n: "Fabriquer un nain de jardin", open: "nains" },
    ],
    tables: [{ x: 5, y: 5, w: 3, d: 2 }, { x: 10, y: 5, w: 3 }],
    chairs: [chair(5, 4, 0), chair(7, 4, 0), chair(5, 7, 2), chair(7, 7, 2), chair(4, 5, 1), chair(8, 6, 3)],
    items: [at("figuier", 13, 4)],
    walls: [...line(0, 5, 0), ...line(7, 9, 0), ...line(10, 13, 0, 2), ...line(0, 1, 4, 7), ...line(0, 0, 8, 9), ...line(11, 12, 7, 8)],
  },
};

/** What one is served: a name on the card, and what one says of it. `k`: the tool one is handed (engine/workshop.js). */
export const ORDERS: Record<RoomKey, { n: string; c: string; k?: string }[]> = {
  the: [
    { n: "Un « Lundi matin » : du thé noir. Très noir.", c: "#6b2f14" },
    { n: "Un « Grand calme » : camomille, miel, et personne qui parle.", c: "#e0b040" },
    { n: "Une « Pluie d'octobre » : thé fumé, à boire près de la fenêtre.", c: "#8a4a24" },
    { n: "Un « Jardin d'hiver » : menthe, verveine, et une feuille tombée dedans.", c: "#9ab84a" },
    { n: "Un « Chapitre suivant » : assez grand pour finir le livre.", c: "#b0602c" },
    { n: "Un chocolat chaud, parce qu'on a le droit.", c: "#5a3220" },
  ],
  bar: [
    { n: "Un « Glouglou » : grenadine, citron, et une plume en guise de paille.", c: "#e8384f" },
    { n: "Un « Match nul » : moitié menthe, moitié fraise. Personne ne gagne.", c: "#39c88a" },
    { n: "Un « Double six » : deux sirops, et de la chance.", c: "#ffb52e" },
    { n: "Une « Mauvaise foi » : c'est de l'eau. Non, c'est toi qui as mal vu.", c: "#cfe8f6" },
    { n: "Un « Lune bleue » : à éviter quand il y a des loups.", c: "#4a7fe0" },
    { n: "Un « Dernier tour » : promis, après on range.", c: "#a65bff" },
  ],
  atelier: [
    { n: "Un marteau. Pour les vis, c'est le tiroir d'à côté.", c: "#c9ced8", k: "marteau" },
    { n: "Une clé de douze. Il fallait une treize, évidemment.", c: "#c9ced8", k: "cle" },
    { n: "Un tournevis : ni le bon, ni le mauvais. Celui qui reste.", c: "#d9543f", k: "tournevis" },
    { n: "Un pinceau, presque propre.", c: "#4a90d9", k: "pinceau" },
    { n: "Une lampe de poche. Les piles sont dans l'autre.", c: "#f2b632", k: "lampe" },
    { n: "Un mètre, qui fait trois mètres.", c: "#f2b632", k: "metre" },
  ],
};

/** Every cell nobody walks on. */
export function blockedIn({ tables, chairs, walls }: Room): string[] {
  return [...tables.flatMap((t) => line(t.x, t.x + (t.w ?? 1) - 1, t.y, t.y + (t.d ?? 1) - 1)), ...chairs.map((c): [number, number] => [c.x, c.y]), ...walls].map(String);
}
/** Which way they look, as an angle. */
export const facing = (c: Chair) => [0, Math.PI / 2, Math.PI, -Math.PI / 2][c.to]!;
/** From where one sits down: before the chair, beside it or behind it. */
export const besideChair = (c: Chair): [number, number][] => [[c.x, c.y - 1], [c.x, c.y + 1], [c.x - 1, c.y], [c.x + 1, c.y]];
