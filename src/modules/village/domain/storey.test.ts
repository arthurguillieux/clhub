import { describe, expect, it } from "vitest";
import { addPiece, addRoom, dress, mergeHouses, movePiece, removePiece, removeRoom, setRoom, setWalls, tidy } from "./edit";
import { defaultHouse, entryOf, footOf, openRooms, piecesOf, ROOM, stairCells, STAIRS, walling, WELL, type House } from "./house";
import { plantIds } from "./plants";
import { readHouse, readSoundHouse } from "./read";
import { heldAbove, onStorey, soundStorey, upstairs, withStorey } from "./storey";

const GATE: [number, number] = [8, 15];
/** Four rooms in a square, a storey, nothing in it yet. */
const bare = (): House => ({ ...defaultHouse("0b0e1c1a-0000-4000-8000-000000000001", false, 1), lv: 2, items: [], yard: [] });
const ok = <T,>(v: T | null): T => {
  expect(v).not.toBeNull();
  return v!;
};
const withStairs = (at: [number, number] = [1, 3]) => ok(onStorey(false, (h) => addPiece(h, "in", STAIRS, at, GATE))(bare())).house;
const above = (h: House, k: string, at: [number, number]) => ok(onStorey(true, (v) => addPiece(v, "in", k, at, GATE))(h)).house;

describe("the floor above", () => {
  it("comes with the staircase, over the main block, and one walks everywhere from the landing", () => {
    const h = withStairs();
    const v = ok(upstairs(h));
    expect(v.rooms.map((a) => [a.x, a.y])).toEqual([[0, 0], [1, 0], [0, 1], [1, 1]]);
    expect(v.items[0]).toMatchObject({ k: WELL });
    const stairs = h.items.find((o) => o.k === STAIRS)!;
    expect(entryOf(v)).toEqual(stairCells(stairs).at(-1));
    expect(openRooms(v)).toBe(4);
    expect(readSoundHouse(JSON.parse(JSON.stringify(h)), GATE)).toEqual(h);
  });
  it("needs a storey, and only one staircase", () => {
    expect(addPiece({ ...bare(), lv: 1 }, "in", STAIRS, [1, 3], GATE)).toBeNull();
    expect(addPiece(withStairs(), "in", STAIRS, [8, 8], GATE)).toBeNull();
    expect(onStorey(true, (v) => addPiece(v, "in", STAIRS, [8, 8], GATE))(withStairs())).toBeNull();
  });
  it("keeps free the cell in front of the first step", () => {
    const h = withStairs();
    const [x, y] = footOf(h.items.find((o) => o.k === STAIRS)!);
    const { house, at } = ok(addPiece(h, "in", "pouf", [x + 0.5, y + 0.5], GATE));
    expect([house.items[at!]!.x, house.items[at!]!.y]).not.toEqual([x, y]);
  });
  it("is furnished and changed like the rest, without touching what is below", () => {
    const h = above(withStairs(), "canape", [9, 9]);
    expect(h.items).toHaveLength(1);
    expect(heldAbove(h)).toBe(1);
    const turned = ok(onStorey(true, (v) => setRoom(v, 3, "salon", GATE))(h)).house;
    expect(turned.top!.rooms[3]!.t).toBe("salon");
    expect(turned.rooms).toEqual(h.rooms);
    expect(soundStorey(turned)).toBe(true);
  });
  it("follows the staircase; its well can't be moved nor put away from there", () => {
    const h = withStairs();
    expect(onStorey(true, (v) => movePiece(v, "in", 0, [7, 7], GATE))(h)).toBeNull();
    expect(onStorey(true, (v) => removePiece(v, "in", 0))(h)).toBeNull();
    expect(onStorey(true, (v) => tidy(v, "in"))(h)).toBeNull();
    const moved = ok(onStorey(false, (g) => movePiece(g, "in", 0, [8, 1], GATE))(above(h, "lit", [10, 3]))).house;
    expect(moved.top!.items[0]).toMatchObject({ x: moved.items[0]!.x, y: moved.items[0]!.y });
    expect(piecesOf(moved).some((o) => o.k === "lit") || moved.store.some((o) => o.k === "lit")).toBe(true);
    expect(soundStorey(moved)).toBe(true);
  });
  it("loses nothing without its staircase, nor with one storey: all is put away, and comes back upstairs", () => {
    const h = above(above(withStairs(), "lit", [10, 3]), "monstera", [8, 9]);
    for (const gone of [ok(onStorey(false, (g) => removePiece(g, "in", 0))(h)), ok(onStorey(false, (g) => dress(g, { lv: 1 }))(h))]) {
      expect(gone.house.store.filter((o) => o.u).map((o) => o.k)).toEqual(["lit", "monstera"]);
      expect(gone.note).toContain("2 meubles de l'étage");
      expect(upstairs(gone.house)).toBeNull();
      expect(gone.house.items.some((o) => o.k === STAIRS)).toBe(false);
      expect(readSoundHouse(JSON.parse(JSON.stringify(gone.house)), GATE)).toEqual(gone.house);
    }
  });
  it("follows the plan of the house: rooms added to the west, rooms taken down", () => {
    const h = above(withStairs(), "lit", [10, 3]);
    const more = ok(onStorey(false, (g) => addRoom(g, -1, 0, GATE))(h)).house;
    expect(soundStorey(more)).toBe(true);
    expect(more.top!.items[0]).toMatchObject({ x: more.items[0]!.x, y: more.items[0]!.y });
    expect(more.top!.items.find((o) => o.k === "lit")!.x).toBe(h.top!.items.find((o) => o.k === "lit")!.x + ROOM);
    const less = ok(onStorey(false, (g) => removeRoom(g, 3, GATE))(h)).house;
    expect(less.top!.rooms.length).toBeLessThan(4);
    expect(soundStorey(less)).toBe(true);
    expect([...less.top!.items, ...less.store].some((o) => o.k === "lit")).toBe(true);
  });
  it("has no wall across the well, and none can be built there", () => {
    // Two living rooms below, bedrooms above: the staircase goes from one to the other.
    const open: House = { ...bare(), rooms: bare().rooms.map((a) => ({ ...a, t: "salon" as const })) };
    const h = ok(onStorey(false, (g) => addPiece(g, "in", STAIRS, [2.5, 6], GATE))(open)).house;
    const v = ok(upstairs(h));
    const [x, y] = [h.items[0]!.x, h.items[0]!.y];
    const lines = [1, 2, 3].map((n) => ["h", x, y + n] as ["h", number, number]);
    expect(lines.some((l) => walling(v)(l))).toBe(false);
    expect(ok(setWalls(v, lines, true)).house).toBe(v);
  });
  it("is put right again when an older page moved the staircase alone", () => {
    const h = above(withStairs(), "lit", [10, 3]);
    const old = { ...h, items: h.items.map((o) => ({ ...o, x: o.x + 1 })) };
    const read = readHouse(JSON.parse(JSON.stringify(old)))!;
    expect(read.top!.items[0]!.x).toBe(old.items[0]!.x);
    expect(withStorey(read)).toBe(read);
  });
  it("keeps what two people did at once, one below, the other above", () => {
    const base = withStairs();
    const mine = above(base, "lit", [10, 3]);
    const theirs = ok(onStorey(false, (g) => addPiece(g, "in", "canape", [9, 9], GATE))(base)).house;
    const both = mergeHouses(base, mine, theirs, GATE);
    expect(both.items.map((o) => o.k)).toEqual([STAIRS, "canape"]);
    expect(both.top!.items.map((o) => o.k)).toEqual([WELL, "lit"]);
    expect(soundStorey(both)).toBe(true);
  });
  it("tells its plants from those below", () => {
    const h = above(ok(onStorey(false, (g) => addPiece(g, "in", "monstera", [9, 9], GATE))(withStairs())).house, "monstera", [9, 9]);
    expect(plantIds(h)).toEqual(["monstera#0", "monstera#u0"]);
  });
});
