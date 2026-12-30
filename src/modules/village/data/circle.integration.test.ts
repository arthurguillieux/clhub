/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). The ring: banners planted, seen by all, put away. */
import { randomUUID } from "node:crypto";
import { inArray, or } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { duel, member, notification, user } from "@/core/db/schema";
import { answerChallenge, challenge, resign } from "@/modules/duel/data/duels";
import { banners, foldBanner, plantBanner } from "./circle";

describe("the ring", () => {
  const users: string[] = [];
  const members: string[] = [];
  const someone = async (name: string) => {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `cercle-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    users.push(userId);
    members.push(m!.id);
    return m!.id;
  };
  let lea: string, sam: string;
  const ours = async () => (await banners()).filter((b) => members.includes(b.host.id));

  beforeAll(async () => {
    lea = await someone("Léa Cercle");
    sam = await someone("Sam Cercle");
  });
  afterAll(async () => {
    if (!members.length) return;
    await db.delete(notification).where(inArray(notification.memberId, members));
    await db.delete(duel).where(or(inArray(duel.hostId, members), inArray(duel.guestId, members)));
    await db.delete(member).where(inArray(member.id, members));
    await db.delete(user).where(inArray(user.id, users));
  });

  it("keeps both banners up until the game is over", async () => {
    const done = await plantBanner(lea, sam, "morpion");
    if (!done.ok) throw new Error(done.message);
    expect(await ours()).toMatchObject([{ id: done.id, at: "au morpion", host: { name: "Léa Cercle" }, guest: { name: "Sam Cercle" }, on: false }]);
    await answerChallenge(done.id, sam, true);
    expect((await ours())[0]!.on).toBe(true);
    // Under way, it isn't taken back any more.
    expect(await foldBanner(lea, done.id)).toBe(false);
    await resign(done.id, sam);
    expect(await ours()).toEqual([]);
  });

  it("shows only what was planted there, and only its author takes it back", async () => {
    await challenge(lea, sam, "puissance4");
    expect(await ours()).toEqual([]);
    const done = await plantBanner(sam, lea, "bataille");
    if (!done.ok) throw new Error(done.message);
    expect(await foldBanner(lea, done.id)).toBe(false);
    expect(await foldBanner(sam, done.id)).toBe(true);
    expect(await ours()).toEqual([]);
  });

  it("refuses nonsense", async () => {
    expect((await plantBanner(lea, "x", "morpion")).ok).toBe(false);
    expect((await plantBanner(lea, sam, "belote")).ok).toBe(false);
    expect((await plantBanner(lea, lea, "morpion")).ok).toBe(false);
  });
});
