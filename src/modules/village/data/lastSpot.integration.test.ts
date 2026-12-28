/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * One comes back where one was, even after the server has started again.
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { member, user, villageMember } from "@/core/db/schema";
import { lastSpot, rememberSpot } from "./lastSpot";

const userId = randomUUID();
let me = "";
const at = (s: string, x: number) => ({ s, x, y: 4, a: 0, up: 0, pose: null });
const written = async () => (await db.select({ at: villageMember.lastSpot }).from(villageMember).where(eq(villageMember.memberId, me)))[0]?.at ?? null;

beforeAll(async () => {
  await db.insert(user).values({ id: userId, email: `spot-${userId}@example.com`, name: "Léa", emailVerified: true });
  me = (await db.insert(member).values({ userId }).returning())[0]!.id;
  await db.insert(villageMember).values({ memberId: me });
});
afterEach(() => vi.useRealTimers());
afterAll(async () => {
  await db.delete(villageMember).where(eq(villageMember.memberId, me));
  await db.delete(member).where(eq(member.id, me));
  await db.delete(user).where(eq(user.id, userId));
});

it("knows nothing of who never came", async () => {
  expect(await lastSpot(me)).toBeNull();
  await rememberSpot(me, null);
  expect(await written()).toBeNull();
});
it("keeps the steps in memory, and writes the last one on leaving", async () => {
  await rememberSpot(me, at("village", 1));
  await rememberSpot(me, at("salle:labo", 6));
  expect(await lastSpot(me)).toMatchObject({ s: "salle:labo", x: 6 });
  expect(await written()).toBeNull();
  await rememberSpot(me, null);
  expect(await written()).toMatchObject({ s: "salle:labo", x: 6 });
  expect(await lastSpot(me)).toMatchObject({ s: "salle:labo", x: 6 });
});
it("writes by itself after a while, for whoever is cut off", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  await rememberSpot(me, at("agora", 9));
  vi.advanceTimersByTime(8000);
  vi.useRealTimers();
  await expect.poll(written).toMatchObject({ s: "agora", x: 9 });
});
