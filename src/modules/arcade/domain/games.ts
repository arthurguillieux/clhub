/** The arcade's games: what each one is called, how it's scored, and what a believable score looks like. */
export type ArcadeGameId = "serpent" | "demineur" | "casse-briques" | "glouton" | "demenagement" | "2048";

export interface ArcadeGame {
  id: ArcadeGameId;
  name: string;
  tagline: string;
  /** Neon colour of its cartridge and of its row in the boards. */
  color: string;
  /** high: the biggest score wins; low: the smallest does (minesweeper's time). */
  better: "high" | "low";
  /** The unit shown after a score. */
  unit: string;
  /** Anything beyond is refused (a score typed by hand in the browser). */
  max: number;
  /** How to play, one line. */
  how: string;
}

export const GAMES: ArcadeGame[] = [
  { id: "serpent", name: "Serpent", tagline: "Mange, grandis, ne te mords pas.", color: "#39ffb0", better: "high", unit: "pts", max: 5000, how: "Flèches ou glisse le doigt pour tourner. Chaque pomme rallonge le serpent et accélère la partie." },
  { id: "demineur", name: "Démineur", tagline: "9 × 9, 10 mines, le plus vite possible.", color: "#29e0ff", better: "low", unit: "s", max: 999, how: "Touche une case pour la dévoiler ; le bouton drapeau (ou clic droit) pose un drapeau. Le classement garde le temps des parties gagnées." },
  { id: "casse-briques", name: "Casse-briques", tagline: "Une balle, une raquette, des briques.", color: "#ff3ec9", better: "high", unit: "pts", max: 250000, how: "Flèches, souris ou doigt pour la raquette. Trois vies ; chaque tableau vide en ouvre un plus rapide, avec une raquette plus étroite. Attrape les capsules qui tombent des briques : trois billes, raquette large, bille lente, boule de feu, vie en plus." },
  { id: "glouton", name: "Le Glouton", tagline: "Les miettes du buffet, et des invités affamés.", color: "#ffcc29", better: "high", unit: "pts", max: 60000, how: "Mange toutes les miettes sans te faire attraper. Une table renversée (touche T ou bouton) bloque un couloir quelques secondes ; les tartes étourdissent les invités." },
  { id: "demenagement", name: "Le Déménagement", tagline: "Des cartons à ranger dans le camion, rangée après rangée.", color: "#ff7a1a", better: "high", unit: "pts", max: 150000, how: "Flèches pour déplacer, haut pour tourner, bas pour descendre, Entrée pour lâcher. Espace met en pause. Une rangée pleine est chargée et disparaît : plus tu en charges d'un coup, plus ça rapporte. Le camion accélère toutes les 10 rangées." },
  { id: "2048", name: "2048", tagline: "Fusionne les tuiles jusqu'à 2048, vite.", color: "#b8ffe4", better: "low", unit: "s", max: 999, how: "Flèches ou glisse le doigt : toutes les tuiles glissent, deux tuiles égales fusionnent. Atteins 2048 le plus vite possible : le classement garde le temps des parties gagnées, pas le score. Plus aucun mouvement possible, c'est perdu." },
];

export const gameById = (id: string): ArcadeGame | null => GAMES.find((g) => g.id === id) ?? null;

/** A score as the board shows it: « 1 240 pts », « 38 s ». */
export function scoreLabel(game: ArcadeGame, score: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(score)} ${game.unit}`;
}

/** Is `a` a better score than `b` in this game? */
export const beats = (game: ArcadeGame, a: number, b: number) => (game.better === "high" ? a > b : a < b);

/** A submitted score, checked: a whole number inside what the game allows, or the sentence saying why not. */
export function checkScore(game: ArcadeGame, raw: unknown): { ok: true; score: number } | { ok: false; message: string } {
  const n = typeof raw === "number" ? raw : NaN;
  if (!Number.isInteger(n)) return { ok: false, message: "Score invalide." };
  if (game.better === "high" ? n <= 0 : n < 1) return { ok: false, message: "Ce score n'est pas enregistré." };
  if (n > game.max) return { ok: false, message: "Ce score est trop beau pour être vrai." };
  return { ok: true, score: n };
}
