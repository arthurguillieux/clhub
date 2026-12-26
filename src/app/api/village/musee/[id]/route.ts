import type { NextRequest } from "next/server";
import { museumVisitor } from "@/modules/village/data/access";
import { picture } from "@/modules/village/data/museum";

/** A picture of the museum, for the members only: there are children on them. `?mini=1`: as big as on the wall. */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await museumVisitor())) return new Response(null, { status: 404 });
  const data = await picture((await params).id, request.nextUrl.searchParams.has("mini"));
  if (!data) return new Response(null, { status: 404 });
  // A picture never changes: kept by that browser alone.
  return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" } });
}
