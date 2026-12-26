import type { NextRequest } from "next/server";
import { museumVisitor } from "@/modules/village/data/access";
import { hang, works } from "@/modules/village/data/museum";

/** What hangs in the museum (GET); a drawing or a photograph more (POST, a form: photo, title, by, day, place). */
export const dynamic = "force-dynamic";

const MAX_BYTES = 15 * 1024 * 1024;

export async function GET() {
  const me = await museumVisitor();
  if (!me) return new Response(null, { status: 404 });
  return Response.json(await works(me), { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: NextRequest) {
  const me = await museumVisitor();
  if (!me) return new Response(null, { status: 404 });
  const form = await request.formData().catch(() => null);
  const photo = form?.get("photo");
  if (!form || !(photo instanceof File) || !photo.size) return Response.json({ error: "Choisis d'abord une photo." }, { status: 400 });
  if (photo.size > MAX_BYTES) return Response.json({ error: "Cette photo est trop lourde." }, { status: 400 });
  const word = (k: string) => String(form.get(k) ?? "");
  try {
    const id = await hang(me, Buffer.from(await photo.arrayBuffer()), { title: word("title"), by: word("by"), day: word("day"), place: word("place") });
    return id ? Response.json({ id }) : Response.json({ error: "Il manque un titre ou une date." }, { status: 400 });
  } catch (e) {
    console.error("museum:", e);
    return Response.json({ error: "Cette image n'a pas pu être lue." }, { status: 400 });
  }
}
