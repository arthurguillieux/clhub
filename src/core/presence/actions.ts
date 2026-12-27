"use server";

import { eq } from "drizzle-orm";
import { getSession } from "@/core/auth/session";
import { db } from "@/core/db/client";
import { member } from "@/core/db/schema";
import { leave } from "./registry";
import { showSpot } from "@/modules/village/data/spots";

/** To be seen by the others when one is here, or not. */
export async function setShowPresenceAction(show: boolean): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await db.update(member).set({ showPresence: show === true, updatedAt: new Date() }).where(eq(member.id, session.member.id));
  if (show !== true) leave(session.member.id);
  showSpot(session.member.id, show === true);
}
