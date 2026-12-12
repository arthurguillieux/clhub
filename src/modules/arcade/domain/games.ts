/** The arcade's games: what each one is called, how it's scored, and what a believable score looks like. */
export type ArcadeGameId = "serpent" | "demineur" | "casse-briques" | "glouton" | "demenagement" | "2048" | "saute-nuages" | "dindon" | "pigeon" | "buffet" | "shoot" | "beat-your-dindon" | "hopital" | "antenne" | "cube";

export interface ArcadeGame {
  id: ArcadeGameId;
  name: string;
  tagline: string;
  /** The name it had before being dressed up, shown discreetly for a while. */
  formerly?: string;
  /** The name on its tile in the cabinet, when the full one is too long (a line break with \n). */
  short?: string;
  /** The day it arrived: « NEW » for two weeks, to whoever has not played it. */
  since?: string;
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
  /** Left out of the « a score on every game » tour that unlocks the looks: solving a cube is a feat of its own. */
  apart?: boolean;
  /** How to play, one line. */
  how: string;
}

export const GAMES: ArcadeGame[] = [
  { id: "serpent", short: "Snake in\na boot", name: "Snake in a boot", formerly: "Serpent", tagline: "Un flash qui s’allonge à chaque goutte d’encre.", color: "#e8b341", better: "high", unit: "pts", max: 5000, how: "Flèches ou glisse le doigt pour tourner. Chaque goutte d’encre rallonge le serpent et accélère la partie ; ne touche ni les bords ni ta propre queue." },
  { id: "demineur", name: "La Tonte", formerly: "Démineur", tagline: "9 × 9, 10 taupes, une pelouse à finir vite.", color: "#9ec27f", better: "low", unit: "s", max: 999, how: "Touche un carré pour le tondre : le chiffre compte les taupes tout autour. Le bouton Piquet (ou le clic droit) marque une taupe. Tondre sur une taupe, c’est perdu. Le classement garde le temps des pelouses terminées." },
  { id: "casse-briques", short: "Casse-\nbriques", name: "Casse-briques", tagline: "Une balle, une raquette, des briques.", color: "#ff3ec9", better: "high", unit: "pts", max: 250000, how: "Flèches, souris ou doigt pour la raquette. Trois vies ; chaque tableau vide en ouvre un plus rapide, avec une raquette plus étroite. Attrape les capsules qui tombent des briques : trois billes, raquette large, bille lente, boule de feu, vie en plus." },
  { id: "glouton", short: "Ça sent\nle Pathé", name: "Ça sent le Pathé", formerly: "Le Glouton", tagline: "Du pop-corn partout, et des spectateurs au téléphone.", color: "#ff6b6b", better: "high", unit: "pts", max: 200000, how: "Flèches, balayage ou boutons : ramasse tout le pop-corn sans te faire attraper. Les spectateurs te suivent un moment, puis replongent dans leur téléphone. Un esquimau les sidère : raccompagne-les (200, 400, 800 points). La lampe torche (touche T ou bouton) barre l’allée derrière toi, et un seau doré passe de temps en temps à ton point de départ." },
  { id: "demenagement", short: "Fin de\nmois", name: "Fin de mois difficile", formerly: "Le Déménagement", tagline: "Des lignes de paie à caser avant le 31.", color: "#7fb2ff", better: "high", unit: "pts", max: 150000, how: "Flèches pour déplacer, haut pour tourner, bas pour descendre, Entrée pour lâcher. Espace met en pause. Une ligne complète fait un bulletin validé et disparaît : plus tu en valides d’un coup, plus ça rapporte. Le rythme monte à chaque bulletin." },
  { id: "2048", name: "2048", tagline: "Fusionne les tuiles jusqu'à 2048, vite.", color: "#b8ffe4", better: "low", unit: "s", max: 999, how: "Flèches ou glisse le doigt : toutes les tuiles glissent, deux tuiles égales fusionnent. Atteins 2048 le plus vite possible : le classement garde le temps des parties gagnées, pas le score. Plus aucun mouvement possible, c'est perdu." },
  { id: "saute-nuages", short: "Saute-\nnuages", name: "Saute-nuages", tagline: "Rebondis de nuage en nuage, le plus haut possible.", color: "#39ffb0", better: "high", unit: "m", max: 30000, how: "Glisse le pouce sur la barre sous l’écran (ou la souris, ou les flèches) pour diriger le lutin : il rebondit tout seul et ne bouge plus dès que tu lâches. Les nuages violets bougent, les gris s'évaporent dès qu'on les touche, le ressort jaune propulse très haut. Ramasse les étoiles (+10 m chacune) et la casquette à hélice qui te fait monter toute seule ; évite les nuages d'orage. Tomber sous l'écran, c'est fini. Le score est la hauteur, en mètres." },
  { id: "dindon", short: "Dindon\nde Noël", name: "La Course du Dindon de Noël", formerly: "La Course du Dindon", tagline: "Réveillon dans trois… Il court : saute, baisse-toi.", color: "#ffcc29", better: "high", unit: "m", max: 20000, how: "Touche l'écran, ou ↑, pour sauter les bûches et les petits sapins ; ▼ (ou la flèche bas) pour passer sous les rennes. Ramasse le maïs (+5 m), l'œuf doré (il pare un choc) et le piment : un sprint de quelques secondes où le dindon casse tout sur son passage. Le jour et la nuit se relaient tous les 600 m, et les rennes volent parfois très haut : ne saute pas ! Le score est la distance, en mètres." },
  { id: "pigeon", name: "Le Pigeon", tagline: "Bats des ailes entre les cheminées.", color: "#29e0ff", better: "high", unit: "portes", max: 2000, how: "Touche l'écran (ou ↑, ou le bouton Ailes) pour battre des ailes : le pigeon monte un peu, puis retombe. Passe entre les cheminées sans les toucher ni toucher le sol ou le plafond. Le score est le nombre de portes franchies ; ça va de plus en plus vite." },
  { id: "shoot", since: "2026-12-10", short: "Shoot'Em\nUp !", name: "Shoot'Em Up !", tagline: "Un mariage au jardin : photographie les invités, jamais les serveurs.", color: "#e5aaa6", better: "high", unit: "pts", max: 500000, how: "Les invités surgissent de derrière les haies : touche-les (ou clique) pour les photographier. L’anneau autour du visage se vide : plus tu déclenches tôt, plus la photo rapporte (jusqu’au triple tant qu’il est doré). Les serveurs en ont un aussi, regarde avant de tirer. Plus ils sont loin, plus ils rapportent. Ne photographie jamais un serveur (gilet noir et plateau). Un invité qui repart sans photo, ou un serveur photographié, et tu perds une alliance ; au bout de trois, la noce est finie. Les mariés ensemble, pris tant que l’anneau est doré, t’en rendent une. La pellicule fait 36 vues : recharge au bon moment (bouton, ou touche R)." },
  { id: "beat-your-dindon", since: "2026-12-10", short: "Beat Your\nDindon", name: "Beat Your Dindon", tagline: "Il a trouvé les clés : trois voies, une batterie, un traiteur.", color: "#3fd1c4", better: "high", unit: "m", max: 60000, how: "Change de voie en glissant le doigt (ou en touchant un côté de l’écran, ou avec ← et →) pour éviter les cônes, les bûches, les sapins tombés, les tracteurs et les oies. La batterie se vide en roulant : attrape les éclairs. Au premier choc, la camionnette du traiteur te colle au pare-chocs ; au second avant qu’elle décroche, tu es rattrapé. Les plaques de verglas te font glisser d’une voie, et la pastille S lance le mode Sport : tu traverses tout. Le score est la distance, en mètres." },
  { id: "hopital", since: "2026-12-10", short: "L'hôpital", name: "Une journée à l'hôpital", tagline: "Ça sonne de partout : le bon soin, au bon lit, vite.", color: "#63d3c6", better: "high", unit: "pts", max: 500000, how: "Quand un voyant clignote, la bulle dit ce qu’il faut. Touche le poste de soins en bas pour prendre le matériel (deux objets au plus dans les poches), puis garde le doigt posé sur la chambre jusqu’à la fin du soin. La tension et l’oreiller ne demandent rien. Plus le soin arrive tôt, plus il rapporte ; un voyant rouge est urgent et compte double. Le café fait marcher plus vite un moment, et un visiteur dans le couloir te ralentit. Au troisième patient qu’on n’a pas servi à temps, la relève arrive." },
  { id: "antenne", short: "À l'an-\ntenne !", since: "2026-12-10", name: "À l'antenne !", tagline: "Cinq programmes à livrer avant le direct.", color: "#ff8ad4", better: "high", unit: "pts", max: 500000, how: "Flèches, balayage, ou une touche sur l’écran pour avancer. Traverse les couloirs sans te faire renverser, puis le plateau en direct en sautant d’un praticable roulant à l’autre (le sol, c’est à l’antenne : interdit). Dépose chaque programme dans une case libre de la grille : plus tu arrives tôt, plus ça rapporte. La grille pleine, la soirée suivante commence, plus rapide et avec moins de temps. Trois essais." },
  { id: "buffet", short: "L'Espiègle", name: "Un service à l'Espiègle", tagline: "Des clients grognons, de bons plats, des étoiles à garder.", color: "#f0a060", better: "high", unit: "pts", max: 200000, rules: 3, how: "Les clients entrent grognons : déride-les avant la sortie, sinon ils laissent un mauvais avis et la maison perd une étoile (trois pour un critique !). Le bon mot (jaune) déride un client à la fois, très vite ; la cuisine (rouge) régale tout un groupe ; le bar (bleu) ralentit. Choisis, puis touche une case libre ; touche quelqu'un en place pour l'améliorer ou le retirer. Varie : chaque renfort identique coûte plus cher que le précédent, et tous les clients n'ont pas les mêmes goûts. Les blasés ne rient à rien, les difficiles boudent les plats, les pressés ne s'attardent pas au bar, et les râleurs plombent l'ambiance autour d'eux. La pastille barrée au-dessus d'un client montre la couleur qui ne lui fait rien. La tablée suivante est toujours annoncée. Deux coups de pouce se rechargent : la tournée, à offrir où tu veux dans l'allée, et « Chaud devant ! », qui arrête tout le monde. Le service ne s'arrête jamais : les tablées sont de plus en plus coriaces, jusqu'à ta dernière étoile. Chaque client déridé et chaque tablée servie rapportent des points, et appeler la suivante en avance en ajoute. Le score montre jusqu'où tu as tenu." },
  { id: "cube", apart: true, since: "2026-12-12", short: "Le\nCube", name: "Le Cube", tagline: "Un Rubik’s cube néon : apprends à le résoudre, puis bats le chrono.", color: "#c04dff", better: "low", unit: "s", max: 3599, how: "Trois façons de jouer. « Apprendre » te guide en sept étapes pour le résoudre toi-même, avec le mouvement montré au ralenti. « Chrono » te donne le mélange du jour, le même pour tout le club : le chrono part au premier quart de tour et ton temps est ton score. « Jouer librement » ne compte pas. Les lettres sont les faces : U haut, D bas, L gauche, R droite, F face, B dos ; Maj (ou la touche ’) pour tourner dans l’autre sens. Glisse sur le cube pour le tourner dans tous les sens." },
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

export const isFresh = (g: ArcadeGame, today: Date) => g.since !== undefined && today.getTime() - Date.parse(g.since) < 14 * 86_400_000;
