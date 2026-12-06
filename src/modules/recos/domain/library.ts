/**
 * La Bibliothèque: where a member stands with a work, in the words of its shelf (one reads a book,
 * watches a film, listens to an album, plays a game). Pure: shared by the pages, the actions, the
 * Babelio import and the tests.
 */
import type { BookShelfId, ShelfId } from "./shelves";

export const READING_STATUSES = ["a-lire", "en-cours", "lu"] as const;
export type ReadingStatus = (typeof READING_STATUSES)[number];
export const isReadingStatus = (v: unknown): v is ReadingStatus => typeof v === "string" && (READING_STATUSES as readonly string[]).includes(v);

type Verbs = { todo: string; doing: string; done: string; doneBy: string; finished: string; /** « Fini le » on the fiche. */ when: string; /** A board game is never « en cours »: one wants to play it, or has. */ hasDoing: boolean };

const READ: Verbs = { todo: "À lire", doing: "En cours", done: "Lu", doneBy: "lu", finished: "a fini de lire", when: "Fini le", hasDoing: true };
const WATCH: Verbs = { todo: "À voir", doing: "En cours", done: "Vu", doneBy: "vu", finished: "a vu", when: "Vu le", hasDoing: true };
const LISTEN: Verbs = { todo: "À écouter", doing: "En cours", done: "Écouté", doneBy: "écouté", finished: "a écouté", when: "Écouté le", hasDoing: true };
const PLAY: Verbs = { todo: "À essayer", doing: "En cours", done: "Joué", doneBy: "joué", finished: "a joué à", when: "Joué le", hasDoing: true };
const BOARD: Verbs = { todo: "J'aimerais y jouer", doing: "En cours", done: "On y a joué", doneBy: "joué", finished: "a joué à", when: "Joué le", hasDoing: false };

const VERBS: Record<ShelfId, Verbs> = {
  roman: READ,
  bd: READ,
  jeunesse: READ,
  shs: READ,
  manga: READ,
  comics: READ,
  pratique: READ,
  "beaux-livres": READ,
  "poesie-theatre": READ,
  film: WATCH,
  serie: WATCH,
  musique: LISTEN,
  audio: LISTEN,
  "jeu-video": PLAY,
  "jeu-societe": BOARD,
};

export const verbsOf = (shelf: ShelfId): Verbs => VERBS[shelf] ?? READ;

/** The label of a status on this shelf: « À lire », « Vu »… */
export function statusLabel(shelf: ShelfId, status: ReadingStatus): string {
  const v = verbsOf(shelf);
  return status === "a-lire" ? v.todo : status === "en-cours" ? v.doing : v.done;
}

/**
 * The Prêtothèque shelf a work one owns goes to (« Je l'ai »). A podcast or a channel can't be lent:
 * null, and the button doesn't show.
 */
export function pretothequeCategoryOf(shelf: ShelfId): string | null {
  switch (shelf) {
    case "roman":
    case "jeunesse":
    case "shs":
    case "pratique":
    case "beaux-livres":
    case "poesie-theatre":
      return "livres";
    case "bd":
    case "manga":
    case "comics":
      return "bd";
    case "film":
    case "serie":
      return "films";
    case "jeu-video":
      return "jeux-video";
    case "jeu-societe":
      return "jeux";
    case "musique":
      return "musique";
    default:
      return null;
  }
}

/** Ratings are kept out of 10 (half stars): « 4.5 » ↔ 9. Out of range or nothing: null. */
export function ratingFromStars(stars: unknown): number | null {
  const n = typeof stars === "number" ? stars : typeof stars === "string" ? Number(stars.replace(",", ".")) : NaN;
  if (!Number.isFinite(n) || n <= 0 || n > 5) return null;
  return Math.round(n * 2);
}
export const starsOf = (rating: number | null) => (rating ? rating / 2 : null);

/** ISBN-13 from what a barcode, a catalogue or a file gives (ISBN-10 converted, dashes and spaces dropped); null if it isn't a valid one. */
export function normalizeIsbn(raw: unknown): string | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const s = String(raw).toUpperCase().replace(/[^0-9X]/g, "");
  if (/^\d{13}$/.test(s)) {
    if (!s.startsWith("978") && !s.startsWith("979")) return null;
    const sum = [...s.slice(0, 12)].reduce((acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1), 0);
    return (10 - (sum % 10)) % 10 === Number(s[12]) ? s : null;
  }
  if (/^\d{9}[\dX]$/.test(s)) {
    const sum10 = [...s].reduce((acc, d, i) => acc + (d === "X" ? 10 : Number(d)) * (10 - i), 0);
    if (sum10 % 11 !== 0) return null;
    const body = `978${s.slice(0, 9)}`;
    const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1), 0);
    return `${body}${(10 - (sum % 10)) % 10}`;
  }
  return null;
}

// — Babelio's export ———————————————————————————————————————————————————————————

export interface BabelioBook {
  isbn: string | null;
  title: string;
  author: string | null;
  publisher: string | null;
  year: number | null;
  /** The day it entered Babelio: the closest thing to « finished on » the file has. */
  addedOn: string | null;
  status: ReadingStatus | null;
  rating: number | null;
  /** A guess from the ISBN, the publisher and the title: a comic, a children's book, social sciences, or a novel. */
  shelf: BookShelfId;
}

/** One line of a « ; »-separated, double-quoted CSV (a quote inside doubled). */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ";") {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

/** Comic and manga publishers, and the words a comic's title carries: enough to shelve most of a library right. */
const COMIC_PUBLISHERS =
  /dupuis|dargaud|lombard|glénat|glenat|casterman|delcourt|soleil|futuropolis|ankama|kana|pika|ki-oon|kurokawa|kazé|kaze|bamboo|rue de sèvres|rue de sevres|vents d'ouest|humanoïdes|humanoides|fluide glacial|urban comics|panini|akileos|dupuis|the hoochie coochie|çà et là|ca et la|delirium|six pieds sous terre|l'association|cornélius|cornelius|shampooing|editions du long bec|grand angle|bao|mangetsu|noeve|vega|doki-doki|taifu|nobi nobi|meian|komikku|isan manga|sakka|crunchyroll|hachette comics|steinkis|la boîte à bulles|boite a bulles|jungle|vide cocagne|le lézard noir|lezard noir|louverture|sarbacane/i;
const COMIC_TITLE = /\b(bd|roman graphique|manga|intégrale|integrale|tome \d+|t\.?\s?\d+)\b/i;
/** A publisher's name that says it: « Hi Comics », « Glénat BD », « Komics Initiative »… */
const COMIC_WORDS = /comics|\bkomics\b|\bbd\b|manga|bubble|petit à petit|petit a petit|drugstore|imho|steinkis|six pieds|6 pieds/i;

/**
 * The French publishers that only make comics, by the code an ISBN carries for them (978-2-xxxx).
 * Checked on a real library (Arthur's Babelio export, 663 books): never a novel among them. The
 * houses that make both (Gallimard, Albin Michel, Livre de Poche, Sarbacane, Hugo…) aren't here:
 * their name and the title decide.
 */
export const COMIC_ISBN_CODES = [
  "7316", // Les Humanoïdes associés
  "7234", "344", "331", // Glénat
  "203", // Casterman
  "205", "505", "87129", // Dargaud, Kana
  "413", "7560", "84789", "84055", // Delcourt
  "86967", "7493", // Vents d'Ouest
  "8001", // Dupuis
  "8082", "8036", // Le Lombard
  "8102", "36981", // Rue de Sèvres
  "302", // Soleil
  "7548", // Futuropolis
  "35910", // Ankama
  "8189", "35078", // Bamboo
  "35207", "85815", // Fluide Glacial
  "36577", // Urban Comics
  "8094", // Panini
  "8222", // Jungle
  "38046", // Petit à Petit
  "37887", // Hi Comics
  "37578", // Bliss Comics
  "487", // Bubble
  "35212", // Six Pieds sous Terre
  "36846", // Steinkis
  "36481", // IMHO
  "8116", "35592", "35142", // Pika, Ki-oon, Kurokawa
];
const COMIC_ISBN = new RegExp(`^9782(${COMIC_ISBN_CODES.join("|")})`);

/** Children's books: the houses that make them (L'école des loisirs, Bayard, Rageot, Thierry Magnier) and a few names. */
export const CHILDREN_ISBN_CODES = ["211", "7470", "7002", "84420"];
const CHILDREN_PUBLISHERS =
  /jeunesse|école des loisirs|ecole des loisirs|bayard|\bmilan\b|nathan|rageot|thierry magnier|p[èe]re castor|gautier-languereau|kal[ée]idoscope|mijade|\bpastel\b|auzou|usborne|hachette enfants|fleurus|actes sud junior|rue du monde|rouergue/i;

/** Social sciences: university presses, La Découverte, Odile Jacob, CNRS, Érès, L'Harmattan, Dunod, Armand Colin… */
export const SOCIAL_SCIENCE_ISBN_CODES = ["13", "7071", "7381", "271", "7492", "343", "37924", "7535", "35522", "900818", "200", "10"];
const SOCIAL_SCIENCE_PUBLISHERS =
  /presses universitaires|\bpu\b|\bpuf\b|la d[ée]couverte|odile jacob|cnrs|(?<![a-zà-ÿ])[ée]r[èe]s(?![a-zà-ÿ])|harmattan|champ social|\bzones\b|dunod|armand colin|de boeck|sciences humaines|philosophie magazine|ehess|raisons d'agir|\bagone\b|lux [ée]diteur|syllepse|sciences po|la fabrique/i;

const isbnOf = (codes: string[]) => new RegExp(`^9782(${codes.join("|")})`);
const CHILDREN_ISBN = isbnOf(CHILDREN_ISBN_CODES);
const SOCIAL_SCIENCE_ISBN = isbnOf(SOCIAL_SCIENCE_ISBN_CODES);

/** Manga: the houses that make nothing else (Pika, Ki-oon, Kurokawa) and the names that say it. */
export const MANGA_ISBN_CODES = ["8116", "35592", "35142"];
const MANGA_PUBLISHERS =
  /manga|\bkana\b|\bpika\b|ki-oon|kurokawa|kaz[ée]|akata|doki-doki|taifu|tonkam|meian|mangetsu|noeve|nobi nobi|komikku|crunchyroll|lézard noir|lezard noir|\bsakka\b|\bimho\b|\bvega\b/i;

/** Comics: Urban, Hi Comics, Bliss, Komics Initiative — and « comics » in a publisher's name. */
export const AMERICAN_COMICS_ISBN_CODES = ["36577", "37887", "37578", "9560165"];
const AMERICAN_COMICS_PUBLISHERS = /comics|\bkomics\b|\burban\b/i;

/** Practical books: Marabout, Eyrolles, Solar, Larousse, Rustica, Ulmer… */
export const PRACTICAL_ISBN_CODES = ["501", "212", "263", "03"];
const PRACTICAL_PUBLISHERS = /marabout|eyrolles|\bsolar\b|larousse|rustica|\bmango\b|hachette pratique|\bulmer\b|terre vivante|\bvigot\b|\bartémis\b|\bartemis\b|leduc/i;

/** Art and photography books: Taschen, Phaidon, Citadelles & Mazenod, Hazan, Assouline… */
const ART_BOOK_PUBLISHERS = /taschen|phaidon|citadelles|mazenod|\bhazan\b|assouline|skira|éditions du chêne|editions du chene|\bchêne\b|\bchene\b|réunion des musées|reunion des musees|rmn|xavier barral|delpire/i;

/** Poetry and plays: Poésie/Gallimard, L'Arche, Actes Sud-Papiers, Bruno Doucey, L'Avant-scène… */
const POETRY_PUBLISHERS = /po[ée]sie|l'arche|actes sud.?papiers|bruno doucey|cheyne|avant-sc[èe]ne|solitaires intempestifs|th[ée]âtrales|le castor astral|castor astral/i;
const POETRY_TITLE = /\b(po[èe]mes?|po[ée]sies?|th[ée]âtre|pi[èe]ce en \w+ actes?|com[ée]die en|trag[ée]die)\b/i;

const MANGA_ISBN = isbnOf(MANGA_ISBN_CODES);
const AMERICAN_COMICS_ISBN = isbnOf(AMERICAN_COMICS_ISBN_CODES);
const PRACTICAL_ISBN = isbnOf(PRACTICAL_ISBN_CODES);

/**
 * Which book shelf? Babelio doesn't say: the ISBN, the publisher and the title do, most of the time.
 * Manga and comics first, then the other comics houses (their children's comics are comics), then
 * children's, social sciences, practical, art and poetry houses, then the title (« tome 3 »,
 * « poèmes »): a novel otherwise.
 */
export function guessShelf(title: string, publisher: string | null, isbn: string | null = null): BookShelfId {
  const by = (codes: RegExp | null, names: RegExp) => (!!isbn && !!codes && codes.test(isbn)) || (!!publisher && names.test(publisher));
  if (by(MANGA_ISBN, MANGA_PUBLISHERS)) return "manga";
  if (by(AMERICAN_COMICS_ISBN, AMERICAN_COMICS_PUBLISHERS)) return "comics";
  if (by(COMIC_ISBN, COMIC_PUBLISHERS) || (!!publisher && COMIC_WORDS.test(publisher))) return "bd";
  if (by(CHILDREN_ISBN, CHILDREN_PUBLISHERS)) return "jeunesse";
  if (by(SOCIAL_SCIENCE_ISBN, SOCIAL_SCIENCE_PUBLISHERS)) return "shs";
  if (by(PRACTICAL_ISBN, PRACTICAL_PUBLISHERS)) return "pratique";
  if (by(null, ART_BOOK_PUBLISHERS)) return "beaux-livres";
  if (by(null, POETRY_PUBLISHERS) || POETRY_TITLE.test(title)) return "poesie-theatre";
  if (/\bmanga\b/i.test(title)) return "manga";
  return COMIC_TITLE.test(title) ? "bd" : "roman";
}

const STATUS_FROM_BABELIO: Record<string, ReadingStatus> = {
  lu: "lu",
  "a lire": "a-lire",
  "à lire": "a-lire",
  "pense-bete": "a-lire",
  "pense-bête": "a-lire",
  "en cours": "en-cours",
};

/** Babelio's « Auteur » is « Nom Prénom »: put the first name first (« Pico Thom » → « Thom Pico »). */
export function authorName(raw: string | null): string | null {
  if (!raw) return null;
  const parts = raw.trim().split(/\s+/);
  if (parts.length < 2) return raw.trim() || null;
  return `${parts.slice(1).join(" ")} ${parts[0]}`;
}

/**
 * The lines of Babelio's « exporter ma bibliothèque » file (ISBN;Titre;Auteur;Editeur;Date de
 * publication;Date d'entrée;Statut;Note), read into books. A line without a title is skipped;
 * unknown statuses (« abandonné »…) keep the book without one.
 */
export function parseBabelioCsv(text: string): BabelioBook[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  const header = splitCsvLine(lines[0] ?? "").map((h) => h.toLowerCase());
  const col = (name: string) => header.findIndex((h) => h.startsWith(name));
  const at = { isbn: col("isbn"), title: col("titre"), author: col("auteur"), publisher: col("editeur") === -1 ? col("éditeur") : col("editeur"), published: col("date de publication"), added: header.findIndex((h) => h.includes("entr")), status: col("statut"), rating: col("note") };
  if (at.title < 0) return [];
  const books: BabelioBook[] = [];
  for (const line of lines.slice(1)) {
    const v = splitCsvLine(line);
    const get = (i: number) => (i >= 0 ? (v[i] ?? "").trim() : "");
    const title = get(at.title);
    if (!title) continue;
    const publisher = get(at.publisher) || null;
    const statusKey = get(at.status).toLowerCase().normalize("NFC");
    const added = /^(\d{4}-\d{2}-\d{2})/.exec(get(at.added))?.[1] ?? null;
    const addedOn = added && !added.startsWith("0000") ? added : null;
    const year = /^(\d{4})/.exec(get(at.published))?.[1];
    const isbn = normalizeIsbn(get(at.isbn));
    books.push({
      isbn,
      title: title.slice(0, 300),
      author: authorName(get(at.author) || null),
      publisher,
      // « 0000-00-00 » when Babelio doesn't know it.
      year: year && Number(year) >= 1000 && Number(year) <= 2200 ? Number(year) : null,
      addedOn,
      status: STATUS_FROM_BABELIO[statusKey] ?? null,
      rating: ratingFromStars(get(at.rating)),
      shelf: guessShelf(title, publisher, isbn),
    });
  }
  return books;
}

/** Babelio's file comes in Windows-1252: read it as such unless it's valid UTF-8. */
export function decodeBabelio(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** A shop's barcode: EAN-13 or UPC-A (12 digits) with a right check digit. */
export function isEan(raw: string): boolean {
  const s = raw.replace(/\D/g, "");
  if (!/^\d{12,13}$/.test(s)) return false;
  const digits = s.padStart(13, "0");
  const sum = [...digits.slice(0, 12)].reduce((acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(digits[12]);
}

/**
 * What a barcode database calls a DVD (« Inception [Blu-ray] | Dvd | Condition Very Good ») cut down
 * to the film's title, to look it up in TMDB.
 */
export function cleanProductTitle(raw: string): string {
  return raw
    .split(/\s[|–—]\s|\s-\s/)[0]!
    .replace(/[[(][^\])]*[\])]/g, " ")
    .replace(/\b(dvd|blu-?ray|4k|ultra hd|uhd|combo|steelbook|coffret|box ?set|édition|edition|collector|spéciale|speciale|special|import|vf|vost(fr)?|zone \d|region \d|widescreen|import)\b/gi, " ")
    .replace(/[:,;.\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
