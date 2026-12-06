import { and, desc, eq, gte, inArray, isNull, lte } from "drizzle-orm";
import { db } from "@/core/db/client";
import { booking, item, member, user, type Booking, type Item } from "@/core/db/schema";
import { logActivity } from "@/core/activity";
import { createNotification } from "@/core/notifications";
import { createActionToken } from "@/core/action-tokens";
import { addDays, compare, formatFrench, parse, today, type CalendarDate } from "@/core/date";
import { sendMail } from "@/core/mail/send";
import { BookingRequestEmail } from "@/core/mail/templates/BookingRequestEmail";
import { wantsEmail } from "@/core/notifications/preferences";
import {
  busyRanges,
  canBook,
  combinedBusyRanges,
  findAvailableUnitIndex,
  suggestAlternatives,
  type Range,
} from "@/modules/pretotheque/domain/availability";
import { listActiveUnitsForItem } from "@/modules/pretotheque/data/itemUnits";
import { homeIds, isTheirs } from "@/modules/household/data";
import { notifyHome } from "@/modules/household/notify";
import { notifyWaitlistIfFreed } from "@/modules/pretotheque/data/waitlist";

export interface BookingRequestInput {
  itemId: string;
  borrowerId: string;
  startDate: string; // CalendarDate-shaped "YYYY-MM-DD"
  endDate: string;
  message?: string | null;
  /** Set when this request is one item of a "chantier" — see project.ts. */
  projectId?: string | null;
  /** The owner already said yes elsewhere (a « coup de main » they answered): confirmed at once. */
  forceApprove?: boolean;
  /** No notification to the owner: the caller tells them in its own words. */
  silent?: boolean;
}

export type BookingRequestResult =
  | { ok: true; booking: Booking; status: "pending" | "approved" }
  | { ok: false; reason: "item-not-found" }
  | { ok: false; reason: "item-unavailable" } // item is broken/retired/unavailable
  | { ok: false; reason: "db-conflict" } // exclusion constraint caught a genuine race
  | { ok: false; reason: "invalid-range" }
  | { ok: false; reason: "too-long"; requestedDays: number; maxDays: number }
  // suggestions: up to 3 free ranges of the same length nearby, so a rejection
  // comes with "libre du 15 au 18" instead of a bare "c'est pris".
  | { ok: false; reason: "overlap"; conflictingRange: Range; suggestions: Range[] };

export async function listBookingsForUnit(unitId: string): Promise<Booking[]> {
  return db.select().from(booking).where(eq(booking.unitId, unitId));
}

async function listBookingsForUnits(unitIds: string[]): Promise<Booking[]> {
  if (unitIds.length === 0) return [];
  return db.select().from(booking).where(inArray(booking.unitId, unitIds));
}

export interface BookingWithBorrower extends Booking {
  borrowerName: string;
}

export async function listBookingsWithBorrowerForItem(
  itemId: string,
): Promise<BookingWithBorrower[]> {
  const rows = await db
    .select({ booking, borrowerName: user.name })
    .from(booking)
    .innerJoin(member, eq(member.id, booking.borrowerId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(booking.itemId, itemId));

  return rows.map((row) => ({ ...row.booking, borrowerName: row.borrowerName }));
}

export interface BookingWithItem extends Booking {
  item: Item;
  borrowerName: string;
}

export async function getBookingWithItem(bookingId: string): Promise<BookingWithItem | null> {
  const row = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!row) return null;

  const [relatedItem, borrowerMember] = await Promise.all([
    db.query.item.findFirst({ where: (i, { eq }) => eq(i.id, row.itemId) }),
    db.query.member.findFirst({ where: (m, { eq }) => eq(m.id, row.borrowerId) }),
  ]);
  if (!relatedItem || !borrowerMember) return null;

  const borrowerUser = await db.query.user.findFirst({
    where: (u, { eq }) => eq(u.id, borrowerMember.userId),
  });

  return { ...row, item: relatedItem, borrowerName: borrowerUser?.name ?? "Un membre" };
}

export type RespondResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "forbidden" } // respondedBy is neither the item's owner nor lives with them
  | { ok: false; reason: "already-responded" }
  | { ok: false; reason: "conflict" }; // exclusion constraint — dates got taken since the request was made

/**
 * Approves or rejects a pending request, and tells the borrower (and whoever
 * the owner lives with). `respondedBy` must be the item's owner or live with
 * them — the email-token flow already guarantees this (the token is minted
 * for one of them), but this check is what actually protects the in-app
 * dashboard action, where any logged-in member could otherwise pass any
 * bookingId. Approving can still race another booking confirmed in the
 * meantime — same exclusion-constraint safety net as createBookingRequest.
 */
export async function respondToBooking(
  bookingId: string,
  decision: "approved" | "rejected",
  respondedBy: string,
): Promise<RespondResult> {
  const existing = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!existing) return { ok: false, reason: "not-found" };

  const relatedItem = await db.query.item.findFirst({
    where: (i, { eq }) => eq(i.id, existing.itemId),
  });
  if (!relatedItem || !(await isTheirs(relatedItem.ownerId, respondedBy))) {
    return { ok: false, reason: "forbidden" };
  }

  if (existing.status !== "pending") return { ok: false, reason: "already-responded" };

  let updated: Booking | undefined;
  try {
    // Still pending: two people of the same home may answer at the same moment, the first one counts.
    [updated] = await db
      .update(booking)
      .set({ status: decision, respondedAt: new Date(), respondedBy, updatedAt: new Date() })
      .where(and(eq(booking.id, bookingId), eq(booking.status, "pending")))
      .returning();
  } catch (error) {
    if (isExclusionViolation(error)) return { ok: false, reason: "conflict" };
    throw error;
  }
  if (!updated) return { ok: false, reason: "already-responded" };

  const kind = decision === "approved" ? "booking.approved" : "booking.rejected";
  const entityRef = `booking:${bookingId}`;
  const payload = { itemName: relatedItem.name, startDate: updated.startDate, endDate: updated.endDate };
  await logActivity({ section: "pretotheque", kind, actorId: respondedBy, subjectRef: entityRef, payload });
  if (updated.borrowerId !== respondedBy) await createNotification({ memberId: updated.borrowerId, kind, entityRef, payload });
  const [by, borrowerName] = await Promise.all([nameOf(respondedBy), nameOf(updated.borrowerId)]);
  await notifyHome(relatedItem.ownerId, { kind: "booking.home-answered", entityRef, payload: { ...payload, by, borrowerName, accepted: decision === "approved" } }, [respondedBy, updated.borrowerId]);
  return { ok: true, booking: updated };
}

const nameOf = async (memberId: string) => (await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, memberId)).limit(1))[0]?.name ?? "Un membre";

function isExclusionViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23P01"
  );
}

/**
 * The application-level check below (canBook) exists to give a clear,
 * specific rejection reason — it is not what actually prevents double
 * bookings. That guarantee is the Postgres exclusion constraint (see
 * docs/02-architecture.md §3.3): if two requests race past this check at
 * the same instant, the second INSERT fails and we translate that into
 * "db-conflict" instead of a generic 500.
 */
export async function createBookingRequest(
  input: BookingRequestInput,
): Promise<BookingRequestResult> {
  const targetItem = await db.query.item.findFirst({
    where: (i, { eq }) => eq(i.id, input.itemId),
  });
  if (!targetItem) {
    return { ok: false, reason: "item-not-found" };
  }
  if (targetItem.status !== "available") {
    return { ok: false, reason: "item-unavailable" };
  }

  const units = await listActiveUnitsForItem(input.itemId);
  if (units.length === 0) {
    return { ok: false, reason: "item-unavailable" };
  }

  const start = parse(input.startDate);
  const end = parse(input.endDate);

  const unitBookings = await listBookingsForUnits(units.map((u) => u.id));
  const perUnitBusy = units.map((u) =>
    busyRanges(
      unitBookings
        .filter((b) => b.unitId === u.id)
        .map((b) => ({
          range: { start: b.startDate as CalendarDate, end: b.endDate as CalendarDate },
          status: b.status,
        })),
      targetItem.bufferDays,
    ),
  );
  // Only fully-booked-on-every-unit stretches actually block a new request
  // (ADR-004) — reuses canBook/suggestAlternatives unchanged, since a
  // single-unit item is just the case where perUnitBusy has one entry.
  const overallBusy = combinedBusyRanges(perUnitBusy);

  const check = canBook(
    { start, end },
    overallBusy,
    { maxLoanDays: targetItem.maxLoanDays, bufferDays: targetItem.bufferDays },
  );
  if (!check.ok) {
    if (check.reason === "overlap") {
      const earliestSearch = compare(today(), addDays(start, -14)) > 0 ? today() : addDays(start, -14);
      const suggestions = suggestAlternatives(
        overallBusy,
        { start, end },
        { start: earliestSearch, end: addDays(end, 120) },
        3,
      );
      return { ok: false, reason: "overlap", conflictingRange: check.conflictingRange, suggestions };
    }
    return check;
  }

  const chosenUnit = units[findAvailableUnitIndex(perUnitBusy, { start, end })];
  if (!chosenUnit) {
    // Shouldn't happen: the combined check above just confirmed some unit is free.
    return { ok: false, reason: "db-conflict" };
  }

  const home = await homeIds(targetItem.ownerId);
  // Taking a thing of one's own home asks nobody's leave: the others are told.
  const fromHome = home.length > 1 && home.includes(input.borrowerId);
  const status = input.forceApprove || targetItem.autoApprove || fromHome ? "approved" : "pending";

  let created: Booking | undefined;
  try {
    [created] = await db
      .insert(booking)
      .values({
        itemId: input.itemId,
        unitId: chosenUnit.id,
        borrowerId: input.borrowerId,
        startDate: input.startDate,
        endDate: input.endDate,
        message: input.message ?? null,
        projectId: input.projectId ?? null,
        status,
      })
      .returning();
  } catch (error) {
    if (isExclusionViolation(error)) {
      return { ok: false, reason: "db-conflict" };
    }
    throw error;
  }

  if (!created) {
    return { ok: false, reason: "db-conflict" };
  }

  await logActivity({
    section: "pretotheque",
    kind: status === "approved" ? "booking.approved" : "booking.requested",
    actorId: input.borrowerId,
    subjectRef: `booking:${created.id}`,
    payload: { itemName: targetItem.name, startDate: input.startDate, endDate: input.endDate },
  });

  if (!input.silent) {
    await notifyHome(
      targetItem.ownerId,
      {
        kind: status === "approved" ? "booking.auto-approved" : "booking.requested",
        entityRef: `booking:${created.id}`,
        payload: { itemName: targetItem.name, startDate: input.startDate, endDate: input.endDate },
      },
      fromHome ? [input.borrowerId] : [],
    );
  }

  if (status === "pending") {
    // Each with their own links: the first to answer counts.
    for (const id of home) await sendBookingRequestEmail(created, targetItem.name, id);
  }

  return { ok: true, booking: created, status };
}

async function sendBookingRequestEmail(
  createdBooking: Booking,
  itemName: string,
  ownerId: string,
): Promise<void> {
  const [ownerMember, borrowerMember] = await Promise.all([
    db.query.member.findFirst({ where: (m, { eq }) => eq(m.id, ownerId) }),
    db.query.member.findFirst({ where: (m, { eq }) => eq(m.id, createdBooking.borrowerId) }),
  ]);
  if (!ownerMember || !borrowerMember) return; // shouldn't happen — both were just referenced by FK
  // The in-app notification (flux, cloche) was already created regardless —
  // this only skips the extra mail, and the tokens that only exist for it.
  if (!wantsEmail(ownerMember.notifPrefs, "bookingRequest")) return;

  const [ownerUser, borrowerUser] = await Promise.all([
    db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, ownerMember.userId) }),
    db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, borrowerMember.userId) }),
  ]);
  if (!ownerUser || !borrowerUser) return;

  const [approveToken, rejectToken] = await Promise.all([
    createActionToken(ownerId, "booking.approve", { bookingId: createdBooking.id }),
    createActionToken(ownerId, "booking.reject", { bookingId: createdBooking.id }),
  ]);

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const startLabel = formatFrench(createdBooking.startDate as CalendarDate);
  const endLabel = formatFrench(createdBooking.endDate as CalendarDate);

  await sendMail({
    to: ownerUser.email,
    subject: `LE CLHUB — demande pour ${itemName}`,
    react: BookingRequestEmail({
      itemName,
      borrowerName: borrowerUser.name,
      startDateLabel: startLabel,
      endDateLabel: endLabel,
      message: createdBooking.message,
      approveUrl: `${appUrl}/valider/${approveToken}`,
      rejectUrl: `${appUrl}/valider/${rejectToken}`,
    }),
    devFallbackMessage: `Booking request email for ${ownerUser.email} — approve: ${appUrl}/valider/${approveToken} — reject: ${appUrl}/valider/${rejectToken}`,
  });
}

export type TransitionResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "forbidden" }
  | { ok: false; reason: "wrong-status" };

async function notifyOwnerOfTransition(
  updatedBooking: Booking,
  kind: "booking.picked-up" | "booking.returned",
): Promise<void> {
  const relatedItem = await db.query.item.findFirst({
    where: (i, { eq }) => eq(i.id, updatedBooking.itemId),
  });
  if (!relatedItem) return;

  await logActivity({
    section: "pretotheque",
    kind,
    actorId: updatedBooking.borrowerId,
    subjectRef: `booking:${updatedBooking.id}`,
    payload: { itemName: relatedItem.name },
  });

  await notifyHome(relatedItem.ownerId, { kind, entityRef: `booking:${updatedBooking.id}`, payload: { itemName: relatedItem.name } }, [updatedBooking.borrowerId]);
}

/** Only the borrower confirms pickup/return — see docs/01-produit.md §5.3. */
export async function markPickedUp(bookingId: string, memberId: string): Promise<TransitionResult> {
  const existing = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!existing) return { ok: false, reason: "not-found" };
  if (existing.borrowerId !== memberId) return { ok: false, reason: "forbidden" };
  if (existing.status !== "approved") return { ok: false, reason: "wrong-status" };

  const [updated] = await db
    .update(booking)
    .set({ status: "active", pickedUpAt: new Date(), updatedAt: new Date() })
    .where(eq(booking.id, bookingId))
    .returning();
  if (!updated) return { ok: false, reason: "not-found" };

  await notifyOwnerOfTransition(updated, "booking.picked-up");
  return { ok: true, booking: updated };
}

export async function markReturned(
  bookingId: string,
  memberId: string,
  returnCondition?: string | null,
): Promise<TransitionResult> {
  const existing = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!existing) return { ok: false, reason: "not-found" };
  if (existing.borrowerId !== memberId) return { ok: false, reason: "forbidden" };
  if (existing.status !== "active") return { ok: false, reason: "wrong-status" };

  const [updated] = await db
    .update(booking)
    .set({
      status: "returned",
      returnedAt: new Date(),
      returnCondition: returnCondition ?? null,
      updatedAt: new Date(),
    })
    .where(eq(booking.id, bookingId))
    .returning();
  if (!updated) return { ok: false, reason: "not-found" };

  await notifyOwnerOfTransition(updated, "booking.returned");
  await notifyWaitlistIfFreed(updated.itemId);
  return { ok: true, booking: updated };
}

export interface BookingWithItemSummary extends Booking {
  itemName: string;
  itemSlug: string;
}

/** "Mes emprunts" — every booking this member has made and not taken off their list, most recent first. */
export async function listBookingsByBorrower(memberId: string): Promise<BookingWithItemSummary[]> {
  const rows = await db
    .select({ booking, itemName: item.name, itemSlug: item.slug })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .where(and(eq(booking.borrowerId, memberId), isNull(booking.borrowerHiddenAt)))
    .orderBy(desc(booking.startDate));

  return rows.map((r) => ({ ...r.booking, itemName: r.itemName, itemSlug: r.itemSlug }));
}

/** Statuses a borrower may take off their list: the loan is over, nothing is waiting on it. */
const HIDEABLE = new Set(["returned", "rejected", "cancelled", "expired"]);

/** « Retirer » on a finished loan: gone from the borrower's list, kept everywhere else. */
export async function hideBookingFromBorrower(bookingId: string, memberId: string): Promise<TransitionResult> {
  const existing = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!existing) return { ok: false, reason: "not-found" };
  if (existing.borrowerId !== memberId) return { ok: false, reason: "forbidden" };
  if (!HIDEABLE.has(existing.status)) return { ok: false, reason: "wrong-status" };
  const [updated] = await db.update(booking).set({ borrowerHiddenAt: new Date() }).where(eq(booking.id, bookingId)).returning();
  return updated ? { ok: true, booking: updated } : { ok: false, reason: "not-found" };
}

export interface PendingRequestForOwner extends Booking {
  itemName: string;
  itemSlug: string;
  borrowerName: string;
}

/** "À valider" — pending requests on the things of this member's home. */
export async function listPendingRequestsForOwner(
  memberId: string,
): Promise<PendingRequestForOwner[]> {
  const rows = await db
    .select({ booking, itemName: item.name, itemSlug: item.slug, borrowerName: user.name })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .innerJoin(member, eq(member.id, booking.borrowerId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(and(inArray(item.ownerId, await homeIds(memberId)), eq(booking.status, "pending")))
    .orderBy(desc(booking.createdAt));

  return rows.map((r) => ({
    ...r.booking,
    itemName: r.itemName,
    itemSlug: r.itemSlug,
    borrowerName: r.borrowerName,
  }));
}

export interface PlanningBooking {
  id: string;
  itemId: string;
  startDate: string;
  endDate: string;
  status: string;
  borrowerName: string;
}

/**
 * Every booking touching `[windowStart, windowEnd]`, across every item —
 * the planning view's raw material. Pending requests are included (unlike
 * `busyRanges`) since the point of this view is to see everything at a
 * glance, confirmed or not.
 */
export async function listBookingsForPlanning(
  windowStart: string,
  windowEnd: string,
): Promise<PlanningBooking[]> {
  const rows = await db
    .select({ booking, borrowerName: user.name })
    .from(booking)
    .innerJoin(member, eq(member.id, booking.borrowerId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(
      and(
        inArray(booking.status, ["pending", "approved", "active"]),
        lte(booking.startDate, windowEnd),
        gte(booking.endDate, windowStart),
      ),
    );

  return rows.map((r) => ({
    id: r.booking.id,
    itemId: r.booking.itemId,
    startDate: r.booking.startDate,
    endDate: r.booking.endDate,
    status: r.booking.status,
    borrowerName: r.borrowerName,
  }));
}

export async function cancelBooking(bookingId: string, memberId: string): Promise<TransitionResult> {
  const existing = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!existing) return { ok: false, reason: "not-found" };
  if (existing.borrowerId !== memberId) return { ok: false, reason: "forbidden" };
  if (existing.status !== "pending" && existing.status !== "approved") {
    return { ok: false, reason: "wrong-status" };
  }

  const [updated] = await db
    .update(booking)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(booking.id, bookingId))
    .returning();
  if (!updated) return { ok: false, reason: "not-found" };

  const relatedItem = await db.query.item.findFirst({
    where: (i, { eq }) => eq(i.id, updated.itemId),
  });
  if (relatedItem) {
    await notifyHome(relatedItem.ownerId, { kind: "booking.cancelled", entityRef: `booking:${updated.id}`, payload: { itemName: relatedItem.name } }, [memberId]);
  }
  if (existing.status === "approved") {
    // Only a confirmed booking actually blocked anything — cancelling a
    // still-pending request frees nothing new.
    await notifyWaitlistIfFreed(updated.itemId);
  }

  return { ok: true, booking: updated };
}

export type DatesRejection =
  | { ok: false; reason: "invalid-range" }
  | { ok: false; reason: "too-long"; requestedDays: number; maxDays: number }
  | { ok: false; reason: "overlap"; conflictingRange: Range; suggestions: Range[] };

export type UpdateBookingDatesResult =
  | { ok: true; booking: Booking; /** Asked, not applied: the owner has to say yes. */ proposed: boolean }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "forbidden" }
  | { ok: false; reason: "wrong-status" }
  | DatesRejection
  | { ok: false; reason: "db-conflict" };

/**
 * Do these dates fit this booking's own unit, against every *other* booking on it (ADR-004: a
 * reschedule keeps the borrower's copy, it doesn't hand them another)? The owner changing a loan
 * isn't held to their own maximum length nor to the pause between loans: `relaxed`.
 */
async function datesFit(existing: Booking, targetItem: Item, newStartDate: string, newEndDate: string, relaxed: boolean): Promise<DatesRejection | null> {
  const start = parse(newStartDate);
  const end = parse(newEndDate);
  const otherBookings = (await listBookingsForUnit(existing.unitId)).filter((b) => b.id !== existing.id);
  const buffer = relaxed ? 0 : targetItem.bufferDays;
  const busy = busyRanges(
    otherBookings.map((b) => ({
      range: { start: b.startDate as CalendarDate, end: b.endDate as CalendarDate },
      status: b.status,
    })),
    buffer,
  );
  const check = canBook({ start, end }, busy, { maxLoanDays: relaxed ? null : targetItem.maxLoanDays, bufferDays: buffer });
  if (check.ok) return null;
  if (check.reason === "overlap") {
    const earliestSearch = compare(today(), addDays(start, -14)) > 0 ? today() : addDays(start, -14);
    const suggestions = suggestAlternatives(busy, { start, end }, { start: earliestSearch, end: addDays(end, 120) }, 3);
    return { ok: false, reason: "overlap", conflictingRange: check.conflictingRange, suggestions };
  }
  return check as DatesRejection;
}

const CHANGEABLE = ["pending", "approved", "active"];

/**
 * « Déplacer ou étirer sa réservation » (docs/01-produit.md §5.2), by the borrower. While the owner
 * hasn't answered (`pending`) the dates simply change. Once they accepted — or the loan is under
 * way, to extend it — a change is only *asked*: the loan keeps its dates until the owner says yes.
 */
export async function updateBookingDates(
  bookingId: string,
  memberId: string,
  newStartDate: string,
  newEndDate: string,
): Promise<UpdateBookingDatesResult> {
  const existing = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!existing) return { ok: false, reason: "not-found" };
  if (existing.borrowerId !== memberId) return { ok: false, reason: "forbidden" };
  if (!CHANGEABLE.includes(existing.status)) return { ok: false, reason: "wrong-status" };
  if (existing.startDate === newStartDate && existing.endDate === newEndDate) {
    return { ok: true, booking: existing, proposed: false };
  }

  const targetItem = await db.query.item.findFirst({ where: (i, { eq }) => eq(i.id, existing.itemId) });
  if (!targetItem) return { ok: false, reason: "not-found" };
  const rejection = await datesFit(existing, targetItem, newStartDate, newEndDate, false);
  if (rejection) return rejection;

  try {
    if (existing.status === "pending") {
      const [updated] = await db
        .update(booking)
        .set({ startDate: newStartDate, endDate: newEndDate, updatedAt: new Date() })
        .where(eq(booking.id, bookingId))
        .returning();
      return updated ? { ok: true, booking: updated, proposed: false } : { ok: false, reason: "not-found" };
    }
    const [updated] = await db
      .update(booking)
      .set({ proposedStartDate: newStartDate, proposedEndDate: newEndDate, proposedAt: new Date(), updatedAt: new Date() })
      .where(eq(booking.id, bookingId))
      .returning();
    if (!updated) return { ok: false, reason: "not-found" };
    await notifyHome(targetItem.ownerId, {
      kind: "booking.dates-proposed",
      entityRef: `booking:${bookingId}`,
      payload: { itemName: targetItem.name, borrowerName: await nameOf(memberId), startDate: newStartDate, endDate: newEndDate, active: existing.status === "active" },
    });
    return { ok: true, booking: updated, proposed: true };
  } catch (error) {
    if (isExclusionViolation(error)) return { ok: false, reason: "db-conflict" };
    throw error;
  }
}

export type OwnerDatesResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: "not-found" | "forbidden" | "wrong-status" | "no-proposal" | "db-conflict" }
  | DatesRejection;

/** The owner's loan (or of someone they live with), their call: they change its dates as often as they like, the borrower is told. */
export async function ownerSetBookingDates(
  bookingId: string,
  ownerId: string,
  isAdmin: boolean,
  newStartDate: string,
  newEndDate: string,
): Promise<OwnerDatesResult> {
  const existing = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!existing) return { ok: false, reason: "not-found" };
  const targetItem = await db.query.item.findFirst({ where: (i, { eq }) => eq(i.id, existing.itemId) });
  if (!targetItem) return { ok: false, reason: "not-found" };
  if (!isAdmin && !(await isTheirs(targetItem.ownerId, ownerId))) return { ok: false, reason: "forbidden" };
  if (!CHANGEABLE.includes(existing.status)) return { ok: false, reason: "wrong-status" };
  return applyDates(existing, targetItem, newStartDate, newEndDate, "booking.dates-changed-by-owner");
}

async function applyDates(existing: Booking, targetItem: Item, newStartDate: string, newEndDate: string, kind: string): Promise<OwnerDatesResult> {
  if (existing.startDate !== newStartDate || existing.endDate !== newEndDate) {
    const rejection = await datesFit(existing, targetItem, newStartDate, newEndDate, true);
    if (rejection) return rejection;
  }
  try {
    const [updated] = await db
      .update(booking)
      .set({ startDate: newStartDate, endDate: newEndDate, proposedStartDate: null, proposedEndDate: null, proposedAt: null, updatedAt: new Date() })
      .where(eq(booking.id, existing.id))
      .returning();
    if (!updated) return { ok: false, reason: "not-found" };
    if (existing.borrowerId !== targetItem.ownerId) {
      await createNotification({
        memberId: existing.borrowerId,
        kind,
        entityRef: `booking:${existing.id}`,
        payload: { itemName: targetItem.name, slug: targetItem.slug, startDate: newStartDate, endDate: newEndDate },
      });
    }
    if (compare(newEndDate as CalendarDate, existing.endDate as CalendarDate) < 0 || compare(newStartDate as CalendarDate, existing.startDate as CalendarDate) > 0) {
      await notifyWaitlistIfFreed(existing.itemId);
    }
    return { ok: true, booking: updated };
  } catch (error) {
    if (isExclusionViolation(error)) return { ok: false, reason: "db-conflict" };
    throw error;
  }
}

/** « Accepter » or « Refuser » the dates a borrower asked for; the borrower is told either way. */
export async function answerDatesProposal(bookingId: string, ownerId: string, isAdmin: boolean, accept: boolean): Promise<OwnerDatesResult> {
  const existing = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, bookingId) });
  if (!existing) return { ok: false, reason: "not-found" };
  const targetItem = await db.query.item.findFirst({ where: (i, { eq }) => eq(i.id, existing.itemId) });
  if (!targetItem) return { ok: false, reason: "not-found" };
  if (!isAdmin && !(await isTheirs(targetItem.ownerId, ownerId))) return { ok: false, reason: "forbidden" };
  if (!existing.proposedStartDate || !existing.proposedEndDate) return { ok: false, reason: "no-proposal" };
  if (accept) return applyDates(existing, targetItem, existing.proposedStartDate, existing.proposedEndDate, "booking.proposal-accepted");
  const [updated] = await db
    .update(booking)
    .set({ proposedStartDate: null, proposedEndDate: null, proposedAt: null, updatedAt: new Date() })
    .where(eq(booking.id, bookingId))
    .returning();
  if (!updated) return { ok: false, reason: "not-found" };
  await createNotification({
    memberId: existing.borrowerId,
    kind: "booking.proposal-refused",
    entityRef: `booking:${bookingId}`,
    payload: { itemName: targetItem.name, slug: targetItem.slug, startDate: existing.startDate, endDate: existing.endDate },
  });
  return { ok: true, booking: updated };
}

export interface LoanForOwner extends Booking {
  itemName: string;
  itemSlug: string;
  borrowerName: string;
}

/** The loans of one's home's objects that are accepted or under way (and not over): to follow, and to change the dates of. */
export async function listLoansForOwner(memberId: string): Promise<LoanForOwner[]> {
  const rows = await db
    .select({ booking, itemName: item.name, itemSlug: item.slug, borrowerName: user.name })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .innerJoin(member, eq(member.id, booking.borrowerId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(and(inArray(item.ownerId, await homeIds(memberId)), inArray(booking.status, ["approved", "active"])))
    .orderBy(booking.startDate);
  return rows.map((r) => ({ ...r.booking, itemName: r.itemName, itemSlug: r.itemSlug, borrowerName: r.borrowerName }));
}
