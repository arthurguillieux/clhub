"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { db } from "@/core/db/client";
import { member } from "@/core/db/schema";
import { deleteSubscription, PUSH_CATEGORIES, saveSubscription, sendTestPush } from "@/core/notifications/push";

const subscriptionSchema = z.object({
  endpoint: z.url().max(2000).refine((u) => u.startsWith("https://")),
  p256dh: z.string().min(10).max(500),
  auth: z.string().min(4).max(200),
});

export async function subscribePushAction(sub: unknown, device: string | null): Promise<boolean> {
  const session = await getSession();
  if (!session) return false;
  const parsed = subscriptionSchema.safeParse(sub);
  if (!parsed.success) return false;
  await saveSubscription(session.member.id, parsed.data, device ? device.slice(0, 40) : null);
  revalidatePath("/settings/notifications");
  return true;
}

export async function unsubscribePushAction(endpoint: string): Promise<void> {
  const session = await getSession();
  if (!session || typeof endpoint !== "string") return;
  await deleteSubscription(session.member.id, endpoint);
  revalidatePath("/settings/notifications");
}

export async function testPushAction(): Promise<number> {
  const session = await getSession();
  if (!session) return 0;
  return sendTestPush(session.member.id);
}

export type PushPrefsState = { status: "idle" } | { status: "success" } | { status: "error"; message: string };

/** The phone's categories, saved next to the mail choices (merged, never replacing them). */
export async function updatePushPrefsAction(_prev: PushPrefsState, formData: FormData): Promise<PushPrefsState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const [row] = await db.select({ prefs: member.notifPrefs }).from(member).where(eq(member.id, session.member.id));
  const prefs = { ...((row?.prefs as Record<string, unknown> | null) ?? {}) };
  for (const c of PUSH_CATEGORIES) prefs[`push_${c.key}`] = formData.get(c.key) === "on";
  await db.update(member).set({ notifPrefs: prefs, updatedAt: new Date() }).where(eq(member.id, session.member.id));
  revalidatePath("/settings/notifications");
  return { status: "success" };
}
