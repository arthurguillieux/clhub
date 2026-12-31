/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * A report is told to one admin only: the oldest one, or the one chosen.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { bugReport, clubSetting, member, notification, user } from "@/core/db/schema";
import { reportBug } from "./data";
import { chooseHandler, possibleHandlers, reportHandler } from "./handler";

const sent = vi.hoisted(() => [] as string[]);
vi.mock("@/core/mail/send", () => ({ sendMail: async ({ to }: { to: string }) => void sent.push(to) }));

describe("who hears of a report", () => {
  const users: string[] = [];
  const members: string[] = [];
  let kept: unknown;
  async function someone(name: string, role: string) {
    const id = randomUUID();
    await db.insert(user).values({ id, email: `signalement-${id}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId: id, role }).returning();
    users.push(id);
    members.push(m!.id);
    return m!.id;
  }
  const told = async () => (await db.select({ to: notification.memberId }).from(notification).where(inArray(notification.memberId, members))).map((n) => n.to);

  beforeAll(async () => {
    kept = (await db.select().from(clubSetting).where(eq(clubSetting.key, "bugs.handler")))[0]?.value;
    await db.delete(clubSetting).where(eq(clubSetting.key, "bugs.handler"));
  });
  afterAll(async () => {
    await db.delete(clubSetting).where(eq(clubSetting.key, "bugs.handler"));
    if (kept !== undefined) await db.insert(clubSetting).values({ key: "bugs.handler", value: kept });
    await db.delete(notification).where(inArray(notification.memberId, members));
    await db.delete(bugReport).where(inArray(bugReport.memberId, members));
    await db.delete(user).where(inArray(user.id, users));
  });

  it("tells one admin, and them only", async () => {
    const [lea, sam, noe] = [await someone("Léa", "admin"), await someone("Sam", "admin"), await someone("Noé", "member")];
    const admins = await possibleHandlers();
    expect((await reportHandler())!.id).toBe(admins[0]!.id);

    expect(await chooseHandler(noe)).toBe(false);
    expect(await chooseHandler(sam)).toBe(true);
    await reportBug(noe, { page: "/jouer", message: "Le bouton ne répond pas.", userAgent: null });
    expect(await told()).toEqual([sam]);
    expect(sent).toEqual([admins.find((a) => a.id === sam)!.email]);

    // Not an admin any more: back to the oldest one.
    await db.update(member).set({ role: "member" }).where(eq(member.id, sam));
    expect((await reportHandler())!.id).not.toBe(sam);
    expect(lea).toBeTruthy();
  });
});
