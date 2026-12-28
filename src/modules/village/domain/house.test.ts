import { describe, expect, it } from "vitest";
import { blocks, defaultHouse, entryOf, fits, houseFits, passage, settle, shutCells, soundHouse, welcome, type Dweller, type House } from "./house";
import { gateOf, lots, opensNorth, PLOT, ROAD, roads } from "./lots";

const homes = Array.from({ length: 60 }, (_, i) => `maison-${i}`);
const family: Dweller[] = [{ id: "a" }, { id: "b", baby: true, girl: true }];

function built(id: string, members: string[], children: Dweller[], gate: [number, number]): House {
  const h = defaultHouse(id, children.some((c) => !c.baby));
  settle(h, gate);
  welcome(h, members, children);
  return h;
}

describe("the house one starts with", () => {
  it("is always the same for the same home", () => {
    expect(built("x", ["m1"], [], [8, 0])).toEqual(built("x", ["m1"], [], [8, 0]));
  });
  it("follows the rules, on any plot, alone or with a family", () => {
    for (const id of homes)
      for (const gate of [[8, 0], [8, PLOT - 1]] as [number, number][])
        for (const children of [[], family]) {
          const h = built(id, ["m1", "m2"], children, gate);
          expect(soundHouse(h, gate), id).toBe(true);
          expect(shutCells(h), id).toBe(0);
          expect(h.items.filter((i) => i.k === "tableau").map((i) => i.w), id).toEqual(["m1", "m2"]);
          expect(h.items.filter((i) => i.k === "berceau").length, id).toBe(children.length ? 1 : 0);
          expect(h.items.filter((i) => i.k === "lit").length, id).toBeGreaterThanOrEqual(children.length ? 2 : 1);
        }
  }, 20_000);
});

describe("welcome", () => {
  it("puts away the board of who left, and gives one to who comes", () => {
    const h = built("y", ["m1", "m2"], [], [8, 0]);
    const others = h.items.filter((i) => i.k !== "tableau").length;
    welcome(h, ["m2", "m3"]);
    expect(h.items.filter((i) => i.k === "tableau").map((i) => i.w).sort()).toEqual(["m2", "m3"]);
    expect(h.items.filter((i) => i.k !== "tableau").length).toBe(others);
  });
  it("changes nothing the second time", () => {
    const h = built("z", ["m1"], family, [8, 0]);
    const before = JSON.stringify(h);
    welcome(h, ["m1"], family);
    expect(JSON.stringify(h)).toBe(before);
  });
});

describe("the rules", () => {
  const h: House = { ...defaultHouse("r"), rooms: [{ x: 0, y: 0, t: "salon", w: 0, f: 0 }, { x: 1, y: 0, t: "chambre", w: 0, f: 0 }], items: [], yard: [] };
  const at = (k: string, x: number, y: number, r = 0) => ({ k, x, y, c: 0, r });
  it("keeps the doormat clear, and a piece within its room", () => {
    expect(entryOf(h)).toEqual([1, 5]);
    expect(fits(at("pouf", 1, 5), h)).toBe(false);
    expect(fits(at("tapis", 0, 3), h)).toBe(true);
    expect(fits(at("canape", 5, 0), h)).toBe(false); // half in the bedroom
    expect(fits(at("pouf", 12, 0), h)).toBe(false);
  });
  it("goes from the living room to the bedroom by the door only", () => {
    const pass = passage(h);
    expect(pass([5, 2], [6, 2])).toBe(true);
    expect(pass([5, 0], [6, 0])).toBe(false);
    expect(passage({ ...h, walls: ["v,6,2"], gaps: ["6,0"] })([5, 2], [6, 2])).toBe(false);
    expect(passage({ ...h, walls: ["v,6,2"], gaps: ["6,0"] })([5, 0], [6, 0])).toBe(true);
  });
  it("sees that a piece would close a way", () => {
    const shut = { ...h, items: [at("pouf", 5, 2)] };
    expect(blocks(at("pouf", 5, 3), shut)).toBe(true);
    expect(blocks(at("pouf", 0, 0), shut)).toBe(false);
  });
  it("brings a house back on its plot, and never on the gate", () => {
    const lost = { ...h, hx: 40, hy: -9 };
    expect(settle(lost, [8, 0])).toBe(true);
    expect(houseFits(lost, [8, 0])).toBe(true);
  });
  it("refuses what isn't a house", () => {
    expect(soundHouse({ ...h, rooms: [] }, [8, 0])).toBe(false);
    expect(soundHouse({ ...h, items: [at("comptoir", 0, 0)] }, [8, 0])).toBe(false);
    expect(soundHouse({ ...h, items: [at("constructor", 0, 0)] }, [8, 0])).toBe(false);
    expect(soundHouse({ ...h, rooms: [h.rooms[0]!, { ...h.rooms[1]!, x: 3 }] }, [8, 0])).toBe(false);
  });
});

describe("the plots", () => {
  it("never overlap, leave the Agora its place, and open onto a road", () => {
    const all = lots(30);
    expect(new Set(all.map((l) => `${l.x},${l.y}`)).size).toBe(30);
    expect(all.some((l) => l.x === 13 && l.y === 13)).toBe(false);
    for (const l of all) {
      const gate = l.y + gateOf(l)[1];
      expect(roads(all).some((r) => (opensNorth(l) ? gate - r === ROAD : r - gate === 1)), `${l.x},${l.y}`).toBe(true);
    }
    expect(lots(3)).toEqual(all.slice(0, 3));
  });
});
