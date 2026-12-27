"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/core/auth/admin";
import { announceOpening, parseVillageMode, saveVillageMode } from "@/modules/village/data/access";
import { leadWorks } from "@/modules/village/data/builder";
import { sendChest, updateChest, withdrawChest } from "@/modules/village/data/chests";
import { hangFounders } from "@/modules/village/data/founders";
import { loadPlan, planOf } from "@/modules/village/data/village";
import { saveWomen } from "@/modules/village/data/women";

export async function setVillageModeAction(mode: string): Promise<void> {
  await requireAdmin();
  const wanted = parseVillageMode(mode);
  await saveVillageMode(wanted);
  if (wanted === "open") await announceOpening();
  revalidatePath("/", "layout");
}

/** Whose portraits hang in the founders' wing of the museum, from left to right, and their totems. */
export async function hangFoundersAction(chosen: { id: string; seat: number; totem: number | null }[]): Promise<void> {
  await requireAdmin();
  await hangFounders(Array.isArray(chosen) ? chosen : []);
  revalidatePath("/admin/village");
}

/** The women of the club, who alone write in the grimoire of the wing of Sekhmet. */
export async function saveWomenAction(ids: string[]): Promise<void> {
  await requireAdmin();
  await saveWomen(ids);
  revalidatePath("/admin/village");
}

/** « En construction »: I am the one those signs let through, or no longer. False when it is somebody else. */
export async function leadWorksAction(yes: boolean): Promise<boolean> {
  const session = await requireAdmin();
  const done = await leadWorks(session.member.id, yes === true);
  revalidatePath("/admin/village");
  return done;
}

const UUID = /^[0-9a-f-]{36}$/i;
/** The house of this member as it stands, to be kept before another takes its place. */
export async function keepPlanAction(memberId: string): Promise<string | null> {
  await requireAdmin();
  const plan = UUID.test(memberId) ? await planOf(memberId) : null;
  return plan && JSON.stringify(plan);
}
/** Puts the house of a file in place of the one where this member lives. */
export async function loadPlanAction(text: string, memberId: string): Promise<boolean> {
  await requireAdmin();
  if (!UUID.test(String(memberId)) || typeof text !== "string" || text.length > 200_000) return false;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return false;
  }
  return loadPlan(memberId, raw);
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
