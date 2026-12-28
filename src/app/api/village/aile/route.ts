import type { NextRequest } from "next/server";
import { museumVisitor } from "@/modules/village/data/access";
import { corridorFor, hangWoman, paintUnder } from "@/modules/village/data/corridor";

/** The corridor of the wing of Sekhmet (GET). A form (POST): `place`, the picture under that veil; otherwise the portrait I hang (photo, name, words). */
export const dynamic = "force-dynamic";

const MAX_BYTES = 15 * 1024 * 1024;
const no = (error: string) => Response.json({ error }, { status: 400 });

export async function GET() {
  const me = await museumVisitor();
  if (!me) return new Response(null, { status: 404 });
  return Response.json(await corridorFor(me), { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: NextRequest) {
  const me = await museumVisitor();
  if (!me) return new Response(null, { status: 404 });
  const form = await request.formData().catch(() => null);
  if (!form) return no("L'envoi n'est pas passé. Réessaie.");
  const photo = form.get("photo");
  const file = photo instanceof File && photo.size ? photo : null;
  if (file && file.size > MAX_BYTES) return no("Cette photo est trop lourde.");
  try {
    const data = file && Buffer.from(await file.arrayBuffer());
    if (form.has("place")) {
      if (!data) return no("Choisis d'abord une image.");
      return (await paintUnder(me, Number(form.get("place")), data)) ? Response.json({ ok: true }) : no("Il n'y a rien sous ce voile pour l'instant.");
    }
    const done = await hangWoman(me, form.get("name"), form.get("words"), data);
    if (done === "ok") return Response.json({ ok: true });
    return no(done === "name" ? "Il manque son prénom." : done === "photo" ? "Choisis d'abord une photo." : "Seules les femmes du club accrochent un portrait ici.");
  } catch (e) {
    console.error("aile:", e);
    return no("Cette image n'a pas pu être lue.");
  }
}
