/** Where a member is, as the others see it: a place of the club, never the page itself. */
export interface Place {
  /** Follows the name: « Léa · dans le salon ». */
  label: string;
  emoji: string;
  /** Where to join them; null when there is nothing to join. */
  href: string | null;
}

/** What is said for anything that isn't the others' business, or that we don't know. */
export const SOMEWHERE: Place = { label: "dans le CLHUB", emoji: "✨", href: null };

/**
 * First match wins. Left out on purpose, and so « dans le CLHUB »: the birthdays (prepared behind someone's back),
 * the scenarios (nothing of Antarctica may show), the admin pages and the settings.
 */
const PLACES: [prefix: string, place: Place][] = [
  ["/celebrer/anniversaires", SOMEWHERE],
  ["/scenario", SOMEWHERE],
  ["/jeux/loups/scenarios", SOMEWHERE],
  ["/jeux/salon", { label: "au calme, dans le salon", emoji: "🌿", href: "/jeux/salon" }],
  ["/jeux/arcade", { label: "sur la borne d'arcade", emoji: "🕹️", href: "/jeux/arcade" }],
  ["/jeux/arene", { label: "dans l'arène", emoji: "⚔️", href: "/jeux/arene" }],
  ["/jeux/duel", { label: "dans l'arène", emoji: "⚔️", href: "/jeux/arene" }],
  ["/jeux/plouf", { label: "en pleine bataille d'eau", emoji: "💦", href: "/jeux/plouf" }],
  ["/jeux/perudo", { label: "dans l'arène", emoji: "⚔️", href: "/jeux/arene" }],
  ["/jeux/quiz", { label: "aux quiz", emoji: "🎯", href: "/jeux/quiz" }],
  ["/quiz-live", { label: "aux quiz", emoji: "🎯", href: "/jeux/quiz" }],
  ["/jeux/santa", { label: "dans Célébrer", emoji: "🎁", href: "/celebrer" }],
  ["/jeux/lettre", { label: "dans Célébrer", emoji: "🎁", href: "/celebrer" }],
  ["/santa", { label: "dans Célébrer", emoji: "🎁", href: "/celebrer" }],
  ["/lettre", { label: "dans Célébrer", emoji: "🎁", href: "/celebrer" }],
  ["/jeux", { label: "du côté des jeux", emoji: "🎲", href: "/jouer" }],
  ["/jouer", { label: "du côté des jeux", emoji: "🎲", href: "/jouer" }],
  ["/loups", { label: "du côté des jeux", emoji: "🎲", href: "/jouer" }],
  ["/killer", { label: "du côté des jeux", emoji: "🎲", href: "/jouer" }],
  ["/buzzer", { label: "du côté des jeux", emoji: "🎲", href: "/jouer" }],
  ["/bibliotheque", { label: "dans la bibliothèque", emoji: "📚", href: "/bibliotheque" }],
  ["/recos", { label: "dans les recos", emoji: "💡", href: "/recos" }],
  ["/pretotheque", { label: "dans la Prêtothèque", emoji: "🧰", href: "/pretotheque" }],
  ["/dons", { label: "aux cabanes à dons", emoji: "🛖", href: "/dons" }],
  ["/recettes", { label: "dans les recettes", emoji: "🍲", href: "/recettes" }],
  ["/partager", { label: "dans Partager", emoji: "🤝", href: "/partager" }],
  ["/repas", { label: "dans les potlucks", emoji: "🥘", href: "/repas" }],
  ["/agenda", { label: "dans l'agenda", emoji: "📅", href: "/agenda" }],
  ["/caisse", { label: "à la caisse commune", emoji: "🪙", href: "/caisse" }],
  ["/celebrer/nouvel-an", { label: "au nouvel an", emoji: "🥂", href: "/celebrer/nouvel-an" }],
  ["/se-retrouver", { label: "dans Se retrouver", emoji: "📅", href: "/se-retrouver" }],
  ["/celebrer", { label: "dans Célébrer", emoji: "🎁", href: "/celebrer" }],
  // In the village, the page says more than its address (store.ts › beThere): never whose house one is visiting.
  ["/village/deco", { label: "en train de décorer sa maison", emoji: "🛋️", href: "/village" }],
  ["/village/maison", { label: "à la maison", emoji: "🏠", href: "/village" }],
  ["/village/agora", { label: "dans l'Agora", emoji: "🏛️", href: "/village" }],
  ["/village/the", { label: "au salon de thé", emoji: "🫖", href: "/village" }],
  ["/village/bar", { label: "au bar à jeux", emoji: "🍹", href: "/village" }],
  ["/village/labo", { label: "au laboratoire du professeur", emoji: "🔬", href: "/village" }],
  ["/village/atelier", { label: "à L'Atelier", emoji: "🧰", href: "/village" }],
  ["/village/musee", { label: "au musée", emoji: "🖼️", href: "/village" }],
  ["/village/sekhmet", { label: "dans le temple de Sekhmet", emoji: "🔥", href: "/village" }],
  ["/village/bibliotheque", { label: "dans la bibliothèque de l'Ours", emoji: "📚", href: "/village" }],
  // Where only the admins go for now: the others read it, and can't follow.
  ["/village/train", { label: "dans le petit train", emoji: "🚂", href: "/village" }],
  ["/village/bois", { label: "quelque part dans les Bois perdus", emoji: "🌲", href: "/village" }],
  ["/village/sud", { label: "sur la route du sud", emoji: "🧭", href: "/village" }],
  ["/village/chantier", { label: "derrière un panneau « en construction »", emoji: "🚧", href: "/village" }],
  ["/village", { label: "au village", emoji: "🏡", href: "/village" }],
  ["/membres", { label: "chez les membres", emoji: "👋", href: "/membres" }],
  ["/wrapped", { label: "dans le Wrapped", emoji: "🎉", href: "/wrapped" }],
];

export function placeOf(path: string): Place {
  if (path === "/") return { label: "à l'accueil", emoji: "🏠", href: null };
  return PLACES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? SOMEWHERE;
}
