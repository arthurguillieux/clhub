import { eq } from "drizzle-orm";
import { isViewingAsMember } from "@/core/auth/admin";
import { db } from "@/core/db/client";
import { member } from "@/core/db/schema";
import { opensTo, type SiteKey } from "../domain/sites";

/** Do the « en construction » signs let this member through? They do for the admins; seeing the club as a member, these stay outside like everyone. */
export async function isBuilder(me: string): Promise<boolean> {
  const [who] = await db.select({ role: member.role }).from(member).where(eq(member.id, me));
  return who?.role === "admin" && !(await isViewingAsMember());
}
/** May this member go into that place yet? */
export const mayEnter = async (site: SiteKey, me: string) => opensTo(site, false) || (await isBuilder(me));
