/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). Who may write in the grimoire of the wing of Sekhmet. */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { clubSetting, member, user } from "@/core/db/schema";
import { saveWomen, women } from "./women";

const userId = randomUUID();
let lea = "";
let before: (typeof clubSetting.$inferSelect)[] = [];
beforeAll(async () => {
  before = await db.select().from(clubSetting).where(eq(clubSetting.key, "village.women"));
  await db.insert(user).values({ id: userId, email: `women-${userId}@example.com`, name: "Léa", emailVerified: true });
  lea = (await db.insert(member).values({ userId }).returning())[0]!.id;
});
afterAll(async () => {
  await db.delete(clubSetting).where(eq(clubSetting.key, "village.women"));
  if (before.length) await db.insert(clubSetting).values(before);
  await db.delete(member).where(eq(member.id, lea));
  await db.delete(user).where(eq(user.id, userId));
});

it("keeps the members who were ticked, each once, and nobody else", async () => {
  await saveWomen([lea, lea, randomUUID(), "Léa", 3]);
  expect(await women()).toEqual([lea]);
  await saveWomen([]);
  expect(await women()).toEqual([]);
  await saveWomen("tout le monde");
  expect(await women()).toEqual([]);
});
