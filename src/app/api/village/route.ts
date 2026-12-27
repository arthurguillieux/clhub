import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { isBuilder } from "@/modules/village/data/builder";
import { loadVillage } from "@/modules/village/data/village";
import type { VillageData } from "@/modules/village/types";

/** The houses, who lives there and what they look like; asked for by the band and the village once the page has settled. */
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) return new Response(null, { status: 404 });
  const [village, builder] = await Promise.all([loadVillage(session.member.id), isBuilder(session.member.id)]);
  return Response.json({ ...village, builder } satisfies VillageData, { headers: { "Cache-Control": "no-store" } });
}
