import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { agendaMonths } from "@/modules/agenda/data/months";

/** One more month of « L'agenda en commun », when the screen goes past those it has. Members only; hours taken, never what they hold. */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Tu dois être connecté." }, { status: 401 });
  const month = new URL(request.url).searchParams.get("mois") ?? "";
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)) return Response.json({ error: "Ce mois n'existe pas." }, { status: 400 });
  const { months } = await agendaMonths(session.member.id, await isAdminModeActive(), month, month);
  return Response.json(months[month], { headers: { "Cache-Control": "no-store" } });
}
