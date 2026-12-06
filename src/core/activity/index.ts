import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import {
  activity,
  booking,
  clubEvent,
  donListing,
  expenseEvent,
  item,
  member,
  menuEvent,
  quiz,
  recipe,
  reco,
  scoreGame,
  user,
  wantedPost,
  type ActivityEntry,
} from "@/core/db/schema";

export async function logActivity(entry: {
  section: string;
  kind: string;
  actorId: string;
  subjectRef?: string;
  payload?: Record<string, unknown>;
}): Promise<ActivityEntry> {
  const [row] = await db
    .insert(activity)
    .values({
      section: entry.section,
      kind: entry.kind,
      actorId: entry.actorId,
      subjectRef: entry.subjectRef ?? null,
      payload: entry.payload ?? {},
    })
    .returning();

  if (!row) {
    throw new Error("Failed to log activity entry");
  }
  return row;
}

export async function listRecentActivity(limit = 20): Promise<ActivityEntry[]> {
  return db.select().from(activity).orderBy(desc(activity.createdAt)).limit(limit);
}

export type ActivityWithActor = ActivityEntry & { actorName: string | null; actorImage: string | null };

/** The club's feed with who did it: their name and picture, for the home page's « Dans le club ». */
export async function listRecentActivityWithActors(limit = 20): Promise<ActivityWithActor[]> {
  const rows = await db
    .select({ entry: activity, actorName: user.name, actorImage: user.image })
    .from(activity)
    .leftJoin(member, eq(member.id, activity.actorId))
    .leftJoin(user, eq(user.id, member.userId))
    .orderBy(desc(activity.createdAt))
    .limit(limit);
  return rows.map((r) => ({ ...r.entry, actorName: r.actorName, actorImage: r.actorImage }));
}

export type FeedEntry = ActivityWithActor & { href: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The home page's feed: each entry with the page it leads to, and without the ones whose subject is
 * gone (a deleted potluck shouldn't linger as « Un repas ouvert à tous »). Entries without a subject
 * (« X a rejoint le club »…) stay, unlinked.
 */
export async function listFeed(limit = 20): Promise<FeedEntry[]> {
  const rows = await listRecentActivityWithActors(limit * 2);
  const ids = (prefix: string) =>
    [...new Set(rows.map((r) => r.subjectRef ?? "").filter((ref) => ref.startsWith(`${prefix}:`)).map((ref) => ref.slice(prefix.length + 1)).filter((id) => UUID.test(id)))];
  const look = async <T extends { id: string }>(prefix: string, query: (list: string[]) => Promise<T[]>) => {
    const list = ids(prefix);
    return new Map((list.length ? await query(list) : []).map((r) => [r.id, r]));
  };
  const [items, bookings, recipes, dons, menus, caisses, wanted, events, games, recos, members, quizzes] = await Promise.all([
    look("item", (l) => db.select({ id: item.id, slug: item.slug }).from(item).where(inArray(item.id, l))),
    look("booking", (l) => db.select({ id: booking.id, slug: item.slug }).from(booking).innerJoin(item, eq(item.id, booking.itemId)).where(inArray(booking.id, l))),
    look("recipe", (l) => db.select({ id: recipe.id }).from(recipe).where(inArray(recipe.id, l))),
    look("don", (l) => db.select({ id: donListing.id }).from(donListing).where(inArray(donListing.id, l))),
    look("menu", (l) => db.select({ id: menuEvent.id }).from(menuEvent).where(inArray(menuEvent.id, l))),
    look("expense-event", (l) => db.select({ id: expenseEvent.id }).from(expenseEvent).where(inArray(expenseEvent.id, l))),
    look("wanted", (l) => db.select({ id: wantedPost.id }).from(wantedPost).where(inArray(wantedPost.id, l))),
    look("club-event", (l) => db.select({ id: clubEvent.id }).from(clubEvent).where(inArray(clubEvent.id, l))),
    look("score-game", (l) => db.select({ id: scoreGame.id }).from(scoreGame).where(inArray(scoreGame.id, l))),
    look("reco", (l) => db.select({ id: reco.id }).from(reco).where(inArray(reco.id, l))),
    look("member", (l) => db.select({ id: member.id }).from(member).where(inArray(member.id, l))),
    look("quiz", (l) => db.select({ id: quiz.id }).from(quiz).where(and(inArray(quiz.id, l), eq(quiz.status, "published")))),
  ]);
  const hrefOf = (ref: string | null): string | null | undefined => {
    if (!ref) return null;
    const at = ref.indexOf(":");
    const prefix = ref.slice(0, at);
    const id = ref.slice(at + 1);
    switch (prefix) {
      case "item": {
        const r = items.get(id);
        return r ? `/pretotheque/${r.slug}` : undefined;
      }
      case "booking": {
        const r = bookings.get(id);
        return r ? `/pretotheque/${r.slug}` : undefined;
      }
      case "recipe":
        return recipes.has(id) ? `/recettes/${id}` : undefined;
      case "don":
        return dons.has(id) ? `/dons/${id}` : undefined;
      case "menu":
        return menus.has(id) ? `/repas/${id}` : undefined;
      case "expense-event":
        return caisses.has(id) ? `/caisse/${id}` : undefined;
      case "wanted":
        return wanted.has(id) ? "/pretotheque/recherches" : undefined;
      case "club-event":
        return events.has(id) ? "/agenda" : undefined;
      case "score-game":
        return games.has(id) ? `/jeux/points/carnet/${id}` : undefined;
      case "reco":
        return recos.has(id) ? `/recos/${id}` : undefined;
      case "arcade":
        return `/jeux/arcade/${id}`;
      case "quiz":
        return quizzes.has(id) ? `/jeux/quiz/${id}` : undefined;
      case "member":
        return members.has(id) ? `/membres/${id}` : undefined;
      default:
        return null; // a subject this feed doesn't know how to open: shown, unlinked
    }
  };
  const out: FeedEntry[] = [];
  for (const r of rows) {
    const href = hrefOf(r.subjectRef);
    if (href === undefined) continue; // its subject was deleted
    out.push({ ...r, href });
    if (out.length >= limit) break;
  }
  return out;
}
