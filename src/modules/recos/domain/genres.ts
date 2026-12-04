/**
 * Genres: a novel can be a polar and historical, a BD fantasy and humour — several per work,
 * unlike its rayon. Chosen on the fiche by those who have the work; the club's books already there
 * were sorted once by Claude from their titles (no catalogue knows French books' genres well).
 */
export const GENRE_IDS = ["polar", "sf", "fantasy", "fantastique", "romance", "historique", "aventure", "humour", "feel-good", "biographie"] as const;
export type GenreId = (typeof GENRE_IDS)[number];

export const GENRES: { id: GenreId; name: string }[] = [
  { id: "polar", name: "Polar & thriller" },
  { id: "sf", name: "Science-fiction" },
  { id: "fantasy", name: "Fantasy" },
  { id: "fantastique", name: "Fantastique & horreur" },
  { id: "romance", name: "Romance" },
  { id: "historique", name: "Historique" },
  { id: "aventure", name: "Aventure" },
  { id: "humour", name: "Humour" },
  { id: "feel-good", name: "Feel-good" },
  { id: "biographie", name: "Biographie & témoignage" },
];

export const isGenreId = (v: unknown): v is GenreId => typeof v === "string" && (GENRE_IDS as readonly string[]).includes(v);
export const genreName = (id: string) => GENRES.find((g) => g.id === id)?.name ?? id;
/** Known genres only, in the list's order, each once. */
export const cleanGenres = (list: readonly unknown[]): GenreId[] => GENRE_IDS.filter((id) => list.includes(id));

/** The shelves where genres mean something: books, films, series. Not music, podcasts or games. */
export const hasGenres = (shelf: string) => !["musique", "audio", "jeu-video", "jeu-societe"].includes(shelf);
