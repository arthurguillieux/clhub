import { describe, expect, it } from "vitest";
import { bigSteps, changeLife, newLife, readLife, restartLife, setCount, setStart, undoLife } from "./life";

describe("the life counter", () => {
  it("starts everyone at the same total", () => {
    const s = newLife(40);
    expect(s.life).toEqual([40, 40, 40, 40]);
    expect(s.count).toBe(2);
  });

  it("changes a total, never below 0, and undoes exactly what was applied", () => {
    let s = newLife(20);
    s = changeLife(s, 0, -5);
    s = changeLife(s, 0, -30); // only 15 were left
    expect(s.life[0]).toBe(0);
    expect(s.history.at(-1)).toEqual({ i: 0, d: -15 });
    s = undoLife(s);
    expect(s.life[0]).toBe(15);
    s = undoLife(s);
    expect(s.life[0]).toBe(20);
    expect(undoLife(s)).toBe(s);
  });

  it("a player at 0 can be brought back, and a change that moves nothing is not recorded", () => {
    let s = changeLife(newLife(5), 1, -9);
    expect(s.life[1]).toBe(0);
    expect(changeLife(s, 1, -1)).toBe(s);
    s = changeLife(s, 1, 1);
    expect(s.life[1]).toBe(1);
  });

  it("restart and a new start put everyone back, and forget the history", () => {
    let s = changeLife(newLife(20), 0, -3);
    expect(restartLife(s)).toMatchObject({ life: [20, 20, 20, 20], history: [] });
    s = setStart(s, 8000);
    expect(s).toMatchObject({ start: 8000, life: [8000, 8000, 8000, 8000], history: [] });
    expect(setStart(s, 0).start).toBe(1);
  });

  it("big steps depend on the start, and the number of players stays within 1 to 4", () => {
    expect(bigSteps(20)).toEqual([5]);
    expect(bigSteps(8000)).toEqual([100, 1000]);
    expect(setCount(newLife(), 9).count).toBe(4);
    expect(setCount(newLife(), 0).count).toBe(1);
  });

  it("reads back what was kept, and distrusts the rest", () => {
    expect(readLife(null)).toEqual(newLife());
    expect(readLife("x")).toEqual(newLife());
    const s = readLife({ start: 40, count: 3, names: ["Ana", 5], colors: ["rose", "zzz"], life: [12, "x", 3], history: [{ i: 0, d: -2 }, { i: 9, d: 1 }, 4] });
    expect(s).toMatchObject({ start: 40, count: 3 });
    expect(s.names.slice(0, 3)).toEqual(["Ana", "Joueur 2", "Joueur 3"]);
    expect(s.colors.slice(0, 2)).toEqual(["rose", "rouge"]);
    expect(s.life).toEqual([12, 40, 3, 40]);
    expect(s.history).toEqual([{ i: 0, d: -2 }]);
  });
});
