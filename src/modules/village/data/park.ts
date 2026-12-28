import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { clubSetting } from "@/core/db/schema";
import { parkPlot } from "../domain/park";

/** The plot of the park, chosen the first time someone looks at the village, and never again: from then on nobody can settle there. */
const KEY = "village.park";
const plotIn = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 500 ? v : null);

type Reader = Pick<typeof db, "select" | "insert">;
export async function parkOf(tx: Reader = db): Promise<number | null> {
  const [row] = await tx.select({ value: clubSetting.value }).from(clubSetting).where(eq(clubSetting.key, KEY));
  return plotIn(row?.value);
}
/** Lays it out if it isn't yet, away from the plots where someone lives; to be called with the lock on the plots. */
export async function layPark(tx: Reader, taken: number[]): Promise<number> {
  const there = await parkOf(tx);
  if (there !== null) return there;
  const value = parkPlot(taken);
  await tx.insert(clubSetting).values({ key: KEY, value }).onConflictDoUpdate({ target: clubSetting.key, set: { value, updatedAt: new Date() } });
  return value;
}
