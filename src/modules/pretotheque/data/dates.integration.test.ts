/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Changing a loan's dates: the owner decides, the borrower asks (and the loan keeps its dates until
 * the owner answers).
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { addDays, today } from "@/core/date";
import { booking, item, itemUnit, member, notification, user } from "@/core/db/schema";
import { answerDatesProposal, ownerSetBookingDates, updateBookingDates } from "./bookings";

describe("changing the dates of a loan", () => {
  const ids = { users: [] as string[], members: [] as string[] };
  let owner: string;
  let borrower: string;
  let itemId: string;
  let unitId: string;
  const d = (n: number) => addDays(today(), n);

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `dates-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    ids.users.push(userId);
    ids.members.push(m!.id);
    return m!.id;
  }
  const loan = async (start: string, end: string, status: string) =>
    (await db.insert(booking).values({ itemId, unitId, borrowerId: borrower, startDate: start, endDate: end, status }).returning())[0]!;
  const fresh = async (id: string) => (await db.select().from(booking).where(eq(booking.id, id)))[0]!;
  const noted = async (memberId: string, kind: string) => (await db.select().from(notification).where(and(eq(notification.memberId, memberId), eq(notification.kind, kind)))).length;

  beforeAll(async () => {
    owner = await someone("Léa Prêteuse");
    borrower = await someone("Tom Emprunteur");
    const [it] = await db.insert(item).values({ slug: `dates-${randomUUID()}`, ownerId: owner, name: "Remorque", category: "bricolage", maxLoanDays: 10 }).returning();
    itemId = it!.id;
    unitId = (await db.insert(itemUnit).values({ itemId }).returning())[0]!.id;
  });

  afterAll(async () => {
    await db.delete(notification).where(inArray(notification.memberId, ids.members));
    await db.delete(booking).where(eq(booking.itemId, itemId));
    await db.delete(itemUnit).where(eq(itemUnit.itemId, itemId));
    await db.delete(item).where(eq(item.id, itemId));
    await db.delete(member).where(inArray(member.id, ids.members));
    await db.delete(user).where(inArray(user.id, ids.users));
  });

  it("a pending request just changes; an accepted loan only gets a proposal, which the owner accepts or refuses", async () => {
    const pending = await loan(d(10), d(11), "pending");
    const r1 = await updateBookingDates(pending.id, borrower, d(12), d(13));
    expect(r1).toMatchObject({ ok: true, proposed: false });
    expect((await fresh(pending.id)).startDate).toBe(d(12));
    await db.delete(booking).where(eq(booking.id, pending.id));

    const approved = await loan(d(20), d(21), "approved");
    const r2 = await updateBookingDates(approved.id, borrower, d(20), d(23));
    expect(r2).toMatchObject({ ok: true, proposed: true });
    let row = await fresh(approved.id);
    expect([row.startDate, row.endDate, row.status]).toEqual([d(20), d(21), "approved"]);
    expect([row.proposedStartDate, row.proposedEndDate]).toEqual([d(20), d(23)]);
    expect(await noted(owner, "booking.dates-proposed")).toBe(1);

    // Only the owner answers.
    expect(await answerDatesProposal(approved.id, borrower, false, true)).toMatchObject({ ok: false, reason: "forbidden" });
    expect(await answerDatesProposal(approved.id, owner, false, false)).toMatchObject({ ok: true });
    row = await fresh(approved.id);
    expect([row.endDate, row.proposedEndDate]).toEqual([d(21), null]);
    expect(await noted(borrower, "booking.proposal-refused")).toBe(1);

    await updateBookingDates(approved.id, borrower, d(20), d(23));
    expect(await answerDatesProposal(approved.id, owner, false, true)).toMatchObject({ ok: true });
    row = await fresh(approved.id);
    expect([row.startDate, row.endDate, row.proposedEndDate]).toEqual([d(20), d(23), null]);
    expect(await noted(borrower, "booking.proposal-accepted")).toBe(1);
    expect(await answerDatesProposal(approved.id, owner, false, true)).toMatchObject({ ok: false, reason: "no-proposal" });
  });

  it("the owner changes a loan as often as they like (past the maximum length too), not onto another loan, and the borrower is told", async () => {
    const mine = await loan(d(40), d(41), "approved");
    const other = await loan(d(70), d(72), "approved");
    expect(await ownerSetBookingDates(mine.id, borrower, false, d(40), d(42))).toMatchObject({ ok: false, reason: "forbidden" });
    expect(await ownerSetBookingDates(mine.id, owner, false, d(40), d(52))).toMatchObject({ ok: true }); // 13 days, max is 10
    expect((await fresh(mine.id)).endDate).toBe(d(52));
    expect(await ownerSetBookingDates(mine.id, owner, false, d(41), d(44))).toMatchObject({ ok: true });
    expect(await noted(borrower, "booking.dates-changed-by-owner")).toBe(2);
    expect(await ownerSetBookingDates(mine.id, owner, false, d(69), d(71))).toMatchObject({ ok: false, reason: "overlap" });
    await db.delete(booking).where(inArray(booking.id, [mine.id, other.id]));
  });

  it("a loan under way can be extended, with the owner's yes", async () => {
    const out = await loan(d(-2), d(1), "active");
    expect(await updateBookingDates(out.id, borrower, d(-2), d(4))).toMatchObject({ ok: true, proposed: true });
    expect((await fresh(out.id)).endDate).toBe(d(1));
    expect(await answerDatesProposal(out.id, owner, false, true)).toMatchObject({ ok: true });
    expect((await fresh(out.id)).endDate).toBe(d(4));
  });
});
