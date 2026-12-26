import { describe, expect, it } from "vitest";
import { gateOf, lots } from "./lots";
import { defaultHouse, settle, soundHouse, welcome, type House } from "./house";
import { bringSeason, firstSeason, putAwaySeason } from "./seasonal";

const gate = gateOf(lots(1)[0]!);
const made = (id: string, turn: number): House => {
  const h = defaultHouse(id, false, turn);
  settle(h, gate);
  welcome(h, [id]);
  return h;
};
const kinds = (h: House) => [...h.items, ...h.yard].map((o) => o.k);

describe("the decorations of a season", () => {
  it("dresses every house nobody has decorated, and it stays sound", () => {
    for (let turn = 0; turn < 12; turn++) {
      const h = made("m" + turn, turn);
      expect(firstSeason(h, null, gate)).toBe(h);
      const noel = firstSeason(h, "noel", gate);
      expect(kinds(noel)).toEqual(expect.arrayContaining(["sapin", "cadeaux", "renne"]));
      expect(soundHouse(noel, gate)).toBe(true);
      const hall = firstSeason(h, "hall", gate);
      expect(kinds(hall)).toEqual(expect.arrayContaining(["citr", "citrouilles", "fantome"]));
      expect(soundHouse(hall, gate)).toBe(true);
    }
  });
  it("puts them away after the feast, and brings them back to the same place next year", () => {
    const h = firstSeason(made("a", 1), "noel", gate);
    const before = structuredClone(h);
    putAwaySeason(h, null);
    expect(kinds(h)).not.toContain("cadeaux");
    expect(kinds(h)).not.toContain("renne");
    bringSeason(h, "hall", gate);
    expect(kinds(h)).not.toContain("cadeaux");
    putAwaySeason(h, "noel");
    bringSeason(h, "noel", gate);
    const places = (x: House) => [...x.items, ...x.yard].map((o) => `${o.k} ${o.x} ${o.y} ${o.r}`).sort();
    expect(places(h)).toEqual(places(before));
    expect(h.store).toEqual(before.store);
  });
  it("finds the nearest place when theirs was taken meanwhile", () => {
    const h = firstSeason(made("a", 1), "noel", gate);
    const tree = h.items.find((o) => o.k === "cadeaux")!;
    putAwaySeason(h, null);
    h.items.push({ k: "pouf", x: tree.x, y: tree.y, c: 0, r: 0 });
    bringSeason(h, "noel", gate);
    const back = h.items.find((o) => o.k === "cadeaux")!;
    expect([back.x, back.y]).not.toEqual([tree.x, tree.y]);
    expect(soundHouse(h, gate)).toBe(true);
  });
});
