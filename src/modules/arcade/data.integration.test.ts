/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Arcade boards: best per member, all-time and this week (Monday reset), low-is-better games.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { arcadeScore, member, notification, user } from "@/core/db/schema";
import { boardsFor, clubRecord, curveOf, myStats, recordsOf, saveScore, statsByGame } from "./data";
import { gameById } from "./domain/games";

describe("arcade boards", () => {
  const ids = { users: [] as string[], members: [] as string[] };
  let lea: string;
  let sam: string;
  // The real boards share this database: look at our two players only.
  const mine = <T extends { memberId: string }>(rows: T[]) => rows.filter((r) => r.memberId === lea || r.memberId === sam);
  const snake = gameById("serpent")!;
  const mines = gameById("demineur")!;

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `arcade-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    ids.users.push(userId);
    ids.members.push(m!.id);
    return m!.id;
  }

  beforeAll(async () => {
    lea = await someone("Léa Arcade");
    sam = await someone("Sam Arcade");
  });

  afterAll(async () => {
    if (ids.members.length) await db.delete(arcadeScore).where(inArray(arcadeScore.memberId, ids.members));
    // Club-wide notifications (a coup de main) may have reached them meanwhile.
    if (ids.members.length) await db.delete(notification).where(inArray(notification.memberId, ids.members));
    if (ids.members.length) await db.delete(member).where(inArray(member.id, ids.members));
    if (ids.users.length) await db.delete(user).where(inArray(user.id, ids.users));
  });

  it("lists the best scores themselves, highest first (one member may hold several lines), with the first place flagged", async () => {
    const first = await saveScore(snake, lea, 120);
    expect(first.personalBest).toBe(true);
    await saveScore(snake, lea, 80);
    const better = await saveScore(snake, sam, 300);
    expect(better.personalBest).toBe(true);
    const lower = await saveScore(snake, lea, 90);
    expect(lower.personalBest).toBe(false);
    expect(lower.club).toBe(false);
    const b = await boardsFor(snake, lea, 1000);
    expect(mine(b.allTime).map((r) => [r.name, r.score])).toEqual([["Sam Arcade", 300], ["Léa Arcade", 120], ["Léa Arcade", 90], ["Léa Arcade", 80]]);
    expect(b.mine).toEqual({ allTime: 120, week: 120 });
  });

  it("says whose first place a new record takes (never one's own)", async () => {
    const game = { ...snake, id: `test-${randomUUID()}` } as unknown as typeof snake;
    expect((await saveScore(game, lea, 100)).dethroned).toBeNull(); // nobody to dethrone
    expect((await saveScore(game, lea, 150)).dethroned).toBeNull(); // her own record
    const taken = await saveScore(game, sam, 200);
    expect(taken.dethroned).toEqual({ memberId: lea, score: 150 });
    expect((await saveScore(game, lea, 190)).dethroned).toBeNull(); // not a record
    expect(await clubRecord(game)).toMatchObject({ memberId: sam, score: 200 }); // what Léa plays against
    await db.delete(arcadeScore).where(eq(arcadeScore.game, game.id));
  });

  it("sums up a game: plays, players, average and median next to the record, average duration", async () => {
    const game = { ...snake, id: `test-${randomUUID()}` } as unknown as typeof snake;
    await saveScore(game, lea, 100, { durationSeconds: 60 });
    await saveScore(game, lea, 200, { durationSeconds: 120 });
    await saveScore(game, sam, 600);
    const g = (await statsByGame()).find((x) => x.gameId === game.id)!;
    expect(g.plays).toBe(3);
    expect(g.players).toBe(2);
    expect(g.last7).toBe(3);
    expect(g.avgScore).toBe(300);
    expect(g.median).toBe(200);
    expect(g.record).toBe(600);
    expect(g.timed).toBe(2);
    expect(g.avgSeconds).toBe(90);
    await db.delete(arcadeScore).where(eq(arcadeScore.game, game.id));
  });

  it("ranks the quickest first when lower is better", async () => {
    await saveScore(mines, lea, 70);
    await saveScore(mines, lea, 45);
    await saveScore(mines, sam, 60);
    const b = await boardsFor(mines, sam, 1000);
    expect(mine(b.allTime).map((r) => [r.name, r.score])).toEqual([["Léa Arcade", 45], ["Sam Arcade", 60], ["Léa Arcade", 70]]);
  });

  it("resets the weekly board each Monday without losing the all-time one", async () => {
    // An old score of Sam's, a fortnight ago: counts for all-time, not for this week.
    await db.insert(arcadeScore).values({ game: "casse-briques", memberId: sam, score: 5000, createdAt: new Date(Date.now() - 14 * 86_400_000) });
    await db.insert(arcadeScore).values({ game: "casse-briques", memberId: lea, score: 300 });
    const game = gameById("casse-briques")!;
    const b = await boardsFor(game, sam, 1000);
    expect(mine(b.allTime).map((r) => [r.name, r.score])).toEqual([["Sam Arcade", 5000], ["Léa Arcade", 300]]);
    expect(mine(b.week).map((r) => [r.name, r.score])).toEqual([["Léa Arcade", 300]]);
    expect(b.mine).toEqual({ allTime: 5000, week: null });
    expect(await db.select().from(arcadeScore).where(eq(arcadeScore.memberId, sam))).toHaveLength(3);
  });
  it("tells a member their own progress: best, week, rank, plays and last scores", async () => {
    const box = gameById("demenagement")!;
    // Scores near the ceiling, so nobody else sits between them.
    await db.insert(arcadeScore).values([
      { game: box.id, memberId: lea, score: 149000, createdAt: new Date(Date.now() - 20 * 86_400_000) },
      { game: box.id, memberId: lea, score: 149500 },
      { game: box.id, memberId: sam, score: 149900 },
    ]);
    const a = await myStats(box, lea);
    const b = await myStats(box, sam);
    expect(a).toMatchObject({ best: 149500, weekBest: 149500, plays: 2 });
    expect(a.recent).toEqual([149500, 149000]);
    expect(a.rank).toBe(b.rank! + 1);
    expect(a.players).toBeGreaterThanOrEqual(2);
    expect((await myStats(box, randomUUID())).best).toBeNull();
    expect((await myStats(box, randomUUID())).rank).toBeNull();
  });

  it("lists a member's records, the low-is-better game by its smallest", async () => {
    await db.insert(arcadeScore).values([
      { game: "demineur", memberId: sam, score: 70 },
      { game: "demineur", memberId: sam, score: 45 },
    ]);
    const r = await recordsOf(sam);
    expect(r.find((x) => x.gameId === "demineur")?.best).toBe(45);
    expect(r.find((x) => x.gameId === "demenagement")?.best).toBe(149900);
  });
  it("counts a score once however many times it is sent, and keeps the day it was played", async () => {
    const id = randomUUID();
    const when = new Date(Date.now() - 2 * 86_400_000);
    const first = await saveScore(snake, lea, 111, { clientId: id, playedAt: when });
    const again = await saveScore(snake, lea, 111, { clientId: id, playedAt: when });
    expect(first.duplicate).toBeUndefined();
    expect(again).toMatchObject({ duplicate: true, personalBest: false, club: false });
    const rows = await db.select().from(arcadeScore).where(eq(arcadeScore.clientId, id));
    expect(rows).toHaveLength(1);
    expect(Math.abs(rows[0]!.createdAt.getTime() - when.getTime())).toBeLessThan(1000);
  });
  it("reads the difficulty curve from the games that report their level and duration", async () => {
    const g = `curve-${randomUUID()}`; // a game of its own: the club's real games don't mix in
    await db.insert(arcadeScore).values([
      { game: g, memberId: lea, score: 900, level: 2, durationSeconds: 100 },
      { game: g, memberId: lea, score: 2500, level: 4, durationSeconds: 200 },
      { game: g, memberId: sam, score: 4000, level: 6, durationSeconds: 300 },
      { game: g, memberId: sam, score: 10, level: null, durationSeconds: null }, // an old game without the data: left out
    ]);
    const c = await curveOf(g);
    expect(c.games).toBe(3);
    expect(c.medianLevel).toBe(4);
    expect(c.medianSeconds).toBe(200);
    expect(c.reached.find((r) => r.level === 1)?.games).toBe(3);
    expect(c.reached.find((r) => r.level === 4)?.games).toBe(2);
    expect(c.reached.find((r) => r.level === 6)?.games).toBe(1);
    expect(c.reached.find((r) => r.level === 7)).toBeUndefined();
    expect(c.latest).toHaveLength(3);
    expect((await curveOf(`curve-${randomUUID()}`)).games).toBe(0);
  });

  it("keeps a game's level and duration with its score", async () => {
    const id = randomUUID();
    await saveScore(gameById("casse-briques")!, lea, 777, { clientId: id, level: 3, durationSeconds: 95 });
    const [row] = await db.select().from(arcadeScore).where(eq(arcadeScore.clientId, id));
    expect(row).toMatchObject({ level: 3, durationSeconds: 95, score: 777 });
  });
});
