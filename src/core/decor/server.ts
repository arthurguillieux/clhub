import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { today } from "@/core/date";
import { db } from "@/core/db/client";
import { clubSetting } from "@/core/db/schema";
import { DECOR_COOKIE, decorOn, parseMode, type DecorId, type DecorMode } from "./decors";

const KEY = "decor";
const FRESH_MS = 60_000;
// Every page asks: kept in memory a minute, and replaced at once when an admin changes it.
const holder = globalThis as typeof globalThis & { __clhubDecor?: { mode: DecorMode; at: number } };

export async function decorMode(): Promise<DecorMode> {
  const kept = holder.__clhubDecor;
  if (kept && Date.now() - kept.at < FRESH_MS) return kept.mode;
  try {
    const [row] = await db.select().from(clubSetting).where(eq(clubSetting.key, KEY));
    const mode = parseMode(row?.value);
    holder.__clhubDecor = { mode, at: Date.now() };
    return mode;
  } catch {
    return kept?.mode ?? "auto"; // a décor must never keep a page from showing
  }
}

export async function saveDecorMode(mode: DecorMode): Promise<void> {
  await db.insert(clubSetting).values({ key: KEY, value: mode }).onConflictDoUpdate({ target: clubSetting.key, set: { value: mode, updatedAt: new Date() } });
  holder.__clhubDecor = { mode, at: Date.now() };
}

/** What the club wears today, and whether this device took it off. */
export async function decorNow(): Promise<{ club: DecorId | null; off: boolean }> {
  return { club: decorOn(await decorMode(), today()), off: (await cookies()).get(DECOR_COOKIE)?.value === "off" };
}
