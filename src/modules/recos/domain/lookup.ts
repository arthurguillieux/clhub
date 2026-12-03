/**
 * What the outside catalogues answer, read into one shape. Pure: each parser takes the JSON (or XML)
 * a service returned and keeps only what it can vouch for — outside data, so every field is checked
 * and anything odd is dropped rather than trusted. The fetching lives in ../data/lookup.ts.
 */
import { z } from "zod";
import type { RecoScope } from "./shelves";
import { normalizeIsbn } from "./library";

/** The first valid ISBN of a list, as ISBN-13 (13 digits first: editions list both). */
const firstIsbn = (list: string[]) => list.map(normalizeIsbn).find((x): x is string => !!x) ?? null;

export interface Candidate {
  /** `tmdb:movie:603`, `ol:/works/OL1W`, … — the same ref twice is the same work. */
  ref: string;
  title: string;
  creator: string | null;
  year: number | null;
  /** Where to fetch the cover once chosen; a second address when the first may be missing. */
  image: string | null;
  imageFallback?: string | null;
  /** A lighter picture for the list of suggestions, when the catalogue has one. */
  thumb?: string | null;
  link: string | null;
  scope?: RecoScope;
  /** A book's ISBN-13, when the catalogue gives one (to recognise the same book from elsewhere). */
  isbn?: string | null;
  /** Where it was found, said under the suggestion. */
  source: string;
}

const httpUrl = z
  .string()
  .max(2000)
  .transform((u) => u.replace(/^http:\/\//i, "https://"))
  .refine((u) => /^https:\/\/[^\s]+$/i.test(u));
const text = z.string().transform((s) => s.replace(/\s+/g, " ").trim()).pipe(z.string().min(1).max(300));
const optText = text.nullable().optional().catch(null);
const optUrl = httpUrl.nullable().optional().catch(null);

/** « 1999-03-30 », « 1999 », 1999 → 1999; anything else → null. */
export function yearOf(v: unknown): number | null {
  const m = typeof v === "number" ? String(v) : typeof v === "string" ? /^\s*(\d{4})/.exec(v)?.[1] : undefined;
  const y = m ? Number(m) : NaN;
  return Number.isInteger(y) && y >= 1000 && y <= 2200 ? y : null;
}

const listOf = (names: unknown, max = 2): string | null => {
  if (!Array.isArray(names)) return null;
  const clean = names.filter((n): n is string => typeof n === "string" && n.trim().length > 0).map((n) => n.trim());
  return clean.length ? clean.slice(0, max).join(", ").slice(0, 300) : null;
};

const dedupe = (list: Candidate[]) => {
  const seen = new Set<string>();
  return list.filter((c) => (seen.has(c.ref) ? false : (seen.add(c.ref), true)));
};

// — Films and series: The Movie Database ————————————————————————————————————————

const tmdbResult = z.object({
  id: z.number().int().positive(),
  title: optText,
  name: optText,
  release_date: z.string().nullable().optional().catch(null),
  first_air_date: z.string().nullable().optional().catch(null),
  poster_path: z.string().regex(/^\/[\w.-]+$/).nullable().optional().catch(null),
});

export function parseTmdbSearch(json: unknown, kind: "movie" | "tv"): Candidate[] {
  const results = z.object({ results: z.array(z.unknown()) }).safeParse(json);
  if (!results.success) return [];
  const out: Candidate[] = [];
  for (const raw of results.data.results) {
    const r = tmdbResult.safeParse(raw);
    if (!r.success) continue;
    const title = kind === "movie" ? r.data.title : r.data.name;
    if (!title) continue;
    out.push({
      ref: `tmdb:${kind}:${r.data.id}`,
      title,
      creator: null,
      year: yearOf(kind === "movie" ? r.data.release_date : r.data.first_air_date),
      image: r.data.poster_path ? `https://image.tmdb.org/t/p/w500${r.data.poster_path}` : null,
      thumb: r.data.poster_path ? `https://image.tmdb.org/t/p/w154${r.data.poster_path}` : null,
      link: `https://www.themoviedb.org/${kind}/${r.data.id}`,
      source: "TMDB",
    });
  }
  return out;
}

/** The director(s) of a film, the creator(s) of a series, from a details-with-credits answer. */
export function parseTmdbCreator(json: unknown, kind: "movie" | "tv"): string | null {
  if (kind === "tv") {
    const tv = z.object({ created_by: z.array(z.object({ name: z.string() }).catch({ name: "" })).catch([]) }).safeParse(json);
    return tv.success ? listOf(tv.data.created_by.map((c) => c.name)) : null;
  }
  const movie = z
    .object({ credits: z.object({ crew: z.array(z.object({ job: z.string().catch(""), name: z.string().catch("") }).catch({ job: "", name: "" })).catch([]) }) })
    .safeParse(json);
  return movie.success ? listOf(movie.data.credits.crew.filter((c) => c.job === "Director").map((c) => c.name)) : null;
}

// — Books: Google Books (good on French editions and BD) and Open Library ——————————

const googleItem = z.object({
  id: z.string().regex(/^[\w-]+$/),
  volumeInfo: z.object({
    title: text,
    subtitle: optText,
    authors: z.array(z.string()).optional().catch(undefined),
    publishedDate: z.string().optional().catch(undefined),
    imageLinks: z.object({ thumbnail: optUrl, smallThumbnail: optUrl }).optional().catch(undefined),
    infoLink: optUrl,
    industryIdentifiers: z.array(z.object({ type: z.string().catch(""), identifier: z.string().catch("") }).catch({ type: "", identifier: "" })).optional().catch(undefined),
  }),
});

/** A cover from Google Books: without the page-curl effect, and asked for larger than the thumbnail. */
export function googleCover(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.replace(/&edge=curl/g, "").replace(/([?&])zoom=\d/, "$1zoom=1") + "&fife=w600";
}

export function parseGoogleBooks(json: unknown): Candidate[] {
  const items = z.object({ items: z.array(z.unknown()).catch([]) }).safeParse(json);
  if (!items.success) return [];
  const out: Candidate[] = [];
  for (const raw of items.data.items) {
    const r = googleItem.safeParse(raw);
    if (!r.success) continue;
    const v = r.data.volumeInfo;
    out.push({
      ref: `gb:${r.data.id}`,
      isbn: firstIsbn((v.industryIdentifiers ?? []).map((i) => i.identifier)),
      title: v.subtitle && /^(tome|t\.|vol|volume)\b/i.test(v.subtitle) ? `${v.title} — ${v.subtitle}` : v.title,
      creator: listOf(v.authors),
      year: yearOf(v.publishedDate),
      image: googleCover(v.imageLinks?.thumbnail ?? v.imageLinks?.smallThumbnail),
      link: v.infoLink ?? null,
      source: "Google Livres",
    });
  }
  return out;
}

const olDoc = z.object({
  key: z.string().regex(/^\/works\/OL\d+W$/),
  title: text,
  author_name: z.array(z.string()).optional().catch(undefined),
  first_publish_year: z.number().optional().catch(undefined),
  cover_i: z.number().int().positive().optional().catch(undefined),
  isbn: z.array(z.string()).optional().catch(undefined),
});

export function parseOpenLibrary(json: unknown): Candidate[] {
  const docs = z.object({ docs: z.array(z.unknown()).catch([]) }).safeParse(json);
  if (!docs.success) return [];
  const out: Candidate[] = [];
  for (const raw of docs.data.docs) {
    const r = olDoc.safeParse(raw);
    if (!r.success) continue;
    out.push({
      ref: `ol:${r.data.key}`,
      isbn: firstIsbn(r.data.isbn ?? []),
      title: r.data.title,
      creator: listOf(r.data.author_name),
      year: yearOf(r.data.first_publish_year),
      image: r.data.cover_i ? `https://covers.openlibrary.org/b/id/${r.data.cover_i}-L.jpg` : null,
      thumb: r.data.cover_i ? `https://covers.openlibrary.org/b/id/${r.data.cover_i}-M.jpg` : null,
      link: `https://openlibrary.org${r.data.key}`,
      source: "Open Library",
    });
  }
  return out;
}

// — Manga: AniList ——————————————————————————————————————————————————————————

export const ANILIST_QUERY = `query ($search: String) {
  Page(perPage: 6) {
    media(search: $search, type: MANGA, sort: SEARCH_MATCH) {
      id
      title { romaji english }
      startDate { year }
      coverImage { extraLarge large }
      staff(perPage: 2, sort: RELEVANCE) { nodes { name { full } } }
      siteUrl
    }
  }
}`;

const anilistMedia = z.object({
  id: z.number().int().positive(),
  title: z.object({ romaji: optText, english: optText }),
  startDate: z.object({ year: z.number().nullable().optional() }).nullable().optional().catch(null),
  coverImage: z.object({ extraLarge: optUrl, large: optUrl }).nullable().optional().catch(null),
  staff: z.object({ nodes: z.array(z.object({ name: z.object({ full: z.string() }) }).catch({ name: { full: "" } })) }).nullable().optional().catch(null),
  siteUrl: optUrl,
});

export function parseAniList(json: unknown): Candidate[] {
  const page = z.object({ data: z.object({ Page: z.object({ media: z.array(z.unknown()) }) }) }).safeParse(json);
  if (!page.success) return [];
  const out: Candidate[] = [];
  for (const raw of page.data.data.Page.media) {
    const r = anilistMedia.safeParse(raw);
    if (!r.success) continue;
    const title = r.data.title.romaji ?? r.data.title.english;
    if (!title) continue;
    out.push({
      ref: `anilist:${r.data.id}`,
      title,
      creator: listOf(r.data.staff?.nodes.map((n) => n.name.full)),
      year: yearOf(r.data.startDate?.year),
      image: r.data.coverImage?.extraLarge ?? r.data.coverImage?.large ?? null,
      link: r.data.siteUrl ?? null,
      source: "AniList",
    });
  }
  return out;
}

// — Podcasts: Apple Podcasts' search ———————————————————————————————————————————

const itunesResult = z.object({
  collectionId: z.number().int().positive().optional(),
  trackId: z.number().int().positive().optional(),
  collectionName: optText,
  trackName: optText,
  artistName: optText,
  artworkUrl600: optUrl,
  artworkUrl100: optUrl,
  collectionViewUrl: optUrl,
  trackViewUrl: optUrl,
  releaseDate: z.string().optional().catch(undefined),
});

export function parseItunes(json: unknown, scope: RecoScope): Candidate[] {
  const results = z.object({ results: z.array(z.unknown()) }).safeParse(json);
  if (!results.success) return [];
  const out: Candidate[] = [];
  for (const raw of results.data.results) {
    const r = itunesResult.safeParse(raw);
    if (!r.success) continue;
    const d = r.data;
    if (scope === "whole") {
      if (!d.collectionId || !d.collectionName) continue;
      out.push({
        ref: `itunes:${d.collectionId}`,
        title: d.collectionName,
        creator: d.artistName ?? null,
        year: null,
        image: d.artworkUrl600 ?? d.artworkUrl100 ?? null,
        link: d.collectionViewUrl ?? null,
        scope,
        source: "Apple Podcasts",
      });
    } else {
      if (!d.trackId || !d.trackName) continue;
      out.push({
        ref: `itunes-ep:${d.trackId}`,
        title: d.trackName,
        creator: d.collectionName ?? null,
        year: yearOf(d.releaseDate),
        image: d.artworkUrl600 ?? d.artworkUrl100 ?? null,
        link: d.trackViewUrl ?? null,
        scope,
        source: "Apple Podcasts",
      });
    }
  }
  return out;
}

// — Music: Deezer's search ————————————————————————————————————————————————————————

const deezerItem = z.object({
  id: z.number().int().positive(),
  title: optText,
  name: optText,
  link: optUrl,
  cover_xl: optUrl,
  cover_big: optUrl,
  picture_xl: optUrl,
  picture_big: optUrl,
  artist: z.object({ name: optText }).nullable().optional().catch(null),
  album: z.object({ title: optText, cover_xl: optUrl, cover_big: optUrl }).nullable().optional().catch(null),
});

export function parseDeezer(json: unknown, scope: "album" | "artist" | "track"): Candidate[] {
  const data = z.object({ data: z.array(z.unknown()) }).safeParse(json);
  if (!data.success) return [];
  const out: Candidate[] = [];
  for (const raw of data.data.data) {
    const r = deezerItem.safeParse(raw);
    if (!r.success) continue;
    const d = r.data;
    const title = scope === "artist" ? d.name : d.title;
    if (!title) continue;
    out.push({
      ref: `deezer:${scope}:${d.id}`,
      title,
      creator: scope === "artist" ? null : (d.artist?.name ?? null),
      year: null,
      image: scope === "artist" ? (d.picture_xl ?? d.picture_big ?? null) : scope === "album" ? (d.cover_xl ?? d.cover_big ?? null) : (d.album?.cover_xl ?? d.album?.cover_big ?? null),
      link: d.link ?? null,
      scope,
      source: "Deezer",
    });
  }
  return out;
}

// — YouTube: what a pasted link says about itself ——————————————————————————————————

/** A YouTube address: a video (`episode`), a channel (`whole`), or neither. */
export function youtubeKind(raw: string): { scope: RecoScope; ref: string } | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0] ?? "";
    return /^[\w-]{11}$/.test(id) ? { scope: "episode", ref: `yt:${id}` } : null;
  }
  if (host !== "youtube.com") return null;
  const v = url.searchParams.get("v");
  if (url.pathname === "/watch" && v && /^[\w-]{11}$/.test(v)) return { scope: "episode", ref: `yt:${v}` };
  const short = /^\/(shorts|live|embed)\/([\w-]{11})/.exec(url.pathname);
  if (short?.[2]) return { scope: "episode", ref: `yt:${short[2]}` };
  const channel = /^\/(@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+|user\/[\w.-]+)/.exec(url.pathname);
  if (channel?.[1]) return { scope: "whole", ref: `yt:${channel[1].toLowerCase()}` };
  const list = url.searchParams.get("list");
  if (url.pathname === "/playlist" && list && /^[\w-]+$/.test(list)) return { scope: "whole", ref: `yt:list:${list}` };
  return null;
}

const oembed = z.object({ title: text, author_name: optText, thumbnail_url: optUrl });

/** YouTube's oEmbed answer for a video: its title, its channel, its picture. */
export function parseYoutubeOembed(json: unknown, link: string, ref: string): Candidate | null {
  const r = oembed.safeParse(json);
  if (!r.success) return null;
  return {
    ref,
    title: r.data.title,
    creator: r.data.author_name ?? null,
    year: null,
    image: r.data.thumbnail_url ?? null,
    link,
    scope: "episode",
    source: "YouTube",
  };
}

// — Video games: Steam's store search ————————————————————————————————————————————

const steamItem = z.object({ type: z.string().optional(), id: z.number().int().positive(), name: text });

export function parseSteam(json: unknown): Candidate[] {
  const items = z.object({ items: z.array(z.unknown()) }).safeParse(json);
  if (!items.success) return [];
  const out: Candidate[] = [];
  for (const raw of items.data.items) {
    const r = steamItem.safeParse(raw);
    if (!r.success || (r.data.type && r.data.type !== "app")) continue;
    const base = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${r.data.id}`;
    out.push({
      ref: `steam:${r.data.id}`,
      title: r.data.name,
      creator: null,
      year: null,
      // The upright box art most games have, the wide banner they all have.
      image: `${base}/library_600x900.jpg`,
      imageFallback: `${base}/header.jpg`,
      link: `https://store.steampowered.com/app/${r.data.id}/`,
      source: "Steam",
    });
  }
  return out;
}

// — Video games: RAWG (consoles included; its pictures are wide screenshots, not box art) ————

const rawgGame = z.object({
  id: z.number().int().positive(),
  slug: z.string().regex(/^[\w-]+$/).optional().catch(undefined),
  name: text,
  released: z.string().nullable().optional().catch(null),
  background_image: optUrl,
});

export function parseRawg(json: unknown): Candidate[] {
  const results = z.object({ results: z.array(z.unknown()) }).safeParse(json);
  if (!results.success) return [];
  const out: Candidate[] = [];
  for (const raw of results.data.results) {
    const r = rawgGame.safeParse(raw);
    if (!r.success) continue;
    // RAWG resizes on the fly under /media/crop/…: a lighter picture for the suggestions.
    const image = r.data.background_image ?? null;
    out.push({
      ref: `rawg:${r.data.id}`,
      title: r.data.name,
      creator: null,
      year: yearOf(r.data.released),
      image,
      thumb: image ? image.replace("/media/games/", "/media/crop/600/400/games/") : null,
      link: r.data.slug ? `https://rawg.io/games/${r.data.slug}` : null,
      source: "RAWG",
    });
  }
  return out;
}

/** The studios of a RAWG game, from its details. */
export function parseRawgCreator(json: unknown): string | null {
  const d = z.object({ developers: z.array(z.object({ name: z.string() }).catch({ name: "" })).catch([]) }).safeParse(json);
  return d.success ? listOf(d.data.developers.map((x) => x.name)) : null;
}

/** Steam first (upright box art), then what only RAWG knows (console games), each game once. */
export function mergeGames(steam: Candidate[], rawg: Candidate[], max = 8): Candidate[] {
  const key = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const seen = new Set(steam.map((c) => key(c.title)));
  const extra = rawg.filter((c) => !seen.has(key(c.title)));
  return interleave([steam, extra], max);
}

// — Board games: BoardGameGeek's XML API ————————————————————————————————————————————

const XML_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const unxml = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (code.startsWith("#")) {
      const n = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
    }
    return XML_ENTITIES[code] ?? whole;
  });

/** The ids a BGG search found, best first, without the expansions. */
export function parseBggSearch(xml: string, max = 6): number[] {
  const ids: number[] = [];
  for (const m of xml.matchAll(/<item\b[^>]*\btype="boardgame"[^>]*\bid="(\d+)"/g)) {
    const id = Number(m[1]);
    if (id > 0 && !ids.includes(id)) ids.push(id);
    if (ids.length >= max) break;
  }
  return ids;
}

/** The games' fiches from a BGG `thing` answer: name, year, designers, picture. */
export function parseBggThings(xml: string): Candidate[] {
  const out: Candidate[] = [];
  for (const m of xml.matchAll(/<item\b[^>]*\bid="(\d+)"[^>]*>([\s\S]*?)<\/item>/g)) {
    const id = Number(m[1]);
    const body = m[2] ?? "";
    const name = /<name\b[^>]*\btype="primary"[^>]*\bvalue="([^"]*)"/.exec(body)?.[1];
    if (!id || !name) continue;
    const title = text.safeParse(unxml(name));
    if (!title.success) continue;
    const image = httpUrl.safeParse(unxml(/<image>\s*([^<]+?)\s*<\/image>/.exec(body)?.[1] ?? ""));
    const designers = [...body.matchAll(/<link\b[^>]*\btype="boardgamedesigner"[^>]*\bvalue="([^"]*)"/g)].map((d) => unxml(d[1] ?? ""));
    out.push({
      ref: `bgg:${id}`,
      title: title.data,
      creator: listOf(designers.filter((d) => d !== "(Uncredited)")),
      year: yearOf(/<yearpublished\b[^>]*\bvalue="(\d+)"/.exec(body)?.[1]),
      image: image.success ? image.data : null,
      link: `https://boardgamegeek.com/boardgame/${id}`,
      source: "BoardGameGeek",
    });
  }
  return out;
}

/** Several catalogues' answers, interleaved so each gets a say, the same work kept once. */
export function interleave(lists: Candidate[][], max = 8): Candidate[] {
  const out: Candidate[] = [];
  for (let i = 0; out.length < max * 2 && lists.some((l) => i < l.length); i++) {
    for (const l of lists) {
      const c = l[i];
      if (c) out.push(c);
    }
  }
  return dedupe(out).slice(0, max);
}
