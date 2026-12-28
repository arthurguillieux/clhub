import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { booking, item } from "@/core/db/schema";
import { diffDays, fromTimestamp, type CalendarDate } from "@/core/date";
import { verbsOf } from "@/modules/recos/domain/library";
import type { ShelfId } from "@/modules/recos/domain/shelves";
import { SOUP } from "@/modules/village/domain/garden";

const MONTH_NAMES = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

export interface WrappedData {
  year: number;
  mostCovetedItem: { name: string; slug: string; requestCount: number } | null;
  busiestMonth: { label: string; count: number } | null;
  topDuo: { ownerName: string; borrowerName: string; count: number } | null;
  totalItemDaysShared: number;
  totalSavingsCents: number;
  /** The work most members finished this year (two at least; « Discret » left out). */
  sharedRead: { title: string; recoId: string; doneBy: string; members: number } | null;
  /** The book lent the most times through the Prêtothèque this year. */
  travelled: { title: string; loans: number } | null;
  /** The author most members finished a book of this year (two at least; « Discret » left out). */
  author: { name: string; members: number } | null;
  /** The « coups de main » asked this year, and the answers they got (things offered, people coming). */
  help: { calls: number; answers: number } | null;
  /** What was hung in the village's museum this year, and the words left there. */
  museum: { hung: number; words: number } | null;
  /** What was picked this year in the garden everybody shares, and the soups it made. */
  garden: { baskets: number; soups: number } | null;
  /** The garden gnomes made this year in L'Atelier. */
  gnomes: number;
  /** The quizzes written this year, and the goes played (finished) on them. */
  quizzes: { written: number; played: number } | null;
  /** Arcade games played this year, and whose name is on a board's first place today. */
  arcade: { plays: number } | null;
  /** Duels finished this year, and the member who won the most of them. */
  duels: { played: number; topName: string; topWins: number } | null;
}

async function memberDisplayName(memberId: string): Promise<string> {
  const memberRow = await db.query.member.findFirst({ where: (m, { eq: eqFn }) => eqFn(m.id, memberId) });
  if (!memberRow) return "Un membre";
  const userRow = await db.query.user.findFirst({ where: (u, { eq: eqFn }) => eqFn(u.id, memberRow.userId) });
  return userRow?.name ?? "Un membre";
}

/**
 * The annual retrospective (docs/01-produit.md §6) — "valeur d'usage nulle,
 * valeur d'attachement énorme." Computed for any year on demand rather than
 * only generated once in December, so it's meaningful mid-year too.
 */
export async function computeWrapped(year: number): Promise<WrappedData> {
  const yearStartInstant = new Date(Date.UTC(year, 0, 1));
  const yearEndInstant = new Date(Date.UTC(year + 1, 0, 1));
  const yearStartDate = `${year}-01-01` as CalendarDate;
  const nextYearStartDate = `${year + 1}-01-01` as CalendarDate;

  const requestsThisYear = await db
    .select({ itemId: booking.itemId, createdAt: booking.createdAt, itemName: item.name, itemSlug: item.slug })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .where(and(gte(booking.createdAt, yearStartInstant), lt(booking.createdAt, yearEndInstant)));

  const byItem = new Map<string, { name: string; slug: string; count: number }>();
  const byMonth = new Map<number, number>();
  for (const r of requestsThisYear) {
    const current = byItem.get(r.itemId) ?? { name: r.itemName, slug: r.itemSlug, count: 0 };
    current.count += 1;
    byItem.set(r.itemId, current);

    const monthIndex = Number(fromTimestamp(r.createdAt).slice(5, 7)) - 1;
    byMonth.set(monthIndex, (byMonth.get(monthIndex) ?? 0) + 1);
  }
  const mostCoveted = [...byItem.values()].sort((a, b) => b.count - a.count)[0];
  const busiestMonthEntry = [...byMonth.entries()].sort((a, b) => b[1] - a[1])[0];

  const completedLoans = await db
    .select({
      startDate: booking.startDate,
      endDate: booking.endDate,
      priceCents: item.priceCents,
      replacementValueCents: item.replacementValueCents,
      ownerId: item.ownerId,
      borrowerId: booking.borrowerId,
    })
    .from(booking)
    .innerJoin(item, eq(item.id, booking.itemId))
    .where(
      and(
        inArray(booking.status, ["active", "returned"]),
        gte(booking.startDate, yearStartDate),
        lt(booking.startDate, nextYearStartDate),
      ),
    );

  const totalItemDaysShared = completedLoans.reduce(
    (sum, l) => sum + diffDays(l.startDate as CalendarDate, l.endDate as CalendarDate) + 1,
    0,
  );
  const totalSavingsCents = completedLoans.reduce(
    (sum, l) => sum + (l.priceCents ?? l.replacementValueCents ?? 0),
    0,
  );

  const byDuo = new Map<string, { ownerId: string; borrowerId: string; count: number }>();
  for (const l of completedLoans) {
    const key = `${l.ownerId}:${l.borrowerId}`;
    const current = byDuo.get(key) ?? { ownerId: l.ownerId, borrowerId: l.borrowerId, count: 0 };
    current.count += 1;
    byDuo.set(key, current);
  }
  const topDuoEntry = [...byDuo.values()].sort((a, b) => b.count - a.count)[0];

  let topDuo: WrappedData["topDuo"] = null;
  if (topDuoEntry) {
    const [ownerName, borrowerName] = await Promise.all([
      memberDisplayName(topDuoEntry.ownerId),
      memberDisplayName(topDuoEntry.borrowerId),
    ]);
    topDuo = { ownerName, borrowerName, count: topDuoEntry.count };
  }

  const read = await db.execute(sql`
    select r.id, r.title, r.shelf, count(*)::int as n
    from shelf_entry e join reco r on r.id = e.reco_id
    where e.status = 'lu' and e.discreet = false and e.finished_on >= ${yearStartDate} and e.finished_on < ${nextYearStartDate}
    group by r.id, r.title, r.shelf having count(*) >= 2
    order by n desc, r.title limit 1
  `);
  const top = read.rows[0] as { id: string; title: string; shelf: string; n: number } | undefined;

  const lent = await db.execute(sql`
    select r.title, count(distinct b.id)::int as n
    from booking b
    join shelf_entry e on e.item_id = b.item_id
    join reco r on r.id = e.reco_id
    where b.status in ('active', 'returned') and b.start_date >= ${yearStartDate} and b.start_date < ${nextYearStartDate}
    group by r.id, r.title order by n desc, r.title limit 1
  `);
  const travelled = lent.rows[0] as { title: string; n: number } | undefined;
  const authors = await db.execute(sql`
    select r.creator as name, count(distinct e.member_id)::int as n, count(*)::int as books
    from shelf_entry e join reco r on r.id = e.reco_id
    where e.status = 'lu' and e.discreet = false and r.creator is not null and r.creator <> ''
      and e.finished_on >= ${yearStartDate} and e.finished_on < ${nextYearStartDate}
    group by r.creator having count(distinct e.member_id) >= 2
    order by n desc, books desc, r.creator limit 1
  `);
  const author = authors.rows[0] as { name: string; n: number } | undefined;
  const helps = await db.execute(sql`
    select count(distinct r.id)::int as calls, count(o.id)::int as answers
    from help_request r left join help_offer o on o.request_id = r.id
    where r.created_at >= ${yearStartInstant.toISOString()} and r.created_at < ${yearEndInstant.toISOString()}
  `);
  const help = helps.rows[0] as { calls: number; answers: number } | undefined;

  const qz = await db.execute(sql`
    select (select count(*)::int from quiz where status = 'published' and kind = 'quiz' and created_at >= ${yearStartInstant.toISOString()} and created_at < ${yearEndInstant.toISOString()}) as written,
           (select count(*)::int from quiz_play where finished_at >= ${yearStartInstant.toISOString()} and finished_at < ${yearEndInstant.toISOString()}) as played
  `);
  const quizRow = qz.rows[0] as { written: number; played: number } | undefined;

  const mu = await db.execute(sql`
    select (select count(*)::int from museum_work where created_at >= ${yearStartInstant.toISOString()} and created_at < ${yearEndInstant.toISOString()}) as hung,
           (select count(*)::int from museum_word where created_at >= ${yearStartInstant.toISOString()} and created_at < ${yearEndInstant.toISOString()}) as words
  `);
  const museum = mu.rows[0] as { hung: number; words: number } | undefined;

  const ga = await db.execute(sql`select count(*)::int as baskets from village_crop where picked_at >= ${yearStartInstant.toISOString()} and picked_at < ${yearEndInstant.toISOString()}`);
  const baskets = Number((ga.rows[0] as { baskets: number } | undefined)?.baskets ?? 0);

  const gn = await db.execute(sql`select count(*)::int as n from village_gnome where created_at >= ${yearStartInstant.toISOString()} and created_at < ${yearEndInstant.toISOString()}`);
  const gnomes = Number((gn.rows[0] as { n: number } | undefined)?.n ?? 0);

  const ar = await db.execute(sql`select count(*)::int as plays from arcade_score where created_at >= ${yearStartInstant.toISOString()} and created_at < ${yearEndInstant.toISOString()}`);
  const arcadePlays = Number((ar.rows[0] as { plays: number } | undefined)?.plays ?? 0);

  const du = await db.execute(sql`
    select (select count(*) from duel where status = 'done' and finished_at >= ${yearStartInstant.toISOString()} and finished_at < ${yearEndInstant.toISOString()})::int
         + (select count(*) from perudo where status = 'done' and finished_at >= ${yearStartInstant.toISOString()} and finished_at < ${yearEndInstant.toISOString()})::int as played
  `);
  const duelsPlayed = Number((du.rows[0] as { played: number } | undefined)?.played ?? 0);
  const dt = duelsPlayed
    ? await db.execute(sql`
        select u.name, count(*)::int as wins
        from (select winner_id, finished_at, status from duel union all select winner_id, finished_at, status from perudo) d
        join member m on m.id = d.winner_id join "user" u on u.id = m.user_id
        where d.status = 'done' and d.finished_at >= ${yearStartInstant.toISOString()} and d.finished_at < ${yearEndInstant.toISOString()}
        group by u.name order by wins desc, u.name limit 1`)
    : null;
  const duelTop = dt?.rows[0] as { name: string; wins: number } | undefined;

  return {
    year,
    duels: duelsPlayed > 0 ? { played: duelsPlayed, topName: duelTop?.name ?? "", topWins: duelTop?.wins ?? 0 } : null,
    arcade: arcadePlays > 0 ? { plays: arcadePlays } : null,
    quizzes: quizRow && (Number(quizRow.written) > 0 || Number(quizRow.played) > 0) ? { written: Number(quizRow.written), played: Number(quizRow.played) } : null,
    museum: museum && Number(museum.hung) > 0 ? { hung: Number(museum.hung), words: Number(museum.words) } : null,
    gnomes,
    garden: baskets > 0 ? { baskets, soups: Math.floor(baskets / SOUP) } : null,
    travelled: travelled ? { title: travelled.title, loans: Number(travelled.n) } : null,
    author: author ? { name: author.name, members: Number(author.n) } : null,
    help: help && Number(help.calls) > 0 ? { calls: Number(help.calls), answers: Number(help.answers) } : null,
    sharedRead: top ? { title: top.title, recoId: top.id, doneBy: verbsOf(top.shelf as ShelfId).doneBy, members: Number(top.n) } : null,
    mostCovetedItem: mostCoveted
      ? { name: mostCoveted.name, slug: mostCoveted.slug, requestCount: mostCoveted.count }
      : null,
    busiestMonth: busiestMonthEntry
      ? { label: MONTH_NAMES[busiestMonthEntry[0]] ?? "?", count: busiestMonthEntry[1] }
      : null,
    topDuo,
    totalItemDaysShared,
    totalSavingsCents,
  };
}
