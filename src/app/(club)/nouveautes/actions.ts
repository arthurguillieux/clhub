"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { markNewsSeen } from "@/modules/changelog/data/entries";

export async function newsSeenAction(): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await markNewsSeen(session.member.id);
  revalidatePath("/");
}
