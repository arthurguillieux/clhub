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

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  try {
    const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "LeCLHUB/1.0", ...headers }, signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok) return null;
    const body = await readLimited(res, 2_000_000);
    return body ? (JSON.parse(body.toString("utf8")) as unknown) : null;
  } catch {
    return null;
  }
}

async function getText(url: string, headers: Record<string, string> = {}): Promise<string | null> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "LeCLHUB/1.0", ...headers }, signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok) return null;
    const body = await readLimited(res, 2_000_000);
    return body ? body.toString("utf8") : null;
  } catch {
    return null;
  }
}

const q = encodeURIComponent;

function tmdbAuth(): { headers: Record<string, string>; param: string } | null {
  const token = process.env.TMDB_TOKEN?.trim();
  if (!token) return null;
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
  const key = process.env.GOOGLE_BOOKS_KEY?.trim();
  const [google, ol] = await Promise.all([
    getJson(`https://www.googleapis.com/books/v1/volumes?q=${q(query)}&maxResults=6&printType=books${key ? `&key=${q(key)}` : ""}`),
    getJson(`https://openlibrary.org/search.json?q=${q(query)}&limit=6&fields=key,title,author_name,first_publish_year,cover_i`),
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
  const key = process.env.RAWG_KEY?.trim();
  const [steam, rawg] = await Promise.all([
    getJson(`https://store.steampowered.com/api/storesearch/?term=${q(query)}&l=french&cc=FR`),
    key ? getJson(`https://api.rawg.io/api/games?key=${q(key)}&search=${q(query)}&page_size=8`) : Promise.resolve(null),
  ]);
  return mergeGames(parseSteam(steam), parseRawg(rawg));
}

async function boardGames(query: string): Promise<Candidate[]> {
  const token = process.env.BGG_TOKEN?.trim();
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
      return books(query);
    case "bd":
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
  const rawgKey = process.env.RAWG_KEY?.trim();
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
