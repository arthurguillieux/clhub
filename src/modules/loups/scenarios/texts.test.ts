import { describe, expect, it } from "vitest";
import { ANTARCTICA } from "./antarctica";
import { replay, type Action, type Setup } from "./engine";
import { DEFAULT_TEXTS, blocks, deadHolders, faultVariant, importSummary, inline, parseTextFile, pickVariant, resolveTexts, textVars } from "./texts";
import raw from "./textes_antarctica.json";

const NAMES = ["Camille", "Hugo", "Léa", "Lucas", "Manon", "Thomas", "Chloé", "Nicolas", "Emma", "Maxime"];
const setup: Setup = { players: NAMES.map((name, i) => ({ id: `p${i + 1}`, name })), params: ANTARCTICA.defaults, events: ANTARCTICA.events, extraFaults: [] };
const run = (actions: Action[]) =>
  replay(
    ANTARCTICA,
    setup,
    actions.map((action, i) => ({ action, at: i * 1000 })),
  );
const text = (id: string) => DEFAULT_TEXTS.textes.find((t) => t.id === id)!;
const labels = (id: string) =>
  blocks(text(id).texte)
    .filter((b) => b.kind === "variant")
    .map((b) => b.label!);

const lit: Action[] = [{ t: "start" }, { t: "arrive" }, { t: "light", on: true }, { t: "door", door: "dortoir", open: true }, { t: "chief", player: "p10" }];

describe("Textes à lire 0.4: the file", () => {
  it("is the version 0.4, with its menu and its library", () => {
    expect(DEFAULT_TEXTS.version).toBe("0.4");
    expect(DEFAULT_TEXTS.menu?.length).toBeGreaterThan(4);
    expect(DEFAULT_TEXTS.bibliotheque).toBeDefined();
  });

  it("every id the menu or the library names exists in the file", () => {
    const ids = new Set(DEFAULT_TEXTS.textes.map((t) => t.id));
    const named = [...JSON.stringify([raw.menu, raw.bibliotheque]).matchAll(/"([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)"/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(60);
    expect(named.filter((id) => !ids.has(id!))).toEqual([]);
  });

  it("reads « section » as the part, and keeps the crossroads, the next text and the status", () => {
    const t = text("I1-01");
    expect(t.partie).toBeTruthy();
    const parsed = parseTextFile(JSON.stringify({ textes: [{ id: "A-01", section: "Partie 1", titre: "A", quand: "", texte: "Bonsoir.", ensuite: "A-02", statut: "à reprendre", carrefour: [{ choix: "Oui", aller: "A-02" }] }] }));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.file.textes[0]).toMatchObject({ partie: "Partie 1", ensuite: "A-02", statut: "à reprendre" });
  });

  it("cuts a text into what's read, the stage directions and the variants", () => {
    const b = blocks("💡 Noir.\n\nLisez ceci, {victime}.\n\n*Pause.*\n\n*Variante a :* Une nuit de plus.");
    expect(b.map((x) => x.kind)).toEqual(["stage", "read", "stage", "variant"]);
    expect(b[3]).toMatchObject({ label: "Variante a", text: "Une nuit de plus." });
    expect(inline("Lisez ceci, {victime} et [un vivant].", { victime: "Léa" }).map((p) => p.kind)).toEqual(["plain", "var", "plain", "choice", "plain"]);
    expect(inline("{chef} parle.", { chef: null })[0]).toEqual({ text: "{chef}", kind: "unknown" });
  });

  it("imports a new file with a summary, keeps the hand edits on top, refuses a broken one", () => {
    const next = { textes: [{ id: "IG-01", partie: "", titre: "Accueil", quand: "", texte: "Bonsoir." }, { id: "NEW-01", partie: "", titre: "", quand: "", texte: "Neuf." }] };
    expect(parseTextFile(JSON.stringify(next)).ok).toBe(true);
    const summary = importSummary(DEFAULT_TEXTS.textes, next.textes);
    expect(summary.added).toEqual(["NEW-01"]);
    expect(summary.changed).toEqual(["IG-01"]);
    expect(summary.removed).toHaveLength(DEFAULT_TEXTS.textes.length - 1);
    expect(resolveTexts(next, { "NEW-01": "Retouché." }).find((t) => t.id === "NEW-01")?.texte).toBe("Retouché.");
    expect(parseTextFile("{").ok).toBe(false);
    expect(parseTextFile(JSON.stringify({ textes: [{ id: "A", texte: "" }, { id: "A", texte: "" }] })).ok).toBe(false);
  });
});

describe("Textes à lire 0.4: the variants the console picks", () => {
  it("J-14: the variant of the target's side", () => {
    expect(pickVariant("J-14", labels("J-14"), { night: 1, targetInfected: true })).toMatch(/contamin/i);
    expect(pickVariant("J-14", labels("J-14"), { night: 1, targetInfected: false })).toMatch(/saine/i);
    expect(pickVariant("J-14", labels("J-14"), { night: 1, targetInfected: null })).toBeNull();
  });

  it("I1-07: with or without badge 0", () => {
    expect(pickVariant("I1-07", labels("I1-07"), { night: 0, badge: true })).toMatch(/a le badge/i);
    expect(pickVariant("I1-07", labels("I1-07"), { night: 0, badge: false })).toMatch(/pas de badge/i);
  });

  it("I1-09: nobody steps forward", () => {
    expect(pickVariant("I1-09", labels("I1-09"), { night: 0, volunteers: false })).toMatch(/personne/i);
    expect(pickVariant("I1-09", labels("I1-09"), { night: 0, volunteers: true })).toBeNull();
  });
});

describe("Textes à lire 0.4: the variables", () => {
  it("N-04: {porteur} is the holder of the key of the security room", () => {
    const s = run([...lit, { t: "giveItem", item: "cle", player: "p5" }, { t: "giveItem", item: "pistolet", player: "p6" }, { t: "night" }]);
    expect(textVars(s, "N-04").porteur).toBe("Manon");
    expect(textVars(s, "J-14").porteur).toBe("Thomas");
  });

  it("J-14: {tireur} and {cible}", () => {
    const s = run([...lit, { t: "giveItem", item: "pistolet", player: "p6" }, { t: "night" }, { t: "victim", player: null }, { t: "dawn" }, { t: "shoot", target: "p2" }]);
    expect(textVars(s, "J-14")).toMatchObject({ tireur: "Thomas", cible: "Hugo" });
  });

  it("J-08: a holder dies in the night, and {victime} and {objet} are that holder and what they carried", () => {
    const s = run([...lit, { t: "giveItem", item: "cle", player: "p5" }, { t: "night" }, { t: "victim", player: "p5" }, { t: "dawn" }]);
    expect(deadHolders(s)).toEqual([{ id: "cle", holder: "p5" }]);
    expect(textVars(s, "J-08")).toMatchObject({ victime: "Manon", objet: "la clé du PC sécurité" });
  });

  it("{chef} names the chief, and {victime} the night's victim in the morning", () => {
    const s = run([...lit, { t: "night" }, { t: "victim", player: "p3" }, { t: "dawn" }]);
    expect(textVars(s)).toMatchObject({ chef: "Maxime", victime: "Léa" });
  });
});

describe("FAILLE-01", () => {
  const faille = labels("FAILLE-01");
  const picks = (moments: string[]) => moments.map((_, i) => faultVariant(faille, moments.slice(0, i + 1).map((at) => ({ at }))));

  it("keeps its six variants", () => {
    expect(faille).toEqual(["Variante a", "Variante b", "Variante c", "Variante d", "Variante e", "Variante f"]);
  });

  it("never the same twice, a to d first in loop 1, e and f first in loop 2, then all over again", () => {
    expect(picks(["Boucle 1 · Jour 1", "Boucle 1 · Jour 2", "Boucle 2 · Jour 1", "Boucle 2 · Jour 1", "Boucle 2 · Jour 2"])).toEqual(["Variante a", "Variante b", "Variante e", "Variante f", "Variante c"]);
    const seven = picks(Array.from({ length: 7 }, () => "Boucle 1 · Jour 1"));
    expect(new Set(seven.slice(0, 6)).size).toBe(6);
    expect(seven.slice(0, 4)).toEqual(["Variante a", "Variante b", "Variante c", "Variante d"]);
    expect(seven[6]).toBe("Variante a");
    expect(faultVariant(faille, [])).toBeNull();
  });
});
