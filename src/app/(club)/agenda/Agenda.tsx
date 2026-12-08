"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { flushSync } from "react-dom";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { addDays, eachDay, isWeekend, parse, startOfMonth, weekday, type CalendarDate } from "@/core/date";
import { DAY_SLOTS, isTaken, type Span } from "@/core/ical/times";
import { buildMonthGrid } from "@/core/ui/calendar/layout";
import { ActionLink } from "@/core/ui/components/ActionLink";
import { Card } from "@/core/ui/components/Card";
import { SectionTitle } from "@/core/ui/components/Heading";
import { CLUB, eventHours, eventSpan, hourLabel, isFree, layoutBlocks, monthOf, shownHours, spanLabel, type AgendaEvent, type AgendaPrefs, type Moment, type MonthData, type Person } from "@/modules/agenda/domain";
import { saveAgendaPrefsAction } from "./actions";
import { DeleteClubEventButton } from "./DeleteClubEventButton";

const WEEKDAYS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
const MOMENT_LABELS: Record<Moment, string> = { journee: "toute la journée", matin: "le matin", aprem: "l'après-midi", soir: "le soir" };
/** One hour of the week's view, in pixels. */
const HOUR_PX = 40;

const say = (day: string, options: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", options);
const longDay = (day: string) => say(day, { weekday: "long", day: "numeric", month: "long" });
const monthStep = (day: CalendarDate, step: number) => startOfMonth(addDays(startOfMonth(day), step > 0 ? 32 : -1));

function readDay(raw: string | null, fallback: CalendarDate): CalendarDate {
  try {
    return raw ? parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const PHONE = "(max-width: 767px)";
const watchWidth = (changed: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** Kept while the CLHUB stays open: coming back from another page finds the last ticks, not those the page was first sent with. */
let lastPrefs: AgendaPrefs | null = null;

/**
 * « L'agenda en commun », like the one in Outlook: the calendars to tick, laid over each other by the
 * month or by the week. Everything on screen is already here, so ticking, changing view or going to
 * the next month asks the server nothing; the months after that are fetched ahead.
 */
export function Agenda({ today, people, months: sent, prefs: savedPrefs, phone: looksLikePhone }: { today: CalendarDate; people: Person[]; months: Record<string, MonthData>; prefs: AgendaPrefs; phone: boolean }) {
  const asked = useSearchParams().get("month");
  const [day, setDay] = useState(() => readDay(asked, today));
  // A link to a precise day (an event from the home page) opens it; « the 1st » is only a month.
  const [picked, setPicked] = useState<CalendarDate | null>(() => (asked && !asked.endsWith("-01") ? readDay(asked, today) : null));
  const [prefs, setPrefs] = useState(() => lastPrefs ?? savedPrefs);
  const phone = useSyncExternalStore(watchWidth, () => window.matchMedia(PHONE).matches, () => looksLikePhone);

  // Months fetched since the page came. A new page (an event deleted) makes them out of date.
  const [more, setMore] = useState<{ from: typeof sent; months: Record<string, MonthData>; failed: boolean }>({ from: sent, months: {}, failed: false });
  if (more.from !== sent) setMore({ from: sent, months: {}, failed: false });
  const months = { ...more.months, ...sent };

  useEffect(() => {
    lastPrefs = prefs;
  }, [prefs]);

  const { view, moment } = prefs;
  const off = new Set(prefs.off);
  const shown = people.filter((p) => !off.has(p.id));
  const clubShown = !off.has(CLUB);

  const step = phone ? 3 : 7;
  const firstDay = phone ? day : addDays(day, 1 - weekday(day));
  const weekDays = eachDay(firstDay, addDays(firstDay, step - 1));
  const visibleMonths = view === "mois" ? [monthOf(day)] : [...new Set(weekDays.map(monthOf))];
  const loading = visibleMonths.some((m) => !months[m]);

  // What's on screen first, then the month on each side.
  const wanted = [...new Set([...visibleMonths, monthOf(monthStep(day, 1)), monthOf(monthStep(day, -1))])].filter((m) => !months[m]).join(" ");
  const inFlight = useRef(new Set<string>());
  useEffect(() => {
    if (more.failed) return;
    for (const month of wanted.split(" ").filter(Boolean)) {
      if (inFlight.current.has(month)) continue;
      inFlight.current.add(month);
      fetch(`/api/agenda?mois=${month}`)
        .then(async (r) => {
          if (!r.ok) throw new Error(String(r.status));
          const data = (await r.json()) as MonthData;
          setMore((m) => ({ ...m, months: { ...m.months, [month]: data } }));
        })
        .catch(() => setMore((m) => ({ ...m, failed: true })))
        .finally(() => inFlight.current.delete(month));
    }
  }, [wanted, more.failed]);

  const busyOn = (person: Person, d: string): Span[] | undefined => months[monthOf(d)]?.busy[person.id]?.[d];
  const eventsOn = (d: string): AgendaEvent[] => (clubShown ? (months[monthOf(d)]?.events.filter((e) => e.day === d) ?? []) : []);
  const allFree = (d: string, when: Moment) => shown.length > 1 && !!months[monthOf(d)] && shown.every((p) => isFree(busyOn(p, d), when));

  const keep = (change: Partial<AgendaPrefs>) => {
    const next = { ...prefs, ...change };
    setPrefs(next);
    void saveAgendaPrefsAction(next).catch(() => {});
  };
  const toggle = (id: string) => keep({ off: off.has(id) ? prefs.off.filter((x) => x !== id) : [...prefs.off, id] });
  const goTo = (d: CalendarDate) => {
    setDay(d);
    setPicked(null);
    // The address follows (to come back, to share), without asking for the page again.
    window.history.replaceState(null, "", `/agenda?month=${d}`);
  };
  const move = (way: 1 | -1) => goTo(view === "mois" ? monthStep(day, way) : addDays(firstDay, way * step));
  const changeView = (next: AgendaPrefs["view"]) => {
    if (next === view) return;
    // From a month to its week: the day picked, else today if it's this month.
    if (next === "semaine") setDay(picked ?? (monthOf(day) === monthOf(today) ? today : day));
    keep({ view: next });
  };

  const detail = useRef<HTMLElement>(null);
  const pick = (d: CalendarDate) => {
    flushSync(() => setPicked(picked === d ? null : d));
    // Below the calendar: on a phone, it would open out of sight.
    detail.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const touch = useRef<{ x: number; y: number } | null>(null);
  const last = weekDays[weekDays.length - 1] as CalendarDate;
  const title =
    view === "mois"
      ? say(day, { month: "long", year: "numeric" })
      : monthOf(firstDay) === monthOf(last)
        ? `${Number(firstDay.slice(8))} – ${say(last, { day: "numeric", month: "long", year: "numeric" })}`
        : `${say(firstDay, { day: "numeric", month: "short" })} – ${say(last, { day: "numeric", month: "short", year: "numeric" })}`;
  const unit = view === "mois" ? ["Mois précédent", "Mois suivant"] : phone ? ["Jours précédents", "Jours suivants"] : ["Semaine précédente", "Semaine suivante"];
  const pill = "inline-flex min-h-11 shrink-0 items-center justify-center rounded-full px-4 text-sm font-semibold";
  const listed = visibleMonths.flatMap((m) => months[m]?.events ?? []).filter((e) => clubShown && (view === "mois" || weekDays.includes(e.day as CalendarDate)));

  return (
    <div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="La vue" className="flex gap-2">
          {(["mois", "semaine"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => changeView(v)} className={`${pill} ${view === v ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}>
              {v === "mois" ? "Mois" : "Semaine"}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => goTo(today)} className={`${pill} border border-line text-ink hover:bg-surface`}>
          Aujourd&apos;hui
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-extrabold text-ink first-letter:uppercase" aria-live="polite">
          {title}
        </h2>
        <div className="flex gap-2">
          <button type="button" onClick={() => move(-1)} aria-label={unit[0]} className={`${pill} border border-line text-ink hover:bg-surface`}>
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" onClick={() => move(1)} aria-label={unit[1]} className={`${pill} border border-line text-ink hover:bg-surface`}>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <div className="mt-3 md:flex md:gap-5">
        <fieldset className="min-w-0 md:w-40 md:shrink-0">
          <legend className="sr-only md:not-sr-only md:mb-1 md:text-sm md:font-semibold md:text-ink">Les agendas</legend>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 md:mx-0 md:flex-col md:gap-0 md:overflow-visible md:px-0">
            {[...people, { id: CLUB, name: "Le club", color: "var(--accent)", me: false }].map((p) => (
              <Tick key={p.id} person={p} on={!off.has(p.id)} onChange={() => toggle(p.id)} />
            ))}
            {people.length > 2 && (
              <button
                type="button"
                // « Moi » and the club stay: what's left to look at once the others are gone.
                onClick={() => keep({ off: shown.length === people.length ? people.filter((p) => !p.me).map((p) => p.id) : prefs.off.filter((id) => id === CLUB) })}
                className="min-h-11 shrink-0 px-2 text-left text-xs font-semibold whitespace-nowrap text-primary hover:underline md:px-1"
              >
                {shown.length === people.length ? "Décocher les autres" : "Cocher tout le monde"}
              </button>
            )}
          </div>
        </fieldset>

        <div
          className="mt-1 min-w-0 flex-1 md:mt-0"
          onTouchStart={(e) => {
            const t = e.touches[0];
            touch.current = t ? { x: t.clientX, y: t.clientY } : null;
          }}
          onTouchEnd={(e) => {
            const from = touch.current;
            const t = e.changedTouches[0];
            touch.current = null;
            if (!from || !t) return;
            const dx = t.clientX - from.x;
            // A clear sideways swipe only: scrolling down the page never changes the month.
            if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(t.clientY - from.y)) move(dx < 0 ? 1 : -1);
          }}
        >
          {loading && more.failed && (
            <p role="alert" className="mb-3 text-sm text-ink">
              Ces dates n&apos;ont pas pu être chargées.{" "}
              <button type="button" onClick={() => setMore((m) => ({ ...m, failed: false }))} className="min-h-11 font-semibold text-primary underline underline-offset-2">
                Réessayer
              </button>
            </p>
          )}
          <div aria-busy={loading} className={`transition-opacity duration-200 motion-reduce:transition-none ${loading ? "opacity-40" : ""}`}>
            {view === "mois" ? (
              <Month day={day} today={today} picked={picked} onPick={pick} shown={shown} busyOn={busyOn} eventsOn={eventsOn} free={(d) => allFree(d, moment)} />
            ) : (
              <Week days={weekDays} today={today} picked={picked} onPick={pick} shown={shown} busyOn={busyOn} eventsOn={eventsOn} />
            )}
          </div>

          {view === "mois" && shown.length > 0 && (
            <div className="mt-3 text-xs text-muted">
              <p>Sous chaque jour, une ligne par personne cochée : matin, après-midi, soir. En couleur : pas libre.</p>
              {shown.length > 1 && (
                <label className="mt-1 flex min-h-11 flex-wrap items-center gap-x-2">
                  <span aria-hidden="true" className="h-3.5 w-3.5 rounded border border-primary bg-primary/15" />
                  Les jours où toutes les personnes cochées sont libres
                  <select value={moment} onChange={(e) => keep({ moment: e.target.value as Moment })} className="min-h-9 rounded-md border border-line bg-surface-raised px-2 text-xs font-semibold text-ink">
                    {Object.entries(MOMENT_LABELS).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
          {view === "semaine" && shown.length > 0 && <p className="mt-3 text-xs text-muted">En couleur : pas libre. Touche un jour pour le détail.</p>}
        </div>
      </div>

      {picked && months[monthOf(picked)] && (
        <section ref={detail} aria-label="Ce jour-là" className="mt-6 scroll-mb-28 md:scroll-mb-6">
          <Card className="p-5">
            <p className="font-display text-base font-extrabold text-ink first-letter:uppercase">{longDay(picked)}</p>
            {shown.length > 1 && <FreeMoments when={DAY_SLOTS.filter((s) => allFree(picked, s)).map((s) => MOMENT_LABELS[s])} />}
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {shown.map((p) => {
                const spans = busyOn(p, picked);
                return (
                  <li key={p.id} className="flex items-baseline gap-2">
                    <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                    <span className="font-semibold text-ink">{p.name}</span>
                    <span className={spans?.length ? "text-muted" : "text-primary"}>{spans?.length ? `pas libre : ${spans.map(spanLabel).join(", ")}` : "libre"}</span>
                  </li>
                );
              })}
            </ul>
            {eventsOn(picked).map((e) => (
              <p key={e.id} className="mt-3 text-sm text-ink">
                <span aria-hidden="true" className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-accent" />
                <b>{e.title}</b>
                {eventHours(e) && <span className="text-muted"> · {eventHours(e)}</span>}
              </p>
            ))}
            <Link href={`/agenda/new?jour=${picked}`} className="mt-3 -mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">
              + Ajouter un évènement ce jour-là
            </Link>
          </Card>
        </section>
      )}

      {listed.length > 0 && (
        <section className="mt-8">
          <SectionTitle>{view === "mois" ? "Évènements du mois" : "Évènements de ces jours"}</SectionTitle>
          <Card className="mt-3 p-5">
            <ul className="flex flex-col gap-3">
              {listed.map((event) => (
                <li key={event.id} className="flex flex-wrap items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold break-words text-ink">
                      {event.title}
                      <span className="ml-2 font-normal text-muted">{[say(event.day, { day: "numeric", month: "long" }), eventHours(event)].filter(Boolean).join(", ")}</span>
                    </p>
                    {event.description && <p className="mt-0.5 break-words text-muted">{event.description}</p>}
                    <p className="mt-0.5 text-xs text-muted">Ajouté par {event.author}</p>
                  </div>
                  {event.canManage && (
                    <div className="flex min-w-0 flex-wrap items-center gap-x-3">
                      <ActionLink href={`/agenda/${event.id}/edit`}>Modifier</ActionLink>
                      <DeleteClubEventButton eventId={event.id} title={event.title} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </div>
  );
}

function FreeMoments({ when }: { when: string[] }) {
  if (!when.length) return <p className="mt-1 text-sm text-muted">Aucun moment où tout le monde est libre.</p>;
  return <p className="mt-1 text-sm font-semibold text-primary">Tout le monde est libre {when.length === DAY_SLOTS.length ? "toute la journée" : when.join(" et ")}.</p>;
}

function Tick({ person, on, onChange }: { person: Person; on: boolean; onChange: () => void }) {
  return (
    <label
      style={{ "--c": person.color } as CSSProperties}
      className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm whitespace-nowrap has-focus-visible:ring-2 has-focus-visible:ring-primary md:rounded-md md:border-transparent md:px-1 md:whitespace-normal md:hover:bg-surface ${on ? "border-(--c) text-ink" : "border-line text-muted"}`}
    >
      <input type="checkbox" checked={on} onChange={onChange} className="sr-only" />
      <span aria-hidden="true" className={`grid h-4 w-4 shrink-0 place-items-center rounded border-2 border-(--c) text-[11px] leading-none font-bold text-black ${on ? "bg-(--c)" : ""}`}>
        {on ? "✓" : ""}
      </span>
      <span>{person.name}</span>
    </label>
  );
}

interface ViewProps {
  today: CalendarDate;
  picked: CalendarDate | null;
  onPick: (day: CalendarDate) => void;
  shown: Person[];
  busyOn: (person: Person, day: string) => Span[] | undefined;
  eventsOn: (day: string) => AgendaEvent[];
}

/** What a day holds, for those who don't see the colours. */
function describe(d: CalendarDate, { shown, busyOn, eventsOn }: Pick<ViewProps, "shown" | "busyOn" | "eventsOn">): string {
  const busy = shown.flatMap((p) => {
    const spans = busyOn(p, d);
    return spans?.length ? [`${p.name} ${spans.map(spanLabel).join(", ")}`] : [];
  });
  return [longDay(d), ...eventsOn(d).map((e) => [e.title, eventHours(e)].filter(Boolean).join(", ")), busy.length ? `pas libres : ${busy.join(" ; ")}` : ""].filter(Boolean).join(" — ");
}

const dayNumber = (d: CalendarDate, today: CalendarDate) => (
  <span className={`inline-grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs ${d === today ? "bg-primary font-bold text-primary-ink" : "text-ink"}`}>{Number(d.slice(8))}</span>
);

function Month({ day, today, picked, onPick, free, ...data }: ViewProps & { day: CalendarDate; free: (day: string) => boolean }) {
  const { shown, busyOn, eventsOn } = data;
  const month = monthOf(day);
  const weeks = buildMonthGrid(day).filter((w) => w.days.some((d) => monthOf(d) === month));
  return (
    <div className="overflow-hidden rounded-card border border-line-soft">
      <div aria-hidden="true" className="grid grid-cols-7 bg-surface text-center text-[11px] text-muted">
        {WEEKDAYS.map((label) => (
          <span key={label} className="py-1.5">
            {label}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px bg-line-soft">
        {weeks.flatMap((w) =>
          w.days.map((d) => {
            if (monthOf(d) !== month) return <div key={d} className="min-h-18 bg-ground" />;
            const events = eventsOn(d);
            return (
              <button
                key={d}
                type="button"
                onClick={() => onPick(d)}
                aria-pressed={picked === d}
                aria-label={describe(d, data)}
                className={`relative flex min-h-18 min-w-0 flex-col items-stretch gap-1 p-1 text-left ${isWeekend(d) ? "bg-surface" : "bg-ground"} ${picked === d ? "ring-2 ring-ink ring-inset" : ""}`}
              >
                {/* Over the cell's own ground: the tint stays the same on a weekend. */}
                {free(d) && <span aria-hidden="true" data-free className="pointer-events-none absolute inset-0 bg-primary/15" />}
                <span className="relative">{dayNumber(d, today)}</span>
                {events.slice(0, 2).map((e) => (
                  <span key={e.id} className="relative block overflow-hidden rounded bg-accent px-1 text-[10px] leading-4 font-semibold whitespace-nowrap text-accent-ink">
                    {e.title}
                  </span>
                ))}
                {events.length > 2 && <span className="relative text-[10px] leading-3 text-muted">+ {events.length - 2}</span>}
                {shown.map((p) => {
                  const spans = busyOn(p, d);
                  return (
                    <span key={p.id} className="relative flex gap-0.5">
                      {DAY_SLOTS.map((slot) => (
                        <span key={slot} className="h-1 flex-1 rounded-full bg-line" style={isTaken(spans, slot) ? { background: p.color } : undefined} />
                      ))}
                    </span>
                  );
                })}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

function Week({ days, today, picked, onPick, ...data }: ViewProps & { days: CalendarDate[] }) {
  const { shown, busyOn, eventsOn } = data;
  const columns = days.map((d) => ({
    day: d,
    wholeDay: eventsOn(d).filter((e) => !e.startTime),
    blocks: [
      ...shown.flatMap((p) => (busyOn(p, d) ?? []).map((span) => ({ key: `${p.id}${span[0]}`, lane: p.id, span, label: p.name, color: p.color, ink: "#0a0a10" }))),
      ...eventsOn(d).flatMap((e) => {
        const span = eventSpan(e);
        return span ? [{ key: e.id, lane: e.id, span, label: e.title, color: "var(--accent)", ink: "var(--accent-ink)" }] : [];
      }),
    ],
  }));
  const [from, to] = shownHours(columns.flatMap((c) => c.blocks.map((b) => b.span)));
  const height = (to - from) * HOUR_PX;
  const grid = { gridTemplateColumns: `2.5rem repeat(${days.length}, minmax(0, 1fr))` };
  return (
    <div className="overflow-hidden rounded-card border border-line-soft">
      <div className="grid bg-surface" style={grid}>
        <span />
        {columns.map(({ day: d, wholeDay }) => (
          <div key={d} className="min-w-0 border-l border-line-soft p-1 text-center text-xs text-muted">
            <span className="mr-1">{WEEKDAYS[weekday(d) - 1]}</span>
            {dayNumber(d, today)}
            {wholeDay.map((e) => (
              <span key={e.id} className="mt-1 block overflow-hidden rounded bg-accent px-1 text-left text-[11px] leading-4 font-semibold whitespace-nowrap text-accent-ink">
                {e.title}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="grid" style={grid}>
        <div aria-hidden="true" className="relative text-[10px] text-muted" style={{ height }}>
          {Array.from({ length: to - from - 1 }, (_, i) => i + 1).map((i) => (
            <span key={i} className="absolute right-1 -translate-y-1/2" style={{ top: i * HOUR_PX }}>
              {hourLabel((from + i) * 60)}
            </span>
          ))}
        </div>
        {columns.map(({ day: d, blocks }) => (
          <button
            key={d}
            type="button"
            onClick={() => onPick(d)}
            aria-pressed={picked === d}
            aria-label={describe(d, data)}
            className={`relative min-w-0 overflow-hidden border-l border-line-soft ${isWeekend(d) ? "bg-surface" : ""} ${picked === d ? "ring-2 ring-ink ring-inset" : ""}`}
            style={{ height, backgroundImage: `repeating-linear-gradient(transparent 0 ${HOUR_PX - 1}px, var(--line-soft) ${HOUR_PX - 1}px ${HOUR_PX}px)` }}
          >
            {layoutBlocks(blocks).map((b) => {
              const top = Math.max(0, (b.span[0] / 60 - from) * HOUR_PX);
              const bottom = Math.min(height, (b.span[1] / 60 - from) * HOUR_PX);
              if (bottom <= top) return null;
              return (
                <span
                  key={b.key}
                  title={`${b.label} : ${spanLabel(b.span)}`}
                  className="absolute overflow-hidden rounded px-1 text-left text-[10px] leading-4 font-semibold whitespace-nowrap"
                  style={{ top, height: Math.max(6, bottom - top - 1), left: `calc(${b.left * 100}% + 1px)`, width: `calc(${b.width * 100}% - 2px)`, background: b.color, color: b.ink }}
                >
                  {bottom - top >= 16 ? b.label : ""}
                </span>
              );
            })}
          </button>
        ))}
      </div>
    </div>
  );
}
