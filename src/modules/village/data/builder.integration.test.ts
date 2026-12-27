/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). Who the « en construction » signs let through: the admins. */
import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";
import { isBuilder, mayEnter } from "./builder";

const { seeing } = vi.hoisted(() => ({ seeing: { asMember: false } }));
vi.mock("@/core/auth/admin", () => ({ isViewingAsMember: async () => seeing.asMember }));

const users: string[] = [];
const ids: string[] = [];
beforeAll(async () => {
  for (const [name, role] of [["Léa", "admin"], ["Sam", "member"]] as const) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `builder-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    ids.push((await db.insert(member).values({ userId, role }).returning())[0]!.id);
  }
});
afterAll(async () => {
  await db.delete(member).where(inArray(member.id, ids));
  await db.delete(user).where(inArray(user.id, users));
});

it("lets the admins through, unless they see the club as a member", async () => {
  const [lea, sam] = ids as [string, string];
  expect([await mayEnter("bois", lea), await mayEnter("bois", sam)]).toEqual([true, false]);
  seeing.asMember = true;
  expect(await isBuilder(lea)).toBe(false);
  seeing.asMember = false;
});
