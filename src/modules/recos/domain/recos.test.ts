import { describe, expect, it } from "vitest";
import {
  googleCover,
  interleave,
  parseAniList,
  parseBggSearch,
  parseBggThings,
  parseDeezer,
  parseGoogleBooks,
  parseItunes,
  parseOpenLibrary,
  parseSteam,
  parseTmdbCreator,
  parseTmdbSearch,
  parseYoutubeOembed,
  yearOf,
  youtubeKind,
  type Candidate,
} from "./lookup";
import { SCOPES, SHELVES, creatorLabel, fold, isScopeOf, isShelfId, keepSeriesTogether, looksLikeUrl, matchesQuery, sameWork, scopeLabel, seriesOf, voicesLine } from "./shelves";

describe("shelves", () => {
  it("has the eight shelves, music included, each with its words", () => {
    expect(SHELVES.map((s) => s.id)).toEqual(["film", "serie", "bd", "manga", "comics", "roman", "jeunesse", "shs", "pratique", "beaux-livres", "poesie-theatre", "musique", "audio", "jeu-video", "jeu-societe"]);
    for (const s of SHELVES) expect(s.name && s.one && s.wish && s.linkLabel).toBeTruthy();
    expect(isShelfId("bd")).toBe(true);
    expect(isShelfId("cuisine")).toBe(false);
  });

  it("knows which shelves mix kinds", () => {
    expect(SCOPES.audio?.map((s) => s.id)).toEqual(["whole", "episode"]);
    expect(SCOPES.musique?.map((s) => s.id)).toEqual(["album", "artist", "track"]);
    expect(SCOPES.film).toBeUndefined();
    expect(isScopeOf("audio", "episode")).toBe(true);
    expect(isScopeOf("audio", "album")).toBe(false);
    expect(isScopeOf("film", "whole")).toBe(false);
    expect(scopeLabel("track")).toBe("Morceau");
    expect(scopeLabel(null)).toBeNull();
    expect(creatorLabel("audio", "episode")).toBe("Dans le podcast ou la chaîne");
    expect(creatorLabel("film", null)).toBe("Réalisé par");
  });

  it("searches without minding accents, case, punctuation or word order", () => {
    expect(fold("L'Étranger")).toBe("l etranger");
    expect(matchesQuery("etranger camus", "L'Étranger", "Albert Camus")).toBe(true);
    expect(matchesQuery("camus etranger", "L'Étranger", "Albert Camus")).toBe(true);
    expect(matchesQuery("sartre", "L'Étranger", "Albert Camus")).toBe(false);
    expect(matchesQuery("  ", "anything")).toBe(true);
  });

  it("tells the same work from a namesake", () => {
    const dune = { shelf: "film", title: "Dune", creator: "Denis Villeneuve", externalRef: "tmdb:movie:438631" };
    expect(sameWork(dune, { ...dune })).toBe(true);
    expect(sameWork(dune, { ...dune, externalRef: "tmdb:movie:841" })).toBe(false); // Lynch's
    expect(sameWork(dune, { shelf: "film", title: "dune", creator: null, externalRef: null })).toBe(true);
    expect(sameWork({ ...dune, externalRef: null }, { shelf: "film", title: "Dune", creator: "David Lynch", externalRef: null })).toBe(false);
    expect(sameWork(dune, { ...dune, shelf: "roman" })).toBe(false);
    expect(sameWork({ shelf: "audio", title: "Rendez-vous", creator: null, externalRef: null, scope: "whole" }, { shelf: "audio", title: "Rendez-vous", creator: null, externalRef: null, scope: "episode" })).toBe(false);
  });

  it("says who recommends, briefly", () => {
    expect(voicesLine([])).toBe("");
    expect(voicesLine(["Léa"])).toBe("Léa");
    expect(voicesLine(["Léa", "Tom"])).toBe("Léa et Tom");
    expect(voicesLine(["Léa", "Tom", "Sam"])).toBe("Léa, Tom et Sam");
    expect(voicesLine(["Léa", "Tom", "Sam", "Jo", "Max"])).toBe("Léa, Tom et 3 autres");
  });

  it("tells a pasted link from a title", () => {
    expect(looksLikeUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
    expect(looksLikeUrl("Dune")).toBe(false);
    expect(looksLikeUrl("javascript:alert(1)")).toBe(false);
  });
});

describe("catalogues", () => {
  it("reads years", () => {
    expect(yearOf("1999-03-30")).toBe(1999);
    expect(yearOf(1942)).toBe(1942);
    expect(yearOf("")).toBeNull();
    expect(yearOf("vers 1900")).toBeNull();
    expect(yearOf(99999)).toBeNull();
  });

  it("reads TMDB films and series, and who made them", () => {
    const films = parseTmdbSearch({ results: [{ id: 603, title: "Matrix", release_date: "1999-03-30", poster_path: "/abc.jpg" }, { id: 2, title: "", poster_path: null }, { nope: 1 }] }, "movie");
    expect(films).toEqual([{ ref: "tmdb:movie:603", title: "Matrix", creator: null, year: 1999, image: "https://image.tmdb.org/t/p/w500/abc.jpg", thumb: "https://image.tmdb.org/t/p/w154/abc.jpg", link: "https://www.themoviedb.org/movie/603", source: "TMDB" }]);
    const series = parseTmdbSearch({ results: [{ id: 1396, name: "Breaking Bad", first_air_date: "2008-01-20", poster_path: "/../../etc" }] }, "tv");
    expect(series[0]?.image).toBeNull(); // a path that isn't a plain file name is dropped
    expect(parseTmdbSearch({ error: true }, "movie")).toEqual([]);
    expect(parseTmdbCreator({ credits: { crew: [{ job: "Director", name: "Lana Wachowski" }, { job: "Writer", name: "X" }, { job: "Director", name: "Lilly Wachowski" }] } }, "movie")).toBe("Lana Wachowski, Lilly Wachowski");
    expect(parseTmdbCreator({ created_by: [{ name: "Vince Gilligan" }] }, "tv")).toBe("Vince Gilligan");
    expect(parseTmdbCreator(null, "movie")).toBeNull();
  });

  it("reads books from Google Books and Open Library", () => {
    const gb = parseGoogleBooks({
      items: [
        { id: "abc_1", volumeInfo: { title: "Blacksad", subtitle: "Tome 1 - Quelque part entre les ombres", authors: ["Juan Díaz Canales", "Juanjo Guarnido"], publishedDate: "2000", imageLinks: { thumbnail: "http://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api" }, infoLink: "http://books.google.fr/books?id=abc" } },
        { id: "bad id!", volumeInfo: { title: "x" } },
      ],
    });
    expect(gb).toHaveLength(1);
    expect(gb[0]!.title).toBe("Blacksad — Tome 1 - Quelque part entre les ombres");
    expect(gb[0]!.creator).toBe("Juan Díaz Canales, Juanjo Guarnido");
    expect(gb[0]!.image).toBe("https://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&source=gbs_api&fife=w600");
    expect(gb[0]!.link).toBe("https://books.google.fr/books?id=abc");
    expect(googleCover(null)).toBeNull();

    const ol = parseOpenLibrary({ docs: [{ key: "/works/OL1230613W", title: "L’étranger", author_name: ["Albert Camus"], first_publish_year: 1942, cover_i: 13151269 }, { key: "/authors/OL1A", title: "no" }] });
    expect(ol).toEqual([{ ref: "ol:/works/OL1230613W", title: "L’étranger", creator: "Albert Camus", year: 1942, image: "https://covers.openlibrary.org/b/id/13151269-L.jpg", thumb: "https://covers.openlibrary.org/b/id/13151269-M.jpg", isbn: null, link: "https://openlibrary.org/works/OL1230613W", source: "Open Library" }]);
  });

  it("reads manga from AniList", () => {
    const m = parseAniList({ data: { Page: { media: [{ id: 30013, title: { romaji: "ONE PIECE", english: "One Piece" }, startDate: { year: 1997 }, coverImage: { extraLarge: "https://s4.anilist.co/x.jpg" }, staff: { nodes: [{ name: { full: "Eiichirou Oda" } }] }, siteUrl: "https://anilist.co/manga/30013" }] } } });
    expect(m[0]).toMatchObject({ ref: "anilist:30013", title: "ONE PIECE", creator: "Eiichirou Oda", year: 1997, image: "https://s4.anilist.co/x.jpg" });
    expect(parseAniList({ errors: [] })).toEqual([]);
  });

  it("reads podcasts and episodes from Apple Podcasts", () => {
    const json = { results: [{ collectionId: 912451024, trackId: 7, collectionName: "Affaires sensibles", trackName: "Le procès", artistName: "France Inter", artworkUrl600: "https://is1-ssl.mzstatic.com/a.jpg", collectionViewUrl: "https://podcasts.apple.com/fr/podcast/x/id912451024", trackViewUrl: "https://podcasts.apple.com/fr/podcast/x/id912451024?i=7", releaseDate: "2024-05-02T04:00:00Z" }] };
    expect(parseItunes(json, "whole")[0]).toMatchObject({ ref: "itunes:912451024", title: "Affaires sensibles", creator: "France Inter", scope: "whole" });
    expect(parseItunes(json, "episode")[0]).toMatchObject({ ref: "itunes-ep:7", title: "Le procès", creator: "Affaires sensibles", year: 2024, scope: "episode" });
  });

  it("reads albums, artists and tracks from Deezer", () => {
    expect(parseDeezer({ data: [{ id: 6575789, title: "Random Access Memories", link: "https://www.deezer.com/album/6575789", cover_xl: "https://cdn-images.dzcdn.net/a.jpg", artist: { name: "Daft Punk" } }] }, "album")[0]).toMatchObject({
      ref: "deezer:album:6575789",
      title: "Random Access Memories",
      creator: "Daft Punk",
      image: "https://cdn-images.dzcdn.net/a.jpg",
      scope: "album",
    });
    expect(parseDeezer({ data: [{ id: 1042268, name: "Angèle", picture_xl: "https://cdn-images.dzcdn.net/b.jpg" }] }, "artist")[0]).toMatchObject({ title: "Angèle", creator: null, image: "https://cdn-images.dzcdn.net/b.jpg" });
    expect(parseDeezer({ data: [{ id: 3135556, title: "Bohemian Rhapsody", artist: { name: "Queen" }, album: { title: "A Night at the Opera", cover_xl: "https://cdn-images.dzcdn.net/c.jpg" } }] }, "track")[0]).toMatchObject({ creator: "Queen", image: "https://cdn-images.dzcdn.net/c.jpg" });
  });

  it("knows YouTube videos from channels", () => {
    expect(youtubeKind("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1")).toEqual({ scope: "episode", ref: "yt:dQw4w9WgXcQ" });
    expect(youtubeKind("https://youtu.be/dQw4w9WgXcQ")).toEqual({ scope: "episode", ref: "yt:dQw4w9WgXcQ" });
    expect(youtubeKind("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toEqual({ scope: "episode", ref: "yt:dQw4w9WgXcQ" });
    expect(youtubeKind("https://www.youtube.com/@HugoDecrypte/videos")).toEqual({ scope: "whole", ref: "yt:@hugodecrypte" });
    expect(youtubeKind("https://www.youtube.com/playlist?list=PL123")).toEqual({ scope: "whole", ref: "yt:list:PL123" });
    expect(youtubeKind("https://vimeo.com/1")).toBeNull();
    expect(youtubeKind("pas un lien")).toBeNull();
    expect(parseYoutubeOembed({ title: "Never Gonna Give You Up", author_name: "Rick Astley", thumbnail_url: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg" }, "https://youtu.be/dQw4w9WgXcQ", "yt:dQw4w9WgXcQ")).toMatchObject({
      title: "Never Gonna Give You Up",
      creator: "Rick Astley",
      scope: "episode",
    });
    expect(parseYoutubeOembed("Not Found", "x", "y")).toBeNull();
  });

  it("reads Steam's games with an upright cover and a fallback", () => {
    const s = parseSteam({ items: [{ type: "app", id: 1145360, name: "Hades" }, { type: "sub", id: 1, name: "Bundle" }] });
    expect(s).toHaveLength(1);
    expect(s[0]!.image).toMatch(/1145360\/library_600x900\.jpg$/);
    expect(s[0]!.imageFallback).toMatch(/1145360\/header\.jpg$/);
  });

  it("reads BoardGameGeek's XML, expansions left out", () => {
    const search = `<items total="3"><item type="boardgame" id="13"><name type="primary" value="CATAN"/></item><item type="boardgameexpansion" id="926"/><item type="boardgame" id="13"/><item type="boardgame" id="27710"/></items>`;
    expect(parseBggSearch(search)).toEqual([13, 27710]);
    const things = `<items><item type="boardgame" id="13"><thumbnail>https://cf.geekdo-images.com/t.jpg</thumbnail><image>https://cf.geekdo-images.com/i.jpg</image><name type="primary" sortindex="1" value="CATAN" /><name type="alternate" value="Die Siedler" /><yearpublished value="1995" /><link type="boardgamedesigner" id="11" value="Klaus Teuber" /></item><item type="boardgame" id="5"><name type="primary" value="Tom &amp; Jerry" /></item></items>`;
    const games = parseBggThings(things);
    expect(games[0]).toMatchObject({ ref: "bgg:13", title: "CATAN", creator: "Klaus Teuber", year: 1995, image: "https://cf.geekdo-images.com/i.jpg" });
    expect(games[1]).toMatchObject({ title: "Tom & Jerry", image: null });
  });

  it("interleaves several catalogues, each work once", () => {
    const c = (ref: string): Candidate => ({ ref, title: ref, creator: null, year: null, image: null, link: null, source: "x" });
    expect(interleave([[c("a1"), c("a2"), c("a3")], [c("b1"), c("a2")]]).map((x) => x.ref)).toEqual(["a1", "b1", "a2", "a3"]);
    expect(interleave([[], []])).toEqual([]);
  });
});

describe("RAWG", () => {
  it("reads RAWG's games and their studios, and keeps Steam's box art first", async () => {
    const { parseRawg, parseRawgCreator, mergeGames } = await import("./lookup");
    const rawg = parseRawg({
      results: [
        { id: 22511, slug: "the-legend-of-zelda-breath-of-the-wild", name: "The Legend of Zelda: Breath of the Wild", released: "2017-03-03", background_image: "https://media.rawg.io/media/games/cc1/cc196a5ad763955d6532cdba236f730c.jpg" },
        { id: 1, slug: "hades", name: "Hades", released: null, background_image: null },
        { id: "x", name: "bad" },
      ],
    });
    expect(rawg).toHaveLength(2);
    expect(rawg[0]).toMatchObject({ ref: "rawg:22511", year: 2017, link: "https://rawg.io/games/the-legend-of-zelda-breath-of-the-wild", source: "RAWG" });
    expect(rawg[0]!.thumb).toBe("https://media.rawg.io/media/crop/600/400/games/cc1/cc196a5ad763955d6532cdba236f730c.jpg");
    expect(parseRawgCreator({ developers: [{ name: "Nintendo EPD" }] })).toBe("Nintendo EPD");
    const steam = parseSteam({ items: [{ type: "app", id: 1145360, name: "Hades" }] });
    expect(mergeGames(steam, rawg).map((c) => c.ref)).toEqual(["steam:1145360", "rawg:22511"]);
  });
});

describe("Spotify", () => {
  it("builds a Spotify search and names the link's player", async () => {
    const { spotifySearch, linkLabel } = await import("./shelves");
    expect(spotifySearch("Random Access Memories", "Daft Punk")).toBe("https://open.spotify.com/search/Random%20Access%20Memories%20Daft%20Punk");
    expect(spotifySearch("Affaires sensibles", null)).toBe("https://open.spotify.com/search/Affaires%20sensibles");
    expect(linkLabel("musique", "https://open.spotify.com/album/x")).toBe("Écouter sur Spotify");
    expect(linkLabel("audio", "https://youtu.be/dQw4w9WgXcQ")).toBe("Voir sur YouTube");
    expect(linkLabel("film", "https://example.org")).toBe("Voir le lien");
    expect(linkLabel("film", "pas un lien")).toBe("Voir le lien");
  });

  it("knows a series and its number from a title", () => {
    expect(seriesOf("Berserk, tome 41")).toEqual({ key: "berserk", name: "Berserk", number: 41 });
    expect(seriesOf("L'Incal, Tome 5 : La cinquième essence")?.name).toBe("L'Incal");
    expect(seriesOf("A Game of Thrones, tome 3.1 : Steel and Snow")?.number).toBe(3.1);
    expect(seriesOf("Les mondes d'Aldébaran - Cycle 3 Antarès, tome 1")?.name).toBe("Les mondes d'Aldébaran");
    expect(seriesOf("Le Seigneur des Anneaux, tome 2 : Les deux tours")?.key).toBe("le seigneur des anneaux");
    expect(seriesOf("Dune")).toBeNull();
    expect(seriesOf("Une vie")).toBeNull();
  });
});

describe("keepSeriesTogether", () => {
  const t = (title: string) => ({ title });
  it("gathers a series in tome order at the place of its best-placed tome", () => {
    const sorted = [t("Dune"), t("Astérix, tome 3"), t("Fondation"), t("Astérix, tome 1"), t("Astérix, tome 2"), t("Zadig")];
    expect(keepSeriesTogether(sorted).map((e) => e.title)).toEqual(["Dune", "Astérix, tome 1", "Astérix, tome 2", "Astérix, tome 3", "Fondation", "Zadig"]);
  });
  it("leaves works with no series where they are", () => {
    const sorted = [t("B"), t("A"), t("C")];
    expect(keepSeriesTogether(sorted)).toEqual(sorted);
  });
  it("puts tome 10 after tome 2", () => {
    expect(keepSeriesTogether([t("Xavier, tome 10"), t("Xavier, tome 2")]).map((e) => e.title)).toEqual(["Xavier, tome 2", "Xavier, tome 10"]);
  });
});
