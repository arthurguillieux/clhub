"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { deleteProject } from "@/modules/pretotheque/data/projects";
import { isAdminModeActive } from "@/core/auth/admin";
import {
  answerDatesProposal,
  cancelBooking,
  hideBookingFromBorrower,
  markPickedUp,
  markReturned,
  ownerSetBookingDates,
  respondToBooking,
  updateBookingDates,
} from "@/modules/pretotheque/data/bookings";
import { leaveWaitlist } from "@/modules/pretotheque/data/waitlist";

async function requireMemberId(): Promise<string | null> {
  const session = await getSession();
  return session?.member.id ?? null;
}

export async function approveRequest(bookingId: string): Promise<void> {
  const memberId = await requireMemberId();
  if (!memberId) return;
  await respondToBooking(bookingId, "approved", memberId);
  revalidatePath("/pretotheque/mine");
}

export async function rejectRequest(bookingId: string): Promise<void> {
  const memberId = await requireMemberId();
  if (!memberId) return;
  await respondToBooking(bookingId, "rejected", memberId);
  revalidatePath("/pretotheque/mine");
}

export async function confirmPickup(bookingId: string): Promise<void> {
  const memberId = await requireMemberId();
  if (!memberId) return;
  await markPickedUp(bookingId, memberId);
  revalidatePath("/pretotheque/mine");
}

export async function confirmReturn(bookingId: string): Promise<void> {
  const memberId = await requireMemberId();
  if (!memberId) return;
  await markReturned(bookingId, memberId);
  revalidatePath("/pretotheque/mine");
}

export async function cancelMyBooking(bookingId: string): Promise<void> {
  const memberId = await requireMemberId();
  if (!memberId) return;
  await cancelBooking(bookingId, memberId);
  revalidatePath("/pretotheque/mine");
}

export async function hideMyBooking(bookingId: string): Promise<void> {
  const memberId = await requireMemberId();
  if (!memberId) return;
  await hideBookingFromBorrower(bookingId, memberId);
  revalidatePath("/pretotheque/mine");
}

export async function leaveWaitlistEntry(entryId: string): Promise<void> {
  const memberId = await requireMemberId();
  if (!memberId) return;
  await leaveWaitlist(entryId, memberId);
  revalidatePath("/pretotheque/mine");
}

export type DatesActionResult = { ok: true; message: string } | { ok: false; message: string };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function describe(result: Extract<Awaited<ReturnType<typeof ownerSetBookingDates>>, { ok: false }>): string {
  switch (result.reason) {
    case "invalid-range":
      return "La date de fin doit être après la date de début.";
    case "overlap":
      return "Ces dates sont déjà prises par un autre prêt.";
    case "too-long":
      return `Ce prêt dépasse la durée maximale (${result.maxDays} jours).`;
    case "forbidden":
      return "Ce prêt n'est pas à toi.";
    case "wrong-status":
      return "Ce prêt ne peut plus être modifié.";
    case "no-proposal":
      return "Il n'y a plus de proposition à traiter.";
    default:
      return "Ces dates ne sont pas possibles.";
  }
}

/** The owner changes the dates of a loan of theirs, as often as they like. */
export async function ownerSetDatesAction(bookingId: string, startDate: string, endDate: string): Promise<DatesActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (!ISO.test(startDate) || !ISO.test(endDate)) return { ok: false, message: "Dates invalides." };
  const r = await ownerSetBookingDates(bookingId, session.member.id, await isAdminModeActive(), startDate, endDate);
  if (!r.ok) return { ok: false, message: describe(r) };
  revalidatePath("/pretotheque/mine");
  return { ok: true, message: "Dates changées : l'emprunteur est prévenu." };
}

/** The borrower asks for other dates: applied at once while the owner hasn't answered, else proposed. */
export async function borrowerAskDatesAction(bookingId: string, startDate: string, endDate: string): Promise<DatesActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (!ISO.test(startDate) || !ISO.test(endDate)) return { ok: false, message: "Dates invalides." };
  const r = await updateBookingDates(bookingId, session.member.id, startDate, endDate);
  if (!r.ok) {
    if (r.reason === "forbidden") return { ok: false, message: "Ce n'est pas ton emprunt." };
    if (r.reason === "wrong-status") return { ok: false, message: "Cet emprunt ne peut plus être modifié." };
    if (r.reason === "not-found" || r.reason === "db-conflict") return { ok: false, message: "Ces dates ne sont pas possibles." };
    return { ok: false, message: describe(r) };
  }
  revalidatePath("/pretotheque/mine");
  return { ok: true, message: r.proposed ? "Demande envoyée : ton prêt garde ses dates jusqu'à la réponse du propriétaire." : "Dates changées." };
}

export async function answerProposalAction(bookingId: string, accept: boolean): Promise<DatesActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const r = await answerDatesProposal(bookingId, session.member.id, await isAdminModeActive(), accept);
  if (!r.ok) return { ok: false, message: describe(r) };
  revalidatePath("/pretotheque/mine");
  return { ok: true, message: accept ? "Nouvelles dates acceptées." : "Demande refusée." };
}

export async function deleteProjectAction(projectId: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await deleteProject(projectId, session.member.id);
  revalidatePath("/pretotheque/mine");
}
