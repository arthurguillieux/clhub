/**
 * The seven steps of the « layer by layer » method, the simplest way to solve a cube. Each step: what to reach, which
 * pieces to look at, and a move to watch. The demo starts from a cube that this very move puts right, so « Montre-moi »
 * always ends on a tidy cube. From step 5 on, the cube is held upside down (yellow on top), as every tutorial does.
 */
import { applyMoves, inverse, parseMoves, solvedCube, type Cube, type Move, type Sticker } from "./cube";

export type Lit = "centres" | "whiteEdges" | "whiteCorners" | "middleEdges" | "yellowEdges" | "yellowCorners";

export interface Step {
  title: string;
  /** What to reach, in a sentence. */
  goal: string;
  /** How to get there, a few sentences. */
  how: string;
  /** The move shown, in the usual notation. */
  alg: string;
  /** What the move does, in a few words, under the move. */
  effect: string;
  /** The cube is held yellow on top. */
  flipped: boolean;
  lit: Lit;
}

export const STEPS: Step[] = [
  {
    title: "Découvrir le cube",
    goal: "Comprendre comment il est fait et comment on le tourne.",
    how: "Les 6 centres ne bougent jamais : ils donnent la couleur de chaque face (blanc en haut, vert devant, rouge à droite). Seules les arêtes (2 couleurs) et les coins (3 couleurs) voyagent. Une lettre, c'est un quart de tour de la face, dans le sens des aiguilles d'une montre ; avec une apostrophe, dans l'autre sens.",
    alg: "U R F",
    effect: "haut, droite, face : un quart de tour chacun",
    flipped: false,
    lit: "centres",
  },
  {
    title: "La croix blanche",
    goal: "Une croix blanche en haut, avec chaque arête de la même couleur que le centre voisin.",
    how: "Cherche une arête blanche. Si elle est en bas, tourne sa face de deux quarts de tour : elle monte. Si elle est de travers, fais-la descendre, tourne le bas pour l'aligner avec le bon centre, puis remonte-la.",
    alg: "F F",
    effect: "l'arête blanche du bas monte à sa place",
    flipped: false,
    lit: "whiteEdges",
  },
  {
    title: "Les coins blancs",
    goal: "Toute la face blanche, avec une bande de la bonne couleur sur chaque côté.",
    how: "Mets un coin blanc sous sa place, dans le coin avant droit du bas. Répète ce mouvement jusqu'à ce que le coin soit bien placé : une fois, trois fois, cinq fois au plus.",
    alg: "R' D' R D",
    effect: "le coin remonte, il faut parfois répéter",
    flipped: false,
    lit: "whiteCorners",
  },
  {
    title: "La deuxième couche",
    goal: "Les arêtes du milieu sont à leur place : deux couches complètes.",
    how: "Retourne le cube : le blanc en bas. Mets l'arête de la couche du haut en face de son centre, puis envoie-la à droite avec ce mouvement. Pour l'envoyer à gauche, fais le miroir.",
    alg: "U R U' R' U' F' U F",
    effect: "l'arête glisse à droite, dans la couche du milieu",
    flipped: true,
    lit: "middleEdges",
  },
  {
    title: "La croix jaune",
    goal: "Une croix jaune sur la dernière face.",
    how: "Regarde le dessin que forment les pièces jaunes : un point, un « L » ou un trait. Avec le trait à l'horizontale (ou le « L » en haut à gauche), fais ce mouvement. Rejoue-le jusqu'à la croix.",
    alg: "F R U R' U' F'",
    effect: "les arêtes jaunes se retournent",
    flipped: true,
    lit: "yellowEdges",
  },
  {
    title: "Les coins jaunes",
    goal: "Toute la face jaune.",
    how: "Tiens le cube avec un coin jaune tourné vers toi, en bas à gauche, et fais ce mouvement. Recommence jusqu'à ce que les quatre coins soient jaunes sur le dessus : les couleurs des côtés peuvent rester en désordre.",
    alg: "R U R' U R U U R'",
    effect: "les coins pivotent sans quitter leur place",
    flipped: true,
    lit: "yellowCorners",
  },
  {
    title: "Finir",
    goal: "Les dernières arêtes à leur place : le cube est résolu !",
    how: "Cherche une face dont la bande du haut est déjà de la bonne couleur, mets-la derrière, et fais ce mouvement pour faire tourner les trois autres arêtes. Au besoin, refais-le une fois.",
    alg: "R U' R U R U R U' R' U' R R",
    effect: "trois arêtes tournent entre elles",
    flipped: true,
    lit: "yellowEdges",
  },
];

/** The same cube turned over: white at the bottom, so that the top shows yellow. */
export function flip(cube: Cube): Cube {
  return cube.map((s) => ({ p: [-s.p[0], -s.p[1], s.p[2]], n: [-s.n[0], -s.n[1], s.n[2]], c: s.c }));
}

export const movesOf = (step: Step): Move[] => parseMoves(step.alg);

/** The cube the demo starts from, and the moves that put it right. */
export function demoOf(step: Step): { start: Cube; moves: Move[]; end: Cube } {
  const base = step.flipped ? flip(solvedCube()) : solvedCube();
  const moves = movesOf(step);
  return { start: applyMoves(base, inverse(moves)), moves, end: base };
}

/** The pieces a step is about, for lighting them up. A sticker belongs to a piece: the stickers sharing its place. */
export function lit(cube: Cube, which: Lit): (s: Sticker) => boolean {
  const colors = new Map<string, Set<string>>();
  for (const s of cube) {
    const k = s.p.join();
    if (!colors.has(k)) colors.set(k, new Set());
    colors.get(k)!.add(s.c);
  }
  const kind = (s: Sticker) => s.p.filter((v) => v !== 0).length; // 1 centre, 2 edge, 3 corner
  const has = (s: Sticker, c: string) => colors.get(s.p.join())!.has(c);
  switch (which) {
    case "centres":
      return (s) => kind(s) === 1;
    case "whiteEdges":
      return (s) => kind(s) === 2 && has(s, "W");
    case "whiteCorners":
      return (s) => kind(s) === 3 && has(s, "W");
    case "middleEdges":
      return (s) => kind(s) === 2 && !has(s, "W") && !has(s, "Y");
    case "yellowEdges":
      return (s) => kind(s) === 2 && has(s, "Y");
    case "yellowCorners":
      return (s) => kind(s) === 3 && has(s, "Y");
  }
}
