import { Intro } from "@/core/ui/components/Intro";
import Link from "next/link";
import { headers } from "next/headers";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { agendaMonths } from "@/modules/agenda/data/months";
import { monthOf, readPrefs } from "@/modules/agenda/domain";
import { addDays, parse, startOfMonth, today, type CalendarDate } from "@/core/date";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { LinkButton } from "@/core/ui/components/Button";
import { Agenda } from "./Agenda";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Agenda" };

function askedMonth(raw: string | undefined, now: CalendarDate): CalendarDate {
  try {
    return startOfMonth(raw ? parse(raw) : now);
  } catch {
    return startOfMonth(now);
  }
}

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const now = today();
  const month = askedMonth((await searchParams).month, now);
  // The month and its two neighbours: going to the next one is immediate (Agenda.tsx fetches the others).
  const { people, uncountedCount, months } = await agendaMonths(session.member.id, await isAdminModeActive(), monthOf(addDays(month, -1)), monthOf(addDays(month, 32)));
  // A first guess, so a phone gets its three days at once; the screen's real width decides.
  const phone = /Mobi/i.test((await headers()).get("user-agent") ?? "");

  return (
    <Container size="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle section="agenda">L&apos;agenda en commun</PageTitle>
        <LinkButton href="/agenda/new">
          + Ajouter un évènement
        </LinkButton>
      </div>
      <Intro className="mt-2" more={<>Coche les agendas que tu veux voir ensemble. On n&apos;affiche que les heures où chacun n&apos;est pas libre, jamais ce qu&apos;il y a dedans.</>}>
Coche les agendas que tu veux voir ensemble.
</Intro>
      {!session.member.personalCalendarUrl && (
        <p className="mt-2 text-sm text-muted">
          Le tien n&apos;y est pas encore :{" "}
          <Link href="/settings/calendriers" className="text-primary underline underline-offset-2">
            connecte ton agenda
          </Link>
          .
        </p>
      )}
      {people.length > 0 && uncountedCount > 0 && (
        <p className="mt-2 text-xs text-muted">
          {uncountedCount > 1 ? `${uncountedCount} membres n'ont pas d'agenda connecté, ou il ne répond pas : ils ne sont pas dans la liste.` : "Un membre n'a pas d'agenda connecté, ou il ne répond pas : il n'est pas dans la liste."}
        </p>
      )}

      <Agenda today={now} people={people} months={months} prefs={readPrefs(session.member.agendaPrefs)} phone={phone} />
    </Container>
  );
}
