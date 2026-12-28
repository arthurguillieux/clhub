import type { NextRequest } from "next/server";
import { museumVisitor } from "@/modules/village/data/access";
import { corridorPicture } from "@/modules/village/data/corridor";

/** A picture of the corridor of the wing of Sekhmet, for the members only. `?mini`: as big as in the hand. */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await museumVisitor();
  const data = me && (await corridorPicture(me, (await params).id, request.nextUrl.searchParams.has("mini")));
  if (!data) return new Response(null, { status: 404 });
  // Another picture has another address: kept by that browser alone.
  return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" } });
}
