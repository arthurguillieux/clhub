import { and, asc, eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { clubSetting, member, user } from "@/core/db/schema";

/**
 * One person deals with the reports, so that the other admins aren't mailed for nothing: the one chosen in
 * Admin › Signalements, or else the club's very first admin.
 */
const KEY = "bugs.handler";

export interface Handler {
  id: string;
  name: string;
  email: string;
}

/** Those who may deal with them, the oldest member first. */
export const possibleHandlers = (): Promise<Handler[]> =>
  db.select({ id: member.id, name: user.name, email: user.email }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.role, "admin")).orderBy(asc(member.memberNumber));

/** Null only in a club without an admin. Someone who isn't an admin any more no longer hears of it. */
export async function reportHandler(): Promise<Handler | null> {
  const [admins, [row]] = await Promise.all([possibleHandlers(), db.select({ value: clubSetting.value }).from(clubSetting).where(eq(clubSetting.key, KEY))]);
  return admins.find((a) => a.id === row?.value) ?? admins[0] ?? null;
}

/** False: they aren't an admin. */
export async function chooseHandler(memberId: string): Promise<boolean> {
  const [them] = await db.select({ id: member.id }).from(member).where(and(eq(member.id, memberId), eq(member.role, "admin")));
  if (!them) return false;
  await db.insert(clubSetting).values({ key: KEY, value: memberId }).onConflictDoUpdate({ target: clubSetting.key, set: { value: memberId, updatedAt: new Date() } });
  return true;
}
