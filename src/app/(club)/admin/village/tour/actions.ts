"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/core/auth/admin";
import { keepEast, saveEast } from "@/modules/village/data/east";

export async function keepEastAction(): Promise<void> {
  const session = await requireAdmin();
  await keepEast(session.member.id);
  revalidatePath("/admin/village/tour");
}
export async function saveEastAction(wanted: { guests: string[]; open: boolean; plaque: string }): Promise<boolean> {
  const session = await requireAdmin();
  const done = await saveEast(session.member.id, { guests: wanted?.guests, open: wanted?.open, plaque: wanted?.plaque });
  revalidatePath("/admin/village/tour");
  return done;
}
