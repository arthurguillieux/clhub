/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). A game of « Plouf ! », as the club holds it. */
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { member, notification, user } from "@/core/db/schema";
import { listen } from "@/core/presence/ears";
import { holdsLine, keyFor } from "@/modules/village/data/spots";
import type { Told } from "../domain/wire";
import { arrange, COUNT_MS, EMPTY_MS, enter, GONE_MS, heard, invite, launch, leave, openGame, openGames, settle, tick } from "./games";

const users: string[] = [];
const ids: string[] = [];
const stops: (() => void)[] = [];
const told = new Map<string, Told[]>();
const keys: string[] = [];
beforeAll(async () => {
  for (const name of ["Léa", "Nour", "Sam"]) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `plouf-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    const id = (await db.insert(member).values({ userId, role: "member" }).returning())[0]!.id;
    ids.push(id);
    told.set(id, []);
    keys.push(keyFor(id, true));
    stops.push(listen(id, (e, d) => void (e === "plouf" && told.get(id)!.push(d as Told)), false), holdsLine(keys.at(-1)!));
  }
});
afterEach(() => ids.forEach((id) => told.set(id, [])));
afterAll(async () => {
  stops.forEach((s) => s());
  await db.delete(notification).where(inArray(notification.memberId, ids));
  await db.delete(member).where(inArray(member.id, ids));
  await db.delete(user).where(inArray(user.id, users));
});
const hand = (n: number, more = {}) => ({ n, x: 0, y: 0, dx: 0, dy: 0, drop: [] as [number, number][], wet: false, ...more });

it("two come in, play a round, and one goes home crowned", async () => {
  const [lea, nour, sam] = ids as [string, string, string];
  let now = Date.now();
  const game = (await openGame(lea, now))!;
  expect(openGames(now)).toContainEqual({ id: game, names: ["Léa"], phase: "lobby" });
  // Alone, without those the club plays: nobody to splash.
  expect(arrange(game, lea, { bots: 0, terrain: "neige" })).toBe(true);
  expect(arrange(game, sam, { bots: 5 })).toBe(false);
  expect(launch(game, lea, now)).toBe("alone");
  expect((await enter(game, nour, now))!.seats.map((s) => s.name)).toEqual(["Léa", "Nour"]);
  expect(told.get(lea)!.at(-1)!.room!.seats).toHaveLength(2);
  expect(launch(game, nour, now)).toBe("ok");
  expect(arrange(game, lea, { bots: 2 })).toBe(false);
  // Sam comes in the middle: they watch.
  const late = (await enter(game, sam, now))!;
  expect([late.phase, late.playing.length, late.seats.length]).toEqual(["count", 2, 3]);

  now += COUNT_MS + 10;
  tick(now);
  expect(heard(keys[0]!, game, hand(1, { drop: [[0, 0]] }), now)!.room.phase).toBe("play");
  tick((now += 100));
  const seen = told.get(nour)!.at(-1)!;
  if (!seen.s) throw new Error("no round told");
  expect([seen.s.b.length, seen.n[lea], seen.s.e[0]]).toEqual([1, 1, { k: "drop", p: 0 }]);
  expect(heard(keys[2]!, game, hand(1, { drop: [[0, 0]] }), now)!.s!.b).toHaveLength(1);
  // Léa stays where they are, and gets their own water.
  for (let i = 0; i < 100; i++) {
    tick((now += 50));
    if (i % 10 === 0) for (const k of keys) heard(k, game, hand(10 + i, k === keys[1] ? { x: 12, y: 10 } : {}), now);
  }
  const end = told.get(sam)!.map((m) => m.room).findLast((r) => r?.phase === "end")!;
  expect([end.winner, end.playing[1]!.name, end.playing[1]!.crowns]).toEqual([1, "Nour", 1]);
  expect(settle(game, lea)).toBe(true);
  expect(heard(keys[0]!, game, null, now)!.room).toMatchObject({ phase: "lobby", terrain: "neige", playing: [] });

  // They leave; the game waits a while for someone to come back, unseen, then is forgotten.
  for (const id of [lea, nour, sam]) leave(game, id, now);
  expect(openGames(now)).toEqual([]);
  expect(heard(keys[0]!, game, null, now)).toBeNull();
  expect((await enter(game, sam, now + 1000))!.seats[0]!.crowns).toBe(0);
  openGames(now + 1000 + GONE_MS + 1);
  openGames(now + 1000 + GONE_MS + EMPTY_MS + 2);
  expect(await enter(game, sam)).toBeNull();
});

it("whoever leaves in the middle is out of the round, and those the club plays go on", async () => {
  const [lea, nour] = ids as [string, string];
  let now = Date.now();
  const game = (await openGame(lea, now))!;
  await enter(game, nour, now);
  launch(game, lea, now);
  tick((now += COUNT_MS + 10));
  leave(game, nour, now);
  tick((now += 200));
  expect(told.get(lea)!.findLast((m) => m.s)!.s!.p.map((p) => p.out)).toEqual([false, true, false, false]);
  // Only one game at a time.
  const other = (await openGame(lea, now))!;
  expect(openGames(now).map((g) => g.id)).toEqual([other]);
  leave(other, lea, now);
});

it("rings the bell once for a game", async () => {
  const [lea, nour, sam] = ids as [string, string, string];
  const game = (await openGame(lea))!;
  expect(await invite(game, nour, [sam])).toBe(0);
  expect(await invite(game, lea, [lea, nour, sam, randomUUID()])).toBe(2);
  expect(await invite(game, lea, [nour])).toBe(0);
  const [row] = await db.select().from(notification).where(and(eq(notification.memberId, nour), eq(notification.kind, "plouf.invited")));
  expect(row!.payload).toEqual({ gameId: game, by: "Léa" });
  leave(game, lea);
});
