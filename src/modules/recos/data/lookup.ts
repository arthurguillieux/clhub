import { downloadImage, fetchOpenGraphMetadata } from "@/core/opengraph";
import { readLimited } from "@/core/net/urlSafety";
import {
  ANILIST_QUERY,
  interleave,
  parseAniList,
  parseBggSearch,
  parseBggThings,
  parseDeezer,
  parseGoogleBooks,
  parseItunes,
  parseOpenLibrary,
  parseRawg,
  parseRawgCreator,
  mergeGames,
  parseSteam,
  parseTmdbCreator,
  parseTmdbSearch,
  parseYoutubeOembed,
  youtubeKind,
  type Candidate,
} from "@/modules/recos/domain/lookup";
import type { RecoScope, ShelfId } from "@/modules/recos/domain/shelves";
import { cleanProductTitle, isEan, normalizeIsbn } from "@/modules/recos/domain/library";

/**
 * Asking the catalogues. Every service is optional: one that is down, slow, out of quota or without
 * its key simply says nothing, and the member types the fiche by hand. Only the words typed leave the
 * club (never who typed them). Keys, when there are any, live in the NAS's .env:
 * - TMDB_TOKEN: films and series (themoviedb.org → Settings → API → « API Read Access Token »);
 * - GOOGLE_BOOKS_KEY: optional, Google Books' anonymous quota is often spent;
 * - RAWG_KEY: optional, video games beyond Steam (consoles), rawg.io/apidocs;
 * - BGG_TOKEN: optional, BoardGameGeek's API wants a registered application.
 */

const TIMEOUT = 5000;

/**
 * Why a catalogue said nothing, in the server's log (Container Manager shows it): the service's
 * name and the reason (« 401 » = a wrong key), never the address (it may carry a key) nor the
 * words searched. Once a minute per service and reason, so a broken key doesn't flood the log.
 */
const warned = new Map<string, number>();
function warn(url: string, reason: string) {
  let host = "?";
  try {
    host = new URL(url).hostname;
  } catch {
    // keep « ? »
  }
  const key = `${host} ${reason}`;
  const now = Date.now();
  if ((warned.get(key) ?? 0) > now - 60_000) return;
  warned.set(key, now);
  console.warn(`[recos] ${host} : ${reason}`);
}

async function getBody(url: string, headers: Record<string, string>): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "LeCLHUB/1.0", ...headers }, signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok) {
      warn(url, `a répondu ${res.status}${res.status === 401 || res.status === 403 ? " (clé refusée ?)" : res.status === 429 ? " (quota dépassé)" : ""}`);
      await res.body?.cancel();
      return null;
    }
    return await readLimited(res, 2_000_000);
  } catch (e) {
    warn(url, e instanceof Error && e.name === "TimeoutError" ? "trop lent (plus de 5 s)" : "injoignable");
    return null;
  }
}

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const body = await getBody(url, { Accept: "application/json", ...headers });
  try {
    return body ? (JSON.parse(body.toString("utf8")) as unknown) : null;
  } catch {
    warn(url, "réponse illisible");
    return null;
  }
}

async function getText(url: string, headers: Record<string, string> = {}): Promise<string | null> {
  const body = await getBody(url, headers);
  return body ? body.toString("utf8") : null;
}

/** A key from the .env, forgiving the quotes or spaces one may type around it. */
function envKey(name: string): string | null {
  const v = process.env[name]?.trim().replace(/^["']|["']$/g, "").trim();
  return v ? v : null;
}

const q = encodeURIComponent;

function tmdbAuth(): { headers: Record<string, string>; param: string } | null {
  const token = envKey("TMDB_TOKEN")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    warn("https://api.themoviedb.org", "TMDB_TOKEN absent du .env");
    return null;
  }
  // The long « read access token » goes in a header; the short v3 key in the address.
  return token.startsWith("eyJ") ? { headers: { Authorization: `Bearer ${token}` }, param: "" } : { headers: {}, param: `&api_key=${q(token)}` };
}

async function tmdb(kind: "movie" | "tv", query: string): Promise<Candidate[]> {
  const auth = tmdbAuth();
  if (!auth) return [];
  const json = await getJson(`https://api.themoviedb.org/3/search/${kind}?query=${q(query)}&language=fr-FR&include_adult=false${auth.param}`, auth.headers);
  return parseTmdbSearch(json, kind).slice(0, 8);
}

async function books(query: string): Promise<Candidate[]> {
  const key = envKey("GOOGLE_BOOKS_KEY");
  const [google, ol] = await Promise.all([
    getJson(`https://www.googleapis.com/books/v1/volumes?q=${q(query)}&maxResults=6&printType=books${key ? `&key=${q(key)}` : ""}`),
    getJson(`https://openlibrary.org/search.json?q=${q(query)}&limit=6&fields=key,title,author_name,first_publish_year,cover_i,isbn`),
  ]);
  return interleave([parseGoogleBooks(google), parseOpenLibrary(ol)]);
}

async function manga(query: string): Promise<Candidate[]> {
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: ANILIST_QUERY, variables: { search: query } }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!res.ok) return [];
    const body = await readLimited(res, 2_000_000);
    return body ? parseAniList(JSON.parse(body.toString("utf8"))) : [];
  } catch {
    return [];
  }
}

async function podcasts(query: string, scope: RecoScope): Promise<Candidate[]> {
  const entity = scope === "episode" ? "podcastEpisode" : "podcast";
  const json = await getJson(`https://itunes.apple.com/search?term=${q(query)}&media=podcast&entity=${entity}&country=FR&limit=8`);
  return parseItunes(json, scope === "episode" ? "episode" : "whole");
}

async function music(query: string, scope: RecoScope): Promise<Candidate[]> {
  const kind = scope === "artist" ? "artist" : scope === "track" ? "track" : "album";
  return parseDeezer(await getJson(`https://api.deezer.com/search/${kind}?q=${q(query)}&limit=8`), kind);
}

async function videoGames(query: string): Promise<Candidate[]> {
  const key = envKey("RAWG_KEY");
  const [steam, rawg] = await Promise.all([
    getJson(`https://store.steampowered.com/api/storesearch/?term=${q(query)}&l=french&cc=FR`),
    key ? getJson(`https://api.rawg.io/api/games?key=${q(key)}&search=${q(query)}&page_size=8`) : Promise.resolve(null),
  ]);
  return mergeGames(parseSteam(steam), parseRawg(rawg));
}

async function boardGames(query: string): Promise<Candidate[]> {
  const token = envKey("BGG_TOKEN");
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  const search = await getText(`https://boardgamegeek.com/xmlapi2/search?query=${q(query)}&type=boardgame`, headers);
  const ids = search ? parseBggSearch(search) : [];
  if (ids.length === 0) return [];
  const things = await getText(`https://boardgamegeek.com/xmlapi2/thing?id=${ids.join(",")}`, headers);
  if (!things) return [];
  const found = parseBggThings(things);
  return ids.map((id) => found.find((c) => c.ref === `bgg:${id}`)).filter((c): c is Candidate => !!c);
}

/** What the catalogues know under these words, for this shelf. */
export async function searchCatalogues(shelf: ShelfId, scope: RecoScope | null, query: string): Promise<Candidate[]> {
  switch (shelf) {
    case "film":
      return tmdb("movie", query);
    case "serie":
      return tmdb("tv", query);
    case "roman":
    case "jeunesse":
    case "shs":
    case "comics":
    case "pratique":
    case "beaux-livres":
    case "poesie-theatre":
      return books(query);
    case "bd":
    case "manga":
      return interleave([await books(query), await manga(query)]);
    case "musique":
      return music(query, scope ?? "album");
    case "audio":
      return podcasts(query, scope ?? "whole");
    case "jeu-video":
      return videoGames(query);
    case "jeu-societe":
      return boardGames(query);
  }
}

/** A pasted link: YouTube says what the video or channel is; any other page, what it says about itself. */
export async function describeLink(url: string): Promise<Candidate | null> {
  const yt = youtubeKind(url);
  if (yt?.scope === "episode") {
    const json = await getJson(`https://www.youtube.com/oembed?url=${q(url)}&format=json`);
    const found = parseYoutubeOembed(json, url, yt.ref);
    if (found) return found;
  }
  const meta = await fetchOpenGraphMetadata(url);
  if (!meta?.title && !meta?.image) return null;
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
  return {
    ref: yt?.ref ?? `url:${url.replace(/[?#].*$/, "").replace(/\/$/, "").toLowerCase()}`,
    title: (meta.title ?? "").replace(/\s+-\s+YouTube$/, "") || host,
    creator: null,
    year: null,
    image: meta.image,
    link: url,
    scope: yt?.scope,
    source: host,
  };
}

/** The director of a film or the creators of a series, once the member has picked it. */
export async function catalogueCreator(ref: string): Promise<string | null> {
  const rawg = /^rawg:(\d+)$/.exec(ref);
  const rawgKey = envKey("RAWG_KEY");
  if (rawg && rawgKey) return parseRawgCreator(await getJson(`https://api.rawg.io/api/games/${rawg[1]}?key=${q(rawgKey)}`));
  const m = /^tmdb:(movie|tv):(\d+)$/.exec(ref);
  const auth = tmdbAuth();
  if (!m || !auth) return null;
  const kind = m[1] as "movie" | "tv";
  const json = await getJson(`https://api.themoviedb.org/3/${kind}/${m[2]}?language=fr-FR${kind === "movie" ? "&append_to_response=credits" : ""}${auth.param}`, auth.headers);
  return parseTmdbCreator(json, kind);
}

/** The cover, downloaded through the same guard as any outside address; the second address if the first fails. */
export async function downloadCover(image: string, fallback?: string | null): Promise<Buffer | null> {
  for (const url of [image, fallback]) {
    if (!url) continue;
    const data = await downloadImage(url);
    if (data) return data;
  }
  return null;
}

/** A book by its ISBN (a scanned barcode): Google Books and Open Library, the fiches that know it. */
export async function lookupIsbn(isbn: string): Promise<Candidate[]> {
  const key = envKey("GOOGLE_BOOKS_KEY");
  const [google, ol] = await Promise.all([
    getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${q(isbn)}&maxResults=3${key ? `&key=${q(key)}` : ""}`),
    getJson(`https://openlibrary.org/search.json?isbn=${q(isbn)}&limit=3&fields=key,title,author_name,first_publish_year,cover_i,isbn`),
  ]);
  // The ISBN scanned is the one this copy carries, whatever edition the catalogue listed first.
  const found = interleave([parseGoogleBooks(google), parseOpenLibrary(ol)], 4).map((c) => ({ ...c, isbn }));
  // No cover from either: the French catalogue's by ISBN, else Open Library's.
  return found.map((c) => (c.image ? c : { ...c, image: frenchCatalogueCover(isbn), imageFallback: `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` }));
}

export interface BarcodeLookup {
  /** What the code turned out to be: a book (an ISBN), a film or series on disc, or unknown. */
  kind: "book" | "disc" | null;
  isbn: string | null;
  /** The product's name, when a disc's code was found but no film matched it. */
  productName: string | null;
  candidates: Candidate[];
}

/**
 * A scanned barcode. A book's is its ISBN (Google Books, Open Library). A DVD's or a Blu-ray's is a
 * shop code: UPCitemdb's free lookup (no key, 100 a day) names the product, TMDB finds the film or
 * series under that name. Only the code leaves the club, never who scanned it.
 */
export async function lookupBarcode(code: string): Promise<BarcodeLookup> {
  const isbn = normalizeIsbn(code);
  if (isbn) return { kind: "book", isbn, productName: null, candidates: await lookupIsbn(isbn) };
  const digits = code.replace(/\D/g, "");
  if (!isEan(digits)) return { kind: null, isbn: null, productName: null, candidates: [] };
  const found = (await getJson(`https://api.upcitemdb.com/prod/trial/lookup?upc=${q(digits)}`)) as { items?: { title?: unknown }[] } | null;
  const raw = found?.items?.find((i) => typeof i.title === "string")?.title as string | undefined;
  if (!raw) return { kind: "disc", isbn: null, productName: null, candidates: [] };
  const name = cleanProductTitle(raw);
  const series = /\b(saison|season|série|series|intégrale|integrale)\b/i.test(raw);
  const candidates = name.length >= 2 ? interleave(series ? [await tmdb("tv", name), await tmdb("movie", name)] : [await tmdb("movie", name), await tmdb("tv", name)], 6) : [];
  return { kind: "disc", isbn: null, productName: name || raw.slice(0, 120), candidates };
}

/**
 * The French booksellers' picture catalogue (the one Decitre shows), by ISBN: nearly every book
 * printed in France, comics and 979 ISBNs included; it answers 403 for an ISBN it doesn't know.
 */
export const frenchCatalogueCover = (isbn: string) => `https://products-images.di-static.com/image/x/${isbn}-475x500-1.jpg`;

/**
 * A book's cover by its ISBN, for the Babelio import: the French catalogue first (it knows ~97 %
 * of a French library, against half for Open Library, tried on Arthur's export of 03/12), then Open
 * Library, then Google Books (GOOGLE_BOOKS_KEY in the .env gives the club its own 1 000 a day).
 * `openLibrary`: whether Open Library was asked (it allows 100 a 5 minutes: the caller waits then).
 */
export async function bookCover(isbn: string): Promise<{ data: Buffer | null; openLibrary: boolean }> {
  const fr = await downloadCover(frenchCatalogueCover(isbn));
  if (fr) return { data: fr, openLibrary: false };
  const ol = await downloadCover(`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`);
  if (ol) return { data: ol, openLibrary: true };
  const key = envKey("GOOGLE_BOOKS_KEY");
  const found = parseGoogleBooks(await getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${q(isbn)}&maxResults=1${key ? `&key=${q(key)}` : ""}`))[0];
  return { data: found?.image ? await downloadCover(found.image, found.imageFallback) : null, openLibrary: true };
}
