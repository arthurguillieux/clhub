/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). The invitation leaves once, at the right time. */
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { clubSetting, member, notification, user } from "@/core/db/schema";
import { inviteToMidnight } from "./midnight";

const userId = randomUUID();
let id = "";
// Only the member of this test hears of it: nobody else of the database is told anything.
vi.mock("./access", () => ({ villageMode: async () => "open", hearsOfIt: async (m: { id: string }) => m.id === id }));
const KEY = "village_midnight_2092";

beforeAll(async () => {
  await db.insert(user).values({ id: userId, name: "Lou", email: `minuit-${userId}@village.test`, emailVerified: true });
  id = (await db.insert(member).values({ userId, role: "member" }).returning())[0]!.id;
});
afterAll(async () => {
  await db.delete(clubSetting).where(eq(clubSetting.key, KEY));
  await db.delete(user).where(eq(user.id, userId));
});

it("part à 23 h 30, une seule fois, et mène à l'Agora", async () => {
  const at = (time: string) => Date.parse(`2091-12-31T${time}:00+01:00`);
  expect(await inviteToMidnight(at("23:29"))).toBeNull();
  expect(await inviteToMidnight(at("23:30"))).toBe(1);
  expect(await inviteToMidnight(at("23:31"))).toBeNull();
  expect(await db.select({ id: notification.id }).from(notification).where(and(eq(notification.memberId, id), eq(notification.kind, "village.midnight")))).toHaveLength(1);
});
