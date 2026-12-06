import { createNotification } from "@/core/notifications";
import { homeIds } from "./data";

/** Tells everyone under the owner's roof about one of their things, except those who already know. */
export async function notifyHome(ownerId: string, entry: Omit<Parameters<typeof createNotification>[0], "memberId">, except: string[] = []): Promise<void> {
  for (const memberId of await homeIds(ownerId)) if (!except.includes(memberId)) await createNotification({ ...entry, memberId });
}
