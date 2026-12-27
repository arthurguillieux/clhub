import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { climbOf, climbsOn, dropClimb, records, saveClimb } from "@/modules/village/data/climbs";
import { eastFor } from "@/modules/village/data/east";
import { challengeDay, readRun } from "@/modules/village/domain/tower";

/** The tower of the east: my climb under way, the day's challenge and the records. For whoever isn't let in, there is nothing at this address. */
export const dynamic = "force-dynamic";

async function climber(): Promise<string | null> {
  const session = await getSession();
  return session && (await mayVisit(session.member)) && (await eastFor(session.member.id)).way !== "shut" ? session.member.id : null;
}
async function board(me: string) {
  const day = challengeDay();
  const [run, today, best] = await Promise.all([climbOf(me), climbsOn(day), records()]);
  return Response.json({ run, day, today, best }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  const me = await climber();
  return me ? board(me) : new Response(null, { status: 404 });
}
/** { run }: where I stand; run null: I give that climb up. */
export async function POST(request: Request) {
  const me = await climber();
  if (!me) return new Response(null, { status: 404 });
  const text = await request.text();
  if (text.length > 20_000) return new Response(null, { status: 413 });
  let body: { run?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (body?.run === null) await dropClimb(me);
  else {
    const run = readRun(body?.run);
    if (!run) return new Response(null, { status: 400 });
    await saveClimb(me, run);
    if (run.phase === "over") return board(me);
  }
  return new Response(null, { status: 204 });
}
