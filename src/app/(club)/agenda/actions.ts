"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/core/db/client";
import { member } from "@/core/db/schema";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { logActivity } from "@/core/activity";
import {
  createClubEvent,
  deleteClubEvent,
  getClubEventOwnerId,
  updateClubEvent,
} from "@/modules/agenda/data/clubEvents";
import type { AgendaPrefs } from "@/modules/agenda/domain";
import { flash } from "@/core/ui/flash";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide");

const time = z
  .string()
  .regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, "Heure invalide")
  .optional()
  .transform((v) => v || null);

const createSchema = z.object({
  title: z.string().trim().min(1, "Donne un nom à cet évènement.").max(150),
  eventDate: isoDate,
  description: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => (v ? v : null)),
  startTime: time,
  endTime: time,
}).refine((e) => e.startTime || !e.endTime, "Donne aussi l'heure de début.");

const readForm = (formData: FormData) =>
  createSchema.safeParse(Object.fromEntries(["title", "eventDate", "startTime", "endTime", "description"].map((k) => [k, formData.get(k) ?? undefined])));

export type CreateClubEventState = { status: "idle" } | { status: "error"; message: string };

export async function createClubEventAction(
  _prevState: CreateClubEventState,
  formData: FormData,
): Promise<CreateClubEventState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };

  const parsed = readForm(formData);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Formulaire invalide." };
  }

  const created = await createClubEvent(session.member.id, parsed.data);

  await logActivity({
    section: "agenda",
    kind: "club-event.added",
    actorId: session.member.id,
    subjectRef: `club-event:${created.id}`,
    payload: { title: created.title, eventDate: created.eventDate },
  });

  revalidatePath("/agenda");
  await flash("Évènement ajouté à l’agenda");
  redirect(`/agenda?month=${created.eventDate}`);
}

export type UpdateClubEventState = { status: "idle" } | { status: "error"; message: string };

/** Creator or admin — same split as delete below. */
export async function updateClubEventAction(
  eventId: string,
  _prevState: UpdateClubEventState,
  formData: FormData,
): Promise<UpdateClubEventState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };

  const ownerId = await getClubEventOwnerId(eventId);
  if (!ownerId) return { status: "error", message: "Cet évènement n'existe plus." };

  const isAdmin = await isAdminModeActive();
  if (ownerId !== session.member.id && !isAdmin) {
    return { status: "error", message: "Tu n'as pas le droit de modifier cet évènement." };
  }

  const parsed = readForm(formData);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Formulaire invalide." };
  }

  await updateClubEvent(eventId, parsed.data);

  revalidatePath("/agenda");
  await flash("Évènement modifié");
  redirect(`/agenda?month=${parsed.data.eventDate}`);
}

const prefs = z.object({ off: z.array(z.string().max(40)).max(300), view: z.enum(["mois", "semaine"]), moment: z.enum(["journee", "matin", "aprem", "soir"]) });

/** The calendars unticked and the view, found again on the next visit, on the phone as on the computer. */
export async function saveAgendaPrefsAction(input: AgendaPrefs): Promise<void> {
  const session = await getSession();
  const parsed = prefs.safeParse(input);
  if (!session || !parsed.success) return;
  await db.update(member).set({ agendaPrefs: parsed.data }).where(eq(member.id, session.member.id));
}

/** Creator or admin — same split as recipe editing, there's no self-service delete for anyone else. */
export async function deleteClubEventAction(eventId: string): Promise<void> {
  const session = await getSession();
  if (!session) return;

  const ownerId = await getClubEventOwnerId(eventId);
  if (!ownerId) return;

  const isAdmin = await isAdminModeActive();
  if (ownerId !== session.member.id && !isAdmin) return;

  await deleteClubEvent(eventId);
  revalidatePath("/agenda");
}
