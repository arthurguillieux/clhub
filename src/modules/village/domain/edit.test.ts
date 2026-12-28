import { describe, expect, it } from "vitest";
import { installAll } from "./chests";
import { addPiece, addRoom, copyPiece, firstWalls, installStore, joined, mergeHouses, moveHouse, movePiece, paintPiece, removePiece, removeRoom, restyle, restyleRoom, roomSpots, setCats, setDogs, setFish, setRoom, setRooms, setWalls, turnHouse, turnPiece, type Change } from "./edit";
import { defaultHouse, doorstep, fits, houseShapes, kitOf, openRooms, passage, PLANS, risen, settle, shutCells, soundHouse, walling, wayIn, welcome, yardCellsOf, yardFits, type House, type Line } from "./house";
import { PLOT } from "./lots";
import { furniture, STYLE_NAMES } from "./catalog";
import { readHouse, readSoundHouse } from "./read";
import { overlaps, within } from "./shape";

type Cell = [number, number];
const NORTH: Cell = [8, 0];
const SOUTH: Cell = [8, PLOT - 1];
function made(id: string, gate: Cell, turn?: number): House {
  const h = defaultHouse(id, false, turn);
  settle(h, gate);
  welcome(h, ["m1"]);
  // As who opens the welcome chest and has all of it placed.
  const kit = kitOf(h, gate, false, turn ?? 0);
  return installAll({ ...h, store: kit.items, ystore: kit.yard }, gate, [], null, true)!.house;
}
const ok = (c: Change | null, gate: Cell) => {
  expect(c).not.toBeNull();
  expect(readSoundHouse(JSON.parse(JSON.stringify(c!.house)), gate)).not.toBeNull();
  return c!;
};
/** Dice that always fall the same way. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("shapes", () => {
  const s = { x: 5, y: 5, w: 2, d: 1, r: 0 };
  it("touch without overlapping, and see a turned corner", () => {
    expect(overlaps(s, { ...s, y: 6 })).toBe(false);
    expect(overlaps(s, { ...s, y: 5.75 })).toBe(true);
    expect(overlaps(s, { ...s, x: 6.6, r: 0.5 })).toBe(true);
    expect(overlaps(s, { x: 6.4, y: 6.1, w: 1, d: 1, r: 0.5 })).toBe(false); // the boxes around them do
  });
  it("stay on the plot whatever their turn", () => {
    expect(within({ ...s, x: 1 }, PLOT)).toBe(true);
    expect(within({ ...s, x: 1, r: 0.5 }, PLOT)).toBe(false);
    expect(within({ ...s, x: 0.9 }, PLOT)).toBe(false);
  });
});

describe("what goes over and under", () => {
  const at = (k: string, x: number, y: number, r = 0) => ({ k, x, y, c: 0, r });
  const bare = { ...made("a", SOUTH, 8), yard: [] };
  it("an arch or a string of lanterns goes over the way to the door, and one still walks beneath", () => {
    const [a, b] = doorstep(bare);
    const x = Math.min(a[0], b[0]) - 0.5;
    for (const k of ["arche", "lampions"]) {
      // Before the door, and at the gate.
      for (const o of [at(k, x, a[1]), at(k, SOUTH[0] - 0.5, SOUTH[1])]) {
        expect(yardFits(o, bare, SOUTH), k).toBe(true);
        expect(wayIn({ ...bare, yard: [o] }, SOUTH)).toBe(true);
      }
      // A foot in the middle of the way, no.
      expect(yardFits(at(k, a[0], a[1]), bare, SOUTH)).toBe(false);
      // Something low stands beneath, a tree doesn't, nor a bench on its foot.
      const over = { ...bare, yard: [at(k, 1, 14)] };
      expect(yardFits(at("buisson", 2, 14), over, SOUTH)).toBe(true);
      expect(yardFits(at("arbre", 2, 14), over, SOUTH)).toBe(false);
      expect(yardFits(at("banc", 1, 14), over, SOUTH)).toBe(false);
      // Turned a quarter, its feet turn with it.
      expect(yardCellsOf(at(k, 1, 12, 1)).map((c) => c[0])).toEqual([1, 1]);
    }
  });
  it("lays a mat on the terrace, and stands what is on it at its height", () => {
    const deck = { ...bare, yard: [at("terrasse", 1, 13)] };
    for (const o of [at("paillasson", 2, 13), at("paillasson", 0.5, 13), at("banc", 1, 13)]) {
      expect(yardFits(o, deck, SOUTH), o.k).toBe(true);
      expect(risen(deck, o)).toBe(0.13);
    }
    expect(risen(deck, at("banc", 6, 13))).toBe(0);
    expect(risen(deck, deck.yard[0]!)).toBe(0);
  });
  it("slips something low under the trophies, not a wardrobe", () => {
    const h = { ...bare, items: [{ ...at("tableau", 0, 0), w: "a" }] };
    expect(fits(at("pouf", 1, 0), h)).toBe(true);
    expect(fits(at("armoire", 0, 0), h)).toBe(false);
  });
});

describe("what a house has only once", () => {
  const borne = { k: "borne", x: 0, y: 0, c: 0, r: 0 };
  it("isn't added a second time, nor brought out beside the first, and an old house loses the one too many", () => {
    const h = made("a", SOUTH, 8);
    const one = { ...h, items: [...h.items.filter((o) => o.k !== "borne")], store: [] };
    const first = ok(addPiece(one, "in", "borne", [3, 3], SOUTH), SOUTH).house;
    expect(first.items.filter((o) => o.k === "borne")).toHaveLength(1);
    expect(addPiece(first, "in", "borne", [6, 6], SOUTH)).toBeNull();
    const out = installStore({ ...first, store: [borne] }, "in", SOUTH);
    expect(out?.house.items.filter((o) => o.k === "borne") ?? [borne]).toHaveLength(1);
    const read = readHouse(JSON.parse(JSON.stringify({ ...first, items: [...first.items, borne], store: [borne] })))!;
    expect([...read.items, ...read.store].filter((o) => o.k === "borne")).toHaveLength(1);
  });
});

describe("a garden, freely", () => {
  it("puts a piece anywhere, to the quarter of a cell, or at the nearest free place", () => {
    const h = { ...made("a", SOUTH, 8), yard: [{ k: "banc", x: 0, y: 15, c: 0, r: 0 }] };
    for (let x = 0; x <= 15; x += 1.25)
      for (let y = 0; y <= 15; y += 1.25) {
        const o = ok(movePiece(h, "out", 0, [x, y], SOUTH), SOUTH).house.yard[0]!;
        // Never sent back to where it was: at worst, a house away.
        expect(Math.hypot(o.x - Math.min(x, 14), o.y - y), `${x},${y}`).toBeLessThan(5);
        if (yardFits({ ...h.yard[0]!, x, y }, { ...h, yard: [] }, SOUTH)) expect([o.x, o.y]).toEqual([x, y]);
      }
  });
  it("turns by eighths around its middle, all the way round", () => {
    let h: House = { ...made("a", SOUTH, 8), yard: [{ k: "banc", x: 1, y: 13.5, c: 0, r: 0 }] };
    const first = h.yard[0];
    for (let i = 0; i < 8; i++) h = ok(turnPiece(h, "out", 0, SOUTH), SOUTH).house;
    expect(h.yard[0]).toEqual(first);
    // In a corner it moves aside rather than refusing.
    const corner = { ...h, yard: [{ k: "banc", x: 0, y: 15, c: 0, r: 0 }] };
    expect(ok(turnPiece(corner, "out", 0, SOUTH), SOUTH).house.yard[0]!.r).toBe(0.5);
  });
  it("lets a bench stand on a terrace, not on a tree", () => {
    const h: House = { ...made("a", SOUTH, 8), yard: [{ k: "terrasse", x: 0, y: 13, c: 0, r: 0 }, { k: "banc", x: 11, y: 13.5, c: 0, r: 0 }, { k: "arbre", x: 13, y: 1, c: 0, r: 0 }] };
    expect(ok(movePiece(h, "out", 1, [0.5, 13.5], SOUTH), SOUTH).house.yard[1]).toMatchObject({ x: 0.5, y: 13.5 });
    expect(ok(movePiece(h, "out", 1, [13, 1], SOUTH), SOUTH).house.yard[1]).not.toMatchObject({ x: 13, y: 1 });
  });
  it("follows the grid when asked to: whole cells, quarter turns", () => {
    const h: House = { ...made("a", SOUTH, 8), yard: [{ k: "banc", x: 1.25, y: 13.5, c: 3, r: 0.5 }] };
    expect(ok(movePiece(h, "out", 0, [2.4, 13.6], SOUTH, 1), SOUTH).house.yard[0]).toMatchObject({ x: 2, y: 14 });
    const turned = ok(turnPiece(h, "out", 0, SOUTH, 1, 1), SOUTH).house;
    expect(turned.yard[0]!.r).toBe(1);
    expect(ok(turnPiece(turned, "out", 0, SOUTH, 1, 1), SOUTH).house.yard[0]!.r).toBe(2);
    expect(ok(turnPiece(h, "out", 0, SOUTH, -1, 1), SOUTH).house.yard[0]!.r).toBe(0);
  });
  it("puts another one like it beside", () => {
    const h: House = { ...made("a", SOUTH, 8), yard: [{ k: "banc", x: 1, y: 14, c: 3, r: 0 }] };
    const two = ok(copyPiece(h, "out", 0, SOUTH, 1), SOUTH);
    expect(two.house.yard[two.at!]).toMatchObject({ k: "banc", x: 3, y: 14, c: 3, r: 0 });
    const board = made("a", SOUTH, 8);
    expect(copyPiece(board, "in", board.items.findIndex((o) => o.k === "tableau"), SOUTH)).toBeNull();
  });
  it("adds near what one looks at, removes for good, and never shuts the way in", () => {
    let h: House = { ...made("a", SOUTH, 8), yard: [] };
    const roll = dice(5);
    for (let i = 0; i < 40; i++) {
      const done = addPiece(h, "out", ["potager", "voiture", "bassin", "sapin"][i % 4]!, [roll() * PLOT, roll() * PLOT], SOUTH);
      if (!done) break;
      h = ok(done, SOUTH).house;
      expect(wayIn(h, SOUTH)).toBe(true);
    }
    expect(h.yard.length).toBeGreaterThan(8);
    const less = removePiece(h, "out", 0)!.house;
    expect([less.yard.length, less.ystore.length]).toEqual([h.yard.length - 1, 0]);
  });
});

describe("the house on its plot", () => {
  it("turns all the way round, whatever its shape, and the garden makes room", () => {
    for (let n = 0; n < PLANS.length; n++)
      for (const gate of [NORTH, SOUTH]) {
        let h = ok(setRooms(made("t" + n, gate), PLANS[n]![1], gate), gate).house;
        const pieces = h.yard.length + h.ystore.length;
        const seen = new Set<number>();
        for (let i = 0; i < 4; i++) {
          h = ok(turnHouse(h, gate), gate).house;
          seen.add(h.hr);
        }
        expect(seen.size, PLANS[n]![0]).toBe(4);
        expect(h.yard.length + h.ystore.length).toBe(pieces);
      }
  }, 30_000);
  it("goes to any cell where it fits, a cell away from the fence", () => {
    const h: House = { ...made("a", SOUTH, 8), hr: 0, yard: [] };
    const long = ok(setRooms(h, PLANS[8]![1], SOUTH), SOUTH).house; // 8 cells by 4
    let there = 0;
    for (let x = 1; x + 8 < PLOT; x++)
      for (let y = 1; y + 4 < PLOT; y++) {
        const { hx, hy } = ok(moveHouse({ ...long, hr: 0 }, [x, y], SOUTH), SOUTH).house;
        if (hx === x && hy === y) there++;
      }
    expect(there).toBe(7 * 11);
    const edge = ok(moveHouse(long, [0, 0], SOUTH), SOUTH).house;
    expect([edge.hx, edge.hy]).toEqual([1, 1]);
  });
  it("takes its terrace along, with what stands on it", () => {
    const base = ok(setRooms({ ...made("a", SOUTH, 8), yard: [] }, [[0, 0], [1, 0]], SOUTH), SOUTH).house; // 4 cells by 2
    const h: House = { ...base, hx: 2, hy: 2, hr: 0, yard: [{ k: "terrasse", x: 2, y: 4, c: 0, r: 0 }, { k: "banc", x: 2.5, y: 5, c: 0, r: 0 }, { k: "arbre", x: 13, y: 2, c: 0, r: 0 }] };
    const moved = ok(moveHouse(h, [7, 6], SOUTH), SOUTH);
    expect(moved.house.yard.map((o) => [o.x, o.y])).toEqual([[7, 8], [7.5, 9], [13, 2]]);
    expect(moved.note).toBeUndefined();
    // All the way round, back to the same place.
    let turned = moved.house;
    for (let i = 0; i < 4; i++) turned = ok(turnHouse(turned, SOUTH), SOUTH).house;
    expect(turned.yard).toEqual(moved.house.yard);
  });
  it("moves near what was asked, and says what it pushed", () => {
    const h: House = { ...made("a", SOUTH, 8), hx: 5, hy: 1, hr: 0, yard: [{ k: "banc", x: 1.5, y: 5, c: 0, r: 0 }] };
    const done = ok(moveHouse(h, [0.2, 3.8], SOUTH), SOUTH);
    expect([done.house.hx, done.house.hy]).toEqual([1, 4]);
    expect(done.note).toBe("Un objet du jardin s'est décalé.");
    expect(done.house.yard).toHaveLength(1);
  });
});

describe("the rooms", () => {
  it("are added on any side without moving the others outside", () => {
    const h: House = { ...made("a", SOUTH, 8), hx: 4, hy: 4, hr: 0, yard: [] };
    const small = ok(setRooms(h, [[0, 0], [1, 0]], SOUTH), SOUTH).house;
    expect(roomSpots(small)).toContainEqual([-1, 0]);
    const wide = ok(addRoom(small, -1, 0, SOUTH), SOUTH);
    expect(wide.house.rooms).toHaveLength(3);
    expect(houseShapes(wide.house).slice(0, 2)).toEqual(houseShapes(small));
    expect(wide.house.items.length + wide.house.store.length).toBe(small.items.length + small.store.length);
    const back = ok(removeRoom(wide.house, 2, SOUTH), SOUTH).house;
    expect(houseShapes(back)).toEqual(houseShapes(small));
    expect(back.rooms.map((a) => [a.x, a.y])).toEqual([[0, 0], [1, 0]]);
  });
  it("don't leave one apart, and keep the furniture of the one taken away", () => {
    const h = made("a", SOUTH, 2);
    expect(h.rooms).toHaveLength(3);
    expect(removeRoom(h, 1, SOUTH)).toBeNull(); // the middle one
    const less = ok(removeRoom(h, 2, SOUTH), SOUTH);
    expect(less.house.items.length + less.house.store.length).toBe(h.items.length);
    expect(less.note).toMatch(/Rangés/);
    expect(joined([{ x: 0, y: 0 }, { x: 2, y: 0 }])).toBe(false);
  });
  it("change use: walls come up, the furniture follows", () => {
    const h = made("a", SOUTH, 2);
    const done = ok(setRoom(h, 1, "bureau", SOUTH), SOUTH).house;
    expect(done.rooms[1]).toMatchObject({ t: "bureau", w: h.rooms[1]!.w });
    expect(openRooms(done)).toBe(3);
  });
});

describe("the styles, and what hangs on the walls", () => {
  const bare = { ...made("a", SOUTH, 8), items: [], store: [] };
  const middle: Cell = [3, 3];
  it("a piece comes in the style asked for, changes it, and goes back to the village's own", () => {
    const added = ok(addPiece(bare, "in", "canape", middle, SOUTH, undefined, 1, { s: 2 }), SOUTH);
    expect(added.house.items[added.at!]).toMatchObject({ k: "canape", s: 2 });
    const other = ok(restyle(added.house, added.at!, 4), SOUTH);
    expect(other.house.items[added.at!]).toMatchObject({ s: 4, x: added.house.items[added.at!]!.x });
    expect(ok(restyle(other.house, added.at!, 0), SOUTH).house.items[added.at!]).not.toHaveProperty("s");
    const piano = ok(addPiece(bare, "in", "piano", middle, SOUTH), SOUTH);
    expect(restyle(piano.house, piano.at!, 1)).toBeNull();
  });
  it("a whole room changes style at once, what has none stays", () => {
    const h = made("a", SOUTH, 8);
    const n = h.rooms.findIndex((a) => h.items.some((o) => furniture(o.k)?.sty && Math.floor(o.x / 6) === a.x && Math.floor(o.y / 6) === a.y));
    const after = ok(restyleRoom(h, n, 3), SOUTH).house;
    expect(after.items.some((o) => o.s === 3)).toBe(true);
    expect(after.items.every((o) => !o.s || furniture(o.k)?.sty)).toBe(true);
    expect(after.items.map((o) => o.k)).toEqual(h.items.map((o) => o.k));
  });
  it("frames hang on the walls that stand, over a sofa, and leave the floor to walk", () => {
    const { house, at } = ok(addPiece(bare, "in", "cadres", middle, SOUTH), SOUTH);
    const o = house.items[at!]!;
    expect([0, 3]).toContain(o.r);
    expect(o.r === 0 ? o.y : o.x).toBe(0);
    expect(openRooms(house)).toBe(openRooms(bare));
    const under = { k: "canape", x: o.x, y: o.y, c: 0, r: o.r };
    expect(fits(under, house)).toBe(true);
    expect(fits({ ...o, x: 2, y: 2 }, bare)).toBe(false);
    // The other wall, by turning it.
    const turned = ok(turnPiece(house, "in", at!, SOUTH), SOUTH).house.items[at!]!;
    expect(turned.r).toBe(3 - o.r);
  });
  it("every style can be read back, no other", () => {
    const one = (s: number) => ({ ...bare, items: [{ k: "canape", x: 2, y: 3, c: 0, r: 0, s }] });
    expect(readHouse(one(STYLE_NAMES.length - 1))).not.toBeNull();
    expect(readHouse(one(STYLE_NAMES.length))).toBeNull();
  });
});

describe("the furniture", () => {
  it("goes to the nearest place, turns, changes colour", () => {
    const h = made("a", SOUTH, 0);
    h.items.forEach((o, j) => {
      const moved = ok(movePiece(h, "in", j, [o.x + 1, o.y], SOUTH), SOUTH).house;
      expect(openRooms(moved)).toBe(h.rooms.length);
      ok(turnPiece(h, "in", j, SOUTH), SOUTH);
    });
    const j = h.items.findIndex((o) => o.k === "canape");
    expect(paintPiece(h, "in", j, 4)!.house.items[j]!.c).toBe(4);
    expect(paintPiece(h, "in", h.items.findIndex((o) => o.k === "table"), 4)).toBeNull();
  });
  it("puts away what the house would bring back, and takes it from there", () => {
    const h = made("a", SOUTH, 0);
    const j = h.items.findIndex((o) => o.k === "tableau");
    const less = removePiece(h, "in", j)!.house;
    const again = JSON.parse(JSON.stringify(less)) as House;
    welcome(again, ["m1"]);
    expect(again.items.some((o) => o.k === "tableau")).toBe(false);
    const back = ok(addPiece(less, "in", "tableau", [3, 3], SOUTH), SOUTH).house;
    expect(back.items.at(-1)).toMatchObject({ k: "tableau", w: "m1" });
    expect(back.store).toHaveLength(0);
    expect(addPiece(h, "in", "tableau", [3, 3], SOUTH)).toBeNull();
  });
  it("gives a dog its basket, once", () => {
    const h = setDogs(made("a", SOUTH, 0), [{ n: "Filou", c: 1 }]).house;
    expect(h.items.filter((o) => o.k === "panier")).toHaveLength(1);
    expect(setDogs(h, [...h.dogs, { n: "Rex", c: 2 }]).house.items.filter((o) => o.k === "panier")).toHaveLength(1);
  });
  it("gives the first fish an aquarium, once, and lets the cats in as they are", () => {
    const h = setFish(made("a", SOUTH, 0), [{ n: "Bulle", c: 0 }])!.house;
    const tanks = (x: House) => x.items.filter((o) => ["bocal", "aqua", "grandaqua"].includes(o.k)).length;
    expect(tanks(h)).toBe(1);
    expect(tanks(setFish(h, [...h.fish!, { n: "", c: 3 }])!.house)).toBe(1);
    expect(setCats(h, Array(5).fill({ n: "", c: 0 })).house.cats).toHaveLength(3);
    expect(setCats(h, [{ n: "Moka", c: 0 }]).house.items).toEqual(h.items);
  });
});

it("a hundred gestures at random never break a house, and never change the one given", () => {
  for (const [seed, gate] of [[3, NORTH], [11, SOUTH], [29, SOUTH]] as [number, Cell][]) {
    const roll = dice(seed);
    const to = (n: number) => Math.floor(roll() * n);
    let h = made("z" + seed, gate, seed);
    for (let i = 0; i < 100; i++) {
      const before = JSON.stringify(h);
      const where = to(2) ? "in" : "out";
      const n = Math.max(1, h[where === "in" ? "items" : "yard"].length);
      const spots = roomSpots(h);
      const done = [
        () => movePiece(h, where, to(n), [roll() * 14 - 1, roll() * 14 - 1], gate),
        () => turnPiece(h, where, to(n), gate, to(2) ? 1 : -1),
        () => addPiece(h, where, where === "in" ? "canape" : "voiture", [roll() * PLOT, roll() * PLOT], gate),
        () => removePiece(h, where, to(n)),
        () => moveHouse(h, [to(PLOT), to(PLOT)], gate),
        () => turnHouse(h, gate),
        () => (spots.length ? addRoom(h, ...spots[to(spots.length)]!, gate) : null),
        () => removeRoom(h, to(h.rooms.length), gate),
        () => setRoom(h, to(h.rooms.length), to(2) ? "salon" : "chambre", gate),
        () => setRooms(h, PLANS[to(PLANS.length)]![1], gate),
      ][to(10)]!();
      expect(JSON.stringify(h)).toBe(before);
      if (done) h = ok(done, gate).house;
    }
  }
}, 60_000);

it("reads only what is a house", () => {
  const h = made("a", SOUTH);
  expect(readSoundHouse(JSON.parse(JSON.stringify(h)), SOUTH)).toEqual(h);
  for (const bad of [null, {}, { ...h, hr: 1.5 }, { ...h, rooms: [] }, { ...h, yard: [{ k: "banc", x: 0.1, y: 0, c: 0, r: 0 }] }, { ...h, dogs: Array(9).fill({ n: "Rex", c: 0 }) }]) expect(readHouse(bad)).toBeNull();
  expect(soundHouse({ ...h, yard: [{ k: "banc", x: h.hx, y: h.hy, c: 0, r: 0 }] }, SOUTH)).toBe(false);
});

describe("the inner walls, by hand", () => {
  const two = (): House => ({ rooms: [{ x: 0, y: 0, t: "salon", w: 0, f: 0 }, { x: 1, y: 0, t: "chambre", w: 1, f: 0 }], items: [], yard: [], store: [], ystore: [], dogs: [], clad: 0, wall: 0, fr: 0, win: 0, lv: 1, roof: 0, sh: 0, fence: 0, hx: 4, hy: 4, hr: 0 });
  const line = (o: "v" | "h", x: number, y: number): Line => [o, x, y];
  const isWall = (h: House, l: Line) => walling(h)(l);

  it("go up in the middle of a room, and come down", () => {
    const row = [0, 1, 2, 3].map((y) => line("v", 3, y));
    const up = setWalls(two(), row, true)!.house;
    expect(row.every((l) => isWall(up, l))).toBe(true);
    expect(passage(up)([2, 0], [3, 0])).toBe(false);
    const down = setWalls(up, row, false)!.house;
    expect(row.some((l) => isWall(down, l))).toBe(false);
    expect(down.walls).toEqual([]);
  });
  it("open anywhere between two rooms, and a door can be walled up when there is another", () => {
    const door = line("v", 6, 2);
    expect(isWall(two(), line("v", 6, 0))).toBe(true);
    expect(isWall(two(), door)).toBe(false);
    const open = setWalls(two(), [line("v", 6, 0)], false)!.house;
    expect(passage(open)([5, 0], [6, 0])).toBe(true);
    const moved = setWalls(open, [door, line("v", 6, 3)], true)!.house;
    expect(isWall(moved, door)).toBe(true);
    expect(shutCells(moved)).toBe(0);
  });
  it("never shut a place in, nor cut through a piece of furniture", () => {
    const shut = setWalls(two(), [line("v", 6, 2), line("v", 6, 3)], true)!;
    expect(shut.note).toMatch(/passage/);
    expect(shutCells(shut.house)).toBe(0);
    const sofa: House = { ...two(), items: [{ k: "canape", x: 2, y: 2, c: 0, r: 0 }] };
    const cut = setWalls(sofa, [line("v", 3, 2)], true)!;
    expect(cut.house).toBe(sofa);
    expect(cut.note).toMatch(/en travers/);
  });
  it("stop a piece from being put across them, but what stood there already may stay", () => {
    const h = setWalls(two(), [line("v", 3, 2)], true)!.house;
    const sofa = { k: "canape", x: 2, y: 2, c: 0, r: 0 };
    expect(fits(sofa, h)).toBe(false);
    expect(fits(sofa, h, true)).toBe(true);
  });
  it("outside lines and nonsense are left alone, and those of the plan come back", () => {
    expect(setWalls(two(), [line("v", 0, 2), line("h", 3, 6), line("v", 40, 40)], true)).toBeNull();
    const h = setWalls(two(), [line("v", 6, 0), line("v", 6, 1)], false)!.house;
    expect(firstWalls(h)!.house.gaps).toEqual([]);
    expect(firstWalls(two())).toBeNull();
  });
  it("follow the house when it grows to the west, the older openings too", () => {
    const h = { ...two(), walls: ["v,3,0"], gaps: ["6,1"] };
    const grown = addRoom(h, -1, 0, [8, 15])!.house;
    expect(isWall(grown, line("v", 9, 0))).toBe(true);
    expect(isWall(grown, line("v", 12, 1))).toBe(false);
    expect(readHouse(JSON.parse(JSON.stringify(grown)))).not.toBeNull();
  });
});

describe("two people decorating the same home", () => {
  const base = made("ab", SOUTH, 0);
  const merge = (mine: House, theirs: House) => {
    const h = mergeHouses(base, mine, theirs, SOUTH);
    expect(soundHouse(h, SOUTH)).toBe(true);
    return h;
  };
  const count = (h: House) => h.items.length + h.store.length;

  it("keeps what each of them did", () => {
    const mine = addPiece(paintRoom(base, 0, 3), "out", "banc", [3, 12], SOUTH)!.house;
    const theirs = { ...addPiece(base, "in", "pouf", [4, 4], SOUTH)!.house, roof: 4 };
    const h = merge(mine, theirs);
    expect(h.roof).toBe(4);
    expect(h.rooms[0]!.w).toBe(3);
    expect(h.items.filter((o) => o.k === "pouf").length).toBe(theirs.items.filter((o) => o.k === "pouf").length);
    expect(h.yard.filter((o) => o.k === "banc").length).toBe(mine.yard.filter((o) => o.k === "banc").length);
  });
  it("never makes two of a piece both of them touched", () => {
    const n = base.items.findIndex((o) => movePiece(base, "in", base.items.indexOf(o), [o.x + 1, o.y], SOUTH));
    const o = base.items[n]!;
    const mine = movePiece(base, "in", n, [o.x + 1, o.y], SOUTH)!.house;
    const theirs = { ...base, items: base.items.map((p, i) => (i === n ? { ...p, c: (p.c + 1) % 8 } : p)) };
    expect(count(merge(mine, theirs))).toBe(count(base));
    const away = { ...base, items: base.items.filter((_, i) => i !== n), store: [...base.store, o] };
    expect(count(merge(mine, away))).toBe(count(base));
    expect(count(merge(away, mine))).toBe(count(base));
  });
  it("changes nothing when only one of them did", () => {
    const mine = addPiece(base, "in", "pouf", [4, 4], SOUTH)!.house;
    expect(mergeHouses(base, mine, base, SOUTH)).toBe(mine);
    expect(mergeHouses(base, base, mine, SOUTH)).toBe(mine);
  });
  it("joins their walls too", () => {
    const line = (x: number): Line => ["h", x, 3];
    const mine = setWalls({ ...base, items: [] }, [line(1)], true)!.house;
    const theirs = setWalls({ ...base, items: [] }, [line(2)], true)!.house;
    expect(mergeHouses({ ...base, items: [] }, mine, theirs, SOUTH).walls!.sort()).toEqual(["h,1,3", "h,2,3"]);
  });
});
const paintRoom = (h: House, n: number, w: number): House => ({ ...h, rooms: h.rooms.map((a, i) => (i === n ? { ...a, w } : a)) });
