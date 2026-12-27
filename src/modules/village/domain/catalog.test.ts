import { describe, expect, it } from "vitest";
import { FURNITURE, furniture, GARDEN, garden, stopsOne } from "./catalog";

describe("a stroll among the furniture", () => {
  it("is stopped by the furniture, and walks through the decorations", () => {
    for (const k of ["canape", "lit", "manger", "borne", "biblio"]) expect(stopsOne("in", k), k).toBe(true);
    for (const k of ["plante", "sapin", "cadeaux", "citr", "gamelle", "pouf", "lampe"]) expect(stopsOne("in", k), k).toBe(false);
    for (const k of ["voiture", "bassin", "banc"]) expect(stopsOne("out", k), k).toBe(true);
    for (const k of ["sapin", "arbre", "buisson", "arche", "sucre", "tombe", "lampions", "drapeau"]) expect(stopsOne("out", k), k).toBe(false);
  });
  it("is never stopped by what lies flat or hangs on a wall", () => {
    for (const k of Object.keys(FURNITURE)) if (furniture(k)!.flat || furniture(k)!.wall) expect(stopsOne("in", k), k).toBe(false);
    for (const k of Object.keys(GARDEN)) if (garden(k)!.flat) expect(stopsOne("out", k), k).toBe(false);
  });
});
