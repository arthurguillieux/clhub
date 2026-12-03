import { getSession } from "@/core/auth/session";
import { coverProgressOf } from "@/modules/recos/data/import";

/** One's covers being looked for after a Babelio import, for the bar on the Bibliothèque. */
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Tu dois être connecté." }, { status: 401 });
  return Response.json({ progress: coverProgressOf(session.member.id) }, { headers: { "Cache-Control": "no-store" } });
}
