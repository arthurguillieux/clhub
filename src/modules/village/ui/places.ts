/** What the corners of the Agora, the shops of its square and the furniture at home open in the club. */
export interface Corner {
  name: string;
  text: string;
  /** Each opens as what it is: a book, a slate, an arcade screen (village.css). */
  look: string;
  /** What it shows of its section (data/preview.ts). */
  preview?: string;
  /** Things to go straight to, listed. */
  list?: { label: string; href: string; icon: string }[];
  /** The way out of the village, to the section itself. */
  links: { label: string; href: string }[];
}

export const CORNERS: Record<string, Corner> = {
  fete: {
    name: "L'espace fête", look: "party",
    text: "Le cœur de l'Agora. Il change avec les saisons.",
    list: [
      { label: "Le nouvel an", href: "/celebrer/nouvel-an", icon: "🎆" },
      { label: "Les anniversaires", href: "/celebrer/anniversaires", icon: "🎂" },
    ],
    links: [{ label: "Aller dans Célébrer", href: "/celebrer" }],
  },
  the: {
    name: "Le salon de thé", look: "cosy",
    text: "Des jeux tranquilles, de quoi lire, et le chat. Ici, rien ne presse.",
    list: [
      { label: "La pelote de laine", href: "/jeux/salon/pelote", icon: "🧶" },
      { label: "Rubik's Clhub", href: "/jeux/salon/rubik", icon: "🧊" },
      { label: "La souris", href: "/jeux/salon/souris", icon: "🐭" },
      { label: "Les flacons", href: "/jeux/salon/flacons", icon: "🧪" },
      { label: "Le solitaire", href: "/jeux/salon/solitaire", icon: "🃏" },
      { label: "Le sudoku", href: "/jeux/salon/sudoku", icon: "✏️" },
    ],
    preview: "media",
    links: [
      { label: "Aller aux recos", href: "/recos" },
      { label: "Les bibliothèques", href: "/bibliotheque" },
      { label: "Les recettes", href: "/recettes" },
    ],
  },
  bar: {
    name: "Le bar à jeux", look: "felt",
    text: "On joue à plusieurs, ou contre la borne. Le dindon sert, il ne joue plus : il gagnait tout le temps.",
    list: [
      { label: "La borne d'arcade", href: "/jeux/arcade", icon: "🕹️" },
      { label: "L'arène : les duels", href: "/jeux/arene", icon: "⚔️" },
      { label: "Quiz et buzzer", href: "/jeux/quiz", icon: "🔔" },
      { label: "Les dés", href: "/jeux/des", icon: "🎲" },
      { label: "Les scores", href: "/jeux/points", icon: "🏅" },
      { label: "Loups-garous", href: "/jeux/loups", icon: "🐺" },
      { label: "Killer", href: "/jeux/killer", icon: "🕵️" },
    ],
    preview: "arene",
    links: [{ label: "Voir tous les jeux", href: "/jeux" }],
  },
  recos: {
    name: "La table des recos", look: "shelf",
    text: "Ce que les autres ont aimé, posé là pour toi.",
    preview: "media",
    links: [{ label: "Aller aux recos", href: "/recos" }],
  },
  arene: {
    name: "L'arène", look: "felt",
    text: "Un contre un. On se serre la main avant, et après.",
    preview: "arene",
    links: [
      { label: "Entrer dans l'arène", href: "/jeux/arene" },
      { label: "Plouf ! La bataille d'eau", href: "/jeux/plouf" },
    ],
  },
  atelier: {
    name: "L'Atelier", look: "store",
    text: "On emprunte, on prête, on donne, on se dépanne. Et on rend propre, si possible.",
    list: [
      { label: "La Prêtothèque", href: "/pretotheque", icon: "🧰" },
      { label: "Les cabanes à dons", href: "/dons", icon: "🎁" },
      { label: "Les coups de main", href: "/pretotheque/coup-de-main", icon: "🤝" },
      { label: "Ce qu'on recherche", href: "/pretotheque/recherches", icon: "🔎" },
      { label: "Mes objets", href: "/pretotheque/mine", icon: "🗝️" },
      { label: "Le tour du garage", href: "/pretotheque/tour-du-garage", icon: "🔦" },
    ],
    links: [{ label: "Aller dans Partager", href: "/partager" }],
  },
  pret: {
    name: "Les étagères de la Prêtothèque", look: "store",
    text: "Tout ce que le club se prête.",
    preview: "pret",
    links: [
      { label: "Aller à la Prêtothèque", href: "/pretotheque" },
      { label: "Prêter quelque chose", href: "/pretotheque/new" },
    ],
  },
  dons: {
    name: "La cabane à dons", look: "store",
    text: "Sers-toi, c'est fait pour. Et si quelque chose dort chez toi, il y a encore de la place.",
    preview: "dons",
    links: [
      { label: "Aller aux cabanes à dons", href: "/dons" },
      { label: "Donner quelque chose", href: "/dons/new" },
    ],
  },
  // Its panel is its own: ui/Gnomes.tsx.
  nains: { name: "L'établi aux nains", look: "clay", text: "", links: [] },
  affiche: {
    name: "Le panneau", look: "cork",
    text: "Les dates du club.",
    preview: "affiche",
    links: [
      { label: "Aller à l'agenda", href: "/agenda" },
      { label: "Les potlucks", href: "/repas" },
      { label: "La caisse commune", href: "/caisse" },
    ],
  },
};

/** The furniture that is good for something (the trophy board and the cork board have their own panel). */
export const FURNITURE_PLACES: Record<string, Corner> = {
  borne: { name: "La borne d'arcade", look: "arcade", text: "Tes records à toi, où que tu joues.", preview: "borne", links: [{ label: "Jouer sur la borne", href: "/jeux/arcade" }] },
  recettes: { name: "Le livre de recettes", look: "book", text: "", preview: "recettes", links: [{ label: "Aller aux recettes", href: "/recettes" }] },
  ardoise: { name: "L'ardoise", look: "slate", text: "", preview: "ardoise", links: [{ label: "Aller aux potlucks", href: "/repas" }] },
  biblio: { name: "La bibliothèque", look: "shelf", text: "", preview: "biblio", links: [{ label: "Aller dans cette bibliothèque", href: "/bibliotheque" }] },
};
