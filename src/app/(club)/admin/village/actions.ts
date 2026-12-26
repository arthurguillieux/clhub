"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/core/auth/admin";
import { getSession } from "@/core/auth/session";
import { announceOpening, parseVillageMode, saveVillageMode } from "@/modules/village/data/access";
import { sendChest, updateChest, withdrawChest } from "@/modules/village/data/chests";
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

const words = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** To every member's door, with a notification. How many were told, or null when it can't be sent. */
export async function sendChestAction(title: string, text: string, pieces: string[]): Promise<number | null> {
  const session = await requireAdmin();
  if (!words(title, 80) || !Array.isArray(pieces)) return null;
  const told = await sendChest({ title: words(title, 80), text: words(text, 600), pieces: pieces.filter((k) => typeof k === "string") }, session.member.id);
  revalidatePath("/admin/village");
  return told;
}
export async function updateChestAction(id: string, title: string, text: string): Promise<boolean> {
  await requireAdmin();
  if (!words(title, 80)) return false;
  await updateChest(id, words(title, 80), words(text, 600));
  revalidatePath("/admin/village");
  return true;
}
export async function withdrawChestAction(id: string): Promise<void> {
  await requireAdmin();
  await withdrawChest(id);
  revalidatePath("/admin/village");
}
