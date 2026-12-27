import { getSession } from "@/core/auth/session";
import { mayVisit } from "@/modules/village/data/access";
import { faceOf } from "@/modules/village/data/faces";

/** The head of whoever speaks to the whole village, for those who hear it (data/faces.ts). */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const face = session && (await mayVisit(session.member)) ? faceOf((await params).id) : null;
  if (!face) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(face), { headers: { "Content-Type": "image/png", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=31536000, immutable" } });
}
