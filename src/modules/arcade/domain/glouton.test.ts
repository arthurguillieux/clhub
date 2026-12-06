import { describe, expect, it } from "vitest";
import { PLAYER_MS, SIZE, START_FREEZE, advance, buildWalls, dropTable, key, newGame, newLevel, pathStep, respawn, want, type GloutonState } from "./glouton";

const rand = () => 0.3;
/** Runs the clock past the opening pause. */
const ready = (s: GloutonState): GloutonState => advance(s, START_FREEZE, rand);
/** The glutton's start with the tiles on both sides carved, so a test never depends on the maze's luck. */
const carved = (s: GloutonState): GloutonState => ({ ...s, walls: s.walls.map((r, y) => r.map((w, x) => (y === s.player.y && Math.abs(x - s.player.x) <= 3 ? false : w))) });

describe("le glouton", () => {
  it("builds a maze where every floor tile can be reached, for several levels", () => {
    for (let level = 1; level <= 8; level++) {
      const walls = buildWalls(level);
      const floors: [number, number][] = [];
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (!walls[y]![x]) floors.push([x, y]);
      const seen = new Set([key(1, 1)]);
      const q: [number, number][] = [[1, 1]];
      while (q.length) {
        const [x, y] = q.shift()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const k = key(x + dx, y + dy);
          if (!walls[y + dy]![x + dx] && !seen.has(k)) {
            seen.add(k);
            q.push([x + dx, y + dy]);
          }
        }
      }
      expect(seen.size).toBe(floors.length);
      // the outer ring stays wall, and the start and the doors are floor
      expect(walls[0]!.every(Boolean)).toBe(true);
      expect(walls[17]![9]).toBe(false);
      expect(walls[1]![1] || walls[1]![17] || walls[17]![1]).toBe(false);
    }
  });

  it("is the same maze for the same level, a different one for the next", () => {
    expect(buildWalls(3)).toEqual(buildWalls(3));
    expect(buildWalls(3)).not.toEqual(buildWalls(4));
  });

  it("starts with a pause, then eats crumbs for 10 points each", () => {
    let s = newGame();
    expect(s.crumbs.size).toBeGreaterThan(100);
    const before = s.crumbs.size;
    s = advance(s, 100, rand);
    expect(s.player.x).toBe(9); // frozen
    s = ready(s);
    // go whichever way is open
    for (const d of ["left", "right", "up"] as const) {
      const t = advance(want(s, d), PLAYER_MS, rand);
      if (t.player.x !== s.player.x || t.player.y !== s.player.y) {
        s = t;
        break;
      }
    }
    expect(s.score).toBeGreaterThanOrEqual(10);
    expect(s.crumbs.size).toBeLessThan(before);
  });

  it("loses a life when a guest catches him, then game over at zero", () => {
    let s = carved(ready(newGame()));
    s = { ...s, guests: s.guests.map((g, i) => (i === 0 ? { ...g, x: s.player.x - 1, y: s.player.y } : g)), player: { ...s.player, dir: "left", want: "left" } };
    const hit = advance(s, PLAYER_MS, rand);
    expect(hit.status).toBe("dead");
    expect(hit.lives).toBe(2);
    const back = respawn(hit);
    expect(back.status).toBe("playing");
    expect(back.player).toMatchObject({ x: 9, y: 17 });
    expect(advance({ ...s, lives: 1 }, PLAYER_MS, rand).status).toBe("over");
  });

  it("a pie stuns the guests, and a stunned one can be eaten for 200", () => {
    let s = carved(ready(newGame()));
    const p = s.player;
    // put a pie right in front, a stunned guest right behind it
    const ahead = { x: p.x - 1, y: p.y, dir: "left" as const };
    s = { ...s, pies: new Set([key(ahead.x, ahead.y)]), crumbs: new Set([key(1, 1)]), player: { ...p, dir: ahead.dir, want: ahead.dir } };
    s = advance(s, PLAYER_MS, rand);
    expect(s.guests.every((g) => g.stun > 0)).toBe(true);
    expect(s.score).toBe(50);
    const g0 = { ...s.guests[0]!, x: s.player.x - 1, y: s.player.y };
    s = { ...s, guests: [g0, ...s.guests.slice(1)] };
    s = advance(s, PLAYER_MS, rand);
    expect(s.score).toBe(250);
    expect(s.guests[0]!.away).toBeGreaterThan(0);
  });

  it("a table blocks the corridor behind him, and the guests' path around it", () => {
    let s = ready(newGame());
    s = { ...s, guests: s.guests.map((g) => ({ ...g, away: 99999 })) };
    const t = dropTable({ ...s, player: { ...s.player, dir: "up", want: "up" } });
    // behind an upward-facing glutton at the bottom is the wall, so nothing is dropped
    expect(t.tables).toHaveLength(0);
    const t2 = dropTable({ ...s, player: { ...s.player, x: 9, y: 9, dir: "right", want: "right" }, walls: s.walls.map((r, y) => r.map((w, x) => (y === 9 && x === 8 ? false : w))) });
    expect(t2.tables).toHaveLength(1);
    expect(t2.tablesLeft).toBe(2);
    expect(pathStep(t2, { x: 7, y: 9 }, { x: 9, y: 9 })).not.toBe("right");
  });

  it("clearing the buffet opens the next level with the score and lives kept", () => {
    let s = ready(newGame());
    s = carved({ ...s, crumbs: new Set(), pies: new Set([key(s.player.x - 1, s.player.y)]), score: 500 });
    s = advance(want(s, "left"), PLAYER_MS, rand);
    expect(s.level).toBe(2);
    expect(s.score).toBe(500 + 50 + 100);
    expect(s.lives).toBe(3);
    expect(newLevel(2).level).toBe(2);
  });
});
