import { describe, expect, it } from "vitest";
import { BOARDING_MS, CROSSING, DOORSTEP, gone, LEAVES_MS, lineAt, lociAt, onPlatform, phaseAt, PITCH, PLACES, ROUTES, SCALE, speedAt, stationBlocks, TRACK, tripMs, type Route, type RouteKey } from "./train";
import { FOOTSTEPS, SOUVENIRS } from "./souvenirs";
import { WALKS, WILD } from "./wild";

const routes = Object.entries(ROUTES) as [RouteKey, Route][];

describe("the little train", () => {
  it("goes from one moment to the next, and comes home", () => {
    for (const [k, r] of routes) {
      expect(phaseAt(-1, k)).toBe("boards");
      expect(phaseAt(0, k)).toBe("leaves");
      expect(phaseAt(LEAVES_MS, k)).toBe("rides");
      expect(phaseAt(LEAVES_MS + r.ms, k)).toBe("returns");
      expect(phaseAt(tripMs(k), k)).toBe("home");
    }
    expect(BOARDING_MS).toBe(20_000);
  });
  it("never goes backwards, and its speed says how far it goes", () => {
    for (const [k, r] of routes) {
      expect(r.pace.at(-1)![0] * 1000).toBe(r.ms);
      let sum = 0;
      for (let t = 0; t < r.ms / 1000; t += 0.01) sum += speedAt(k, t + 0.005) * 0.01;
      expect(gone(k, r.ms / 1000)).toBeCloseTo(sum, 0);
      for (let t = 0; t < r.ms / 1000; t += 0.25) expect(gone(k, t + 0.25)).toBeGreaterThan(gone(k, t));
    }
  });
  it("lets every line be read before the next one, whichever is drawn", () => {
    for (const [k, r] of routes)
      r.lines.forEach((line, i) => {
        const next = r.lines[i + 1]?.t ?? r.ms / 1000;
        expect(next, line.says[0]).toBeGreaterThan(line.t);
        for (const text of line.says) expect(Math.min(next - line.t, 2.2 + text.length * 0.055), text).toBeGreaterThan(Math.min(3.4, text.length / 28));
        for (let seed = 0; seed < 60; seed++) expect(line.says).toContain(lineAt(k, seed, line.t + 0.1));
      });
    expect(lineAt("frissons", 3, 0)).toBeNull();
  });
  it("stands at the platform, leaves by the east and comes back by the west", () => {
    expect(lociAt(-5000, "frissons")).toBe(TRACK.stop);
    // All of it is in the tunnel before it is no longer drawn.
    const length = 3 * PITCH * SCALE;
    expect(lociAt(LEAVES_MS - 1, "frissons")! - length).toBeGreaterThan(TRACK.x1);
    expect(lociAt(LEAVES_MS + 1000, "frissons")).toBeNull();
    const back = LEAVES_MS + ROUTES.frissons.ms;
    expect(lociAt(back, "frissons")! + 3.7 * SCALE).toBeLessThan(TRACK.x0 + 0.5);
    expect(lociAt(tripMs("frissons") - 1, "frissons")).toBeCloseTo(TRACK.stop, 2);
  });
});

describe("the station", () => {
  const blocked = new Set(stationBlocks());
  it("can be reached on foot, and one gets on and off from its platform", () => {
    const free = (x: number, y: number) => x >= WILD.x0 && y >= WILD.y0 && y < -30 && x < WILD.x1 && !blocked.has(`${x},${y}`);
    const start = [-3, -36];
    const seen = new Set([start + ""]);
    for (const list = [start]; list.length; ) {
      const [x, y] = list.pop() as [number, number];
      for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const)
        if (free(u, v) && !seen.has(`${u},${v}`)) {
          seen.add(`${u},${v}`);
          list.push([u, v]);
        }
    }
    for (let seat = 0; seat < PLACES; seat++) {
      const [x, y] = DOORSTEP(seat);
      expect(seen.has(`${x},${y}`), `${x},${y}`).toBe(true);
      expect(onPlatform(x + 0.5, y + 0.5)).toBe(true);
    }
    expect(new Set(Array.from({ length: PLACES }, (_, seat) => DOORSTEP(seat).join())).size).toBe(PLACES);
  });
  it("leaves the paths and what lies in the snow within reach", () => {
    for (const [x, y] of WALKS.flat()) expect(blocked.has(`${Math.floor(x)},${Math.floor(y)}`), `${x},${y}`).toBe(false);
    for (const [x, y] of FOOTSTEPS) expect(blocked.has(`${Math.floor(x)},${Math.floor(y)}`)).toBe(false);
    for (const { lies, k } of SOUVENIRS) if (lies?.scene === "village") expect(blocked.has(`${Math.floor(lies.at[0])},${Math.floor(lies.at[1])}`), k).toBe(false);
    expect(CROSSING.x1).toBeGreaterThan(CROSSING.x0);
  });
});
