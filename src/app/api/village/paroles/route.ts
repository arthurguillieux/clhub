import type { NextRequest } from "next/server";
import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { speak, voices } from "@/modules/village/data/voices";

/** What is being said in the village right now (GET), and my own line (POST { text }; empty: taken back). */
export const dynamic = "force-dynamic";

async function me() {
  const session = await getSession();
  return session && (await mayVisit(session.member)) ? session.member.id : null;
}
const answer = () => Response.json(voices(), { headers: { "Cache-Control": "no-store" } });

export async function GET() {
  return (await me()) ? answer() : new Response(null, { status: 404 });
}
export async function POST(request: NextRequest) {
  const id = await me();
  if (!id) return new Response(null, { status: 404 });
  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  if (typeof body?.text !== "string") return new Response(null, { status: 400 });
  speak(id, body.text.slice(0, 1000));
  return answer();
}
