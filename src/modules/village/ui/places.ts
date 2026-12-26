/** What the corners of the Agora, and the furniture at home, open in the club. */
export interface Corner {
  name: string;
  text: string;
  links: { label: string; href: string }[];
}

export const CORNERS: Record<string, Corner> = {
  fete: {
    name: "L'espace fête",
    text: "Le cœur de l'Agora. Il change avec les saisons.",
    links: [
      { label: "Célébrer", href: "/celebrer" },
      { label: "Le nouvel an", href: "/celebrer/nouvel-an" },
    ],
  },
  salon: { name: "Le salon", text: "Pelotes, solitaire, sudoku : les jeux tranquilles, au coin du feu.", links: [{ label: "Jouer au calme", href: "/jeux/salon" }] },
  media: {
    name: "La médiathèque",
    text: "Films, séries, romans, jeux : ce que le club conseille, et ce que chacun a chez soi.",
    links: [
      { label: "Voir les recos", href: "/recos" },
      { label: "Les bibliothèques", href: "/bibliotheque" },
      { label: "Nos recettes", href: "/recettes" },
    ],
  },
  pret: {
    name: "La Prêtothèque",
    text: "Tout ce que le club se prête, et ce qu'il donne.",
    links: [
      { label: "Emprunter un objet", href: "/pretotheque" },
      { label: "Les cabanes à dons", href: "/dons" },
    ],
  },
  table: {
    name: "La table de jeux",
    text: "Pour s'installer à plusieurs.",
    links: [
      { label: "Dés", href: "/jeux/des" },
      { label: "Scores", href: "/jeux/points" },
      { label: "Loups-garous", href: "/jeux/loups" },
      { label: "Killer", href: "/jeux/killer" },
    ],
  },
  arene: {
    name: "L'arène",
    text: "Duels, quiz et buzzer, devant les gradins.",
    links: [
      { label: "Défier quelqu'un", href: "/jeux/arene" },
      { label: "Quiz et buzzer", href: "/jeux/quiz" },
    ],
  },
  affiche: {
    name: "Le panneau",
    text: "Les dates, les repas et les comptes du club.",
    links: [
      { label: "L'agenda", href: "/agenda" },
      { label: "Les potlucks", href: "/repas" },
      { label: "La caisse commune", href: "/caisse" },
    ],
  },
  borne: { name: "La borne d'arcade", text: "Tous les jeux de la borne, et leurs classements.", links: [{ label: "Jouer", href: "/jeux/arcade" }] },
};

/** The furniture that is good for something (the trophy board has its own panel). */
export const FURNITURE_PLACES: Record<string, Corner> = {
  borne: CORNERS.borne!,
  recettes: { name: "Le livre de recettes", text: "Les recettes de tout le club.", links: [{ label: "Ouvrir le livre", href: "/recettes" }] },
  ardoise: { name: "L'ardoise", text: "Les potlucks à venir, et ce que chacun ramène.", links: [{ label: "Voir les potlucks", href: "/repas" }] },
  biblio: { name: "La bibliothèque", text: "Ce que chacun lit, regarde et joue.", links: [{ label: "Regarder les étagères", href: "/bibliotheque" }] },
};
