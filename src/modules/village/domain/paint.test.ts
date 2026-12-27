import { describe, expect, it } from "vitest";
import { mergeHouses, setRoom, setWalls } from "./edit";
import { FLOORS, INSIDE_COLORS, INSIDE_NAMES, soundHouse, type House, type Line } from "./house";
import { allCells, areaOf, facesOf, floorAt, paintFloor, paintWalls, wallAt } from "./paint";
import { readHouse } from "./read";

const GATE: [number, number] = [8, 15];
const two = (): House => ({ rooms: [{ x: 0, y: 0, t: "salon", w: 0, f: 0 }, { x: 1, y: 0, t: "chambre", w: 1, f: 2 }], items: [], yard: [], store: [], ystore: [], dogs: [], clad: 0, wall: 0, fr: 0, win: 0, lv: 1, roof: 0, sh: 0, fence: 0, hx: 4, hy: 4, hr: 0 });
const column = (x: number, ys: number[]): Line[] => ys.map((y) => ["v", x, y]);
const all = [0, 1, 2, 3, 4, 5];

describe("a room, as one sees it", () => {
  it("stops at its door", () => {
    expect(areaOf(two(), [0, 0])).toHaveLength(36);
    expect(areaOf(two(), [6, 3])).toHaveLength(36);
    expect(areaOf(two(), [30, 3])).toEqual([]);
  });
  it("follows the walls one has moved, not the plan", () => {
    // The wall between the two rooms goes three cells to the west, with a door at its end.
    const open = setWalls(two(), column(6, all), false)!.house;
    expect(areaOf(open, [0, 0])).toHaveLength(72);
    const moved = setWalls(open, column(3, [0, 1, 2, 3, 4]), true)!.house;
    expect(areaOf(moved, [0, 0])).toHaveLength(18);
    expect(areaOf(moved, [4, 5])).toHaveLength(54);
  });
  it("isn't cut where a wall is only begun", () => {
    const h = setWalls(two(), column(3, [0, 1, 2]), true)!.house;
    expect(areaOf(h, [0, 0])).toHaveLength(36);
  });
  it("goes on along a corridor, past the walls that end on it", () => {
    // Two cells high along the north; under it, two rooms side by side.
    const rows: Line[] = [0, 2, 3, 5].map((x) => ["h", x, 2]);
    const h = setWalls(setWalls(two(), rows, true)!.house, column(3, [2, 3, 4, 5]), true)!.house;
    const corridor = areaOf(h, [0, 0]).map(String);
    expect(corridor).toContain("5,1");
    expect(corridor).not.toContain("0,3");
    expect(areaOf(h, [0, 3]).map(String)).not.toContain("4,3");
  });
});

describe("painting", () => {
  it("fills a room, and says it in one word when it is all the same", () => {
    const h = paintFloor(two(), areaOf(two(), [0, 0]), 12);
    expect(h.rooms[0]).toEqual({ x: 0, y: 0, t: "salon", w: 0, f: 12 });
    expect(h.rooms[1]).toEqual(two().rooms[1]);
    expect(paintFloor(h, areaOf(h, [0, 0]), 12)).toBe(h);
  });
  it("keeps each cell, and each side of a wall", () => {
    const h = paintWalls(paintFloor(two(), [[2, 3]], 17), [[5, 0, "e"]], 11);
    expect(floorAt(h, [2, 3])).toBe(17);
    expect(floorAt(h, [2, 4])).toBe(0);
    expect(wallAt(h, [5, 0, "e"])).toBe(11);
    expect(wallAt(h, [6, 0, "w"])).toBe(1);
    expect(readHouse(JSON.parse(JSON.stringify(h)))).toEqual(h);
    expect(soundHouse(h, GATE)).toBe(true);
    // Painted back: nothing special left.
    expect(paintWalls(paintFloor(h, [[2, 3]], 0), [[5, 0, "e"]], 0).rooms).toEqual(two().rooms);
  });
  it("a bathroom is tiled until its floor is chosen", () => {
    const bath = setRoom(two(), 0, "bain", GATE)!.house;
    expect(FLOORS[floorAt(bath, [0, 0])]!.of).toBe("tiles");
    const wood = paintFloor(bath, allCells(bath), 0);
    expect(FLOORS[floorAt(wood, [0, 0])]!.of).toBe("wood");
    expect(floorAt(readHouse(JSON.parse(JSON.stringify(wood)))!, [3, 3])).toBe(0);
  });
  it("refuses a colour that doesn't exist", () => {
    expect(paintFloor(two(), [[0, 0]], FLOORS.length)).toEqual(two());
    const h = paintWalls(two(), [[0, 0, "n"]], INSIDE_COLORS.length - 1);
    expect(readHouse({ ...h, rooms: [{ ...h.rooms[0], ws: "z".repeat(144) }] })).toBeNull();
    expect(readHouse({ ...h, rooms: [{ ...h.rooms[0], fs: "00" }] })).toBeNull();
  });
  it("two people painting the same room both see their work", () => {
    const base = two();
    const mine = paintFloor(base, [[0, 0]], 5);
    const theirs = paintWalls(paintFloor(base, [[1, 1]], 3), facesOf(areaOf(base, [0, 0])), 7);
    const h = mergeHouses(base, mine, theirs, GATE);
    expect([floorAt(h, [0, 0]), floorAt(h, [1, 1]), floorAt(h, [2, 2]), h.rooms[0]!.w]).toEqual([5, 3, 0, 7]);
  });
  it("every colour has its name", () => {
    expect(INSIDE_NAMES).toHaveLength(INSIDE_COLORS.length);
    expect(new Set(INSIDE_NAMES).size).toBe(INSIDE_NAMES.length);
    expect(Math.max(FLOORS.length, INSIDE_COLORS.length)).toBeLessThanOrEqual(36);
  });
});
