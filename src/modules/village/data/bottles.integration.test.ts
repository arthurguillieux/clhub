/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Bottles in the pond: found once by each, signed or not, answered, and taken back by who threw them.
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { member, notification, user, villageBottle, villageBottleFound } from "@/core/db/schema";
import { answerBottle, bottlesOf, fishBottle, rewriteBottle, takeBottle, throwBottle } from "./bottles";

vi.mock("./access", () => ({ hearsOfIt: async () => true }));
const users: string[] = [];
type Who = { id: string; name: string; admin: boolean };
let lea: Who, sam: Who, boss: Who;

beforeAll(async () => {
  const someone = async (name: string, admin = false): Promise<Who> => {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `bottle-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    return { id: (await db.insert(member).values({ userId }).returning())[0]!.id, name, admin };
  };
  [lea, sam, boss] = [await someone("Léa"), await someone("Sam"), await someone("Noé", true)];
  // Those already in this pond aren't for these three.
  const others = await db.select({ id: villageBottle.id }).from(villageBottle);
  if (others.length) await db.insert(villageBottleFound).values(others.flatMap(({ id }) => [lea, sam, boss].map((m) => ({ bottleId: id, memberId: m.id }))));
});
afterAll(async () => {
  const ids = [lea.id, sam.id, boss.id];
  await db.delete(notification).where(inArray(notification.memberId, ids));
  await db.delete(member).where(inArray(member.id, ids)); // their bottles go with them
  await db.delete(user).where(inArray(user.id, users));
});
const told = async (who: Who) => (await db.select().from(notification).where(and(eq(notification.memberId, who.id), eq(notification.kind, "village.bottle")))).length;

it("is found once by each of the others, never by who threw it", async () => {
  expect(await throwBottle(lea.id, "   ", true)).toBe("no");
  expect(await throwBottle(lea.id, "  Bonjour,   toi qui pêches ", false)).toBe("thrown");
  expect(await fishBottle(lea.id)).toBeNull();
  expect((await bottlesOf(lea)).waiting).toBe(false);
  expect((await bottlesOf(sam)).waiting).toBe(true);
  const id = (await fishBottle(sam.id))!;
  expect(await fishBottle(sam.id)).toBeNull();
  expect((await bottlesOf(sam)).found.find((b) => b.id === id)).toEqual({ id, by: null, text: "Bonjour, toi qui pêches", reply: null, removable: false });
  // Back on the water, for the next one. Not even an admin is told who didn't sign.
  expect(await fishBottle(boss.id)).toBe(id);
  expect((await bottlesOf(boss)).found.find((b) => b.id === id)).toMatchObject({ by: null, removable: true });
});
it("brings the answers back to who threw it, who is told once by each", async () => {
  const { id } = (await bottlesOf(lea)).mine[0]!;
  expect(await answerBottle(id, lea, "Moi-même")).toBe(false);
  expect(await answerBottle(id, sam, "Bonjour à toi")).toBe(true);
  expect(await answerBottle(id, sam, "Bonjour à toi !")).toBe(true);
  expect(await told(lea)).toBe(1);
  expect((await bottlesOf(lea)).mine[0]).toMatchObject({ found: true, signed: false, replies: [{ by: "Sam", text: "Bonjour à toi !" }] });
  expect(await answerBottle(id, sam, " ")).toBe(true);
  expect((await bottlesOf(lea)).mine[0]).toMatchObject({ found: true, replies: [] });
});
it("is written again or taken back by who threw it, and by an admin", async () => {
  const { id } = (await bottlesOf(lea)).mine[0]!;
  expect(await rewriteBottle(id, sam.id, "À moi", true)).toBe(false);
  expect(await rewriteBottle(id, lea.id, "Coucou", true)).toBe(true);
  expect((await bottlesOf(sam)).found.find((b) => b.id === id)).toMatchObject({ by: "Léa", text: "Coucou" });
  expect(await takeBottle(id, sam)).toBe(false);
  expect(await takeBottle(id, lea)).toBe(true);
  for (let i = 0; i < 5; i++) expect(await throwBottle(lea.id, "Mot " + i, true)).toBe("thrown");
  expect(await throwBottle(lea.id, "Un de trop", true)).toBe("full");
  expect(await takeBottle((await bottlesOf(lea)).mine[0]!.id, boss)).toBe(true);
  expect((await bottlesOf(lea)).mine).toHaveLength(4);
});
