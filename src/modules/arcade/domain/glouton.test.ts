import { describe, expect, it } from "vitest";
import { BONUS_POINTS, COLS, CONTACT_MS, PLAYER_MS, ROOMS, ROWS, START, START_FREEZE, advance, dropTable, key, newGame, newLevel, pathStep, respawn, want, type GloutonState } from "./glouton";

const rand = () => 0.3;
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Past the opening pause, the spectators already in the room. */
const ready = (s: GloutonState): GloutonState => ({ ...s, freeze: 0, guests: s.guests.map((g) => ({ ...g, away: 0 })) });
/** Nobody around: for what the usher does on his own. */
const alone = (s: GloutonState): GloutonState => ({ ...s, freeze: 0, guests: s.guests.map((g) => ({ ...g, away: 99999 })) });

describe("ça sent le Pathé", () => {
  it("has rooms with no dead end, all reachable, shut all round", () => {
    for (const room of ROOMS) {
      expect(room).toHaveLength(ROWS);
      expect(room.every((l) => l.length === COLS && l.startsWith("#") && l.endsWith("#"))).toBe(true);
      expect(/^#+$/.test(room[0]!) && /^#+$/.test(room[ROWS - 1]!)).toBe(true);
      const floor = (x: number, y: number) => room[y]![x] !== "#";
      const all: [number, number][] = [];
      room.forEach((l, y) => [...l].forEach((_, x) => floor(x, y) && all.push([x, y])));
      for (const [x, y] of all) expect(WAYS.filter(([dx, dy]) => floor(x + dx, y + dy)).length, `dead end ${x},${y}`).toBeGreaterThanOrEqual(2);
      const seen = new Set([key(START.x, START.y)]);
      const q: [number, number][] = [[START.x, START.y]];
      while (q.length) {
        const [x, y] = q.shift()!;
        for (const [dx, dy] of WAYS) {
          if (floor(x + dx, y + dy) && !seen.has(key(x + dx, y + dy))) {
            seen.add(key(x + dx, y + dy));
            q.push([x + dx, y + dy]);
          }
        }
      }
      expect(seen.size).toBe(all.length);
    }
  });

  it("starts with a pause, then picks popcorn up for 10 points each", () => {
    let s = newGame();
    expect(s.crumbs.size).toBeGreaterThan(100);
    s = advance(s, 100, rand);
    expect(s.player.x).toBe(START.x); // frozen
    s = advance(advance(s, START_FREEZE, rand), PLAYER_MS, rand);
    expect(s.player.x).toBe(START.x - 1);
    expect(s.score).toBe(10);
  });

  it("forgives a turn asked just after the junction, and turns back at once", () => {
    // Room 1, along the bottom row: from (6,15) the aisle goes up at (5,14).
    const base = alone(newGame());
    const passed: GloutonState = { ...base, playerAcc: PLAYER_MS * 0.3, player: { x: 4, y: 15, px: 5, py: 15, dir: "left", want: "left" } };
    expect(want(passed, "up").player).toMatchObject({ x: 5, y: 14, dir: "up" });
    expect(want({ ...passed, playerAcc: PLAYER_MS * 0.9 }, "up").player).toMatchObject({ x: 4, y: 15, want: "up" });
    expect(want(passed, "right").player).toMatchObject({ x: 5, y: 15, px: 4, dir: "right" });
  });

  it("picks up what lies on the tile a late turn or a turn back puts him on", () => {
    const base = alone(newGame());
    const passed: GloutonState = { ...base, playerAcc: PLAYER_MS * 0.3, player: { x: 4, y: 15, px: 5, py: 15, dir: "left", want: "left" } };
    // The late turn up lands him on (5,14): its popcorn is his, not left shining behind him.
    expect(passed.crumbs.has(key(5, 14))).toBe(true);
    const turned = want(passed, "up");
    expect(turned.crumbs.has(key(5, 14))).toBe(false);
    expect(turned.score).toBe(passed.score + 10);
    // A turn back onto a tile still holding popcorn (after a respawn, say) picks it up too.
    const back = want({ ...passed, crumbs: new Set([...passed.crumbs, key(5, 15)]) }, "right");
    expect(back.crumbs.has(key(5, 15))).toBe(false);
  });

  it("changes room as soon as nothing is left, with no step to wait for", () => {
    const base = alone(newGame());
    const emptied: GloutonState = { ...base, crumbs: new Set(), pies: new Set() };
    expect(advance(emptied, 16, rand).level).toBe(2);
    // The last piece, picked up by a late turn, ends the room at the next frame.
    const passed: GloutonState = { ...base, crumbs: new Set([key(5, 14)]), pies: new Set(), playerAcc: PLAYER_MS * 0.3, player: { x: 4, y: 15, px: 5, py: 15, dir: "left", want: "left" } };
    const turned = want(passed, "up");
    expect(turned.crumbs.size).toBe(0);
    expect(advance(turned, 16, rand).level).toBe(2);
  });

  it("pays for the golden bucket", () => {
    const base = alone(newGame());
    const s = advance({ ...base, bonus: 5000, crumbs: new Set([key(1, 1)]), player: { x: START.x + 1, y: START.y, px: START.x + 1, py: START.y, dir: "left", want: "left" } }, PLAYER_MS, rand);
    expect(s.score).toBe(BONUS_POINTS);
    expect(s.bonus).toBe(0);
  });

  it("loses a life when a guest catches him, then game over at zero", () => {
    let s = ready(newGame());
    s = { ...s, guests: s.guests.map((g, i) => (i === 0 ? { ...g, x: START.x - 1, y: START.y } : g)) };
    const touching = advance(s, PLAYER_MS, rand);
    expect(touching.status).toBe("playing"); // the sprites have not met yet
    const hit = advance(touching, CONTACT_MS, rand);
    expect(hit.status).toBe("dead");
    expect(hit.lives).toBe(2);
    const back = respawn(hit);
    expect(back.status).toBe("playing");
    expect(back.player).toMatchObject(START);
    expect(advance(advance({ ...s, lives: 1 }, PLAYER_MS, rand), CONTACT_MS, rand).status).toBe("over");
  });

  it("a guest on his tile for only a blink does not catch him: he slips away", () => {
    let s = ready(newGame());
    s = { ...s, guests: s.guests.map((g, i) => (i === 0 ? { ...g, x: START.x - 1, y: START.y } : g)) };
    s = advance(s, PLAYER_MS, rand); // contact begins
    s = advance({ ...s, player: { ...s.player, x: START.x + 1, px: START.x, dir: "right", want: "right" } }, 20, rand);
    expect(s.status).toBe("playing");
    expect(s.touch).toBeNull();
  });

  it("an ice-cream dazzles them; seeing them out pays more each time", () => {
    let s = ready(newGame());
    s = { ...s, pies: new Set([key(START.x - 1, START.y)]), crumbs: new Set([key(1, 1)]) };
    s = advance(s, PLAYER_MS, rand);
    expect(s.guests.every((g) => g.stun > 0)).toBe(true);
    expect(s.score).toBe(50);
    const meetNext = (i: number) => {
      s = { ...s, guests: s.guests.map((g, k) => (k === i ? { ...g, x: s.player.x - 1, y: s.player.y } : g)) };
      s = advance(s, PLAYER_MS, rand);
    };
    meetNext(0);
    expect(s.score).toBe(250);
    meetNext(1);
    expect(s.score).toBe(650);
    expect(s.guests[0]!.away).toBeGreaterThan(0);
  });

  it("the torch bars the aisle behind him, and the spectators go round", () => {
    const s = alone(newGame());
    const t = dropTable({ ...s, player: { x: 6, y: 15, px: 7, py: 15, dir: "left", want: "left" } });
    expect(t.tables).toMatchObject([{ x: 7, y: 15 }]);
    expect(t.tablesLeft).toBe(2);
    expect(pathStep(t, { x: 8, y: 15 }, { x: 6, y: 15 })).not.toBe("left");
  });

  it("an empty floor opens the next room, score and lives kept", () => {
    let s = alone(newGame());
    s = { ...s, crumbs: new Set(), pies: new Set([key(START.x - 1, START.y)]), score: 500 };
    s = advance(s, PLAYER_MS, rand);
    expect(s.level).toBe(2);
    expect(s.score).toBe(500 + 50 + 500);
    expect(s.lives).toBe(3);
    expect(newLevel(2).guests).toHaveLength(3);
  });
});
