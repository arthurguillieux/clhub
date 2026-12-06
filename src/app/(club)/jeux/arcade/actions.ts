"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { logActivity } from "@/core/activity";
import { saveScore, type SubmitOutcome } from "@/modules/arcade/data";
import { checkScore, gameById } from "@/modules/arcade/domain/games";

export type ScoreResult = ({ ok: true } & SubmitOutcome) | { ok: false; message: string };

/** A finished game's score. Checked against what the game allows; a record of the club also goes to the feed. */
export async function submitScoreAction(gameId: string, raw: unknown): Promise<ScoreResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const game = gameById(gameId);
  if (!game) return { ok: false, message: "Jeu inconnu." };
  const checked = checkScore(game, raw);
  if (!checked.ok) return checked;
  const outcome = await saveScore(game, session.member.id, checked.score);
  if (outcome.club) {
    await logActivity({ section: "jeux", kind: "arcade.record", actorId: session.member.id, subjectRef: `arcade:${game.id}`, payload: { game: game.name, gameId: game.id, score: checked.score, unit: game.unit } });
  }
  revalidatePath(`/jeux/arcade/${game.id}`);
  revalidatePath("/jeux/arcade");
  return { ok: true, ...outcome };
}
