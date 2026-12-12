import { getSession } from "@/core/auth/session";
import { allow } from "@/core/net/rateLimit";
import { markWatching } from "@/core/net/presence";
import { getTableVersion } from "@/modules/perudo/data/tables";

/** Le numéro de version d'une table de Perudo : l'écran le demande pour savoir si quelqu'un a joué. Les joueurs seulement. */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Tu dois être connecté." }, { status: 401 });
  if (!allow(`perudo-poll:${session.member.id}`, 120, 60_000)) return Response.json({ error: "Doucement." }, { status: 429 });
  const version = await getTableVersion((await params).id, session.member.id);
  if (version === null) return Response.json({ error: "Introuvable." }, { status: 404 });
  markWatching(`perudo:${(await params).id}`, session.member.id); // this screen is open: no notification for each move
  return Response.json({ version }, { headers: { "Cache-Control": "no-store" } });
}
