"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/core/auth/admin";
import { announceOpening, parseVillageMode, saveVillageMode } from "@/modules/village/data/access";

export async function setVillageModeAction(mode: string): Promise<void> {
  await requireAdmin();
  const wanted = parseVillageMode(mode);
  await saveVillageMode(wanted);
  if (wanted === "open") await announceOpening();
  revalidatePath("/", "layout");
}
