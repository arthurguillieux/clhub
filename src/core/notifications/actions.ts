"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "./index";
import { describeNotification, notificationHref } from "./describe";

export interface BellItem {
  id: string;
  text: string;
  href: string | null;
  at: string;
  read: boolean;
}

const HOW_MANY = 40;

/** What's under the bell: the latest notifications, read or not. */
export async function bellAction(): Promise<BellItem[]> {
  const session = await getSession();
  if (!session) return [];
  return (await listNotifications(session.member.id, HOW_MANY)).map((n) => ({ id: n.id, text: describeNotification(n), href: notificationHref(n), at: n.createdAt.toISOString(), read: !!n.readAt }));
}

export async function markReadAction(id: string): Promise<void> {
  const session = await getSession();
  if (!session || !/^[0-9a-f-]{36}$/i.test(id)) return;
  await markNotificationRead(id, session.member.id);
  revalidatePath("/");
}

export async function markAllReadAction(): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await markAllNotificationsRead(session.member.id);
  revalidatePath("/");
}
