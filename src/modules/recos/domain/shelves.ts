/**
 * The library's shelves (« rayons »): what can be recommended, and how each one speaks. Pure, so the
 * pages, the actions and the tests share the same words.
 */

export const SHELF_IDS = ["film", "serie", "bd", "manga", "comics", "roman", "jeunesse", "shs", "pratique", "beaux-livres", "poesie-theatre", "musique", "audio", "jeu-video", "jeu-societe"] as const;
export type ShelfId = (typeof SHELF_IDS)[number];

/** The book shelves: read, scanned by ISBN, lent as books, and moved from one to another in a tap. */
export const BOOK_SHELF_IDS = ["roman", "bd", "manga", "comics", "jeunesse", "shs", "pratique", "beaux-livres", "poesie-theatre"] as const;
export type BookShelfId = (typeof BOOK_SHELF_IDS)[number];
export const isBookShelf = (v: unknown): v is BookShelfId => typeof v === "string" && (BOOK_SHELF_IDS as readonly string[]).includes(v);

/**
 * What exactly is recommended, on the shelves where it varies. Podcasts and YouTube: the whole show
 * or channel, or one episode or video. Music: an album, an artist, or one track.
 */
export type RecoScope = "whole" | "episode" | "album" | "artist" | "track";

export const SCOPES: Partial<Record<ShelfId, { id: RecoScope; label: string; hint: string }[]>> = {
  musique: [
    { id: "album", label: "Un album", hint: "Le titre de l'album, ou l'album et l'artiste" },
    { id: "artist", label: "Un artiste", hint: "Le nom de l'artiste ou du groupe" },
    { id: "track", label: "Un morceau", hint: "Le titre du morceau, ou le morceau et l'artiste" },
  ],
  audio: [
    { id: "whole", label: "Un podcast ou une chaîne", hint: "Le nom du podcast, ou colle le lien de la chaîne" },
    { id: "episode", label: "Un épisode ou une vidéo", hint: "Le titre de l'épisode, ou colle le lien de la vidéo" },
  ],
};

export const isScopeOf = (shelf: ShelfId, v: unknown): v is RecoScope => !!SCOPES[shelf]?.some((s) => s.id === v);

export interface Shelf {
  id: ShelfId;
  /** On the shelf's button: « Films ». */
  name: string;
  /** One of them: « un film ». */
  one: string;
  /** The « Je le note » list's word for it. */
  wish: string;
  /** What the creator field means here. */
  creatorLabel: string;
  /** The covers' shape: posters and books stand up, podcasts and videos are square-ish. */
  cover: "portrait" | "square";
  /** What the link button says on the fiche. */
  linkLabel: string;
}

export const SHELVES: Shelf[] = [
  { id: "film", name: "Films", one: "un film", wish: "à voir", creatorLabel: "Réalisé par", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "serie", name: "Séries", one: "une série", wish: "à voir", creatorLabel: "Créée par", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "bd", name: "BD", one: "une BD", wish: "à lire", creatorLabel: "Scénario, dessin", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "manga", name: "Manga", one: "un manga", wish: "à lire", creatorLabel: "Scénario, dessin", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "comics", name: "Comics", one: "un comics", wish: "à lire", creatorLabel: "Scénario, dessin", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "roman", name: "Romans", one: "un roman", wish: "à lire", creatorLabel: "Écrit par", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "jeunesse", name: "Livres pour enfants", one: "un livre pour enfants", wish: "à lire", creatorLabel: "Écrit par", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "shs", name: "Sciences humaines", one: "un livre de sciences humaines et sociales", wish: "à lire", creatorLabel: "Écrit par", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "pratique", name: "Pratique", one: "un livre pratique", wish: "à lire", creatorLabel: "Écrit par", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "beaux-livres", name: "Beaux livres", one: "un beau livre", wish: "à feuilleter", creatorLabel: "Par", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "poesie-theatre", name: "Poésie & théâtre", one: "un livre de poésie ou de théâtre", wish: "à lire", creatorLabel: "Écrit par", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "musique", name: "Musique", one: "de la musique", wish: "à écouter", creatorLabel: "De", cover: "square", linkLabel: "Écouter" },
  { id: "audio", name: "Podcasts / YouTube", one: "un podcast ou une vidéo", wish: "à écouter", creatorLabel: "Par", cover: "square", linkLabel: "Écouter ou regarder" },
  { id: "jeu-video", name: "Jeux vidéo", one: "un jeu vidéo", wish: "à essayer", creatorLabel: "Studio", cover: "portrait", linkLabel: "Voir le lien" },
  { id: "jeu-societe", name: "Jeux de société", one: "un jeu de société", wish: "à essayer", creatorLabel: "Auteurs", cover: "square", linkLabel: "Voir le lien" },
];

export const isShelfId = (v: unknown): v is ShelfId => typeof v === "string" && (SHELF_IDS as readonly string[]).includes(v);

export function shelfOf(id: string): Shelf {
  return SHELVES.find((s) => s.id === id) ?? SHELVES[0]!;
}

/** The creator field's label, an episode naming the show it belongs to. */
export function creatorLabel(shelf: ShelfId, scope: RecoScope | null): string {
  if (shelf === "audio") return scope === "episode" ? "Dans le podcast ou la chaîne" : "Par";
  if (shelf === "musique") return scope === "artist" ? "Genre, style" : "De";
  return shelfOf(shelf).creatorLabel;
}

/** « Podcast ou chaîne », « Album » — the little words under a cover, where the shelf mixes kinds. */
export function scopeLabel(scope: RecoScope | null): string | null {
  switch (scope) {
    case "whole":
      return "Podcast ou chaîne";
    case "episode":
      return "Épisode ou vidéo";
    case "album":
      return "Album";
    case "artist":
      return "Artiste";
    case "track":
      return "Morceau";
    default:
      return null;
  }
}

/** Fold accents and case, drop punctuation: « L'Étranger » and « l etranger » are the same title. */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Every word of the query somewhere in the fields, in any order, accents and case aside. */
export function matchesQuery(query: string, ...fields: (string | null | undefined)[]): boolean {
  const words = fold(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const hay = fold(fields.filter(Boolean).join(" "));
  return words.every((w) => hay.includes(w));
}

type WorkKey = { shelf: string; title: string; creator: string | null; externalRef: string | null; scope?: string | null; isbn?: string | null };

/**
 * The same work twice? The same ISBN or the same source and id says so for sure. A book (or a
 * comic) is also the same with the same title and author whatever the edition or catalogue it came
 * from (a scan, Babelio, Google Books). Otherwise: the same shelf, the same title and, when both
 * have one, the same creator (two « Dune » films are told apart by their director).
 */
export function sameWork(a: WorkKey, b: WorkKey): boolean {
  if (a.shelf !== b.shelf) return false;
  if (a.isbn && b.isbn && a.isbn === b.isbn) return true;
  const book = isBookShelf(a.shelf);
  if (book && a.creator && b.creator && fold(a.title) === fold(b.title) && fold(a.creator) === fold(b.creator)) return true;
  if (a.externalRef && b.externalRef) return a.externalRef === b.externalRef;
  if ((a.scope ?? null) !== (b.scope ?? null)) return false;
  if (fold(a.title) !== fold(b.title)) return false;
  if (a.creator && b.creator) return fold(a.creator) === fold(b.creator);
  return true;
}

/** « Léa », « Léa et Tom », « Léa, Tom et Sam », « Léa, Tom et 3 autres ». */
export function voicesLine(names: string[], max = 3): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0]!;
  if (names.length <= max) return `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
  const rest = names.length - (max - 1);
  return `${names.slice(0, max - 1).join(", ")} et ${rest} autres`;
}

/** Whether a string is a web link a member pasted, rather than a title to look up. */
export function looksLikeUrl(s: string): boolean {
  return /^https?:\/\/\S+\.\S+/i.test(s.trim());
}

/**
 * Music and podcasts open in Spotify, the club's player: a search on the title and the artist or
 * show, which lands on it. No key needed (Spotify's own API would want a developer account).
 */
export function spotifySearch(title: string, creator: string | null): string {
  const words = [title, creator].filter(Boolean).join(" ").replace(/\s+/g, " ").trim().slice(0, 200);
  return `https://open.spotify.com/search/${encodeURIComponent(words)}`;
}

/** What the link button says: Spotify, YouTube, or the shelf's own words. */
export function linkLabel(shelf: ShelfId, link: string): string {
  try {
    const host = new URL(link).hostname.replace(/^www\./, "");
    if (host === "open.spotify.com") return "Écouter sur Spotify";
    if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com") return "Voir sur YouTube";
  } catch {
    // fall through
  }
  return shelfOf(shelf).linkLabel;
}

/**
 * A list already in its order (latest first, say), with every series gathered: the tomes of one
 * series sit together, in their order, at the place of the series' best-placed tome. Works with no
 * series keep their place.
 */
export function keepSeriesTogether<T extends { title: string }>(sorted: T[]): T[] {
  const groups = new Map<string, T[]>();
  const order: (T | string)[] = [];
  for (const e of sorted) {
    const key = seriesOf(e.title)?.key;
    if (!key) {
      order.push(e);
      continue;
    }
    const group = groups.get(key);
    if (group) group.push(e);
    else {
      groups.set(key, [e]);
      order.push(key);
    }
  }
  return order.flatMap((x) =>
    typeof x === "string" ? groups.get(x)!.sort((a, b) => seriesOf(a.title)!.number - seriesOf(b.title)!.number || a.title.localeCompare(b.title, "fr")) : [x],
  );
}

/**
 * The series a title belongs to, and its number: « Berserk, tome 41 » → Berserk, 41; « L'Incal,
 * Tome 5 : La cinquième essence » → L'Incal, 5; « Cycle 3 », « vol. 2 », « livre 4 » too. Null
 * for a work on its own. `key`: the name folded, to find the others.
 */
export function seriesOf(title: string): { key: string; name: string; number: number } | null {
  const m = /^(.+?)[\s,:.–-]+(?:tome|t\.|vol\.?|volume|livre|cycle)\s*(\d+(?:[.,]\d+)?)\b/i.exec(title);
  if (!m) return null;
  const name = m[1]!.replace(/[\s,:.–-]+$/, "").trim();
  if (name.length < 2) return null;
  return { key: fold(name), name, number: Number(m[2]!.replace(",", ".")) };
}
