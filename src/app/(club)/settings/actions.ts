"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { auth } from "@/core/auth/config";
import { getSession } from "@/core/auth/session";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";
import { saveAvatar } from "@/core/storage/avatar";
import { fetchBusyDays } from "@/core/ical/fetch";
import { addDays, today } from "@/core/date";
import { NOTIFICATION_CATEGORIES } from "@/core/notifications/preferences";
import { DIETARY_TAGS } from "@/core/dietaryTags";

export async function uploadAvatar(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session) {
    throw new Error("Not signed in");
  }

  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) {
    return;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const url = await saveAvatar(session.member.id, buffer);

  await auth.api.updateUser({ body: { image: url }, headers: await headers() });

  revalidatePath("/");
  revalidatePath("/settings");
  revalidatePath("/membres", "layout");
}

/** Back to the initials. */
export async function removeAvatar(): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await db.update(user).set({ image: null }).where(eq(user.id, session.user.id));
  revalidatePath("/", "layout");
}

export type ProfileFormState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string };

export async function updateProfile(
  _prevState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const session = await getSession();
  if (!session) {
    return { status: "error", message: "Tu dois être connecté." };
  }

  const name = formData.get("name");
  const bio = formData.get("bio");
  const phone = formData.get("phone");
  const householdSizeRaw = Number(formData.get("householdSize"));
  const householdSize =
    Number.isFinite(householdSizeRaw) && householdSizeRaw >= 1 ? Math.round(householdSizeRaw) : 1;

  const trimmedName = typeof name === "string" ? name.trim() : "";
  if (trimmedName === "") {
    return { status: "error", message: "Le nom ne peut pas être vide." };
  }

  await auth.api.updateUser({ body: { name: trimmedName }, headers: await headers() });

  // A day and a month, or nothing; a day that doesn't exist (31/02) is not one.
  const [day, month] = [Number(formData.get("birthDay")), Number(formData.get("birthMonth"))];
  const real = day >= 1 && month >= 1 && month <= 12 && new Date(2024, month - 1, day).getDate() === day;
  if (!real && (day || month)) return { status: "error", message: "Ce jour n'existe pas : choisis le jour et le mois de ton anniversaire, ou laisse les deux vides." };

  await db
    .update(member)
    .set({
      birthday: real ? `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` : null,
      bio: typeof bio === "string" && bio.trim() !== "" ? bio.trim() : null,
      phone: typeof phone === "string" && phone.trim() !== "" ? phone.trim() : null,
      householdSize,
      updatedAt: new Date(),
    })
    .where(eq(member.id, session.member.id));

  revalidatePath("/");
  revalidatePath("/settings");
  revalidatePath("/membres");
  return { status: "success" };
}

export type PersonalCalendarState =
  | { status: "idle" }
  | { status: "success"; eventsFound: boolean }
  | { status: "removed" }
  | { status: "error"; message: string };

/**
 * Saves the member's private ICS feed URL, testing it immediately (a quick
 * fetch over the next couple of weeks) so a typo or a copy-paste mistake is
 * caught here rather than silently showing up as "always free" later.
 */
export async function updatePersonalCalendarUrl(
  _prevState: PersonalCalendarState,
  formData: FormData,
): Promise<PersonalCalendarState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };

  const raw = formData.get("personalCalendarUrl");
  const url = typeof raw === "string" ? raw.trim() : "";

  if (url === "") {
    await db
      .update(member)
      .set({ personalCalendarUrl: null, updatedAt: new Date() })
      .where(eq(member.id, session.member.id));
    revalidatePath("/settings");
    return { status: "removed" };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { status: "error", message: "Ce n'est pas une URL valide." };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { status: "error", message: "Ce n'est pas une URL valide." };
  }

  const testStart = today();
  const busyDays = await fetchBusyDays(url, testStart, addDays(testStart, 14));
  if (busyDays === null) {
    return {
      status: "error",
      message: "Impossible de lire cet agenda — vérifie que c'est bien l'adresse secrète au format iCal.",
    };
  }

  await db
    .update(member)
    .set({ personalCalendarUrl: url, updatedAt: new Date() })
    .where(eq(member.id, session.member.id));

  revalidatePath("/settings");
  return { status: "success", eventsFound: busyDays.size > 0 };
}

export type NotifPrefsState = { status: "idle" } | { status: "success" } | { status: "error"; message: string };

export async function updateNotifPrefsAction(
  _prevState: NotifPrefsState,
  formData: FormData,
): Promise<NotifPrefsState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };

  // Merged: the phone's choices (push_…) live in the same column and must survive.
  const [row] = await db.select({ prefs: member.notifPrefs }).from(member).where(eq(member.id, session.member.id));
  const notifPrefs: Record<string, unknown> = { ...((row?.prefs as Record<string, unknown> | null) ?? {}) };
  for (const category of NOTIFICATION_CATEGORIES) {
    notifPrefs[category.key] = formData.get(category.key) === "on";
  }

  await db.update(member).set({ notifPrefs, updatedAt: new Date() }).where(eq(member.id, session.member.id));

  revalidatePath("/settings");
  return { status: "success" };
}

export type DietaryPrefsState = { status: "idle" } | { status: "success" } | { status: "error"; message: string };

export async function updateDietaryPrefsAction(
  _prevState: DietaryPrefsState,
  formData: FormData,
): Promise<DietaryPrefsState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };

  const known = new Set<string>(DIETARY_TAGS);
  const dietaryTags = formData.getAll("dietaryTags").filter((v): v is string => typeof v === "string" && known.has(v));

  const notesRaw = formData.get("dietaryNotes");
  const dietaryNotes = typeof notesRaw === "string" && notesRaw.trim() !== "" ? notesRaw.trim() : null;

  await db
    .update(member)
    .set({ dietaryTags, dietaryNotes, updatedAt: new Date() })
    .where(eq(member.id, session.member.id));

  revalidatePath("/settings");
  revalidatePath("/repas");
  return { status: "success" };
}
