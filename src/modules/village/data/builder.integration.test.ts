/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). Who the « en construction » signs let through: one member, and nobody takes it from them. */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { clubSetting, member, user } from "@/core/db/schema";
import { builderOf, isBuilder, leadWorks, mayEnter } from "./builder";

const { seeing } = vi.hoisted(() => ({ seeing: { asMember: false } }));
vi.mock("@/core/auth/admin", () => ({ isViewingAsMember: async () => seeing.asMember }));

const users: string[] = [];
const ids: string[] = [];
let before: (typeof clubSetting.$inferSelect)[] = [];
beforeAll(async () => {
  before = await db.select().from(clubSetting).where(eq(clubSetting.key, "village.builder"));
  await db.delete(clubSetting).where(eq(clubSetting.key, "village.builder"));
  for (const name of ["Léa", "Sam"]) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `builder-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    ids.push((await db.insert(member).values({ userId }).returning())[0]!.id);
  }
});
afterAll(async () => {
  await db.delete(clubSetting).where(eq(clubSetting.key, "village.builder"));
  if (before.length) await db.insert(clubSetting).values(before);
  await db.delete(member).where(inArray(member.id, ids));
  await db.delete(user).where(inArray(user.id, users));
});

it("lets one member through, who alone may give it back", async () => {
  const [lea, sam] = ids as [string, string];
  expect(await builderOf()).toBeNull();
  expect(await mayEnter("bois", lea)).toBe(false);
  expect(await leadWorks(lea, true)).toBe(true);
  expect(await leadWorks(sam, true)).toBe(false);
  expect(await leadWorks(sam, false)).toBe(false);
  expect(await builderOf()).toEqual({ id: lea, name: "Léa" });
  expect([await mayEnter("bois", lea), await mayEnter("bois", sam)]).toEqual([true, false]);
  seeing.asMember = true;
  expect(await isBuilder(lea)).toBe(false);
  seeing.asMember = false;
  expect(await leadWorks(lea, false)).toBe(true);
  expect(await builderOf()).toBeNull();
  expect(await leadWorks(sam, true)).toBe(true);
});
