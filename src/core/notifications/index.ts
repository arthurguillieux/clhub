import { tellMember } from "@/core/presence/ears";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/core/db/client";
import { notification, type Notification } from "@/core/db/schema";

export async function createNotification(entry: {
  memberId: string;
  kind: string;
  entityRef?: string;
  payload?: Record<string, unknown>;
}): Promise<Notification> {
  const [row] = await db
    .insert(notification)
    .values({
      memberId: entry.memberId,
      kind: entry.kind,
      entityRef: entry.entityRef ?? null,
      payload: entry.payload ?? {},
    })
    .returning();

  if (!row) {
    throw new Error("Failed to create notification");
  }
  // The bell of a page that is open rings at once.
  tellMember(entry.memberId, "beat");
  // The phone's echo, without holding up whatever created the notification.
  void import("./push").then(({ pushNotification }) => pushNotification(row)).catch((error) => console.error("Push failed", error));
  return row;
}

export async function listNotifications(memberId: string, limit = 20): Promise<Notification[]> {
  return db
    .select()
    .from(notification)
    .where(eq(notification.memberId, memberId))
    .orderBy(desc(notification.createdAt))
    .limit(limit);
}

export async function countUnreadNotifications(memberId: string): Promise<number> {
  const rows = await db
    .select({ id: notification.id })
    .from(notification)
    .where(and(eq(notification.memberId, memberId), isNull(notification.readAt)));
  return rows.length;
}

/** One notification read, by the member it was written to (and by nobody else). */
export async function markNotificationRead(id: string, memberId: string): Promise<void> {
  await db.update(notification).set({ readAt: new Date() }).where(and(eq(notification.id, id), eq(notification.memberId, memberId), isNull(notification.readAt)));
}

export async function markAllNotificationsRead(memberId: string): Promise<void> {
  await db
    .update(notification)
    .set({ readAt: new Date() })
    .where(and(eq(notification.memberId, memberId), isNull(notification.readAt)));
}
