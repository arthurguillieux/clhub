import { beforeEach, describe, expect, it } from "vitest";
import { placeOf, SOMEWHERE } from "./places";
import { beat, GONE_MS, leave, othersThan } from "./registry";

describe("placeOf", () => {
  it("names the place, never the page", () => {
    expect(placeOf("/").label).toBe("à l'accueil");
    expect(placeOf("/jeux/salon/sudoku").label).toBe("au calme, dans le salon");
    expect(placeOf("/jeux/arcade/snake").label).toBe("sur la borne d'arcade");
    expect(placeOf("/bibliotheque/de/123").label).toBe("dans la bibliothèque");
    expect(placeOf("/jeux/des").label).toBe("du côté des jeux");
  });
  it("keeps the secrets", () => {
    for (const p of ["/celebrer/anniversaires", "/celebrer/anniversaires/abc", "/scenario/ABC/console", "/jeux/loups/scenarios", "/admin/membres", "/settings", "/signaler", "/inconnu"]) expect(placeOf(p)).toEqual(SOMEWHERE);
  });
  it("does not take a longer word for a place", () => {
    expect(placeOf("/recosmos")).toEqual(SOMEWHERE);
  });
});

describe("the registry", () => {
  const lea = { id: "lea", name: "Léa", image: null };
  const tom = { id: "tom", name: "Tom", image: null };
  beforeEach(() => ["lea", "tom"].forEach(leave));

  it("lists the others, not oneself, and follows them", () => {
    beat(lea, "/", 0);
    beat(tom, "/dons/12", 0);
    expect(othersThan("lea", 1).map((h) => [h.name, h.place.href])).toEqual([["Tom", "/dons"]]);
    beat(tom, "/jeux/arene", 2);
    expect(othersThan("lea", 3)[0]!.place.label).toBe("dans l'arène");
    expect(JSON.stringify(othersThan("lea", 3))).not.toContain("seen");
  });
  it("forgets who has stopped beating, or has left", () => {
    beat(lea, "/", 0);
    beat(tom, "/", GONE_MS);
    expect(othersThan("x", GONE_MS + 1).map((h) => h.id)).toEqual(["tom"]);
    leave("tom");
    expect(othersThan("x", GONE_MS + 1)).toEqual([]);
  });
});
