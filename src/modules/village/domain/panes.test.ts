import { describe, expect, it } from "vitest";
import { mergeHouses } from "./edit";
import { defaultHouse, ROOM, roomAt, type House } from "./house";
import type { Face } from "./paint";
import { firstPanes, outer, paneAt, panesMoved, paneShift, touchPane } from "./panes";
import { readHouse } from "./read";

const bare = (): House => ({ ...defaultHouse("h", false, 0), items: [], win: 0 });
const touch = (h: House, f: Face) => touchPane(h, f)!;
/** A room and one of its outer walls to the north. */
const north = (h: House) => h.rooms.find((a) => outer(h, a, "n"))!;
const at = (h: House, j: number): Face => [north(h).x * ROOM + j, north(h).y * ROOM, "n"];
const seen = (h: House) => paneAt(h, north(h), "n");

describe("the windows of a home", () => {
  it("come where the wall is touched, and go when they are touched themselves", () => {
    const h = bare();
    expect(seen(h)).toBe(2);
    const left = touch(h, at(h, 0)).house;
    expect(seen(left)).toBe(0);
    const right = touch(left, at(h, 5)).house;
    expect(seen(right)).toBe(4);
    const none = touch(right, at(h, 4)).house;
    expect(seen(none)).toBeNull();
    expect(seen(touch(none, at(h, 3)).house)).toBe(3);
    expect(panesMoved(none)).toBe(true);
    expect(firstPanes(none).house.rooms).toEqual(h.rooms);
  });
  it("are kept, and refused when they make no sense", () => {
    const h = touch(bare(), at(bare(), 0)).house;
    expect(readHouse(JSON.parse(JSON.stringify(h)))!.rooms).toEqual(h.rooms);
    expect(readHouse({ ...h, rooms: h.rooms.map((a) => ({ ...a, wn: "9..." })) })).toBeNull();
  });
  it("leave the walls between two rooms alone, and the bay windows as they are", () => {
    const h = bare();
    const inner = h.rooms.find((a) => roomAt(h, a.x + 1, a.y));
    if (inner) expect(touchPane(h, [inner.x * ROOM + 5, inner.y * ROOM, "e"])).toBeNull();
    const a = h.rooms.find((r) => outer(h, r, "s"))!;
    const bays = { ...h, win: 2 };
    const said = touch(bays, [a.x * ROOM + 4, a.y * ROOM + 5, "s"]);
    expect(said.house).toBe(bays);
    expect(said.note).toMatch(/baies/);
  });
  it("take their curtains along", () => {
    const h = bare();
    const a = north(h);
    const hung: House = { ...h, items: [{ k: "rideaux", x: a.x * ROOM + 2, y: a.y * ROOM, c: 0, r: 0 }] };
    expect(touch(hung, at(h, 2)).house).toBe(hung);
    const moved = touch(hung, at(h, 0)).house;
    expect(moved.items[0]!.x).toBe(a.x * ROOM);
    expect(seen(moved)).toBe(0);
  });
  it("never hide behind what hangs there", () => {
    const h = bare();
    const a = north(h);
    const hung: House = { ...h, items: [{ k: "miroir", x: a.x * ROOM, y: a.y * ROOM, c: 0, r: 0 }] };
    const j = seen(touch(hung, at(h, 1)).house)!;
    expect(j).toBeGreaterThan(0);
  });
  it("of two people decorating at once are both kept", () => {
    const h = bare();
    const a = north(h);
    const west = h.rooms.find((r) => outer(h, r, "w"))!;
    const mine = touch(h, at(h, 0)).house;
    const theirs = touch(h, [west.x * ROOM, west.y * ROOM + 5, "w"]).house;
    const both = mergeHouses(h, mine, theirs, [0, 0]);
    const all = "house" in both ? (both as { house: House }).house : (both as House);
    expect(paneAt(all, roomAt(all, a.x, a.y)!, "n")).toBe(0);
    expect(paneAt(all, roomAt(all, west.x, west.y)!, "w")).toBe(4);
  });
  it("stay on their wall and beside the door, seen from the street", () => {
    for (const w of [0.62, 0.8, 1.4])
      for (const side of ["n", "e", "s", "w"] as const)
        for (const k of [0, 1, 2, 3, 4]) {
          const off = paneShift({ wn: String(k).repeat(4) }, side, w)!;
          expect(Math.abs(off) + w / 2).toBeLessThanOrEqual(1);
          expect(paneShift({ wn: String(k).repeat(4) }, side, 0.62, true)! - 0.31).toBeGreaterThan(-0.12);
        }
    expect(paneShift({}, "s", 0.8)).toBe(0);
    expect(paneShift({ wn: "--..", }, "n", 0.8)).toBeNull();
  });
});
