import { describe, expect, it } from "vitest";
import { furniture, garden } from "./catalog";
import { builtIn, chestPiecesIn, chestSpot, fromKey, GIFTS, grantedBy, installAll, opensToo, pendingChests, pieceOfKey, WELCOME, withoutUngiven, type Chest } from "./chests";
import { emptyStore, installStore, removePiece, tidy, tintPiece } from "./edit";
import { defaultHouse, doorstep, isBare, kitOf, settle, welcome, yardCellsOf, type House } from "./house";
import { PLOT } from "./lots";
import { readHouse, readSoundHouse } from "./read";

type Cell = [number, number];
const GATES: Cell[] = [[8, 0], [8, PLOT - 1]];
const BIRDS: Chest = { id: "b1", title: "Des oiseaux", text: "", pieces: ["in:cage", "out:nichoir"] };
function bare(turn: number, gate: Cell, family = false): House {
  const h = defaultHouse(`home-${turn}`, family, turn);
  settle(h, gate);
  welcome(h, ["m1", ...(family ? ["m2"] : [])], family ? [{ id: "k1", baby: true }, { id: "k2", baby: false }] : []);
  return h;
}
// Every model, one gate or the other, alone or with children.
const every = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((turn) => ({ turn, gate: GATES[turn % 2]!, family: turn % 3 === 1 }));

describe("a house nobody has touched", () => {
  it("is bare outside, and holds inside only beds and what opens something", () => {
    for (const { turn, gate, family } of every) {
      const h = bare(turn, gate, family);
      expect(h.yard).toEqual([]);
      expect(h.lights).toBe(false);
      expect(isBare(h)).toBe(true);
      const kinds = h.items.map((i) => i.k);
      for (const k of ["borne", "biblio", "recettes", "ardoise", "liege", "tableau", "lit"]) expect(kinds, `${k}, model ${turn}`).toContain(k);
      expect(readSoundHouse(JSON.parse(JSON.stringify(h)), gate)).not.toBeNull();
    }
  });
  it("is furnished by its welcome chest, all at once or not at all", () => {
    for (const { turn, gate, family } of every) {
      const h = bare(turn, gate, family);
      const kit = kitOf(h, gate, family, turn);
      expect(kit.items.length).toBeGreaterThan(5);
      expect(kit.yard.length).toBeGreaterThan(0);
      const done = installAll({ ...h, store: kit.items, ystore: kit.yard }, gate, builtIn("noel")[0]!.pieces, "noel", true)!.house;
      expect(done.store).toEqual([]);
      expect(done.lights).toBe(true);
      expect([...done.items, ...done.yard].map((o) => o.k)).toEqual(expect.arrayContaining(["maquette", "drapeau", "sapin"]));
      expect(readSoundHouse(JSON.parse(JSON.stringify(done)), gate)).not.toBeNull();
    }
  });
  it("leaves what was put away in a furnished house where it is", () => {
    const h = bare(1, GATES[0]!);
    const stored = { ...h, store: kitOf(h, GATES[0]!, false, 1).items };
    const done = installAll(stored, GATES[0]!, BIRDS.pieces, null, false)!.house;
    expect(done.store).toEqual(stored.store);
    expect(done.items.some((o) => o.k === "cage")).toBe(true);
  });
});

describe("the chests", () => {
  it("wait in order, the welcome one bringing the feast's along", () => {
    expect(pendingChests([], [BIRDS], "noel").map((c) => c.id)).toEqual([WELCOME, "b1"]);
    expect(opensToo(WELCOME, "noel")).toEqual([WELCOME, "noel"]);
    expect(pendingChests([WELCOME, "noel"], [BIRDS], "noel").map((c) => c.id)).toEqual(["b1"]);
    expect(pendingChests([WELCOME], [], "hall").map((c) => c.id)).toEqual(["hall"]);
    expect(pendingChests([WELCOME], [], null)).toEqual([]);
  });
  it("give their pieces for good, and only theirs", () => {
    expect(grantedBy([], [BIRDS])).toEqual([]);
    expect(grantedBy(["b1"], [BIRDS])).toEqual(BIRDS.pieces);
    expect(grantedBy([WELCOME, "noel"], [])).toEqual(expect.arrayContaining(["out:drapeau", "in:sapin", "out:traineau"]));
    for (const key of [...GIFTS, ...builtIn("hall").flatMap((c) => c.pieces)]) expect(pieceOfKey(key)?.n, key).toBeTruthy();
  });
  it("are needed for what only they bring", () => {
    const h = bare(2, GATES[0]!);
    const more = installAll(h, GATES[0]!, BIRDS.pieces, null, false)!.house;
    expect(chestPiecesIn(more).sort()).toEqual(["in:cage", "out:nichoir"]);
    expect(chestPiecesIn(withoutUngiven(more, ["in:cage"]))).toEqual(["in:cage"]);
  });
  it("stand by the door, never before it", () => {
    for (const { turn, gate } of every) {
      const h = bare(turn, gate);
      const full = installAll({ ...h, ystore: kitOf(h, gate, false, turn).yard }, gate, [], null, true)!.house;
      for (const house of [h, full]) {
        const at = chestSpot(house, gate).join();
        expect([...doorstep(house), gate].map((c) => c.join())).not.toContain(at);
        expect(house.yard.filter((o) => !garden(o.k)?.flat).flatMap(yardCellsOf).map((c) => c.join())).not.toContain(at);
      }
    }
  });
});

describe("tidying and painting", () => {
  const gate = GATES[0]!;
  const h = bare(3, gate);
  const full = installAll({ ...h, store: kitOf(h, gate, false, 3).items, ystore: kitOf(h, gate, false, 3).yard }, gate, [], null, true)!.house;
  it("puts all away and brings it back where it was", () => {
    const empty = tidy(full, "in")!.house;
    expect(empty.items).toEqual([]);
    expect(tidy(empty, "in")).toBeNull();
    const again = installStore(empty, "in", gate)!.house;
    const sorted = (l: House["items"]) => l.map((o) => JSON.stringify([o.k, o.x, o.y, o.r])).sort();
    expect(sorted(again.items)).toEqual(sorted(full.items));
  });
  it("tidies one room without touching the others", () => {
    const one = tidy(full, "in", 0)!.house;
    expect(one.items.length).toBeGreaterThan(0);
    expect(one.items.length + one.store.length).toBe(full.items.length);
  });
  it("empties what is put away but for the beds and the boards", () => {
    const left = emptyStore(tidy(full, "in")!.house, "in")!.house.store.map((o) => o.k);
    expect(new Set(left)).toEqual(new Set(["tableau", "liege", "lit"]));
  });
  it("paints what has a colour of its own, and gives it back", () => {
    const j = full.items.findIndex((o) => furniture(o.k)?.wood && furniture(o.k)?.tint);
    const red = tintPiece(tintPiece(full, "in", j, "t", 0)!.house, "in", j, "b", 3)!.house;
    expect(readHouse(JSON.parse(JSON.stringify(red)))!.items[j]).toMatchObject({ t: 0, b: 3 });
    expect(tintPiece(red, "in", j, "t", null)!.house.items[j]).not.toHaveProperty("t");
    expect(tintPiece(full, "in", full.items.findIndex((o) => !furniture(o.k)?.tint), "t", 0)).toBeNull();
  });
  it("keeps the board one took down in the store", () => {
    const j = full.items.findIndex((o) => o.k === "liege");
    const less = removePiece(full, "in", j)!.house;
    welcome(less, ["m1"]);
    expect(less.items.some((o) => o.k === "liege")).toBe(false);
  });
  it("reads its keys", () => expect(fromKey("out:nichoir")).toEqual(["out", "nichoir"]));
});
