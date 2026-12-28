import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { villageMember } from "@/core/db/schema";
import { spotFrom, type Spot } from "../domain/spot";

/**
 * Where each one was when they left, to come back there on whatever device. The steps themselves stay in memory (data/spots.ts):
 * this is written down when they have moved for a while or when they leave, never at each step.
 */
interface Kept {
  spot: Spot;
  timer: NodeJS.Timeout | null;
}
const holder = globalThis as typeof globalThis & { __clhubLastSpots?: Map<string, Kept> };
const memory = () => (holder.__clhubLastSpots ??= new Map());
const EVERY_MS = 8000;

async function write(member: string, kept: Kept): Promise<void> {
  if (kept.timer) clearTimeout(kept.timer);
  kept.timer = null;
  await db.update(villageMember).set({ lastSpot: kept.spot }).where(eq(villageMember.memberId, member));
  // The database knows it now; a step taken in the meantime has set its own timer.
  if (!kept.timer && memory().get(member) === kept) memory().delete(member);
}

/** They are there now; null: they have just left. */
export async function rememberSpot(member: string, spot: Spot | null): Promise<void> {
  const kept = memory().get(member) ?? (spot && { spot, timer: null });
  if (!kept) return;
  // Written already, unless a step was still waiting for its turn.
  if (!spot) return kept.timer ? write(member, kept) : undefined;
  kept.spot = spot;
  memory().set(member, kept);
  kept.timer ??= setTimeout(() => void write(member, kept).catch((e: unknown) => console.error("village: last spot not kept", e)), EVERY_MS).unref();
}

/** Where they were the last time, or null when they have never been anywhere. */
export async function lastSpot(member: string): Promise<Spot | null> {
  const kept = memory().get(member);
  if (kept) return kept.spot;
  const [row] = await db.select({ at: villageMember.lastSpot }).from(villageMember).where(eq(villageMember.memberId, member));
  return spotFrom(row?.at);
}
