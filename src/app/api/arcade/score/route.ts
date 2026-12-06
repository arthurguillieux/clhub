import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { logActivity } from "@/core/activity";
import { createNotification } from "@/core/notifications";
import { saveScore } from "@/modules/arcade/data";
import { checkScore, gameById, scoreLabel } from "@/modules/arcade/domain/games";

/**
 * A finished game's score. A plain route (not a server action) on purpose: its address never changes, so a game
 * started before an update still reaches it. The browser keeps a score it could not send and tries again later.
 */
export const dynamic = "force-dynamic";

const body = z.object({ game: z.string().max(40), score: z.unknown(), clientId: z.string().uuid(), playedAt: z.number().optional(), rules: z.number().optional(), level: z.number().int().min(1).max(200).optional(), seconds: z.number().int().min(0).max(36_000).optional() });
const WEEK_MS = 7 * 86_400_000;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, message: "Tu dois être connecté pour enregistrer un score." }, { status: 401 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, message: "Score invalide." }, { status: 400 });
  const game = gameById(parsed.data.game);
  if (!game) return Response.json({ ok: false, message: "Jeu inconnu." }, { status: 400 });
  if (game.rules && parsed.data.rules !== game.rules) return Response.json({ ok: false, message: "Ce jeu vient de changer : recharge la page pour jouer à la nouvelle version." }, { status: 400 });
  const checked = checkScore(game, parsed.data.score);
  if (!checked.ok) return Response.json({ ok: false, message: checked.message }, { status: 400 });

  // A score kept on the phone for a while keeps its day (within a week), never one in the future.
  const now = Date.now();
  const at = parsed.data.playedAt;
  const playedAt = at !== undefined && at <= now && now - at <= WEEK_MS ? new Date(at) : undefined;
  const { dethroned, ...outcome } = await saveScore(game, session.member.id, checked.score, { clientId: parsed.data.clientId, playedAt, level: parsed.data.level, durationSeconds: parsed.data.seconds });
  if (outcome.club) {
    await logActivity({ section: "jeux", kind: "arcade.record", actorId: session.member.id, subjectRef: `arcade:${game.id}`, payload: { game: game.name, gameId: game.id, score: checked.score, unit: game.unit } });
  }
  // The member who held the first place is told who took it.
  if (dethroned) {
    try {
      await createNotification({ memberId: dethroned.memberId, kind: "arcade.dethroned", entityRef: `arcade:${game.id}`, payload: { game: game.name, gameId: game.id, byName: session.user.name, score: scoreLabel(game, checked.score) } });
    } catch (error) {
      console.error("Dethroned notification failed", error);
    }
  }
  revalidatePath(`/jeux/arcade/${game.id}`);
  revalidatePath("/jeux/arcade");
  return Response.json({ ok: true, ...outcome });
}
