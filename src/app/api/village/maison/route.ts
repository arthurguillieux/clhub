import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { saveHouse } from "@/modules/village/data/village";

/**
 * What was just moved, painted or built at home. An address, and not a server action: those change their name with
 * each new version of the club, and a page left open across one could no longer save anything.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) return new Response(null, { status: 404 });
  const body = (await request.json().catch(() => null)) as { home?: unknown; house?: unknown; rev?: unknown } | null;
  if (typeof body?.home !== "string" || !Number.isInteger(body.rev)) return Response.json({ answer: "refused" });
  return Response.json({ answer: await saveHouse(session.member.id, body.home, body.house, body.rev as number) }, { headers: { "Cache-Control": "no-store" } });
}
