"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { flash } from "@/core/ui/flash";
import { closeHelpRequest, createHelpRequest, deleteHelpRequest, offerHands, offerThing, parseHelpForm, pickOffer, withdrawOffer } from "@/modules/coup-de-main/data";

export type AskState = { status: "idle" } | { status: "error"; message: string };

export async function askForHelpAction(_prev: AskState, formData: FormData): Promise<AskState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const parsed = parseHelpForm(formData);
  if (!parsed.ok) return { status: "error", message: parsed.message };
  const id = await createHelpRequest(session.member.id, parsed.input);
  await flash("C'est envoyé : tout le club est prévenu");
  redirect(`/pretotheque/coup-de-main/${id}`);
}

export type HelpActionResult = { ok: true; message: string } | { ok: false; message: string };

const refresh = (id: string) => {
  revalidatePath(`/pretotheque/coup-de-main/${id}`);
  revalidatePath("/pretotheque/coup-de-main");
};

/** « J'ai ça »: with one of my Prêtothèque objects, outside it, or through a friend or a parent. */
export async function offerThingAction(requestId: string, helpItemId: string, how: "have" | "find", itemId: string | null, note: string): Promise<HelpActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const r = await offerThing(session.member.id, helpItemId, { how, itemId, note: note.trim().slice(0, 200) || null });
  refresh(requestId);
  return r.ok ? { ok: true, message: "C'est noté, merci ! Il te dira s'il compte sur toi." } : r;
}

export async function offerHandsAction(requestId: string, note: string): Promise<HelpActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const r = await offerHands(session.member.id, requestId, note.trim().slice(0, 200) || null);
  refresh(requestId);
  return r.ok ? { ok: true, message: "Merci, c'est noté !" } : r;
}

export async function withdrawOfferAction(requestId: string, offerId: string): Promise<HelpActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const ok = await withdrawOffer(session.member.id, offerId);
  refresh(requestId);
  return ok ? { ok: true, message: "Proposition retirée." } : { ok: false, message: "Cette proposition n'est pas à toi." };
}

export async function pickOfferAction(requestId: string, offerId: string): Promise<HelpActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const r = await pickOffer(session.member.id, offerId);
  refresh(requestId);
  revalidatePath("/pretotheque/mine");
  return r.ok ? { ok: true, message: r.booked ? "Réservé dans la Prêtothèque : le prêt est confirmé." : "C'est noté : il est prévenu." } : r;
}

export async function closeHelpAction(requestId: string): Promise<HelpActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const ok = await closeHelpRequest(session.member.id, requestId);
  refresh(requestId);
  return ok ? { ok: true, message: "Merci à tous : ceux qui avaient proposé sont prévenus." } : { ok: false, message: "Cette demande n'est pas à toi, ou elle est déjà terminée." };
}

export async function deleteHelpAction(requestId: string): Promise<void> {
  const session = await getSession();
  if (!session || !(await deleteHelpRequest(session.member.id, requestId, await isAdminModeActive()))) return;
  revalidatePath("/pretotheque/coup-de-main");
  revalidatePath("/pretotheque/mine");
  await flash("Demande supprimée");
  redirect("/pretotheque/coup-de-main");
}
