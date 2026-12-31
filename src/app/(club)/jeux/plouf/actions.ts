"use server";

import { redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { allow } from "@/core/net/rateLimit";
import { arrange, enter, invite, launch, leave, openGame, settle } from "@/modules/plouf/data/games";
import type { Room, Terrain } from "@/modules/plouf/domain/wire";

const me = async () => (await getSession())?.member.id ?? null;
const isId = (id: unknown): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id);

export async function openAction(): Promise<{ message: string }> {
  const who = await me();
  if (!who) return { message: "Tu dois être connecté." };
  if (!allow(`plouf-open:${who}`, 20, 10 * 60_000)) return { message: "Doucement : réessaie dans un moment." };
  const id = await openGame(who);
  if (!id) return { message: "Beaucoup de parties sont déjà ouvertes : rejoins-en une." };
  redirect(`/jeux/plouf/${id}`);
}
export async function enterAction(game: string): Promise<{ room: Room; me: string } | null> {
  const who = await me();
  const room = who && isId(game) ? await enter(game, who) : null;
  return room && who ? { room, me: who } : null;
}
export async function leaveAction(game: string): Promise<void> {
  const who = await me();
  if (who) leave(game, who);
}
export async function arrangeAction(game: string, what: { terrain?: Terrain; bots?: number; sharp?: boolean }): Promise<boolean> {
  const who = await me();
  return !!who && !!what && typeof what === "object" && arrange(game, who, what);
}
export async function launchAction(game: string): Promise<"ok" | "alone" | "no"> {
  const who = await me();
  return who ? launch(game, who) : "no";
}
export async function settleAction(game: string): Promise<boolean> {
  const who = await me();
  return !!who && settle(game, who);
}
export async function inviteAction(game: string, to: string[]): Promise<{ message: string }> {
  const who = await me();
  if (!who || !Array.isArray(to) || !to.every(isId)) return { message: "L'invitation n'est pas partie." };
  if (!allow(`plouf-invite:${who}`, 12, 10 * 60_000)) return { message: "Doucement : réessaie dans un moment." };
  const n = await invite(game, who, to);
  return { message: n ? (n > 1 ? `${n} personnes sont prévenues.` : "C'est envoyé.") : "Tout ce monde est déjà prévenu." };
}
