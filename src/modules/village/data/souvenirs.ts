import { and, asc, eq, inArray, lt } from "drizzle-orm";
import { today } from "@/core/date";
import { db } from "@/core/db/client";
import { member, villageSnowman, villageSouvenir } from "@/core/db/schema";
import { souvenir } from "../domain/souvenirs";
import { SWORD } from "../domain/woods";
import { mayEnter } from "./builder";

/** One member's album, in the order they found things. */
export async function albumOf(me: string): Promise<{ k: string; day: string }[]> {
  const rows = await db.select({ k: villageSouvenir.souvenir, at: villageSouvenir.foundAt }).from(villageSouvenir).where(eq(villageSouvenir.memberId, me)).orderBy(asc(villageSouvenir.foundAt));
  return rows.map(({ k, at }) => ({ k, day: at.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }) }));
}
/** Did one of them bring back the sword of the Lost Woods? */
export const haveSword = async (members: string[]): Promise<Set<string>> =>
  new Set((await db.select({ id: villageSouvenir.memberId }).from(villageSouvenir).where(and(eq(villageSouvenir.souvenir, SWORD), inArray(villageSouvenir.memberId, members)))).map((r) => r.id));
/** False when no such thing can be found, or not by them yet: the sword is in the Lost Woods. */
export async function keepSouvenir(me: string, k: string): Promise<boolean> {
  if (k === SWORD ? !(await mayEnter("bois", me)) : !souvenir(k)) return false;
  await db.insert(villageSouvenir).values({ memberId: me, souvenir: k }).onConflictDoNothing();
  return true;
}

/** How many parts it takes: three balls, a face, a hat. */
export const SNOWMAN_PARTS = 5;
export async function snowmanOf(day: string): Promise<string[]> {
  return (await db.select({ who: villageSnowman.memberId }).from(villageSnowman).where(eq(villageSnowman.day, day)).orderBy(asc(villageSnowman.step))).map((r) => r.who);
}
/** Puts the next part, if nobody has just done it; answers who has put what. */
export async function buildSnowman(me: string, step: number): Promise<string[]> {
  const day = today();
  const done = await snowmanOf(day);
  if (step !== done.length + 1 || step > SNOWMAN_PARTS) return done;
  // The first ball of the day: the others have melted.
  if (step === 1) await db.delete(villageSnowman).where(lt(villageSnowman.day, day));
  const mine = await db.insert(villageSnowman).values({ day, step, memberId: me }).onConflictDoNothing().returning();
  return mine.length ? [...done, me] : snowmanOf(day);
}

/** Whose day it is. On the 28th of February too for those of the 29th, three years out of four. */
export async function birthdaysOn(day: string): Promise<string[]> {
  const leap = new Date(Number(day.slice(0, 4)), 1, 29).getDate() === 29;
  const rows = await db.select({ id: member.id, on: member.birthday }).from(member);
  return rows.filter((r) => r.on === day.slice(5) || (!leap && day.endsWith("-02-28") && r.on === "02-29")).map((r) => r.id);
}
