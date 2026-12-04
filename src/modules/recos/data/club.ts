import { and, eq, ilike, inArray, ne } from "drizzle-orm";
import { db } from "@/core/db/client";
import { item, member, reco, shelfEntry, user } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { householdOf } from "@/modules/household/data";
import { fold, isBookShelf, seriesOf, type ShelfId } from "@/modules/recos/domain/shelves";

/** Someone of the club who has a work at home (never one's own « Discret » entries shown to others). */
export interface Holder {
  memberId: string;
  name: string;
  /** Lent through the Prêtothèque: its object, to ask for it there. */
  itemSlug: string | null;
}

/** Who has these works at home — oneself and one's household aside, « Discret » entries aside. */
async function holdersOf(recoIds: string[], viewerId: string): Promise<Map<string, Holder[]>> {
  const out = new Map<string, Holder[]>();
  if (!recoIds.length) return out;
  const home = (await householdOf(viewerId))?.members.map((m) => m.id) ?? [viewerId];
  const rows = await db
    .select({ recoId: shelfEntry.recoId, memberId: shelfEntry.memberId, name: user.name, itemSlug: item.slug })
    .from(shelfEntry)
    .innerJoin(member, eq(member.id, shelfEntry.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .leftJoin(item, eq(item.id, shelfEntry.itemId))
    .where(and(inArray(shelfEntry.recoId, recoIds), eq(shelfEntry.owned, true), eq(shelfEntry.discreet, false)));
  for (const r of rows) {
    if (home.includes(r.memberId)) continue;
    out.set(r.recoId, [...(out.get(r.recoId) ?? []), { memberId: r.memberId, name: r.name, itemSlug: r.itemSlug }]);
  }
  return out;
}

export interface SeriesTome {
  recoId: string;
  number: number;
  title: string;
  /** Where the viewer stands with it. */
  mine: { owned: boolean; status: string | null } | null;
  holders: Holder[];
}

/**
 * A work's series as the club knows it: every tome on someone's shelves, with what the viewer has
 * and who has the others; the numbers nobody has, between the first and the last known.
 */
export async function seriesView(recoId: string, viewerId: string): Promise<{ name: string; tomes: SeriesTome[]; nobody: number[] } | null> {
  const [work] = await db.select({ title: reco.title, shelf: reco.shelf }).from(reco).where(eq(reco.id, recoId)).limit(1);
  const s = work && isBookShelf(work.shelf) ? seriesOf(work.title) : null;
  if (!s) return null;
  const prefix = s.name.slice(0, 24).replace(/[\\%_]/g, (c) => `\\${c}`);
  const rows = (await db.select({ id: reco.id, title: reco.title, shelf: reco.shelf }).from(reco).where(ilike(reco.title, `${prefix}%`)).limit(300))
    .map((r) => ({ ...r, series: seriesOf(r.title) }))
    .filter((r) => r.series?.key === s.key && isBookShelf(r.shelf));
  if (rows.length < 2) return null;
  const ids = rows.map((r) => r.id);
  const [mine, holders] = await Promise.all([
    db.select({ recoId: shelfEntry.recoId, owned: shelfEntry.owned, status: shelfEntry.status }).from(shelfEntry).where(and(inArray(shelfEntry.recoId, ids), eq(shelfEntry.memberId, viewerId))),
    holdersOf(ids, viewerId),
  ]);
  const tomes = rows
    .map((r) => {
      const m = mine.find((x) => x.recoId === r.id);
      return { recoId: r.id, number: r.series!.number, title: r.title, mine: m ? { owned: m.owned, status: m.status } : null, holders: holders.get(r.id) ?? [] };
    })
    .sort((a, b) => a.number - b.number);
  const known = new Set(tomes.map((t) => Math.floor(t.number)));
  const last = Math.max(...known);
  const nobody: number[] = [];
  for (let n = 1; n <= last && n <= 200; n++) if (!known.has(n)) nobody.push(n);
  return { name: s.name, tomes, nobody };
}

export interface Crossing {
  recoId: string;
  shelf: ShelfId;
  title: string;
  creator: string | null;
  imagePath: string | null;
  holders: Holder[];
}

/** « Ta liste croise le club »: the works on one's list (not at home) that someone of the club has. */
export async function listCrossings(viewerId: string): Promise<Crossing[]> {
  const wanted = await db
    .select({ recoId: reco.id, shelf: reco.shelf, title: reco.title, creator: reco.creator, imagePath: reco.imagePath })
    .from(shelfEntry)
    .innerJoin(reco, eq(reco.id, shelfEntry.recoId))
    .where(and(eq(shelfEntry.memberId, viewerId), eq(shelfEntry.status, "a-lire"), eq(shelfEntry.owned, false)));
  const holders = await holdersOf(
    wanted.map((w) => w.recoId),
    viewerId,
  );
  return wanted.filter((w) => holders.has(w.recoId)).map((w) => ({ ...w, shelf: w.shelf as ShelfId, holders: holders.get(w.recoId)! }));
}

/**
 * Works a member now has at home: those who have them on their list hear of it, once — one
 * notification each, however many works (an import of 600 books makes one, not 600).
 */
export async function tellListHolders(ownerId: string, recoIds: string[]): Promise<void> {
  if (!recoIds.length) return;
  const [owner] = await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, ownerId)).limit(1);
  const home = (await householdOf(ownerId))?.members.map((m) => m.id) ?? [ownerId];
  // Only what the owner shows: a « Discret » entry tells nobody.
  const shown = (
    await db
      .select({ recoId: shelfEntry.recoId })
      .from(shelfEntry)
      .where(and(eq(shelfEntry.memberId, ownerId), inArray(shelfEntry.recoId, recoIds), eq(shelfEntry.owned, true), eq(shelfEntry.discreet, false)))
  ).map((r) => r.recoId);
  if (!shown.length) return;
  const rows = await db
    .select({ memberId: shelfEntry.memberId, title: reco.title })
    .from(shelfEntry)
    .innerJoin(reco, eq(reco.id, shelfEntry.recoId))
    .where(and(inArray(shelfEntry.recoId, shown), eq(shelfEntry.status, "a-lire"), eq(shelfEntry.owned, false), ne(shelfEntry.memberId, ownerId)));
  const by = new Map<string, string[]>();
  for (const r of rows) if (!home.includes(r.memberId)) by.set(r.memberId, [...(by.get(r.memberId) ?? []), r.title]);
  const who = owner?.name ?? "Quelqu'un";
  for (const [memberId, titles] of by) {
    const text =
      titles.length === 1
        ? `📚 « ${titles[0]} », que tu veux lire, est chez ${who} : tu peux le lui emprunter.`
        : `📚 ${titles.length} livres de ta liste sont chez ${who} : « ${titles.slice(0, 2).join(" », « ")} »${titles.length > 2 ? "…" : ""}`;
    await createNotification({ memberId, kind: "library.crossing", payload: { text } });
  }
}

export interface ShopAnswer {
  /** The club's fiche, when the book is in the club. */
  recoId: string | null;
  title: string;
  creator: string | null;
  isbn: string;
  image: string | null;
  mine: { owned: boolean; status: string | null } | null;
  holders: Holder[];
}

/**
 * « En librairie »: a scanned book against the club — by its ISBN, else by its title and author
 * among the book shelves. What the catalogue said (title, cover) when the club doesn't know it.
 */
export async function shopCheck(viewerId: string, isbn: string, found: { title: string; creator: string | null; image: string | null } | null): Promise<ShopAnswer | null> {
  let [work] = await db.select({ id: reco.id, title: reco.title, creator: reco.creator, imagePath: reco.imagePath }).from(reco).where(eq(reco.isbn, isbn)).limit(1);
  if (!work && found) {
    const t = fold(found.title);
    const start = found.title.slice(0, 12).replace(/[\\%_]/g, (c) => `\\${c}`);
    const books = await db.select({ id: reco.id, title: reco.title, creator: reco.creator, imagePath: reco.imagePath, shelf: reco.shelf }).from(reco).where(ilike(reco.title, `${start}%`));
    work = books.find((b) => isBookShelf(b.shelf) && fold(b.title) === t && (!found.creator || !b.creator || fold(b.creator) === fold(found.creator)));
  }
  if (!work && !found) return null;
  const [mine, holders] = work
    ? await Promise.all([db.select({ owned: shelfEntry.owned, status: shelfEntry.status }).from(shelfEntry).where(and(eq(shelfEntry.recoId, work.id), eq(shelfEntry.memberId, viewerId))).limit(1), holdersOf([work.id], viewerId)])
    : [[], new Map<string, Holder[]>()];
  return {
    recoId: work?.id ?? null,
    title: work?.title ?? found!.title,
    creator: work?.creator ?? found?.creator ?? null,
    isbn,
    image: work?.imagePath ?? found?.image ?? null,
    mine: mine[0] ?? null,
    holders: work ? (holders.get(work.id) ?? []) : [],
  };
}

export interface ClubGame {
  recoId: string;
  title: string;
  creator: string | null;
  imagePath: string | null;
  /** Who has it at home (the viewer included, as `me`). */
  owners: { memberId: string; name: string; me: boolean }[];
}

/** The club's board games: every one a member has at home (« Discret » aside, one's own always). */
export async function clubGames(viewerId: string): Promise<ClubGame[]> {
  const rows = await db
    .select({ recoId: reco.id, title: reco.title, creator: reco.creator, imagePath: reco.imagePath, memberId: shelfEntry.memberId, name: user.name, discreet: shelfEntry.discreet })
    .from(shelfEntry)
    .innerJoin(reco, eq(reco.id, shelfEntry.recoId))
    .innerJoin(member, eq(member.id, shelfEntry.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(and(eq(reco.shelf, "jeu-societe"), eq(shelfEntry.owned, true)));
  const by = new Map<string, ClubGame>();
  for (const r of rows) {
    if (r.discreet && r.memberId !== viewerId) continue;
    const g = by.get(r.recoId) ?? { recoId: r.recoId, title: r.title, creator: r.creator, imagePath: r.imagePath, owners: [] };
    g.owners.push({ memberId: r.memberId, name: r.name, me: r.memberId === viewerId });
    by.set(r.recoId, g);
  }
  return [...by.values()].sort((a, b) => a.title.localeCompare(b.title, "fr"));
}
