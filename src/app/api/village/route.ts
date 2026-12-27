import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { isBuilder } from "@/modules/village/data/builder";
import { eastFor } from "@/modules/village/data/east";
import { loadVillage } from "@/modules/village/data/village";
import { women } from "@/modules/village/data/women";
import type { VillageData } from "@/modules/village/types";

/** The houses, who lives there and what they look like; asked for by the band and the village once the page has settled. */
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) return new Response(null, { status: 404 });
  const me = session.member.id;
  const [village, builder, all, east] = await Promise.all([loadVillage(me), isBuilder(me), women(), eastFor(me)]);
  return Response.json({ ...village, builder, woman: all.includes(me), ...(east && { east }) } satisfies VillageData, { headers: { "Cache-Control": "no-store" } });
}
