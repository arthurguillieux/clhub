import { waitForChangeSince } from "@/modules/killer/data/notifier";
import { demoMember, demoOf, demoRoom } from "@/modules/loups/demo/live";
import { jsonError, jsonOk } from "../../../buzzer/readJson";

export const dynamic = "force-dynamic";

/** The demonstration's long-poll, for its screen and its phone: the member's own, signed in. */
export async function GET(request: Request) {
  const me = await demoMember();
  if (!me) return jsonError("Pas de démonstration ici", 404);
  const since = Number(new URL(request.url).searchParams.get("v"));
  if (since === demoOf(me).version) await waitForChangeSince(demoRoom(me), 20_000, request.signal, async () => demoOf(me).version === since);
  return jsonOk(demoOf(me));
}
