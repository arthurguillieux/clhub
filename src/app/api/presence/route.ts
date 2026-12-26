import { getSession } from "@/core/auth/session";
import { countUnreadNotifications } from "@/core/notifications";
import { beat, leave, othersThan } from "@/core/presence/registry";

/**
 * « I'm here »: sent by each open page every so often; the answer is who else is. A member who chose not to be shown
 * is never recorded, and still sees the others. Visitors without an account get an empty answer, and stop asking.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return new Response(null, { status: 204 });
  const body = (await request.json().catch(() => null)) as { path?: unknown } | null;
  const path = typeof body?.path === "string" ? body.path.slice(0, 300) : "";
  const { member, user } = session;
  if (member.showPresence) beat({ id: member.id, name: user.name, image: user.image ?? null }, path);
  else leave(member.id);
  return Response.json({ others: othersThan(member.id), shown: member.showPresence, unread: await countUnreadNotifications(member.id) }, { headers: { "Cache-Control": "no-store" } });
}
