"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { allow } from "@/core/net/rateLimit";
import { answerInvite, createTable, leaveTable, playMove, rematchTable, removeTable, startTable } from "@/modules/perudo/data/tables";

export type PerudoActionState = { status: "idle" } | { status: "error"; message: string };

const err = (message: string): PerudoActionState => ({ status: "error", message });
const room = (id: string) => `/jeux/perudo/${id}`;

async function me() {
  const session = await getSession();
  return session ? session.member.id : null;
}

/** Ouvre une table et invite de une à trois personnes, puis va dans la salle d'attente. */
export async function createTableAction(guestIds: string[]): Promise<PerudoActionState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  if (!Array.isArray(guestIds) || !guestIds.every((g) => typeof g === "string")) return err("Invitation illisible.");
  if (!allow(`perudo-create:${who}`, 20, 60 * 60_000)) return err("Doucement : réessaie dans un moment.");
  const r = await createTable(who, guestIds);
  if (!r.ok) return err(r.message);
  revalidatePath("/jeux/arene/duel");
  redirect(room(r.id));
}

export async function answerAction(id: string, accept: boolean): Promise<PerudoActionState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  const r = await answerInvite(id, who, accept);
  revalidatePath(room(id));
  return r.ok ? { status: "idle" } : err(r.message);
}

export async function startAction(id: string): Promise<PerudoActionState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  const r = await startTable(id, who);
  revalidatePath(room(id));
  return r.ok ? { status: "idle" } : err(r.message);
}

/** Une annonce, un dudo ou un calza ; le moteur du jeu vérifie tout. */
export async function moveAction(id: string, move: unknown): Promise<PerudoActionState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  if (!allow(`perudo-move:${who}`, 120, 60_000)) return err("Doucement.");
  const r = await playMove(id, who, move);
  revalidatePath(room(id));
  return r.ok ? { status: "idle" } : err(r.message);
}

export async function leaveAction(id: string): Promise<PerudoActionState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  const r = await leaveTable(id, who);
  revalidatePath(room(id));
  revalidatePath("/jeux/arene/duel");
  return r.ok ? { status: "idle" } : err(r.message);
}

/** Retire la table de ma liste, puis revient à la liste des duels. */
export async function removeAction(id: string): Promise<PerudoActionState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  const r = await removeTable(id, who);
  if (!r.ok) return err(r.message);
  revalidatePath("/jeux/arene/duel");
  redirect("/jeux/arene/duel");
}

export async function rematchAction(id: string): Promise<PerudoActionState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  if (!allow(`perudo-create:${who}`, 20, 60 * 60_000)) return err("Doucement : réessaie dans un moment.");
  const r = await rematchTable(id, who);
  if (!r.ok) return err(r.message);
  redirect(room(r.id));
}
