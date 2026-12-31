import { heard } from "@/modules/plouf/data/games";
import { handFrom } from "@/modules/plouf/domain/wire";
import { holderOf } from "@/modules/village/data/spots";

/** What a page says of its member in a game of « Plouf ! », several times a second ({ key, game, hand }); without a hand: still there. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { key?: unknown; game?: unknown; hand?: unknown; all?: unknown } | null;
  if (typeof body?.key !== "string" || typeof body.game !== "string") return new Response(null, { status: 400 });
  const hand = body.hand == null ? null : handFrom(body.hand);
  if (body.hand != null && !hand) return new Response(null, { status: 400 });
  if (!holderOf(body.key)) return new Response(null, { status: 410 });
  const now = heard(body.key, body.game, hand);
  if (!now) return new Response(null, { status: 404 });
  // The line tells the rest; only a page that has none, or that has just come, asks for everything here.
  return body.all === true ? Response.json(now, { headers: { "Cache-Control": "no-store" } }) : new Response(null, { status: 204 });
}
