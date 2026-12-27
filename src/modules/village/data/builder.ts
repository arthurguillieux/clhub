import { eq } from "drizzle-orm";
import { isViewingAsMember } from "@/core/auth/admin";
import { db } from "@/core/db/client";
import { clubSetting, member, user } from "@/core/db/schema";
import { opensTo, type SiteKey } from "../domain/sites";

/** Who leads the works in the village: one member, whom the « en construction » signs let through. Chosen in Admin › Le village. */
const KEY = "village.builder";
const NOBODY = "";

export async function builderOf(): Promise<{ id: string; name: string } | null> {
  const [row] = await db.select({ value: clubSetting.value }).from(clubSetting).where(eq(clubSetting.key, KEY));
  if (typeof row?.value !== "string" || row.value === NOBODY) return null;
  // They may have left the club since.
  const [them] = await db.select({ id: member.id, name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, row.value));
  return them ?? null;
}
/** The first admin who asks has it, until they give it back: nobody takes it from them. False when it is somebody else's. */
export async function leadWorks(me: string, yes: boolean): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.insert(clubSetting).values({ key: KEY, value: NOBODY }).onConflictDoNothing();
    const [row] = await tx.select({ value: clubSetting.value }).from(clubSetting).where(eq(clubSetting.key, KEY)).for("update");
    const held = typeof row?.value === "string" && row.value !== NOBODY ? (await tx.select({ id: member.id }).from(member).where(eq(member.id, row.value)))[0]?.id : null;
    if (held && held !== me) return false;
    await tx.update(clubSetting).set({ value: yes ? me : NOBODY, updatedAt: new Date() }).where(eq(clubSetting.key, KEY));
    return true;
  });
}
/** Seeing the club as a member, they stay outside like everyone. */
export const isBuilder = async (me: string) => (await builderOf())?.id === me && !(await isViewingAsMember());
/** May this member go into that place yet? */
export const mayEnter = async (site: SiteKey, me: string) => opensTo(site, false) || (await isBuilder(me));
