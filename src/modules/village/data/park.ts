import { inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { clubSetting } from "@/core/db/schema";
import { parkPlot } from "../domain/park";
import { playPlot } from "../domain/playground";

/** The plots of the park and of the children's park, chosen the first time someone looks at the village, and never again: from then on nobody can settle there. */
const PARK = "village.park";
const PLAY = "village.play";
/** Their two plots. */
export interface Parks {
  park: number;
  play: number;
}
const plotIn = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 500 ? v : null);

type Reader = Pick<typeof db, "select" | "insert">;
async function plotsLaid(tx: Reader): Promise<{ park: number | null; play: number | null }> {
  const rows = await tx.select({ key: clubSetting.key, value: clubSetting.value }).from(clubSetting).where(inArray(clubSetting.key, [PARK, PLAY]));
  const at = (key: string) => plotIn(rows.find((r) => r.key === key)?.value);
  return { park: at(PARK), play: at(PLAY) };
}
/** Both, or null as long as one of them isn't laid out. */
export async function parksOf(tx: Reader = db): Promise<Parks | null> {
  const { park, play } = await plotsLaid(tx);
  return park === null || play === null ? null : { park, play };
}
/** Lays out what isn't yet, away from the plots where someone lives; to be called with the lock on the plots. */
export async function layParks(tx: Reader, taken: number[]): Promise<Parks> {
  const there = await plotsLaid(tx);
  const lay = async (key: string, value: number) => {
    await tx.insert(clubSetting).values({ key, value }).onConflictDoUpdate({ target: clubSetting.key, set: { value, updatedAt: new Date() } });
    return value;
  };
  const park = there.park ?? (await lay(PARK, parkPlot([...taken, ...(there.play === null ? [] : [there.play])])));
  const play = there.play ?? (await lay(PLAY, playPlot([...taken, park])));
  return { park, play };
}
