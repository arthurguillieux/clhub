import { spotFrom } from "@/modules/village/domain/spot";
import { rememberSpot } from "@/modules/village/data/lastSpot";
import { holderOf, moveTo, spotsFor } from "@/modules/village/data/spots";

/**
 * « My villager is there » ({ key, spot }; spot null: I have left the village). The key was given to that page when it opened
 * its line (api/direct): several steps a second, so the database isn't asked who they are. Coming into a scene, one is told who is where.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { key?: unknown; spot?: unknown } | null;
  if (typeof body?.key !== "string") return new Response(null, { status: 400 });
  const spot = body.spot === null ? null : spotFrom(body.spot);
  if (!spot && body.spot !== null) return new Response(null, { status: 400 });
  const who = holderOf(body.key);
  const done = moveTo(body.key, spot);
  if (!who || done === "unknown") return new Response(null, { status: 410 });
  await rememberSpot(who.member, spot);
  return done === "new" ? Response.json(spotsFor(who.member), { headers: { "Cache-Control": "no-store" } }) : new Response(null, { status: 204 });
}
