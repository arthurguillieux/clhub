import { getSession } from "@/core/auth/session";
import { allow } from "@/core/net/rateLimit";
import { markWatching } from "@/core/net/presence";
import { getDuelVersion } from "@/modules/duel/data/duels";

/** Le numéro de version d'un duel : l'écran le demande de temps en temps pour savoir si l'autre a joué. Les deux joueurs seulement. */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Tu dois être connecté." }, { status: 401 });
  if (!allow(`duel-poll:${session.member.id}`, 120, 60_000)) return Response.json({ error: "Doucement." }, { status: 429 });
  const version = await getDuelVersion((await params).id, session.member.id);
  if (version === null) return Response.json({ error: "Introuvable." }, { status: 404 });
  markWatching(`duel:${(await params).id}`, session.member.id); // this screen is open: no notification for each move
  return Response.json({ version }, { headers: { "Cache-Control": "no-store" } });
}
