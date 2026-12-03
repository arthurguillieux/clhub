import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { computeSharedAvailability, summarizeByDay, DAY_SLOTS, type DaySlot, type Moment } from "@/modules/agenda/data/sharedAvailability";
import { listClubEventsInRange } from "@/modules/agenda/data/clubEvents";
import { buildMonthGrid } from "@/core/ui/calendar/layout";
import { addDays, isWeekend, parse, startOfMonth, today, type CalendarDate } from "@/core/date";
import { Container } from "@/core/ui/components/Container";
import { PageTitle, SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { LinkButton } from "@/core/ui/components/Button";
import { ActionLink } from "@/core/ui/components/ActionLink";
import { DeleteClubEventButton } from "./DeleteClubEventButton";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Agenda" };

const MONTH_NAMES = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];
const WEEKDAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const MOMENTS: { id: Moment; label: string }[] = [
  { id: "journee", label: "La journée" },
  { id: "matin", label: "Le matin" },
  { id: "aprem", label: "L'après-midi" },
  { id: "soir", label: "Le soir" },
];
const SLOT_LABELS: Record<DaySlot, string> = { matin: "Matin", aprem: "Après-midi", soir: "Soir" };
const isMoment = (v: unknown): v is Moment => MOMENTS.some((m) => m.id === v);

function monthLabel(anchor: CalendarDate): string {
  const [year, month] = anchor.split("-");
  return `${MONTH_NAMES[Number(month) - 1]} ${year}`;
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; moment?: string; jour?: string }>;
}) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const { month, moment: momentParam, jour } = await searchParams;
  // Which moment the « x/y libres » counts: the whole day (as before), or the morning, afternoon or evening.
  const moment: Moment = isMoment(momentParam) ? momentParam : "journee";
  const monthAnchor = startOfMonth(month ? parse(month) : today());
  const prevMonth = addDays(monthAnchor, -1);
  const nextMonth = addDays(monthAnchor, 32);

  const weeks = buildMonthGrid(monthAnchor);
  const gridStart = weeks[0]?.days[0] as CalendarDate;
  const gridEnd = weeks[5]?.days[6] as CalendarDate;

  const [availability, monthEvents] = await Promise.all([
    computeSharedAvailability(gridStart, gridEnd),
    listClubEventsInRange(gridStart, gridEnd),
  ]);
  const summaryByDay = new Map(
    summarizeByDay(availability, weeks.flatMap((w) => w.days)).map((s) => [s.day, s]),
  );
  const eventsByDay = new Map<CalendarDate, typeof monthEvents>();
  for (const event of monthEvents) {
    const day = event.eventDate as CalendarDate;
    const dayEvents = eventsByDay.get(day) ?? [];
    dayEvents.push(event);
    eventsByDay.set(day, dayEvents);
  }
  const currentMonthNumber = monthAnchor.slice(0, 7);
  const nobodyConnected = availability.members.every((m) => m.busy === null);
  const href = (params: { month?: string; moment?: Moment; jour?: string | null }) => {
    const q = new URLSearchParams();
    const m = params.month ?? month;
    if (m) q.set("month", m);
    const mo = params.moment ?? moment;
    if (mo !== "journee") q.set("moment", mo);
    const j = params.jour === undefined ? jour : params.jour;
    if (j) q.set("jour", j);
    const qs = q.toString();
    return qs ? `/agenda?${qs}` : "/agenda";
  };
  const selectedDay = jour && /^\d{4}-\d{2}-\d{2}$/.test(jour) ? (jour as CalendarDate) : null;
  const selected = selectedDay ? summaryByDay.get(selectedDay) : undefined;

  const isAdmin = await isAdminModeActive();

  return (
    <Container>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle section="agenda">L&apos;agenda en commun</PageTitle>
        <LinkButton href="/agenda/new" variant="accent">
          + Ajouter un évènement
        </LinkButton>
      </div>
      <p className="mt-2 text-sm text-muted">
        Qui est libre, le matin, l&apos;après-midi ou le soir — chacun connecte son agenda perso
        dans ses paramètres, et on n&apos;affiche jamais que les moments occupés, jamais leur contenu.
        Touche un jour pour le détail. Les grandes étapes du club (•) sont purement informatives — elles ne
        touchent jamais aux agendas personnels de chacun.
      </p>

      {nobodyConnected && (
        <p className="mt-4 text-sm text-muted">
          Personne n&apos;a encore connecté son agenda perso —{" "}
          <Link href="/settings/calendriers" className="text-primary underline underline-offset-2">
            connecte le tien
          </Link>{" "}
          pour voir qui est libre quand.
        </p>
      )}
      {!nobodyConnected && availability.uncountedCount > 0 && (
        <p className="mt-4 text-xs text-muted">
          {`${availability.uncountedCount} membre${availability.uncountedCount > 1 ? "s n'ont" : " n'a"} pas d'agenda connecté — non compté${availability.uncountedCount > 1 ? "s" : ""} ci-dessous.`}
        </p>
      )}

      {!nobodyConnected && (
        <nav aria-label="Libres quand" className="mt-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm font-medium sm:mx-0 sm:flex-wrap sm:px-0">
          {MOMENTS.map((m) => (
            <Link
              key={m.id}
              href={href({ moment: m.id })}
              aria-current={moment === m.id ? "true" : undefined}
              className={`flex min-h-10 shrink-0 items-center rounded-full px-3.5 ${moment === m.id ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}
            >
              {m.label}
            </Link>
          ))}
        </nav>
      )}

      <div className="mt-4 flex items-center justify-between">
        <Link href={href({ month: prevMonth, jour: null })} className="rounded-md px-2 py-1 text-sm text-muted hover:bg-surface">
          ← Mois précédent
        </Link>
        <span className="font-display text-base font-extrabold text-ink capitalize">
          {monthLabel(monthAnchor)}
        </span>
        <Link href={href({ month: nextMonth, jour: null })} className="rounded-md px-2 py-1 text-sm text-muted hover:bg-surface">
          Mois suivant →
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] tracking-wide text-muted uppercase">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {weeks.flatMap((week) =>
          week.days.map((day) => {
            const inMonth = day.slice(0, 7) === currentMonthNumber;
            const summary = !nobodyConnected ? summaryByDay.get(day) : undefined;
            const dayEvents = eventsByDay.get(day) ?? [];
            const weekend = isWeekend(day);
            const counted = summary?.countedTotal ?? 0;
            const shown = summary?.moments[moment];
            const allFree = !!shown && counted > 0 && shown.freeCount === counted;
            const isSelected = selectedDay === day;
            return (
              <Link
                key={day}
                href={href({ jour: isSelected ? null : day })}
                scroll={false}
                aria-label={`${Number(day.slice(8, 10))}${shown && counted > 0 ? ` : ${shown.freeCount} sur ${counted} libres` : ""}${dayEvents.length ? ` — ${dayEvents.map((e) => e.title).join(", ")}` : ""}`}
                className={[
                  "flex h-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-md border p-1 text-center",
                  !inMonth ? "pointer-events-none border-transparent opacity-30" : isSelected ? "border-ink bg-surface-raised" : allFree ? "border-primary bg-primary/10" : weekend ? "border-line-soft bg-surface" : "border-line-soft",
                ].join(" ")}
              >
                <span className={`text-xs ${inMonth ? "text-ink" : "text-muted"}`}>{Number(day.slice(8, 10))}</span>
                {inMonth && shown && counted > 0 && (
                  <span className={`text-[11px] leading-tight font-semibold ${allFree ? "text-primary" : "text-muted"}`}>{allFree ? "Tous" : `${shown.freeCount}/${counted}`}</span>
                )}
                {inMonth && summary && counted > 0 && (
                  // Morning, afternoon, evening: the brighter, the more of the club is free.
                  <span aria-hidden="true" className="flex gap-0.5">
                    {DAY_SLOTS.map((slot) => (
                      <span key={slot} className="h-1 w-2.5 rounded-full bg-primary" style={{ opacity: 0.15 + 0.85 * (summary.moments[slot].freeCount / counted) }} />
                    ))}
                  </span>
                )}
                {inMonth && dayEvents.length > 0 && <span aria-hidden="true" className="glow-box-accent h-1.5 w-1.5 rounded-full bg-accent" />}
              </Link>
            );
          }),
        )}
      </div>

      {selectedDay && selected && selected.countedTotal > 0 && (
        <section aria-label="Ce jour-là" className="mt-6">
          <Card className="p-5">
            <p className="font-display text-base font-extrabold text-ink first-letter:uppercase">
              {new Date(`${selectedDay}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {DAY_SLOTS.map((slot) => {
                const m = selected.moments[slot];
                const free = m.freeCount === selected.countedTotal;
                return (
                  <li key={slot} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="w-24 shrink-0 font-semibold text-ink">{SLOT_LABELS[slot]}</span>
                    <span className={free ? "font-semibold text-primary" : "text-muted"}>
                      {free ? "tout le monde est libre" : `${m.freeCount} sur ${selected.countedTotal} libres · occupé·es : ${m.busyMemberNames.join(", ")}`}
                    </span>
                  </li>
                );
              })}
            </ul>
            {(eventsByDay.get(selectedDay) ?? []).length > 0 && (
              <p className="mt-3 text-sm text-ink">
                <span aria-hidden="true">• </span>
                {(eventsByDay.get(selectedDay) ?? []).map((e) => e.title).join(", ")}
              </p>
            )}
          </Card>
        </section>
      )}

      {monthEvents.length > 0 && (
        <section className="mt-8">
          <SectionTitle>Évènements du mois</SectionTitle>
          <Card className="mt-3 p-5">
            <ul className="flex flex-col gap-3">
              {monthEvents.map((event) => {
                const canManage = isAdmin || event.createdById === session.member.id;
                return (
                  <li key={event.id} className="flex flex-wrap items-start justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold text-ink">
                        {event.title}
                        <span className="ml-2 font-normal text-muted">
                          {new Date(`${event.eventDate}T00:00:00`).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "long",
                          })}
                        </span>
                      </p>
                      {event.description && <p className="mt-0.5 text-muted">{event.description}</p>}
                      <p className="mt-0.5 text-xs text-muted">Ajouté par {event.authorName}</p>
                    </div>
                    {canManage && (
                      <div className="flex min-w-0 flex-wrap items-center gap-x-3">
                        <ActionLink href={`/agenda/${event.id}/edit`}>Modifier</ActionLink>
                        <DeleteClubEventButton eventId={event.id} title={event.title} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>
      )}
    </Container>
  );
}
