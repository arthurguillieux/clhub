/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). The organ, heard by those who are in the village. */
import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";
import { listen } from "@/core/presence/ears";
import { playOrgan, SEAT_MS } from "./organ";
import { holdsLine, keyFor, moveTo } from "./spots";

vi.mock("@/core/auth/admin", () => ({ isViewingAsMember: async () => false }));

const users: string[] = [];
const ids: string[] = [];
const stops: (() => void)[] = [];
const heard = new Map<string, unknown[]>();
beforeAll(async () => {
  for (const [name, role] of [["Léa", "admin"], ["Nour", "admin"], ["Sam", "member"]] as const) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `organ-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    ids.push((await db.insert(member).values({ userId, role }).returning())[0]!.id);
  }
});
afterAll(async () => {
  stops.forEach((s) => s());
  await db.delete(member).where(inArray(member.id, ids));
  await db.delete(user).where(inArray(user.id, users));
});
const open = (id: string, shown = true) => {
  heard.set(id, []);
  const key = keyFor(id, shown);
  stops.push(listen(id, (e, d) => void (e === "orgue" && heard.get(id)!.push(d)), true), holdsLine(key));
  moveTo(key, { s: "village", x: 1, y: 2, a: 0, up: 0, pose: null });
  return key;
};

it("is played by one at a time, and heard by those the signs let through", async () => {
  const [lea, nour, sam] = ids as [string, string, string],
    [a, b, c] = [open(lea), open(nour, false), open(sam)],
    played = { stops: 3, notes: [[0, 60, 1]] as [number, number, 1][] };
  expect(await playOrgan(a, played, 1000)).toBe("heard");
  // Whoever plays has already heard it; until the library opens, the others would wonder where it comes from.
  expect([heard.get(lea), heard.get(nour), heard.get(sam)]).toEqual([[], [{ by: lea, ...played }], []]);
  expect(await playOrgan(b, played, 2000)).toBe("taken");
  expect(await playOrgan(c, played, 2000)).toBe("no");
  expect(await playOrgan("0".repeat(24), played, 2000)).toBe("unknown");
  // Their turn, once the keyboards are left; and they chose not to be shown.
  expect(await playOrgan(b, played, 1001 + SEAT_MS)).toBe("heard");
  expect(heard.get(lea)).toEqual([{ by: null, ...played }]);
});
