import type { NextRequest } from "next/server";
import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { confettiSince, throwConfetti } from "@/modules/village/data/confetti";

/** New Year's Eve: the confetti thrown since the last look (GET ?depuis=12), and mine (POST). */
export const dynamic = "force-dynamic";

async function me() {
  const session = await getSession();
  return session && (await mayVisit(session.member)) ? session.member.id : null;
}
export async function GET(request: NextRequest) {
  if (!(await me())) return new Response(null, { status: 404 });
  return Response.json(confettiSince(Number(request.nextUrl.searchParams.get("depuis")) || 0), { headers: { "Cache-Control": "no-store" } });
}
export async function POST() {
  const id = await me();
  if (!id) return new Response(null, { status: 404 });
  throwConfetti(id);
  return new Response(null, { status: 204 });
}
