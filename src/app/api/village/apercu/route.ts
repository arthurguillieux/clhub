import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { preview, PREVIEWS, type PreviewOf } from "@/modules/village/data/preview";

/** What a piece of furniture shows of its section: `?quoi=biblio&chez=<home>&de=<member>`. */
export const dynamic = "force-dynamic";
const id = (v: string | null) => (v && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) return new Response(null, { status: 404 });
  const q = new URL(request.url).searchParams;
  const what = q.get("quoi") as PreviewOf;
  if (!PREVIEWS.includes(what)) return new Response(null, { status: 404 });
  const { member } = session;
  return Response.json(await preview(what, { id: member.id, admin: member.role === "admin" }, id(q.get("chez")), id(q.get("de"))), { headers: { "Cache-Control": "no-store" } });
}
