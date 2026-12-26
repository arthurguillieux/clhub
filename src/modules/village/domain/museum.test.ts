import { describe, expect, it } from "vitest";
import { entrance, frameSize, HALL, HOLDS, HOOKS, isDay, placeFor, roomsOf, type Work } from "./museum";

const work = (n: number, day: string, place = day.slice(0, 4)): Work => ({ id: `w${String(n).padStart(3, "0")}`, title: `n° ${n}`, by: null, hungBy: "Lou", mine: false, removable: false, day, place, ratio: 1, words: 0 });

describe("the museum", () => {
  it("has a room for this year before anything hangs", () => {
    expect(roomsOf([], "2026-12-26").map((r) => r.id)).toEqual(["2026"]);
  });
  it("opens another room when one is full, and one per year, in order", () => {
    const works = [...Array.from({ length: HOLDS + 2 }, (_, i) => work(i, "2026-05-02")), work(90, "2019-07-14")];
    const rooms = roomsOf(works, "2026-12-26");
    expect(rooms.map((r) => [r.id, r.works.length])).toEqual([["2019", 1], ["2026", HOLDS], ["2026:2", 2]]);
    expect(entrance(rooms, "2026-12-26")).toBe(2);
  });
  it("enters by the exhibition while it lasts, and keeps its room afterwards", () => {
    const works = [work(1, "2026-12-31", "nouvel-an-2027")];
    expect(roomsOf([], "2026-12-30").some((r) => r.place === "nouvel-an-2027")).toBe(false);
    const rooms = roomsOf(works, "2027-01-01");
    expect(rooms.map((r) => r.place)).toEqual(["nouvel-an-2027", "2027"]);
    expect(entrance(rooms, "2027-01-01")).toBe(0);
    expect(entrance(roomsOf(works, "2027-02-15"), "2027-02-15")).toBe(1);
  });
  it("hangs in an exhibition only once it is open, else in the year of the picture", () => {
    expect(placeFor("nouvel-an-2027", "2026-12-31", "2026-12-30")).toBe("2026");
    expect(placeFor("nouvel-an-2027", "2026-12-31", "2027-01-01")).toBe("nouvel-an-2027");
    expect(placeFor("1999", "2024-02-03", "2027-01-01")).toBe("2024");
  });
  it("has a hook for each work and one for the next, none on another", () => {
    expect(HOOKS).toHaveLength(HOLDS + 1);
    for (const [i, a] of HOOKS.entries()) {
      expect(a.x <= HALL.w - 1 && a.y <= HALL.h - 1).toBe(true);
      for (const b of HOOKS.slice(0, i)) if (a.left === b.left) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2.6);
    }
    for (const r of [0.2, 0.75, 1, 1.5, 9]) {
      const [w, h] = frameSize(r);
      expect(w <= 2.501 && h <= 2.351).toBe(true);
    }
  });
  it("knows a real day", () => {
    expect(["2026-02-30", "2026-2-3", "", null, "2024-02-29"].map(isDay)).toEqual([false, false, false, false, true]);
  });
});
