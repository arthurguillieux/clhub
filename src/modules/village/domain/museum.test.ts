import { describe, expect, it } from "vitest";
import { frameSize, HALL, HALLS, HOLDS, HOOKS, isDay, placeFor, roomOfHall, roomsOf, type Work } from "./museum";

const work = (n: number, day: string, place = "souvenirs"): Work => ({ id: `w${String(n).padStart(3, "0")}`, title: `n° ${n}`, by: null, hungBy: "Lou", mine: false, removable: false, day, place, ratio: 1, words: 0 });

describe("the museum", () => {
  it("has every hall before anything hangs", () => {
    expect(roomsOf([], "2026-12-26").map((r) => r.id)).toEqual(["origins", "minecraft", "dessins", "souvenirs"]);
    // Before the page has asked for anything, too.
    expect(roomsOf([], "")).toHaveLength(HALLS.length);
  });
  it("opens another room in the same hall when one is full; the hall is entered by the last", () => {
    const rooms = roomsOf([...Array.from({ length: HOLDS + 2 }, (_, i) => work(i, "2026-05-02", "dessins")), work(90, "1994-07-14", "origins")], "2026-12-26");
    expect(rooms.map((r) => [r.id, r.hall, r.works.length])).toEqual([["origins", "origins", 1], ["minecraft", "minecraft", 0], ["dessins", "dessins", HOLDS], ["dessins:2", "dessins", 2], ["souvenirs", "souvenirs", 0]]);
    expect([roomOfHall(rooms, "dessins"), roomOfHall(rooms, "souvenirs")]).toEqual([3, 4]);
    expect(rooms[3]!.name).toBe("Dessins d'enfants, salle 2");
  });
  it("puts what was hung by year among the souvenirs, the oldest first", () => {
    const [last] = roomsOf([work(1, "2026-05-02", "2026"), work(2, "2019-05-02", "2019")], "2026-12-26").slice(-1);
    expect([last!.id, last!.works.map((x) => x.id)]).toEqual(["souvenirs", ["w002", "w001"]]);
  });
  it("opens an exhibition on its day, after the souvenirs, and keeps its room", () => {
    const works = [work(1, "2026-12-31", "nouvel-an-2027")];
    expect(roomsOf([], "2026-12-30").some((r) => r.place === "nouvel-an-2027")).toBe(false);
    for (const day of ["2026-12-31", "2027-06-01"]) expect(roomsOf(works, day).at(-1)).toMatchObject({ place: "nouvel-an-2027", hall: "souvenirs", works });
  });
  it("hangs in a hall or in an open exhibition, else among the souvenirs", () => {
    expect(placeFor("nouvel-an-2027", "2026-12-30")).toBe("souvenirs");
    expect(placeFor("nouvel-an-2027", "2027-01-01")).toBe("nouvel-an-2027");
    expect(["origins", "1999", ""].map((p) => placeFor(p, "2027-01-01"))).toEqual(["origins", "souvenirs", "souvenirs"]);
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
