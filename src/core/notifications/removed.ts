import { and, like, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { notification } from "@/core/db/schema";
import { createNotification } from "./index";

/**
 * Something members were part of has been deleted: the notifications that led to it go (they would open
 * a « page introuvable »), then those who counted on it are told, once, in the caller's words.
 */
export async function afterRemoval(gone: { kinds: "meal." | "nye." | "help." | "don."; key: "mealId" | "code" | "requestId" | "listingId"; value: string }, tell: { memberIds: string[]; text: string }): Promise<void> {
  await db.delete(notification).where(and(like(notification.kind, `${gone.kinds}%`), sql`${notification.payload}->>${gone.key} = ${gone.value}`));
  for (const memberId of new Set(tell.memberIds)) {
    try {
      await createNotification({ memberId, kind: `${gone.kinds}removed`, payload: { text: tell.text } });
    } catch (error) {
      console.error("Removal notification failed", error);
    }
  }
}
