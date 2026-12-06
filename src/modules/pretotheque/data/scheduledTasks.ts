import { and, eq, lt, lte } from "drizzle-orm";
import { sendMealReminders } from "@/modules/repas/data/meals";
import { sendHelpReminders } from "@/modules/coup-de-main/data";
import { db } from "@/core/db/client";
import { booking, item, member, user } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { homeIds } from "@/modules/household/data";
import { notifyHome } from "@/modules/household/notify";
import { wantsEmail } from "@/core/notifications/preferences";
import { logActivity } from "@/core/activity";
import { addDays, formatFrench, today, type CalendarDate } from "@/core/date";
import { syncAllAchievements } from "@/core/achievements/engine";
import { sendMail } from "@/core/mail/send";
import { OverdueBorrowerEmail } from "@/core/mail/templates/OverdueBorrowerEmail";
import { OverdueOwnerEmail } from "@/core/mail/templates/OverdueOwnerEmail";

/**
 * A pending request whose whole window has already passed was never acted
 * on in time — rejecting it (rather than leaving it pending forever) keeps
 * "À valider" honest and frees the borrower to ask again with new dates.
 */
export async function expireStalePendingRequests(): Promise<number> {
  const stale = await db
    .select({ booking, itemName: item.name })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .where(and(eq(booking.status, "pending"), lt(booking.endDate, today())));

  for (const { booking: b, itemName } of stale) {
    await db
      .update(booking)
      .set({ status: "rejected", updatedAt: new Date() })
      .where(eq(booking.id, b.id));

    await logActivity({
      section: "pretotheque",
      kind: "booking.expired",
      actorId: b.borrowerId,
      subjectRef: `booking:${b.id}`,
      payload: { itemName },
    });
    await createNotification({
      memberId: b.borrowerId,
      kind: "booking.expired",
      entityRef: `booking:${b.id}`,
      payload: { itemName },
    });
  }

  return stale.length;
}

/**
 * One reminder per booking, the day before pickup — checks for an existing
 * `booking.pickup-reminder` notification on the same booking instead of a
 * dedicated "already reminded" column, since this only ever needs to fire once.
 */
export async function sendPickupReminders(): Promise<number> {
  const tomorrow = addDays(today(), 1);

  const dueTomorrow = await db
    .select({ booking, itemName: item.name })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .where(and(eq(booking.status, "approved"), eq(booking.startDate, tomorrow)));

  let sent = 0;
  for (const { booking: b, itemName } of dueTomorrow) {
    const alreadySent = await db.query.notification.findFirst({
      where: (n, { and, eq }) =>
        and(eq(n.entityRef, `booking:${b.id}`), eq(n.kind, "booking.pickup-reminder")),
    });
    if (alreadySent) continue;

    await createNotification({
      memberId: b.borrowerId,
      kind: "booking.pickup-reminder",
      entityRef: `booking:${b.id}`,
      payload: { itemName, startDate: b.startDate as CalendarDate },
    });
    sent += 1;
  }

  return sent;
}

/**
 * The last day of a loan, in the morning: the borrower hears « c'est le dernier jour » (with a way to
 * ask for more time), and so does the owner, who then knows what to expect. One of each per booking.
 */
export async function sendLastDayReminders(): Promise<number> {
  const due = await db
    .select({ booking, itemName: item.name, slug: item.slug, ownerId: item.ownerId, borrowerName: user.name })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .innerJoin(member, eq(member.id, booking.borrowerId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(and(eq(booking.status, "active"), eq(booking.endDate, today())));

  let sent = 0;
  for (const { booking: b, itemName, slug, ownerId, borrowerName } of due) {
    for (const kind of ["booking.last-day", "booking.last-day-owner"] as const) {
      const already = await db.query.notification.findFirst({
        where: (n, { and, eq }) => and(eq(n.entityRef, `booking:${b.id}`), eq(n.kind, kind)),
      });
      if (already || (kind === "booking.last-day-owner" && ownerId === b.borrowerId)) continue;
      const entry = { kind, entityRef: `booking:${b.id}`, payload: { itemName, slug, borrowerName, endDate: b.endDate as CalendarDate } };
      if (kind === "booking.last-day") await createNotification({ memberId: b.borrowerId, ...entry });
      else await notifyHome(ownerId, entry, [b.borrowerId]);
      sent += 1;
    }
  }
  return sent;
}

/**
 * J+1: the borrower gets a nudge as soon as an active loan is at least one
 * day past its return date. Always creates the in-app notification; the
 * email on top honors the borrower's own preference (docs/03-roadmap.md).
 */
export async function sendOverdueBorrowerReminders(): Promise<number> {
  const overdue = await db
    .select({ booking, itemName: item.name, ownerId: item.ownerId })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .where(and(eq(booking.status, "active"), lt(booking.endDate, today())));

  let sent = 0;
  for (const { booking: b, itemName, ownerId } of overdue) {
    const alreadySent = await db.query.notification.findFirst({
      where: (n, { and, eq }) =>
        and(eq(n.entityRef, `booking:${b.id}`), eq(n.kind, "booking.overdue-borrower")),
    });
    if (alreadySent) continue;

    await createNotification({
      memberId: b.borrowerId,
      kind: "booking.overdue-borrower",
      entityRef: `booking:${b.id}`,
      payload: { itemName, endDate: b.endDate as CalendarDate },
    });

    const borrowerMember = await db.query.member.findFirst({ where: (m, { eq }) => eq(m.id, b.borrowerId) });
    if (borrowerMember && wantsEmail(borrowerMember.notifPrefs, "overdueReminder")) {
      const [borrowerUser, ownerMember] = await Promise.all([
        db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, borrowerMember.userId) }),
        db.query.member.findFirst({ where: (m, { eq }) => eq(m.id, ownerId) }),
      ]);
      const ownerUser = ownerMember
        ? await db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, ownerMember.userId) })
        : null;
      if (borrowerUser && ownerUser) {
        const appUrl = process.env.APP_URL ?? "http://localhost:3000";
        await sendMail({
          to: borrowerUser.email,
          subject: `LE CLHUB — ${itemName} est en retard`,
          react: OverdueBorrowerEmail({
            itemName,
            ownerName: ownerUser.name,
            endDateLabel: formatFrench(b.endDate as CalendarDate),
            appUrl,
          }),
          devFallbackMessage: `Overdue reminder to borrower ${borrowerUser.email} re ${itemName}`,
        });
      }
    }
    sent += 1;
  }

  return sent;
}

/**
 * J+3: the owner is looped in once a loan is at least three days overdue —
 * the borrower's already had two days' notice on their own. Same
 * always-notify / preference-gated-email split as the borrower reminder.
 */
export async function sendOverdueOwnerReminders(): Promise<number> {
  const threshold = addDays(today(), -3);

  const overdue = await db
    .select({ booking, itemName: item.name, ownerId: item.ownerId })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .where(and(eq(booking.status, "active"), lte(booking.endDate, threshold)));

  let sent = 0;
  for (const { booking: b, itemName, ownerId } of overdue) {
    const alreadySent = await db.query.notification.findFirst({
      where: (n, { and, eq }) => and(eq(n.entityRef, `booking:${b.id}`), eq(n.kind, "booking.overdue-owner")),
    });
    if (alreadySent) continue;

    await notifyHome(ownerId, { kind: "booking.overdue-owner", entityRef: `booking:${b.id}`, payload: { itemName, endDate: b.endDate as CalendarDate } });

    for (const homeId of await homeIds(ownerId)) {
      const ownerMember = await db.query.member.findFirst({ where: (m, { eq }) => eq(m.id, homeId) });
      if (!ownerMember || !wantsEmail(ownerMember.notifPrefs, "overdueReminder")) continue;
      const [ownerUser, borrowerMember] = await Promise.all([
        db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, ownerMember.userId) }),
        db.query.member.findFirst({ where: (m, { eq }) => eq(m.id, b.borrowerId) }),
      ]);
      const borrowerUser = borrowerMember
        ? await db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, borrowerMember.userId) })
        : null;
      if (ownerUser && borrowerUser) {
        const appUrl = process.env.APP_URL ?? "http://localhost:3000";
        await sendMail({
          to: ownerUser.email,
          subject: `LE CLHUB — ${itemName} n'est toujours pas rendu`,
          react: OverdueOwnerEmail({
            itemName,
            borrowerName: borrowerUser.name,
            endDateLabel: formatFrench(b.endDate as CalendarDate),
            appUrl,
          }),
          devFallbackMessage: `Overdue reminder to owner ${ownerUser.email} re ${itemName}`,
        });
      }
    }
    sent += 1;
  }

  return sent;
}

export interface ScheduledTasksSummary {
  expired: number;
  remindersSent: number;
  lastDayRemindersSent: number;
  overdueBorrowerRemindersSent: number;
  overdueOwnerRemindersSent: number;
  badgesUnlocked: number;
  mealRemindersSent: number;
  helpRemindersSent: number;
}

export async function runScheduledTasks(): Promise<ScheduledTasksSummary> {
  const [expired, remindersSent, lastDayRemindersSent, overdueBorrowerRemindersSent, overdueOwnerRemindersSent, badgesUnlocked, mealRemindersSent, helpRemindersSent] =
    await Promise.all([
      expireStalePendingRequests(),
      sendPickupReminders(),
      sendLastDayReminders(),
      sendOverdueBorrowerReminders(),
      sendOverdueOwnerReminders(),
      syncAllAchievements(),
      // The day before a meal: each member guest hears what they bring.
      sendMealReminders(),
      // The day before a « coup de main »: who was picked, and who comes.
      sendHelpReminders(),
    ]);
  return { expired, remindersSent, lastDayRemindersSent, overdueBorrowerRemindersSent, overdueOwnerRemindersSent, badgesUnlocked, mealRemindersSent, helpRemindersSent };
}
