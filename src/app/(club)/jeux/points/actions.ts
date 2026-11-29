"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { logActivity } from "@/core/activity";
import { SCORE_LIMITS, deleteSheet, saveSheet } from "@/modules/jeux/data/scores";

const saveSchema = z.object({
  gameId: z.string().uuid().nullable(),
  newGame: z.string().max(SCORE_LIMITS.gameName, "Nom du jeu trop long.").nullable(),
  playedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "La date n'est pas valide."),
  players: z
    .array(z.object({ name: z.string().max(200), colorKey: z.string().max(30), score: z.number().finite() }))
    .min(1, "Il n'y a aucun joueur à enregistrer.")
    .max(SCORE_LIMITS.players, `${SCORE_LIMITS.players} joueurs au plus.`),
  note: z.string().max(SCORE_LIMITS.note, "Le mot est trop long."),
});

export type SaveResult = { ok: true; gameId: string; gameName: string } | { ok: false; error: string };

/** « Enregistrer la partie dans… »: the counter's players and scores into a game of the club's book. */
export async function saveScoreSheetAction(input: unknown): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Connecte-toi pour enregistrer une partie." };
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Partie invalide." };
  const result = await saveSheet(session.member.id, parsed.data);
  if (!result.ok) return result;
  await logActivity({ section: "jeux", kind: "score.saved", actorId: session.member.id, subjectRef: `score-game:${result.gameId}`, payload: { game: result.gameName } });
  revalidatePath("/jeux/points");
  revalidatePath("/jeux/points/carnet");
  return { ok: true, gameId: result.gameId, gameName: result.gameName };
}

export async function deleteScoreSheetAction(sheetId: string): Promise<{ ok: true; gameLeft: boolean } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Connecte-toi d'abord." };
  if (!z.string().uuid().safeParse(sheetId).success) return { ok: false, error: "Partie introuvable." };
  const result = await deleteSheet(sheetId, { memberId: session.member.id, admin: await isAdminModeActive() });
  if (!result.ok) return result;
  revalidatePath("/jeux/points/carnet");
  revalidatePath(`/jeux/points/carnet/${result.gameId}`);
  return { ok: true, gameLeft: result.gameLeft };
}
