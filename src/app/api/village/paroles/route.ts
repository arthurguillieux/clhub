import type { NextRequest } from "next/server";
import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { listens, speak, voices } from "@/modules/village/data/voices";
import { whisper } from "@/modules/village/data/waves";

/**
 * What is being said to me in the village right now (GET), and my own line (POST { text, to?, portrait? }; empty: taken back). `to`:
 * the only member who will be told; then `sent` says whether they see it now, or later in their bell.
 */
export const dynamic = "force-dynamic";

async function me() {
  const session = await getSession();
  return session && (await mayVisit(session.member)) ? session : null;
}
const fresh = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: NextRequest) {
  const session = await me();
  if (!session) return new Response(null, { status: 404 });
  // A television: only what is meant for all.
  if (request.nextUrl.searchParams.has("tous")) return Response.json(voices(null), fresh);
  listens(session.member.id);
  return Response.json(voices(session.member.id), fresh);
}
export async function POST(request: NextRequest) {
  const session = await me();
  if (!session) return new Response(null, { status: 404 });
  const { member, user } = session;
  const body = (await request.json().catch(() => null)) as { text?: unknown; to?: unknown; portrait?: unknown } | null;
  if (typeof body?.text !== "string") return new Response(null, { status: 400 });
  const text = body.text.slice(0, 1000);
  let sent = "now";
  if (typeof body.to === "string") sent = await whisper({ id: member.id, name: user.name, image: user.image ?? null }, body.to, text, typeof body.portrait === "string" ? body.portrait : null);
  else speak(member.id, text);
  return Response.json({ voices: voices(member.id), sent }, fresh);
}
