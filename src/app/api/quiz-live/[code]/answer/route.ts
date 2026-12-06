import { z } from "zod";
import { answerRoom, getLiveRoom } from "@/modules/quiz/liveRooms";
import { jsonError, jsonOk, readJson } from "../../../buzzer/readJson";

export const dynamic = "force-dynamic";

const answerSchema = z.object({
  token: z.string().max(64),
  answer: z.union([z.boolean(), z.number(), z.string().max(200), z.array(z.union([z.number(), z.string().max(100)])).max(12)]),
});

/** Public, scoped to the player's secret token. Marking happens at the reveal, on the server. */
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const room = getLiveRoom(code);
  if (!room || room.ended) return jsonError("Cette partie n'existe plus", 404);
  const parsed = answerSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Demande invalide", 400);
  const r = answerRoom(room, parsed.data.token, parsed.data.answer);
  if (!r.ok) return jsonError(r.error, 409);
  return jsonOk({ ok: true });
}
