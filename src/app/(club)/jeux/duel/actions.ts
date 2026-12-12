"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { allow } from "@/core/net/rateLimit";
import { answerChallenge, challenge, playMove, rematch, removeDuel, resign } from "@/modules/duel/data/duels";

export type DuelState = { status: "idle" } | { status: "error"; message: string };

const err = (message: string): DuelState => ({ status: "error", message });
const room = (id: string) => `/jeux/duel/${id}`;

async function me() {
  const session = await getSession();
  return session ? session.member.id : null;
}

/** Lance un défi puis ouvre la partie (l'invité est prévenu et répond de son côté). */
export async function challengeAction(guestId: string, game: string): Promise<DuelState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  if (!allow(`duel-challenge:${who}`, 20, 60 * 60_000)) return err("Doucement : réessaie dans un moment.");
  const r = await challenge(who, guestId, game);
  if (!r.ok) return err(r.message);
  revalidatePath("/jeux/arene/duel");
  redirect(room(r.id));
}

export async function answerAction(id: string, accept: boolean): Promise<DuelState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  const r = await answerChallenge(id, who, accept);
  if (!r.ok) return err(r.message);
  revalidatePath(room(id));
  return { status: "idle" };
}

/** Un coup : un numéro de case (morpion) ou un objet (bataille navale) ; le moteur du jeu vérifie tout. */
export async function moveAction(id: string, move: unknown): Promise<DuelState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  if (!allow(`duel-move:${who}`, 120, 60_000)) return err("Doucement.");
  const r = await playMove(id, who, move);
  revalidatePath(room(id)); // même si le coup est refusé, l'écran se met à jour sur ce que l'autre a joué
  return r.ok ? { status: "idle" } : err(r.message);
}

export async function resignAction(id: string): Promise<DuelState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  const r = await resign(id, who);
  revalidatePath(room(id));
  return r.ok ? { status: "idle" } : err(r.message);
}

/** Retire le duel de la liste, puis revient à la liste des duels. */
export async function removeAction(id: string): Promise<DuelState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  const r = await removeDuel(id, who);
  if (!r.ok) return err(r.message);
  revalidatePath("/jeux/arene/duel");
  redirect("/jeux/arene/duel");
}

export async function rematchAction(id: string): Promise<DuelState> {
  const who = await me();
  if (!who) return err("Tu dois être connecté.");
  if (!allow(`duel-challenge:${who}`, 20, 60 * 60_000)) return err("Doucement : réessaie dans un moment.");
  const r = await rematch(id, who);
  if (!r.ok) return err(r.message);
  redirect(room(r.id));
}
