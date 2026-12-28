import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { bottlesOf } from "@/modules/village/data/bottles";

/** The bottles of the pond, as I see them: mine and their answers, those I have found, and whether one waits for me. */
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) return new Response(null, { status: 404 });
  const { member } = session;
  return Response.json(await bottlesOf({ id: member.id, admin: member.role === "admin" }), { headers: { "Cache-Control": "no-store" } });
}
