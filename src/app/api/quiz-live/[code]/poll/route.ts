import { getLiveRoom, hasPlayer, longPoll } from "@/modules/quiz/liveRooms";
import { jsonError, jsonOk } from "../../../buzzer/readJson";

export const dynamic = "force-dynamic";

/**
 * Public on purpose (phones have no account): whoever holds the code sees the question and the
 * standings, which is what the TV shows anyway. The right answers are never in a view before the
 * reveal. `token` is optional — the host screen polls without one.
 */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const room = getLiveRoom(code);
  if (!room) return jsonError("Cette partie n'existe plus", 404);
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (token && !hasPlayer(room, token)) return jsonError("Joueur inconnu", 410);
  const since = Number(url.searchParams.get("v"));
  return jsonOk(await longPoll(room, token, Number.isFinite(since) ? since : -1, request.signal));
}
