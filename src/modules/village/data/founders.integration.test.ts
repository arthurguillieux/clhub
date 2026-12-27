/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). The founders' wing: chosen by an admin, each writing their own motto. */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { changelogEntry, clubSetting, member, user } from "@/core/db/schema";
import { founders, hangFounders, writeMotto } from "./founders";

const users: string[] = [];
const ids: string[] = [];
let before: (typeof clubSetting.$inferSelect)[] = [];
let known: string[] = [];
const news = async () => (await db.select({ id: changelogEntry.id, summary: changelogEntry.summary }).from(changelogEntry)).filter((e) => e.summary.includes("leurs portraits de famille"));

beforeAll(async () => {
  before = await db.select().from(clubSetting).where(eq(clubSetting.key, "village.founders"));
  known = (await news()).map((e) => e.id);
  for (const name of ["Léa", "Sam"]) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `founder-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    ids.push((await db.insert(member).values({ userId }).returning())[0]!.id);
  }
});
afterAll(async () => {
  await db.delete(clubSetting).where(eq(clubSetting.key, "village.founders"));
  if (before.length) await db.insert(clubSetting).values(before);
  const more = (await news()).map((e) => e.id).filter((id) => !known.includes(id));
  if (more.length) await db.delete(changelogEntry).where(inArray(changelogEntry.id, more));
  await db.delete(member).where(inArray(member.id, ids));
  await db.delete(user).where(inArray(user.id, users));
});

it("hangs those who are chosen, keeps their mottoes, and tells the club once", async () => {
  const [lea, sam] = ids as [string, string];
  await hangFounders([{ id: lea, seat: 0, totem: 1 }, { id: randomUUID(), seat: 1, totem: null }, { id: lea, seat: 2, totem: 3 }]);
  expect(await founders()).toEqual([{ id: lea, seat: 0, totem: 1, motto: null }]);
  expect(await writeMotto(sam, "Moi aussi")).toBe(false);
  expect(await writeMotto(lea, "  Toujours   gourmands ")).toBe(true);
  await hangFounders([{ id: lea, seat: 3, totem: 99 }, { id: sam, seat: 1, totem: null }]);
  // One keeps one's motto and may leave a place empty; an animal that doesn't exist is none.
  expect(await founders()).toEqual([{ id: sam, seat: 1, totem: null, motto: null }, { id: lea, seat: 3, totem: null, motto: "Toujours gourmands" }]);
  expect(await news()).toHaveLength(1);
  expect(await writeMotto(lea, " ")).toBe(true);
  expect((await founders())[1]!.motto).toBeNull();
  await hangFounders([]);
  expect(await founders()).toEqual([]);
});
