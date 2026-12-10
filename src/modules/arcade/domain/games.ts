/** The arcade's games: what each one is called, how it's scored, and what a believable score looks like. */
export type ArcadeGameId = "serpent" | "demineur" | "casse-briques" | "glouton" | "demenagement" | "2048" | "saute-nuages" | "dindon" | "pigeon" | "buffet" | "shoot" | "beat-your-dindon";

export interface ArcadeGame {
  id: ArcadeGameId;
  name: string;
  tagline: string;
  /** The name it had before being dressed up, shown discreetly for a while. */
  formerly?: string;
  /** Neon colour of its cartridge and of its row in the boards. */
  color: string;
  /** high: the biggest score wins; low: the smallest does (minesweeper's time). */
  better: "high" | "low";
  /** The unit shown after a score. */
  unit: string;
  /** Anything beyond is refused (a score typed by hand in the browser). */
  max: number;
  /** Raised when a game changes so much that its board starts again: scores from pages still running the old rules are refused. */
  rules?: number;
  /** How to play, one line. */
  how: string;
}

export const GAMES: ArcadeGame[] = [
  { id: "serpent", name: "Serpent", tagline: "Mange, grandis, ne te mords pas.", color: "#39ffb0", better: "high", unit: "pts", max: 5000, how: "Flèches ou glisse le doigt pour tourner. Chaque pomme rallonge le serpent et accélère la partie." },
  { id: "demineur", name: "Démineur", tagline: "9 × 9, 10 mines, le plus vite possible.", color: "#29e0ff", better: "low", unit: "s", max: 999, how: "Touche une case pour la dévoiler ; le bouton drapeau (ou clic droit) pose un drapeau. Le classement garde le temps des parties gagnées." },
  { id: "casse-briques", name: "Casse-briques", tagline: "Une balle, une raquette, des briques.", color: "#ff3ec9", better: "high", unit: "pts", max: 250000, how: "Flèches, souris ou doigt pour la raquette. Trois vies ; chaque tableau vide en ouvre un plus rapide, avec une raquette plus étroite. Attrape les capsules qui tombent des briques : trois billes, raquette large, bille lente, boule de feu, vie en plus." },
  { id: "glouton", name: "Le Glouton", tagline: "Les miettes du buffet, et des invités affamés.", color: "#ffcc29", better: "high", unit: "pts", max: 60000, how: "Mange toutes les miettes sans te faire attraper. Une table renversée (touche T ou bouton) bloque un couloir quelques secondes ; les tartes étourdissent les invités." },
  { id: "demenagement", name: "Le Déménagement", tagline: "Des cartons à ranger dans le camion, rangée après rangée.", color: "#ff7a1a", better: "high", unit: "pts", max: 150000, how: "Flèches pour déplacer, haut pour tourner, bas pour descendre, Entrée pour lâcher. Espace met en pause. Une rangée pleine est chargée et disparaît : plus tu en charges d'un coup, plus ça rapporte. Le camion accélère à chaque rangée chargée." },
  { id: "2048", name: "2048", tagline: "Fusionne les tuiles jusqu'à 2048, vite.", color: "#b8ffe4", better: "low", unit: "s", max: 999, how: "Flèches ou glisse le doigt : toutes les tuiles glissent, deux tuiles égales fusionnent. Atteins 2048 le plus vite possible : le classement garde le temps des parties gagnées, pas le score. Plus aucun mouvement possible, c'est perdu." },
  { id: "saute-nuages", name: "Saute-nuages", tagline: "Rebondis de nuage en nuage, le plus haut possible.", color: "#39ffb0", better: "high", unit: "m", max: 30000, how: "Glisse le doigt (ou la souris, ou les flèches) pour diriger le sauteur : il rebondit tout seul. Les nuages violets bougent, les gris s'évaporent dès qu'on les touche, le ressort jaune propulse très haut. Ramasse les étoiles (+10 m chacune) et la casquette à hélice qui te fait monter toute seule ; évite les nuages d'orage. Tomber sous l'écran, c'est fini. Le score est la hauteur, en mètres." },
  { id: "dindon", name: "La Course du Dindon de Noël", formerly: "La Course du Dindon", tagline: "Réveillon dans trois… Il court : saute, baisse-toi.", color: "#ffcc29", better: "high", unit: "m", max: 20000, how: "Touche l'écran, ou ↑, pour sauter les bûches et les petits sapins ; ▼ (ou la flèche bas) pour passer sous les rennes. Ramasse le maïs (+5 m), l'œuf doré (il pare un choc) et le piment : un sprint de quelques secondes où le dindon casse tout sur son passage. Le jour et la nuit se relaient tous les 600 m, et les rennes volent parfois très haut : ne saute pas ! Le score est la distance, en mètres." },
  { id: "pigeon", name: "Le Pigeon", tagline: "Bats des ailes entre les cheminées.", color: "#29e0ff", better: "high", unit: "portes", max: 2000, how: "Touche l'écran (ou ↑, ou le bouton Ailes) pour battre des ailes : le pigeon monte un peu, puis retombe. Passe entre les cheminées sans les toucher ni toucher le sol ou le plafond. Le score est le nombre de portes franchies ; ça va de plus en plus vite." },
  { id: "shoot", name: "Shoot'Em Up !", tagline: "Un mariage au jardin : photographie les invités, jamais les serveurs.", color: "#e5aaa6", better: "high", unit: "pts", max: 500000, how: "Les invités surgissent de derrière les haies : touche-les (ou clique) pour les photographier. Quand l’anneau autour du visage devient doré, c’est la pose : la photo parfaite rapporte le triple. Plus ils sont loin, plus ils rapportent. Ne photographie jamais un serveur (gilet noir et plateau). Un invité qui repart sans photo, ou un serveur photographié, et tu perds une alliance ; au bout de trois, la noce est finie. La photo parfaite des mariés ensemble t’en rend une. La pellicule fait 36 vues : recharge au bon moment (bouton, ou touche R)." },
  { id: "beat-your-dindon", name: "Beat Your Dindon", tagline: "Il a trouvé les clés : trois voies, une batterie, un traiteur.", color: "#3fd1c4", better: "high", unit: "m", max: 60000, how: "Change de voie en glissant le doigt (ou en touchant un côté de l’écran, ou avec ← et →) pour éviter les cônes, les bûches, les sapins tombés, les tracteurs et les oies. La batterie se vide en roulant : attrape les éclairs. Au premier choc, la camionnette du traiteur te colle au pare-chocs ; au second avant qu’elle décroche, tu es rattrapé. Les plaques de verglas te font glisser d’une voie, et la pastille S lance le mode Sport : tu traverses tout. Le score est la distance, en mètres." },
  { id: "buffet", name: "Un service à l'Espiègle", tagline: "Des clients grognons, de bons plats, des étoiles à garder.", color: "#f0a060", better: "high", unit: "pts", max: 200000, rules: 3, how: "Les clients entrent grognons : déride-les avant la sortie, sinon ils laissent un mauvais avis et la maison perd une étoile (trois pour un critique !). Le bon mot (jaune) déride un client à la fois, très vite ; la cuisine (rouge) régale tout un groupe ; le bar (bleu) ralentit. Choisis, puis touche une case libre ; touche quelqu'un en place pour l'améliorer ou le retirer. Varie : chaque renfort identique coûte plus cher que le précédent, et tous les clients n'ont pas les mêmes goûts. Les blasés ne rient à rien, les difficiles boudent les plats, les pressés ne s'attardent pas au bar, et les râleurs plombent l'ambiance autour d'eux. La pastille barrée au-dessus d'un client montre la couleur qui ne lui fait rien. La tablée suivante est toujours annoncée. Deux coups de pouce se rechargent : la tournée, à offrir où tu veux dans l'allée, et « Chaud devant ! », qui arrête tout le monde. Le service ne s'arrête jamais : les tablées sont de plus en plus coriaces, jusqu'à ta dernière étoile. Chaque client déridé et chaque tablée servie rapportent des points, et appeler la suivante en avance en ajoute. Le score montre jusqu'où tu as tenu." },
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
