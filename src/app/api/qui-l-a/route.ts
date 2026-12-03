import { getSession } from "@/core/auth/session";
import { whoHas } from "@/modules/partager/whoHas";

/** « Qui l'a ? », for the search at the top of Partager. Members only. */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Tu dois être connecté." }, { status: 401 });
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 100);
  return Response.json({ q, things: await whoHas(q, session.member.id) }, { headers: { "Cache-Control": "no-store" } });
}
