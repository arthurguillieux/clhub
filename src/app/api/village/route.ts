import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { loadVillage } from "@/modules/village/data/village";

/** The houses, who lives there and what they look like; asked for by the band and the village once the page has settled. */
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) return new Response(null, { status: 404 });
  return Response.json(await loadVillage(session.member.id), { headers: { "Cache-Control": "no-store" } });
}
