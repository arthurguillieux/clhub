"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import {
  LIMITS,
  addChildParticipant,
  addCohost,
  addExclusion,
  addGuestParticipant,
  addMemberParticipant,
  linkParticipantToMember,
  renameParticipant,
  unlinkParticipant,
  answerQuestion,
  archivedDraw,
  askQuestion,
  backToPreparation,
  createEvent,
  deleteEvent,
  getEventByCode,
  getMeView,
  getOrgView,
  joinOrganization,
  launchEvent,
  redoNextYear,
  removeCohost,
  removeExclusion,
  removeParticipant,
  resendInvite,
  revealGift,
  saveLetter,
  setArchived,
  setCohostPassword,
  unmaskParticipant,
  updateGuest,
  updateSettings,
  updateTheme,
} from "@/modules/santa/data/events";
import { toggleMeal, updateMealsSettings } from "@/modules/santa/data/meals";
import { checkOrganizer } from "@/modules/santa/host";
import { SANTA_THEME_IDS } from "@/modules/santa/themes";
import type { MeView, OrgView } from "@/modules/santa/views";

/** `values` puts back what was typed: React empties a form once its action has run, even on an error. */
export type FormState = { status: "idle" } | { status: "error"; message: string; values?: Record<string, string> };

export async function createSantaAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const title = String(formData.get("title") ?? "").trim().slice(0, LIMITS.title);
  if (!title) return { status: "error", message: "Donne-lui un nom." };
  const event = await createEvent(session.member.id, title);
  redirect(`/santa/${event.code}/panneau`);
}

/** A member joins the organization with the event's code and co-organization password. */
export async function joinSantaAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const event = code ? await getEventByCode(code) : null;
  if (!event) return { status: "error", message: "Aucun Secret Santa ne porte ce code.", values: { code } };
  const result = await joinOrganization(event, session.member.id, String(formData.get("password") ?? ""));
  if (!result.ok) return { status: "error", message: result.error, values: { code } };
  redirect(event.archivedAt ? `/santa/${event.code}/archive` : `/santa/${event.code}/panneau`);
}

const id = z.string().uuid();
const name = z.string().trim().min(1, "Il manque un prénom.").max(LIMITS.name, "Prénom trop long.");
const email = z.string().trim().email("Cette adresse mail n'a pas l'air valide.");

const orgActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("settings"),
    title: z.string().trim().min(1, "Il faut un nom.").max(LIMITS.title, "Nom trop long."),
    budget: z.string().max(LIMITS.budget, "Budget trop long."),
    exchangeDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    message: z.string().max(LIMITS.message, "Message trop long."),
  }),
  z.object({ type: z.literal("theme"), theme: z.enum(SANTA_THEME_IDS) }),
  z.object({ type: z.literal("addMember"), memberId: id, name: name.nullish().or(z.literal("")) }),
  z.object({ type: z.literal("addChild"), childId: id }),
  z.object({ type: z.literal("rename"), id, name }),
  z.object({ type: z.literal("linkMember"), id, memberId: id }),
  z.object({ type: z.literal("unlinkMember"), id }),
  z.object({ type: z.literal("addGuest"), name, email }),
  z.object({ type: z.literal("updateGuest"), id, name, email }),
  z.object({ type: z.literal("removeParticipant"), id }),
  z.object({ type: z.literal("addExclusion"), fromId: id, toId: id, mutual: z.boolean() }),
  z.object({ type: z.literal("removeExclusion"), id }),
  z.object({ type: z.literal("addCohost"), memberId: id }),
  z.object({ type: z.literal("removeCohost"), memberId: id }),
  z.object({ type: z.literal("cohostPassword"), password: z.string().max(100).nullable() }),
  z.object({ type: z.literal("launch") }),
  z.object({ type: z.literal("resend"), id }),
  z.object({ type: z.literal("backToPreparation") }),
  z.object({ type: z.literal("archive"), archived: z.boolean() }),
  z.object({
    type: z.literal("mealsSettings"),
    enabled: z.boolean(),
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    note: z.string().max(500, "Le mot est trop long."),
  }),
  z.object({ type: z.literal("toggleMeal"), id }),
]);

export type OrgResult = { ok: true; view: OrgView } | { ok: false; error: string };

export async function santaOrgAction(code: string, action: unknown): Promise<OrgResult> {
  const check = await checkOrganizer(code);
  if (!check.ok) return { ok: false, error: "Tu n'organises pas ce Secret Santa." };
  const parsed = orgActionSchema.safeParse(action);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Action invalide." };

  const event = check.event;
  const a = parsed.data;
  if ((a.type === "addCohost" || a.type === "removeCohost" || a.type === "cohostPassword") && check.role !== "host") {
    return { ok: false, error: "Seule la personne qui l'a créé gère la co-organisation." };
  }
  const result = await (() => {
    switch (a.type) {
      case "settings":
        return updateSettings(event, a);
      case "theme":
        return updateTheme(event, a.theme);
      case "addMember":
        return addMemberParticipant(event, a.memberId, a.name);
      case "addChild":
        return addChildParticipant(event, a.childId);
      case "rename":
        return renameParticipant(event, a.id, a.name);
      case "linkMember":
        return linkParticipantToMember(event, a.id, a.memberId);
      case "unlinkMember":
        return unlinkParticipant(event, a.id);
      case "addGuest":
        return addGuestParticipant(event, a.name, a.email);
      case "updateGuest":
        return updateGuest(event, a.id, a.name, a.email);
      case "removeParticipant":
        return removeParticipant(event, a.id);
      case "addExclusion":
        return addExclusion(event, a.fromId, a.toId, a.mutual);
      case "removeExclusion":
        return removeExclusion(event, a.id);
      case "addCohost":
        return addCohost(event, a.memberId);
      case "removeCohost":
        return removeCohost(event, a.memberId);
      case "cohostPassword":
        return setCohostPassword(event, a.password);
      case "launch":
        return launchEvent(event);
      case "resend":
        return resendInvite(event, a.id);
      case "backToPreparation":
        return backToPreparation(event);
      case "archive":
        return setArchived(event, a.archived);
      case "mealsSettings":
        return updateMealsSettings(event, a);
      case "toggleMeal":
        return toggleMeal(event, a.id);
    }
  })();
  if (!result.ok) return result;
  if (a.type === "theme") revalidatePath(`/santa/${event.code}/panneau`); // the scene around the panel comes from the server
  const fresh = await getEventByCode(code);
  return fresh ? { ok: true, view: await getOrgView(fresh) } : { ok: false, error: "Ce Secret Santa n'existe plus." };
}

/** The break-glass: who a participant drew. Leaves a trace in the panel. */
export async function santaUnmaskAction(code: string, participantId: string): Promise<{ ok: true; recipient: string; view: OrgView } | { ok: false; error: string }> {
  const check = await checkOrganizer(code);
  if (!check.ok) return { ok: false, error: "Tu n'organises pas ce Secret Santa." };
  if (!id.safeParse(participantId).success) return { ok: false, error: "Participant introuvable." };
  const result = await unmaskParticipant(check.event, participantId, check.memberId);
  return result.ok ? { ...result, view: await getOrgView(check.event) } : result;
}

/** The whole draw of an archived event, when its organizers ask for it. */
export async function santaArchiveDrawAction(code: string): Promise<{ giver: string; recipient: string }[]> {
  const check = await checkOrganizer(code);
  return check.ok ? archivedDraw(check.event) : [];
}

export async function santaNextYearAction(code: string): Promise<void> {
  const check = await checkOrganizer(code);
  if (!check.ok) redirect("/jeux/santa");
  const next = await redoNextYear(check.event, check.memberId);
  redirect(`/santa/${next.code}/panneau`);
}

export async function deleteSantaAction(code: string): Promise<void> {
  const check = await checkOrganizer(code);
  if (check.ok && check.role === "host") await deleteEvent(check.event);
  redirect("/jeux/santa");
}

const meActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("reveal") }),
  z.object({ type: z.literal("letter"), letter: z.string().max(LIMITS.letter, "Ta lettre est trop longue pour le traîneau.") }),
  z.object({ type: z.literal("ask"), question: z.string().trim().min(1, "Écris ta question.").max(LIMITS.question, "Question trop longue.") }),
  z.object({ type: z.literal("answer"), id, answer: z.string().trim().min(1, "Écris ta réponse.").max(LIMITS.answer, "Réponse trop longue.") }),
]);

export type MeResult = { ok: true; view: MeView } | { ok: false; error: string };

/** Everything a participant does on their personal page: their secret link is their identity. */
export async function santaMeAction(token: string, action: unknown): Promise<MeResult> {
  const parsed = meActionSchema.safeParse(action);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Action invalide." };
  const a = parsed.data;
  const result =
    a.type === "reveal"
      ? await revealGift(token)
      : a.type === "letter"
        ? await saveLetter(token, a.letter)
        : a.type === "ask"
          ? await askQuestion(token, a.question)
          : await answerQuestion(token, a.id, a.answer);
  if (!result.ok) return result;
  const view = await getMeView(token);
  return view ? { ok: true, view } : { ok: false, error: "Lien inconnu." };
}
