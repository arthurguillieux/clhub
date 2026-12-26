import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { clubSetting, member } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { isTimeToTell, newYearNear } from "../domain/midnight";
import { hearsOfIt, villageMode } from "./access";

/**
 * At 23:30 on 31 December, everyone is invited to the Agora, once. The server's own timer calls this (instrumentation.ts):
 * the Synology's scheduled task only comes by once a night. How many were told; null: not the time, or already done.
 */
export async function inviteToMidnight(now = Date.now()): Promise<number | null> {
  const { at, year } = newYearNear(now);
  if (!isTimeToTell(at - now)) return null;
  const mode = await villageMode();
  if (mode === "closed") return null;
  // Whoever writes this line sends them: neither a restart nor a second server does it again.
  const [mine] = await db
    .insert(clubSetting)
    .values({ key: `village_midnight_${year}`, value: new Date(now).toISOString() })
    .onConflictDoNothing()
    .returning();
  if (!mine) return null;
  const all = await db.select({ id: member.id, role: member.role }).from(member).where(mode === "open" ? undefined : eq(member.role, "admin"));
  const hears = await Promise.all(all.map(hearsOfIt));
  const told = await Promise.allSettled(all.filter((_, i) => hears[i]).map((p) => createNotification({ memberId: p.id, kind: "village.midnight" })));
  return told.filter((r) => r.status === "fulfilled").length;
}

/** Looks at the clock twice a minute: a comparison, and nothing else, all the rest of the year. */
export function watchForMidnight(): void {
  setInterval(() => {
    inviteToMidnight().catch((error) => console.error("[village] invitation de minuit", error));
  }, 30_000).unref();
}
