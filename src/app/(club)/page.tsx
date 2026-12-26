import { shelfOf, type ShelfId } from "@/modules/recos/domain/shelves";
import { verbsOf } from "@/modules/recos/domain/library";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { listFeed, type FeedEntry } from "@/core/activity";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";
import { listNotifications } from "@/core/notifications";
import { describeNotification, notificationHref } from "@/core/notifications/describe";
import type { ActivityEntry } from "@/core/db/schema";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { categoryLabel } from "@/core/ui/categories";
import { sectionById, type SectionId } from "@/core/ui/sections";
import { listBookingsByBorrower, listPendingRequestsForOwner } from "@/modules/pretotheque/data/bookings";
import { listMealsFor } from "@/modules/repas/data/meals";
import { addDays, formatFrench, today as todayDate, type CalendarDate } from "@/core/date";
import { listClubEventsInRange } from "@/modules/agenda/data/clubEvents";
import { eventHours } from "@/modules/agenda/domain";
import { listForMember as birthdaysFor } from "@/modules/anniversaire/data";
import { listForMember as newYearsFor } from "@/modules/nouvel-an/data";
import { unseenNews } from "@/modules/changelog/data/entries";
import { RelativeTime } from "@/core/ui/components/RelativeTime";
import { villageOnHome } from "@/modules/village/data/access";
import { HomeMidnight } from "@/modules/village/ui/HomeMidnight";
import { HomeVillage } from "@/modules/village/ui/HomeVillage";
import { ForYouList } from "./ForYouList";
import { PresenceFaces } from "@/core/presence/Presence";
import type { Metadata } from "next";

export const metadata: Metadata = { title: { absolute: "LE CLHUB" } };

/** How many of each the page shows; the rest is one tap away. */
const SHOWN = 3;

function describeActivity(a: ActivityEntry): string {
  switch (a.kind) {
    case "member.joined": {
      const p = a.payload as { memberNumber?: number };
      return `Un nouveau membre a rejoint le club — #${p.memberNumber ?? "?"}`;
    }
    case "item.created": {
      const p = a.payload as { name?: string; category?: string };
      return `${p.name ?? "Un objet"} a rejoint la prêtothèque${p.category ? ` (${categoryLabel(p.category)})` : ""}`;
    }
    case "items.garage": {
      const p = a.payload as { count?: number; names?: string[] };
      const n = p.count ?? 0;
      return `${n} objet${n > 1 ? "s ont" : " a"} rejoint la prêtothèque après un tour du garage${p.names?.length ? ` : ${p.names.join(", ").toLowerCase()}${n > p.names.length ? "…" : ""}` : ""}`;
    }
    case "booking.requested": {
      const p = a.payload as { itemName?: string };
      return `Une demande de prêt a été faite pour ${p.itemName ?? "un objet"}.`;
    }
    case "booking.approved": {
      const p = a.payload as { itemName?: string };
      return `${p.itemName ?? "Un objet"} a été réservé.`;
    }
    case "booking.rejected": {
      const p = a.payload as { itemName?: string };
      return `Une demande pour ${p.itemName ?? "un objet"} a été refusée.`;
    }
    case "booking.picked-up": {
      const p = a.payload as { itemName?: string };
      return `${p.itemName ?? "Un objet"} a été récupéré par l'emprunteur.`;
    }
    case "booking.returned": {
      const p = a.payload as { itemName?: string };
      return `${p.itemName ?? "Un objet"} a été rendu.`;
    }
    case "item.issue-reported": {
      const p = a.payload as { itemName?: string };
      return `Un problème a été signalé sur ${p.itemName ?? "un objet"}.`;
    }
    case "item.repaired": {
      const p = a.payload as { itemName?: string };
      return `${p.itemName ?? "Un objet"} est de nouveau disponible après réparation.`;
    }
    case "booking.expired": {
      const p = a.payload as { itemName?: string };
      return `Une demande pour ${p.itemName ?? "un objet"} a expiré, faute de réponse à temps.`;
    }
    case "wanted.posted": {
      const p = a.payload as { title?: string };
      return `Une recherche a été publiée : « ${p.title ?? "?"} ».`;
    }
    case "menu.proposed": {
      const p = a.payload as { title?: string; eventDate?: string };
      const dateLabel = p.eventDate ? ` (${formatFrench(p.eventDate as CalendarDate)})` : "";
      return `Un repas ouvert à tous : « ${p.title ?? "?"} »${dateLabel}.`;
    }
    case "caisse.event-created": {
      const p = a.payload as { name?: string };
      return `Un nouvel évènement de caisse a été créé : « ${p.name ?? "?"} ».`;
    }
    case "recipe.added": {
      const p = a.payload as { title?: string };
      return `Une nouvelle recette a rejoint le carnet : « ${p.title ?? "?"} ».`;
    }
    case "don.posted": {
      const p = a.payload as { title?: string };
      return `Une nouvelle annonce dans les Cabanes à dons : « ${p.title ?? "?"} ».`;
    }
    case "club-event.added": {
      const p = a.payload as { title?: string; eventDate?: string };
      const dateLabel = p.eventDate ? ` (${formatFrench(p.eventDate as CalendarDate)})` : "";
      return `Un évènement a été ajouté à l'agenda : « ${p.title ?? "?"} »${dateLabel}.`;
    }
    case "reco.added": {
      const p = a.payload as { title?: string; shelf?: string };
      return `Une nouvelle reco ${p.shelf ? `en ${shelfOf(p.shelf).name} ` : ""}: « ${p.title ?? "?"} ».`;
    }
    case "reco.voice": {
      const p = a.payload as { title?: string };
      return `Recommande aussi « ${p.title ?? "?"} ».`;
    }
    case "library.finished": {
      const p = a.payload as { title?: string; shelf?: string };
      return `${verbsOf((p.shelf ?? "roman") as ShelfId).finished.replace(/^a /, "A ")} « ${p.title ?? "?"} ».`;
    }
    case "arcade.record": {
      const p = a.payload as { game?: string; score?: number; unit?: string };
      return `Nouveau record du club à ${p.game ?? "l'arcade"} : ${new Intl.NumberFormat("fr-FR").format(p.score ?? 0)} ${p.unit ?? "pts"} !`;
    }
    case "quiz.published": {
      const p = a.payload as { title?: string };
      return `A écrit le quiz « ${p.title ?? "?"} » : à toi de jouer !`;
    }
    case "score.saved": {
      const p = a.payload as { game?: string };
      return `Une partie de ${p.game ?? "jeu"} a été notée dans le carnet des scores.`;
    }
    default:
      return a.kind;
  }
}


const today = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" });
const shortDay = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00Z`));

/** How far ahead the coming dates look. */
const SOON_DAYS = 45;

interface Soon {
  key: string;
  date: string;
  section: SectionId;
  href: string;
  title: string;
  detail: string | null;
}

const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

const LINE = "flex min-h-14 items-center gap-3 py-2.5";

/** One thing coming: its date in its module's colour, what it is. */
function SoonRow({ item }: { item: Soon }) {
  const s = sectionById(item.section);
  const [, m, d] = item.date.split("-");
  return (
    <Link href={item.href} className={`${LINE} group`}>
      <span className="w-10 shrink-0 text-center leading-none" style={{ color: s.color }}>
        <span className="block font-display text-xl font-extrabold">{Number(d)}</span>
        <span className="text-[11px] font-semibold">{MONTHS_SHORT[Number(m) - 1]}</span>
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <b className="block truncate text-ink group-hover:underline">{item.title}</b>
        <span className="block truncate text-xs text-muted">{item.detail ?? s.short}</span>
      </span>
    </Link>
  );
}

/** One line of « Pour toi »: what needs you, its section's colour, one tap to it. */
interface ForYou {
  key: string;
  section: SectionId | null;
  text: React.ReactNode;
  href: string | null;
}

/**
 * Home, kept light (26/12/2026): what needs you, the only part in frames and colours; then the club, dates
 * and news, in plain lines. Each subject once. Notifications live under the bell, the sections in the menu.
 */
export default async function HomePage({ searchParams }: { searchParams: Promise<{ village?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const me = session.member.id;

  const now = todayDate();
  const [activityEntries, notifications, news, borrowings, requests, meals, clubEvents, birthdays, newYears, village] = await Promise.all([
    listFeed(20),
    listNotifications(me, 20),
    unseenNews(session.member.newsSeenAt),
    listBookingsByBorrower(me),
    listPendingRequestsForOwner(me),
    listMealsFor(me, false),
    listClubEventsInRange(now, addDays(now, SOON_DAYS)),
    birthdaysFor(me),
    newYearsFor(me),
    villageOnHome(session.member),
  ]);
  // From the button of the opening mail: the surprise, or the village itself for who has seen it.
  const fromMail = !!(await searchParams).village;
  if (fromMail && village === "band") redirect("/village");
  const horizon = addDays(now, SOON_DAYS);
  // What's coming for the club and for you, in date order.
  const soon: Soon[] = [
    ...clubEvents.map((e) => ({ key: `e-${e.id}`, date: e.eventDate, section: "agenda" as const, href: `/agenda?month=${e.eventDate}`, title: e.title, detail: eventHours(e) })),
    ...meals
      .filter((m) => m.upcoming && m.date <= horizon && (m.invited || m.organizer || m.mine))
      .map((m) => ({ key: `m-${m.id}`, date: m.date, section: "repas" as const, href: `/repas/${m.id}`, title: m.title, detail: m.place })),
    ...birthdays
      .filter((b) => b.date >= now && b.date <= horizon)
      .map((b) => ({ key: `b-${b.id}`, date: b.date, section: "anniversaire" as const, href: `/celebrer/anniversaires/${b.id}`, title: `Anniversaire de ${b.name}`, detail: b.bought ? "cadeau acheté" : "cadeau à préparer" })),
    ...newYears
      .filter((n) => n.endsOn >= now && n.startsOn <= horizon)
      .map((n) => ({ key: `n-${n.code}`, date: n.startsOn < now ? now : n.startsOn, section: "nouvelan" as const, href: `/celebrer/nouvel-an/${n.code}`, title: n.title, detail: n.place })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 9);
  const wrappedTime = new Date().getMonth() === 11;
  const unread = notifications.filter((n) => !n.readAt);
  const todayIso = new Date().toISOString().slice(0, 10);

  const actions: ForYou[] = [
    ...borrowings
      .filter((b) => b.status === "active")
      .map((b) => ({ key: `b-${b.id}`, section: "pretotheque" as const, href: "/pretotheque/mine", text: <>{b.itemName} : <b>à rendre {b.endDate < todayIso ? "(en retard)" : `le ${shortDay(b.endDate)}`}</b></> })),
    ...borrowings
      .filter((b) => b.status === "approved" && b.startDate >= todayIso)
      .slice(0, 2)
      .map((b) => ({ key: `p-${b.id}`, section: "pretotheque" as const, href: "/pretotheque/mine", text: <>{b.itemName} : <b>à récupérer le {shortDay(b.startDate)}</b></> })),
    ...requests.map((r) => ({ key: `r-${r.id}`, section: "pretotheque" as const, href: "/pretotheque/mine", text: <>{r.borrowerName} voudrait emprunter <b>{r.itemName}</b></> })),
    ...meals
      .filter((m) => m.upcoming && m.invited && m.myClaims === 0)
      .slice(0, 3)
      .map((m) => ({ key: `m-${m.id}`, section: "repas" as const, href: `/repas/${m.id}`, text: <>{m.title} ({shortDay(m.date)}) : <b>tu ne ramènes rien encore</b></> })),
  ];
  // A notification about something already in the list, or about the same thing as another, isn't said twice (the bell keeps them all).
  const said = new Set(actions.map((a) => a.href));
  const forYou: ForYou[] = [...actions];
  for (const n of unread) {
    const href = notificationHref(n);
    if (href && said.has(href)) continue;
    if (href && href !== "/pretotheque/mine") said.add(href);
    forYou.push({ key: `n-${n.id}`, section: null, href, text: describeNotification(n) });
  }
  // What the first lines already show isn't repeated among the dates.
  const onTop = new Set(forYou.slice(0, SHOWN).map((f) => f.href));
  const dates = soon.filter((x) => !onTop.has(x.href));
  const [moreDates, moreActivity] = [dates.slice(SHOWN), activityEntries.slice(SHOWN)];

  return (
    <>
    {village !== "none" && <HomeMidnight />}
    {village !== "none" && <HomeVillage state={village} now={fromMail} />}
    <Container>
      <header className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted first-letter:uppercase">{today.format(new Date())}</p>
          <PageTitle>Salut {session.user.name} !</PageTitle>
        </div>
        <PresenceFaces />
      </header>

      <section aria-label="Pour toi" className="mt-7">
        {forYou.length === 0 ? <p className="text-ink/90">Rien ne t&apos;attend : profite.</p> : <ForYouList shown={SHOWN} rows={forYou.map((f) => ({ key: f.key, row: <ForYouRow item={f} /> }))} />}
      </section>

      <section aria-label="Au club" className="mt-9">
        <h2 className="font-display text-lg font-extrabold text-ink">Au club</h2>
        {dates.length + activityEntries.length === 0 && <p className="mt-2 text-sm text-muted">Rien pour l&apos;instant.</p>}
        <ClubLines dates={dates.slice(0, SHOWN)} entries={activityEntries.slice(0, SHOWN)} me={me} />
        {moreDates.length + moreActivity.length > 0 && (
          <details className="group/more">
            <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 text-sm font-semibold text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
              Voir la suite
              <span aria-hidden="true" className="transition-transform group-open/more:rotate-180">
                ▾
              </span>
            </summary>
            <ClubLines dates={moreDates} entries={moreActivity} me={me} />
          </details>
        )}
      </section>

      {(news || wrappedTime) && (
        <div className="mt-6 flex flex-col border-t border-line-soft pt-3">
          {news && <OneLine href="/nouveautes" label="Nouveau" text={news} color="text-news-ink" />}
          {wrappedTime && <OneLine href="/wrapped" label={`Wrapped ${new Date().getFullYear()}`} text="L'année du club en un coup d'œil" color="text-primary" />}
        </div>
      )}
    </Container>
    </>
  );
}

/** The dates, then what happened: one under the other on a phone, side by side on a computer. */
function ClubLines({ dates, entries, me }: { dates: Soon[]; entries: FeedEntry[]; me: string }) {
  const both = dates.length > 0 && entries.length > 0;
  return (
    <div className={both ? "md:grid md:grid-cols-2 md:gap-x-10" : ""}>
      {dates.length > 0 && (
        <ul className="divide-y divide-line-soft">
          {dates.map((x) => (
            <li key={x.key}>
              <SoonRow item={x} />
            </li>
          ))}
        </ul>
      )}
      {entries.length > 0 && (
        <ul className={`divide-y divide-line-soft ${both ? "border-t border-line-soft md:border-t-0" : ""}`}>
          {entries.map((a) => (
            <li key={a.id}>
              <ActivityRow entry={a} me={me} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OneLine({ href, label, text, color }: { href: string; label: string; text: string; color: string }) {
  return (
    <Link href={href} className="group flex min-h-11 items-center gap-2 text-sm">
      <b className={`shrink-0 ${color}`}>{label}</b>
      <span className="min-w-0 flex-1 truncate text-ink/90 group-hover:underline">{text}</span>
      <span aria-hidden="true" className="text-muted">
        ›
      </span>
    </Link>
  );
}

function ForYouRow({ item }: { item: ForYou }) {
  const s = item.section ? sectionById(item.section) : null;
  const body = (
    <>
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s?.color ?? "var(--accent)" }} aria-hidden="true" />
      <span className="min-w-0 flex-1">{item.text}</span>
      {item.href && (
        <span className="text-muted" aria-hidden="true">
          ›
        </span>
      )}
    </>
  );
  const cls = "flex min-h-12 items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-sm text-ink";
  const style = s ? { borderColor: `color-mix(in srgb, ${s.color} 35%, transparent)`, background: `color-mix(in srgb, ${s.color} 8%, var(--surface))` } : { borderColor: "var(--line)", background: "var(--surface)" };
  return item.href ? (
    <Link href={item.href} className={`${cls} hover:brightness-110`} style={style}>
      {body}
    </Link>
  ) : (
    <div className={cls} style={style}>
      {body}
    </div>
  );
}

/** One entry of the club's feed: what, who (« Toi » for oneself), when; a link when it leads somewhere. */
function ActivityRow({ entry: a, me }: { entry: FeedEntry; me: string }) {
  const name = a.actorName ?? "Le club";
  const body = (
    <>
      <span className="grid w-10 shrink-0 place-items-center">
        {a.actorImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- a small avatar
          <img src={a.actorImage} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-full text-xs font-bold text-[#08080d]" style={{ background: avatarColor(name) }} aria-hidden="true">
            {avatarInitial(name)}
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="line-clamp-2 text-ink/90 group-hover:underline">{describeActivity(a)}</span>
        <span className="text-xs text-muted">
          {a.actorId === me ? "Toi" : name}, <RelativeTime date={a.createdAt} />
        </span>
      </span>
    </>
  );
  return a.href ? (
    <Link href={a.href} className={`${LINE} group`}>
      {body}
    </Link>
  ) : (
    <div className={LINE}>{body}</div>
  );
}
