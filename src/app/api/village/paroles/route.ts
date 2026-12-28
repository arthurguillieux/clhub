import type { NextRequest } from "next/server";
import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { chat, lastOf, reface, unsay } from "@/modules/village/data/chat";
import { recall, strikeOut, writeDown } from "@/modules/village/data/chatKept";
import { faceUrl, keepFace } from "@/modules/village/data/faces";
import { listens, speak, voices } from "@/modules/village/data/voices";
import { whisper } from "@/modules/village/data/waves";

/**
 * What is being said to me in the village right now (GET), and my own line (POST { text, to?, portrait? }; empty: nothing over my head any more).
 * `to`: the only member who will be told, and `sent` says whether they see it now, or later in their bell. Without it, the
 * line also goes by on every screen (data/chat.ts) and stays in the conversation when the bubble goes; only `unsay` takes it back from there. `portrait`: my villager as my page
 * draws it, whole for one member, the head for all; that one alone when it was still being drawn as I spoke.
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
  const body = (await request.json().catch(() => null)) as { text?: unknown; to?: unknown; portrait?: unknown; unsay?: unknown } | null;
  if (typeof body?.unsay === "string") {
    await recall();
    // Over my head too, if that is where it still was.
    if (lastOf(member.id)?.id === body.unsay) speak(member.id, "");
    unsay(member.id, body.unsay);
    await strikeOut(member.id, body.unsay);
    return new Response(null, { status: 204 });
  }
  if (typeof body?.text !== "string") {
    if (!body?.portrait) return new Response(null, { status: 400 });
    keepFace(member.id, body.portrait);
    const face = faceUrl(member.id);
    if (face) reface(member.id, face);
    return new Response(null, { status: 204 });
  }
  const text = body.text.slice(0, 1000);
  let sent = "now";
  if (typeof body.to === "string") sent = await whisper({ id: member.id, name: user.name, image: user.image ?? null }, body.to, text, typeof body.portrait === "string" ? body.portrait : null);
  else {
    speak(member.id, text);
    keepFace(member.id, body.portrait);
    await writeDown(chat(member.id, user.name, text, faceUrl(member.id) ?? user.image ?? null));
  }
  return Response.json({ voices: voices(member.id), sent }, fresh);
}
