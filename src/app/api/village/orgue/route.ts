import { playOrgan } from "@/modules/village/data/organ";
import { playedFrom } from "@/modules/village/domain/organ";

/** The organ of the library, note by note ({ key, stops, notes }): the key is the one of that page's line, as for its steps (../ici). */
export const dynamic = "force-dynamic";

const ANSWERS = { heard: 204, taken: 409, no: 404, unknown: 410 };

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { key?: unknown } | null;
  const played = playedFrom(body);
  if (typeof body?.key !== "string" || !played) return new Response(null, { status: 400 });
  return new Response(null, { status: ANSWERS[await playOrgan(body.key, played)] });
}
