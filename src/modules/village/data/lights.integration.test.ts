/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * A light on the water of the Source: its word is for who it was laid for, and for nobody else; it burns a week.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { member, notification, user, villageLight } from "@/core/db/schema";
import { layLight, lights, putOutLight, rewriteLight } from "./lights";

vi.mock("./access", () => ({ hearsOfIt: async () => true }));
const users: string[] = [];
type Who = { id: string; name: string; admin: boolean };
let lea: Who, sam: Who, boss: Who;

beforeAll(async () => {
  const someone = async (name: string, admin = false): Promise<Who> => {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `light-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    return { id: (await db.insert(member).values({ userId }).returning())[0]!.id, name, admin };
  };
  [lea, sam, boss] = [await someone("Léa"), await someone("Sam"), await someone("Noé", true)];
});
afterAll(async () => {
  const ids = [lea.id, sam.id, boss.id];
  await db.delete(notification).where(inArray(notification.memberId, ids));
  await db.delete(member).where(inArray(member.id, ids)); // their lights go with them
  await db.delete(user).where(inArray(user.id, users));
});
const from = async (who: Who, by = lea) => (await lights(who)).filter((l) => l.by === by.name);

it("keeps the word of a light for who it is for", async () => {
  expect(await layLight(lea, sam.id, "  On pense   à toi ")).toBe("laid");
  expect(await from(sam)).toMatchObject([{ forMe: true, mine: false, removable: false, text: "On pense à toi", to: { name: "Sam" } }]);
  expect(await from(lea)).toMatchObject([{ mine: true, removable: true, text: "On pense à toi" }]);
  // Not even an admin reads it, nor knows whom it is for.
  expect(await from(boss)).toMatchObject([{ mine: false, forMe: false, removable: false, text: null, to: null }]);
  expect((await db.select().from(notification).where(eq(notification.memberId, sam.id))).map((n) => [n.kind, n.payload])).toEqual([["village.light", { byName: "Léa" }]]);
});
it("lets everybody read the others; who laid one writes it again or takes it back", async () => {
  expect(await layLight(lea, null, "")).toBe("laid");
  const id = (await from(boss)).find((l) => l.text === "")!.id;
  expect(await rewriteLight(id, sam.id, "Coucou")).toBe(false);
  expect(await rewriteLight(id, lea.id, "Courage à tous")).toBe(true);
  expect((await from(sam)).find((l) => l.id === id)).toMatchObject({ text: "Courage à tous", to: null, forMe: false });
  const forSam = (await from(sam)).find((l) => l.forMe)!.id;
  expect(await putOutLight(forSam, sam)).toBe(false);
  expect(await putOutLight(forSam, boss)).toBe(false);
  expect(await putOutLight(id, sam)).toBe(false);
  expect(await putOutLight(id, boss)).toBe(true);
  expect(await putOutLight(forSam, lea)).toBe(true);
  expect(await from(lea)).toEqual([]);
});
it("burns a week, five at most for each, and never for oneself", async () => {
  expect(await layLight(sam, sam.id, "")).toBe("no");
  expect(await layLight(sam, "rien", "")).toBe("no");
  for (let i = 0; i < 5; i++) expect(await layLight(sam, null, `${i}`)).toBe("laid");
  expect(await layLight(sam, null, "")).toBe("full");
  await db.update(villageLight).set({ createdAt: new Date(Date.now() - 8 * 86_400_000) }).where(eq(villageLight.byMember, sam.id));
  expect(await from(lea, sam)).toEqual([]);
  expect(await layLight(sam, null, "")).toBe("laid");
});
