import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { actionToken, activity, booking, household, householdMember, item, itemUnit, member, notification, user } from "@/core/db/schema";
import { addDays, today } from "@/core/date";
import { leaveHousehold } from "@/modules/household/data";
import { createBookingRequest, listLoansForOwner, listPendingRequestsForOwner, ownerSetBookingDates, respondToBooking } from "./bookings";
import { deleteOwnItem, retireItem } from "./items";

/** One home, one garage: what one adds, the other lends, manages and hears about — until they part. */
describe("a garage shared by a home", () => {
  const users: string[] = [];
  const members: string[] = [];
  let lea = "";
  let sam = "";
  let tom = "";
  let itemId = "";
  let homeId = "";
  const d = (n: number) => addDays(today(), n);

  async function someone(name: string) {
    const id = randomUUID();
    // No mail: these addresses lead nowhere.
    await db.insert(user).values({ id, name, email: `home-${id}@example.test`, emailVerified: true });
    const [m] = await db.insert(member).values({ userId: id, notifPrefs: { bookingRequest: false, overdueReminder: false } }).returning();
    users.push(id);
    members.push(m!.id);
    return m!.id;
  }
  const told = async (memberId: string, ref: string) => (await db.select({ kind: notification.kind }).from(notification).where(and(eq(notification.memberId, memberId), eq(notification.entityRef, `booking:${ref}`)))).map((n) => n.kind);
  async function ask(borrowerId: string, from: number) {
    const r = await createBookingRequest({ itemId, borrowerId, startDate: d(from), endDate: d(from + 1) });
    if (!r.ok) throw new Error(r.reason);
    return r;
  }

  beforeAll(async () => {
    lea = await someone("Léa Maison");
    sam = await someone("Sam Maison");
    tom = await someone("Tom Voisin");
    homeId = (await db.insert(household).values({}).returning())[0]!.id;
    await db.insert(householdMember).values([{ householdId: homeId, memberId: lea }, { householdId: homeId, memberId: sam }]);
    itemId = (await db.insert(item).values({ slug: `home-${randomUUID()}`, ownerId: lea, name: "Remorque", category: "bricolage" }).returning())[0]!.id;
    await db.insert(itemUnit).values({ itemId });
  });

  afterAll(async () => {
    await db.delete(notification).where(inArray(notification.memberId, members));
    await db.delete(activity).where(inArray(activity.actorId, members));
    await db.delete(booking).where(eq(booking.itemId, itemId));
    await db.delete(itemUnit).where(eq(itemUnit.itemId, itemId));
    await db.delete(item).where(eq(item.id, itemId));
    await db.delete(household).where(eq(household.id, homeId));
    await db.delete(actionToken).where(inArray(actionToken.memberId, members));
    await db.delete(member).where(inArray(member.id, members));
    await db.delete(user).where(inArray(user.id, users));
  });

  it("both hear of a request, either answers, the borrower and the other are told", async () => {
    const { booking: b, status } = await ask(tom, 10);
    expect(status).toBe("pending");
    expect([await told(lea, b.id), await told(sam, b.id)]).toEqual([["booking.requested"], ["booking.requested"]]);
    expect((await listPendingRequestsForOwner(sam)).map((r) => r.id)).toEqual([b.id]);
    expect(await respondToBooking(b.id, "approved", tom)).toMatchObject({ ok: false, reason: "forbidden" });
    expect(await respondToBooking(b.id, "approved", sam)).toMatchObject({ ok: true });
    expect(await respondToBooking(b.id, "rejected", lea)).toMatchObject({ ok: false, reason: "already-responded" });
    expect(await told(tom, b.id)).toEqual(["booking.approved"]);
    expect(await told(lea, b.id)).toContain("booking.home-answered");
    expect(await told(sam, b.id)).toEqual(["booking.requested"]);
    expect((await listLoansForOwner(sam)).map((r) => r.id)).toEqual([b.id]);
    expect(await ownerSetBookingDates(b.id, sam, false, d(10), d(12))).toMatchObject({ ok: true });
  });

  it("taking a thing of one's own home needs no answer; the other is told", async () => {
    const { booking: b, status } = await ask(sam, 30);
    expect(status).toBe("approved");
    expect([await told(lea, b.id), await told(sam, b.id)]).toEqual([["booking.auto-approved"], []]);
  });

  it("once they part, the thing is only its owner's", async () => {
    await leaveHousehold(sam);
    const { booking: b } = await ask(tom, 50);
    expect(await told(sam, b.id)).toEqual([]);
    expect(await listPendingRequestsForOwner(sam)).toEqual([]);
    expect(await respondToBooking(b.id, "approved", sam)).toMatchObject({ ok: false, reason: "forbidden" });
    expect(await retireItem(itemId, sam, false)).toMatchObject({ ok: false, reason: "forbidden" });
    expect(await deleteOwnItem(itemId, sam)).toMatchObject({ ok: false, reason: "not-yours" });
  });
});
