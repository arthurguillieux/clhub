import { describe, expect, it } from "vitest";
import { authorName, cleanProductTitle, decodeBabelio, guessShelf, isEan, normalizeIsbn, parseBabelioCsv, pretothequeCategoryOf, ratingFromStars, starsOf, statusLabel, verbsOf } from "./library";
import { sameWork } from "./shelves";

describe("la Bibliothèque", () => {
  it("speaks each shelf's words", () => {
    expect(statusLabel("roman", "a-lire")).toBe("À lire");
    expect(statusLabel("film", "lu")).toBe("Vu");
    expect(statusLabel("musique", "lu")).toBe("Écouté");
    expect(statusLabel("jeu-societe", "a-lire")).toBe("J'aimerais y jouer");
    expect(statusLabel("jeu-video", "a-lire")).toBe("À essayer");
    expect(verbsOf("bd").finished).toBe("a fini de lire");
    expect(verbsOf("jeu-video").finished).toBe("a joué à");
    expect(verbsOf("jeu-societe").todo).toBe("J'aimerais y jouer");
    expect(verbsOf("jeu-societe").done).toBe("On y a joué");
    expect(verbsOf("jeu-societe").hasDoing).toBe(false);
  });

  it("knows where an owned work goes in the Prêtothèque, and that a podcast can't be lent", () => {
    expect(pretothequeCategoryOf("roman")).toBe("livres");
    expect(pretothequeCategoryOf("serie")).toBe("films");
    expect(pretothequeCategoryOf("jeu-societe")).toBe("jeux");
    expect(pretothequeCategoryOf("audio")).toBeNull();
  });

  it("keeps ratings out of 10", () => {
    expect(ratingFromStars("4.5")).toBe(9);
    expect(ratingFromStars("3,5")).toBe(7);
    expect(ratingFromStars("0.0")).toBeNull();
    expect(ratingFromStars("6")).toBeNull();
    expect(starsOf(9)).toBe(4.5);
    expect(starsOf(null)).toBeNull();
  });

  it("reads ISBNs, checking them, and turns ISBN-10 into ISBN-13", () => {
    expect(normalizeIsbn("978-2-07-036024-6")).toBe("9782070360246");
    expect(normalizeIsbn("2070360245")).toBe("9782070360246");
    expect(normalizeIsbn("9782070360245")).toBeNull(); // wrong check digit
    expect(normalizeIsbn("3700000000000")).toBeNull(); // an EAN that isn't a book (a DVD…)
    expect(normalizeIsbn("")).toBeNull();
    expect(normalizeIsbn(null)).toBeNull();
  });

  it("puts the first name first, the Babelio way round", () => {
    expect(authorName("Camus Albert")).toBe("Albert Camus");
    expect(authorName("Le Guin Ursula K.")).toBe("Guin Ursula K. Le");
    expect(authorName("Hergé")).toBe("Hergé");
    expect(authorName(null)).toBeNull();
  });

  it("guesses a comic from its publisher or its title", () => {
    expect(guessShelf("Le Lotus bleu", "Casterman")).toBe("bd");
    expect(guessShelf("Watership Down (BD)", "Louverture")).toBe("bd");
    expect(guessShelf("Saga, tome 3", "Urban Comics")).toBe("comics");
    expect(guessShelf("L'Étranger", "Gallimard")).toBe("roman");
  });

  it("knows a comic by its ISBN, or a publisher's name that says it", () => {
    // Hi Comics (978-2-37887), whatever Babelio calls the publisher.
    expect(guessShelf("Something is killing the children", "HiComics", "9782378870513")).toBe("comics");
    expect(guessShelf("Batman", "Editions XYZ", "9782365770000")).toBe("comics"); // Urban Comics
    expect(guessShelf("Lastman", null, "9782203000000")).toBe("bd"); // Casterman
    expect(guessShelf("Le Seigneur des anneaux", "Bliss comics Editions", null)).toBe("comics");
    // A house that makes both keeps the novels novels.
    expect(guessShelf("Le Rouge et le Noir", "Gallimard", "9782070000000")).toBe("roman");
    expect(guessShelf("Autre-Monde", "Albin Michel", "9782226000000")).toBe("roman");
  });

  it("knows a manga, a comics, a practical book, an art book, poetry", () => {
    expect(guessShelf("Berserk, tome 41", "Glénat Manga", "9782344000000")).toBe("manga");
    expect(guessShelf("Death Note, tome 1", "Kana", "9782505000000")).toBe("manga");
    expect(guessShelf("One Piece", "Editions XYZ", "9782355920000")).toBe("manga"); // Ki-oon
    expect(guessShelf("Joker : Killer Smile", "Urban Comics Editions", null)).toBe("comics");
    expect(guessShelf("Kali", "HiComics", "9782378870000")).toBe("comics");
    expect(guessShelf("Dune", "Dargaud", "9782205000000")).toBe("bd");
    expect(guessShelf("Le grand livre du pain", "Marabout", null)).toBe("pratique");
    expect(guessShelf("Monet", "Taschen", null)).toBe("beaux-livres");
    expect(guessShelf("Les Fleurs du mal", "Poésie/Gallimard", null)).toBe("poesie-theatre");
    expect(guessShelf("Le Cid : tragédie en cinq actes", "Folio", null)).toBe("poesie-theatre");
    expect(guessShelf("Votre cerveau est extraordinaire", "First", null)).toBe("roman");
  });

  it("knows a children's book and a social sciences book", () => {
    expect(guessShelf("Petit Ours Brun", "Bayard Jeunesse", null)).toBe("jeunesse");
    expect(guessShelf("Les Cabanes magiques, tome 3", "Bayard Jeunesse", null)).toBe("jeunesse");
    expect(guessShelf("Max et Lili", "Calligram", "9782211000000")).toBe("jeunesse"); // L'école des loisirs
    expect(guessShelf("Asterix", "Glénat Jeunesse", null)).toBe("bd");
    expect(guessShelf("Surveiller et punir", "Presses Universitaires de France", null)).toBe("shs");
    expect(guessShelf("La Domination masculine", "PU Vincennes", null)).toBe("shs");
    expect(guessShelf("L'enfant et la séparation", "Erès", null)).toBe("shs");
    expect(guessShelf("Les Lumières", "Éditions des Lumières", null)).toBe("roman");
    expect(guessShelf("Sapiens", "Albin Michel", "9782130000000")).toBe("shs"); // PUF's code
  });

  it("reads Babelio's export: its columns, statuses, ratings and dates", () => {
    const csv = [
      '"ISBN";"Titre";"Auteur";"Editeur";"Date de publication";"Date d`entrée dans Babelio";"Statut";"Note"',
      '"9782070360246";"L\'Étranger";"Camus Albert";"Gallimard";"1972-01-01";"2026-11-21 12:01:10";"Lu";"4.5"',
      '"";"Le Lotus bleu";"Hergé";"Casterman";"1936-01-01";"2026-10-18 17:17:02";"A lire";"0.0"',
      '"2070360245";"Un livre ""entre guillemets""";"Auteur Un";"Folio";"";"";"En cours";""',
      '"9780000000000";"";"";"";"";"";"Lu";""',
    ].join("\r\n");
    const books = parseBabelioCsv(csv);
    expect(books).toHaveLength(3);
    expect(books[0]).toEqual({ isbn: "9782070360246", title: "L'Étranger", author: "Albert Camus", publisher: "Gallimard", year: 1972, addedOn: "2026-11-21", status: "lu", rating: 9, shelf: "roman" });
    expect(books[1]).toMatchObject({ isbn: null, status: "a-lire", rating: null, shelf: "bd", addedOn: "2026-10-18" });
    expect(books[2]).toMatchObject({ isbn: "9782070360246", title: 'Un livre "entre guillemets"', status: "en-cours", year: null, addedOn: null });
  });

  it("reads the file in Windows-1252 when it isn't UTF-8", () => {
    expect(decodeBabelio(new Uint8Array([0x45, 0x74, 0x72, 0x61, 0x6e, 0x67, 0x65, 0x72, 0x20, 0xe9]))).toBe("Etranger é");
    expect(decodeBabelio(new TextEncoder().encode("Étranger"))).toBe("Étranger");
  });

  it("recognises the same book from a scan, Babelio or a catalogue", () => {
    const scanned = { shelf: "roman", title: "L'Étranger", creator: "Albert Camus", externalRef: "isbn:9782070360246", isbn: "9782070360246" };
    expect(sameWork(scanned, { shelf: "roman", title: "Autre titre d'édition", creator: null, externalRef: "gb:abc", isbn: "9782070360246" })).toBe(true);
    expect(sameWork(scanned, { shelf: "roman", title: "l'etranger", creator: "Albert CAMUS", externalRef: "ol:/works/OL1W", isbn: null })).toBe(true);
    expect(sameWork(scanned, { shelf: "roman", title: "L'Étranger", creator: "Quelqu'un d'autre", externalRef: "ol:/works/OL2W", isbn: null })).toBe(false);
    // Films keep their catalogue's word: a remake with the same title is another film.
    expect(sameWork({ shelf: "film", title: "Dune", creator: "Denis Villeneuve", externalRef: "tmdb:movie:1" }, { shelf: "film", title: "Dune", creator: "Denis Villeneuve", externalRef: "tmdb:movie:2" })).toBe(false);
  });
});

describe("barcodes", () => {
  it("knows a shop's barcode by its check digit", () => {
    expect(isEan("5051890012340")).toBe(true);
    expect(isEan("5051890012341")).toBe(false);
    expect(isEan("abc")).toBe(false);
  });
  it("cuts a DVD's shop name down to the film", () => {
    expect(cleanProductTitle("Terminator Salvation: The Machinima Series By Tor... | Dvd | Condition Very Good")).toBe("Terminator Salvation: The Machinima Series By Tor");
    expect(cleanProductTitle("Inception [Blu-ray] (Édition Collector)")).toBe("Inception");
    expect(cleanProductTitle("Amélie - DVD")).toBe("Amélie");
  });
});

describe("Babelio's unknown dates", () => {
  it("reads « 0000-00-00 » as no date", () => {
    const csv = [
      '"ISBN";"Titre";"Auteur";"Editeur";"Date de publication";"Date d`entrée dans Babelio";"Statut";"Note"',
      '"";"Sans date";"Nom Prénom";"Dupuis";"0000-00-00";"0000-00-00 00:00:00";"Lu";"3.0"',
    ].join("\n");
    const [b] = parseBabelioCsv(csv);
    expect(b?.year).toBeNull();
    expect(b?.addedOn).toBeNull();
    expect(b?.status).toBe("lu");
  });
});
