"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/core/auth/admin";
import { getSession } from "@/core/auth/session";
import { announceOpening, parseVillageMode, saveVillageMode } from "@/modules/village/data/access";
import { loadPlan } from "@/modules/village/data/village";

export async function setVillageModeAction(mode: string): Promise<void> {
  await requireAdmin();
  const wanted = parseVillageMode(mode);
  await saveVillageMode(wanted);
  if (wanted === "open") await announceOpening();
  revalidatePath("/", "layout");
}

/** Puts the house of a file in place of the admin's own. */
export async function loadPlanAction(text: string): Promise<boolean> {
  await requireAdmin();
  const session = await getSession();
  if (!session || typeof text !== "string" || text.length > 200_000) return false;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return false;
  }
  return loadPlan(session.member.id, raw);
}
