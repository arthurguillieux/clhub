/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Retiring an object from the Prêtothèque, and the loan's last-day reminder.
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { addDays, today } from "@/core/date";
import { booking, item, itemUnit, member, notification, user } from "@/core/db/schema";
import { retireItem, restoreItem } from "./items";
import { sendLastDayReminders } from "./scheduledTasks";

describe("retiring an object, and the last day of a loan", () => {
  const ids = { users: [] as string[], members: [] as string[], items: [] as string[] };
  let owner: string;
  let borrower: string;
  let other: string;

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `retire-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    ids.users.push(userId);
    ids.members.push(m!.id);
    return m!.id;
  }
  async function anItem(name: string) {
    const [it] = await db.insert(item).values({ slug: `retire-${randomUUID()}`, ownerId: owner, name, category: "bricolage" }).returning();
    const [unit] = await db.insert(itemUnit).values({ itemId: it!.id }).returning();
    ids.items.push(it!.id);
    return { itemId: it!.id, unitId: unit!.id };
  }
  const loan = (i: { itemId: string; unitId: string }, by: string, start: string, end: string, status: string) =>
    db.insert(booking).values({ itemId: i.itemId, unitId: i.unitId, borrowerId: by, startDate: start, endDate: end, status }).returning();

  beforeAll(async () => {
    owner = await someone("Léa Prêteuse");
    borrower = await someone("Tom Emprunteur");
    other = await someone("Sam Autre");
  });

  afterAll(async () => {
    await db.delete(notification).where(inArray(notification.memberId, ids.members));
    await db.delete(booking).where(inArray(booking.itemId, ids.items));
    await db.delete(itemUnit).where(inArray(itemUnit.itemId, ids.items));
    await db.delete(item).where(inArray(item.id, ids.items));
    await db.delete(member).where(inArray(member.id, ids.members));
    await db.delete(user).where(inArray(user.id, ids.users));
  });

  it("refuses a stranger, refuses while out on loan, then cancels what is to come and tells the borrower", async () => {
    const out = await anItem("Perceuse prêtée");
    await loan(out, borrower, addDays(today(), -2), addDays(today(), 3), "active");
    expect(await retireItem(out.itemId, other, false)).toEqual({ ok: false, reason: "forbidden" });
    expect(await retireItem(out.itemId, owner, false)).toEqual({ ok: false, reason: "on-loan" });

    const free = await anItem("Ponceuse libre");
    const [coming] = await loan(free, borrower, addDays(today(), 5), addDays(today(), 6), "approved");
    expect(await retireItem(free.itemId, owner, false)).toEqual({ ok: true, cancelled: 1 });
    const [row] = await db.select({ status: item.status }).from(item).where(eq(item.id, free.itemId));
    expect(row!.status).toBe("retired");
    const [b] = await db.select({ status: booking.status }).from(booking).where(eq(booking.id, coming!.id));
    expect(b!.status).toBe("cancelled");
    const told = await db.select().from(notification).where(and(eq(notification.memberId, borrower), eq(notification.kind, "booking.owner-cancelled")));
    expect(told).toHaveLength(1);

    // Changed my mind.
    expect(await restoreItem(free.itemId, other, false)).toBe(false);
    expect(await restoreItem(free.itemId, owner, false)).toBe(true);
  });

  it("tells the borrower and the owner on the last day, once", async () => {
    const it = await anItem("Escabeau dernier jour");
    const [b] = await loan(it, borrower, addDays(today(), -3), today(), "active");
    await sendLastDayReminders();
    await sendLastDayReminders();
    const mine = await db.select().from(notification).where(eq(notification.entityRef, `booking:${b!.id}`));
    expect(mine.map((n) => `${n.kind}:${n.memberId === borrower ? "emprunteur" : "propriétaire"}`).sort()).toEqual(["booking.last-day-owner:propriétaire", "booking.last-day:emprunteur"]);
  });
});
