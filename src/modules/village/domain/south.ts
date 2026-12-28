import { ROAD, WAYS } from "./lots";
import type { Point } from "./wild";

/**
 * South of the village: the road, its tall grass and its banks, then a second town of three buildings, where nobody
 * lives yet. While it is being built, a professor stops whoever goes there, and shows them round the Agora instead.
 *
 * One comes in from the bottom and walks straight ahead, up the screen: the town is at the end, its doors towards us.
 * One character a cell. « # » trees, « = » the path, « . » grass, « , » tall grass, « L » a bank one
 * hops down on the way home, « f » a fence, « s » a sign, « w » water, « ~ » a flower bed; a building by its letter.
 */
export const MAP = [
  "######################",
  "###................###",
  "##..................##",
  "##........==........##",
  "#...AAAA..==..BBBBB..#",
  "#...AAAA..==..BBBBB..#",
  "#...AAAA..==..BBBBB..#",
  "#...AAAA..==..BBBBB..#",
  "#....==...==....=....#",
  "#....============....#",
  "#.........==.........#",
  "#.~~~.....==###~~###.#",
  "#.~~~.....==#CCCCCC#.#",
  "#.........==.CCCCCC..#",
  "#.~~~.....==.CCCCCC..#",
  "#.~~~.....==.CCCCCC..#",
  "#.........==...==....#",
  "#.........=======....#",
  "####......==......####",
  "######....==....######",
  "#####....s===....#####",
  "####........=.....####",
  "###...,,,,,.=.,,,..###",
  "###..,,,,,,.=.,,,,.###",
  "###...,,,,,.=.,,,..###",
  "###...,,,,,.=.,,,..###",
  "####........=......###",
  "####LLLLLLff=ff#######",
  "####....=====......###",
  "####....=..........###",
  "###.....=...wwww...###",
  "###.....=..wwwwww..###",
  "###.....=..wwwwww..###",
  "###.....=...wwww...###",
  "####....=.........####",
  "######ff=ffLLLLLLL####",
  "####....=.........####",
  "####....=======....###",
  "###..,,,,,,...=....###",
  "###..,,,,,,,..=....###",
  "###...,,,,,,..=....###",
  "###...,,,,,...=....###",
  "####..........=...####",
  "####LLLLLLLLff=ff#####",
  "####.,,,,.....=....###",
  "###..,,,,.....=....###",
  "###..,,,,.=====....###",
  "###..,,,,.==......####",
  "####......==......####",
  "#####....s==.....#####",
  "######....==....######",
  "#########.==.#########",
  "##########==##########",
] as const;
export const WIDE = MAP[0].length;
export const LONG = MAP.length;
export const signOf = (x: number, y: number): string => MAP[y]?.[x] ?? "#";
/** Where one arrives, two steps from the village. */
export const FROM_VILLAGE: Point = [10, 50];

const SHUT = /[^=.,L]/;
export const walkable = (x: number, y: number) => !SHUT.test(signOf(x, y));
/** A bank is hopped down, never climbed back up: one goes round it. */
export const steps = (from: Point, to: Point) => {
  const [a, b] = [signOf(...from), signOf(...to)];
  if (b === "L" && from[1] !== to[1] - 1) return false;
  return a !== "L" || to[1] === from[1] + 1;
};
/** How high one is off the ground, in the middle of that hop. */
export const hop = (x: number, y: number) => {
  // From its edge above to a little further than the one below.
  const row = [Math.round(y), Math.floor(y)].find((r) => signOf(Math.round(x), r) === "L");
  if (row === undefined) return 0;
  const u = (y - row + 0.5) / 1.1;
  return u > 0 && u < 1 ? 0.75 * 4 * u * (1 - u) : 0;
};
export const inGrass = (x: number, y: number) => signOf(Math.round(x), Math.round(y)) === ",";

/** What can be read down there. `at`: where one stands to read it. */
export interface Plate {
  n: string;
  /** On the button. */
  act: string;
  text: string;
  at: Point;
}
export const PLATES = {
  route: { n: "La route du sud", act: "Lire la pancarte", at: [9, 50], text: "Derrière toi, le village. Tout droit, la suite. Ce qui bouge dans les hautes herbes ne mord pas : c'est juste très timide." },
  ville: { n: "Ville n° 2", act: "Lire la pancarte", at: [9, 21], text: "Nom : à trouver. Habitants : aucun. Projets : plein." },
  labo: { n: "Le laboratoire", act: "Lire le mot sur la porte", at: [5, 8], text: "« Je reviens dans cinq minutes. » Le papier est tout jauni." },
  gare: { n: "La gare", act: "Lire les horaires", at: [16, 8], text: "Prochain train : bientôt. C'est écrit à la craie, et repassé plusieurs fois." },
  hotel: { n: "Le grand hôtel", act: "Lire l'écriteau", at: [15, 16], text: "Complet. Pourtant, une seule fenêtre est allumée." },
} as const satisfies Record<string, Plate>;
export type PlateKey = keyof typeof PLATES;

// ───────── The professor ─────────

export const PROFESSOR = "Le professeur Saule";
/** The road that runs south nearest to here: there are two of them. */
export const roadOf = (x: number): number => (Math.abs(x - WAYS[0]) <= Math.abs(x - WAYS[1]) ? WAYS[0] : WAYS[1]);
/** A few steps out of the village, on either of them; `south`: where the village ends. */
export const onSouthRoad = (x: number, y: number, south: number) => y >= south && y < south + 6 && x >= roadOf(x) && x < roadOf(x) + ROAD;
/** Where he stops people, once they have really set off. */
export const atSouthGate = (x: number, y: number, south: number) => y > south + 2.2 && x > roadOf(x) - 1.2 && x < roadOf(x) + ROAD + 0.2;

export const HALT = [
  "Halte ! Pas un pas de plus !",
  "Professeur Saule, spécialiste de ce qui bouge dans l'herbe. Au sud, c'est plein de monstres. Enfin, j'en ai vu un. De dos. Il faisait nuit.",
  "On ne part pas sur cette route sans préparation. Allez, je te ramène sur la grande place, et j'en profite pour te faire visiter.",
];
/** To whoever leads the works: nothing is closed to them. */
export const YOU_MAY = "Ah, tu es admin ! Je te laisse le choix, alors : écouter mon interminable discours, ou aller quand même vers la route du sud.";
/** To whoever has had the visit already. */
export const AGAIN = "Encore toi ! Mes monstres sont toujours là, et la route est toujours fermée. On fait quoi ?";
export const HELLO = "Nous y voilà. Suis-moi, ce sera rapide. J'ai dit ça aussi au dernier visiteur.";
/** The visit: round the square first (`out`; domain/square.ts), then the Agora, from one corner to the next (engine/scenes.js › CORNERS), and its doors. */
export const VISIT: { at: string; text: string; out?: true }[] = [
  { at: "affiche", out: true, text: "Le panneau de la place : les petits mots du club et les dates à retenir. Laisses-en un, ça fait toujours plaisir." },
  { at: "atelier", out: true, text: "L'Atelier. Bientôt, on y empruntera des outils et on y donnera ce qui dort au garage. Mon échelle y est sûrement déjà." },
  { at: "the", out: true, text: "Le salon de thé : les livres, les recos, les recettes, et les jeux tranquilles. Un sudoku, un gâteau, et on ne me revoit plus de la journée." },
  { at: "bar", out: true, text: "Le bar à jeux : la table de jeux, les duels, les quiz et la borne d'arcade. Un dindon m'a battu. N'en parlons plus." },
  { at: "parc", out: true, text: "Le parc, avec sa fontaine et son kiosque. Il y a trois vélos pour tout le monde. J'en ai essayé un. La haie va s'en remettre." },
  { at: "fete", text: "Et voici l'Agora. Au milieu, l'espace fête : anniversaires, Nouvel An, potlucks. Quand quelqu'un prépare quelque chose, c'est ici que ça commence." },
  { at: "pret", text: "La Prêtothèque : on y emprunte ce que les autres prêtent. Si tu croises mon échelle, préviens-moi." },
  { at: "musee", text: "Tout au fond, le musée. Dans le couloir, les portraits te suivent du regard. J'ai vérifié trois fois, puis je suis parti en courant." },
  { at: "ailes", text: "Et derrière les autres arches, les ailes des fondateurs. Certaines sont encore en travaux : on regarde, on ne touche pas." },
];
/** Nobody ever hears it: they have all left before. */
export const STILL_HERE = "Ah tiens, t'es encore là. D'habitude, tout le monde appuie sur « Passer la visite » avant d'arriver là. Bon, qu'est-ce que je pourrais te dire d'autre…";
export const BYE = "Voilà, tu sais tout ! Et pas un mot sur les monstres, je veux les étudier avant tout le monde.";
export const HURRY = "Bon, bon, je n'insiste pas. Mais pas au sud, hein ?";
