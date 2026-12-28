import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CORNERS, FURNITURE_PLACES } from "../ui/places";
import { besideChair, blockedIn, isRoom, ORDERS, ROOMS } from "./rooms";
import { spotFrom } from "./spot";
import { SHOPS } from "./square";
import { LAB_DOOR, onPlatform, stationBlocks } from "./train";

const ONE_BY_ONE = new Set(["chat"]);
describe.each(Object.entries(ROOMS))("%s", (key, room) => {
  // The furniture as the engine counts it: all of it one cell here, but for what is flat or wide.
  const wide = room.items.flatMap((o) => (o.k === "chem" ? [[o.x, o.y], [o.x + 1, o.y]] : ONE_BY_ONE.has(o.k) ? [] : [[o.x, o.y]])).map(String);
  const shut = new Set([...blockedIn(room), ...wide]);
  const open = new Set<string>([String(room.exit)]);
  for (const c of open) {
    const [x, y] = c.split(",").map(Number) as [number, number];
    for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) if (u >= 0 && v >= 0 && u < room.w && v < room.h && !shut.has(`${u},${v}`)) open.add(`${u},${v}`);
  }

  it("lets one walk up to everything, sit on every chair and be served", () => {
    expect(open.has(String(room.counter.at))).toBe(true);
    for (const t of room.things) expect(open.has(String(t.at)), t.k).toBe(true);
    for (const c of room.chairs) expect(besideChair(c).some((q) => open.has(String(q))), `${c.x},${c.y}`).toBe(true);
  });
  it("puts nothing twice on the same cell", () => {
    const all = [...blockedIn(room), ...wide];
    expect(all.filter((c, i) => all.indexOf(c) !== i)).toEqual([]);
  });
  it("opens something that exists", () => {
    for (const t of room.things) {
      if (t.says) expect(new Set(t.says).size, t.k).toBe(t.says.length);
      else if (t.open) expect(CORNERS[t.open] ?? FURNITURE_PLACES[t.open], t.k).toBeTruthy();
      else expect(existsSync(`src/app/(club)${t.href}/page.tsx`), t.href).toBe(true);
    }
    if (room.counter.card) expect(CORNERS[key]).toBeTruthy();
  });
  it("has its door on the square or at the station, and is a place where one can be seen", () => {
    expect(isRoom(key)).toBe(true);
    if (key === "labo") expect(onPlatform(LAB_DOOR[0] + 0.5, LAB_DOOR[1] + 0.5) && !stationBlocks().includes(String(LAB_DOOR))).toBe(true);
    else expect(SHOPS[key as "the"].n).toBe(room.n);
    expect(spotFrom({ s: `salle:${key}`, x: 1, y: 1, a: 0, up: 0, pose: null })?.s).toBe(`salle:${key}`);
    expect(new Set(ORDERS[key as "the"].map((o) => o.n)).size).toBeGreaterThan(4);
  });
});
