import { and, asc, eq, ilike, isNull, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { coverColorOf } from "@/core/storage/recoCover";
import { member, reco, recoComment, recoVoice, shelfEntry, user, type Reco } from "@/core/db/schema";
import { pretothequeCategoryOf } from "@/modules/recos/domain/library";
import { isBookShelf, sameWork, seriesOf, type BookShelfId, type RecoScope, type ShelfId } from "@/modules/recos/domain/shelves";

export interface RecoFiche {
  shelf: ShelfId;
  scope: RecoScope | null;
  title: string;
  creator: string | null;
  year: number | null;
  link: string | null;
  externalRef: string | null;
}

export interface Voice {
  memberId: string;
  name: string;
  image: string | null;
  note: string | null;
  isTop: boolean;
  createdAt: Date;
}

export interface LibraryEntry {
  id: string;
  shelf: ShelfId;
  scope: RecoScope | null;
  title: string;
  creator: string | null;
  year: number | null;
  imagePath: string | null;
  /** Who recommends it, first one first. */
  voices: { memberId: string; name: string; isTop: boolean }[];
  /** The newest voice: the library shows the latest recommendations first. */
  lastAt: string;
  notes: string;
  comments: number;
  wishedBy: string[];
}

/**
 * The whole library at once: the club is small (hundreds of recos at most), and the page filters
 * and searches as one types, without asking the server again.
 */
export async function listLibrary(): Promise<LibraryEntry[]> {
  const [recos, voices, wishes, comments] = await Promise.all([
    db.select().from(reco),
    db
      .select({ recoId: recoVoice.recoId, memberId: recoVoice.memberId, name: user.name, note: recoVoice.note, isTop: recoVoice.isTop, createdAt: recoVoice.createdAt })
      .from(recoVoice)
      .innerJoin(member, eq(member.id, recoVoice.memberId))
      .innerJoin(user, eq(user.id, member.userId))
      .orderBy(asc(recoVoice.createdAt)),
    // « Je le note » is the Bibliothèque's « à lire ».
    db.select({ recoId: shelfEntry.recoId, memberId: shelfEntry.memberId }).from(shelfEntry).where(eq(shelfEntry.status, "a-lire")),
    db.select({ recoId: recoComment.recoId, n: sql<number>`count(*)::int` }).from(recoComment).groupBy(recoComment.recoId),
  ]);
  const byReco = new Map<string, typeof voices>();
  for (const v of voices) byReco.set(v.recoId, [...(byReco.get(v.recoId) ?? []), v]);
  const wished = new Map<string, string[]>();
  for (const w of wishes) wished.set(w.recoId, [...(wished.get(w.recoId) ?? []), w.memberId]);
  const commentCount = new Map(comments.map((c) => [c.recoId, c.n]));

  return recos
    .map((r) => {
      const vs = byReco.get(r.id) ?? [];
      const last = vs.reduce((t, v) => (v.createdAt > t ? v.createdAt : t), r.createdAt);
      return {
        id: r.id,
        shelf: r.shelf as ShelfId,
        scope: (r.scope as RecoScope | null) ?? null,
        title: r.title,
        creator: r.creator,
        year: r.year,
        imagePath: r.imagePath,
        voices: vs.map((v) => ({ memberId: v.memberId, name: v.name, isTop: v.isTop })),
        lastAt: last.toISOString(),
        notes: vs.map((v) => v.note ?? "").join(" "),
        comments: commentCount.get(r.id) ?? 0,
        wishedBy: wished.get(r.id) ?? [],
      };
    })
    .filter((r) => r.voices.length > 0)
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

export interface RecoDetail extends Reco {
  voices: Voice[];
  comments: { id: string; authorId: string; name: string; image: string | null; body: string; createdAt: Date }[];
  wishedBy: string[];
}

export async function getReco(id: string): Promise<RecoDetail | null> {
  const [row] = await db.select().from(reco).where(eq(reco.id, id)).limit(1);
  if (!row) return null;
  const [voices, comments, wishes] = await Promise.all([
    db
      .select({ memberId: recoVoice.memberId, name: user.name, image: user.image, note: recoVoice.note, isTop: recoVoice.isTop, createdAt: recoVoice.createdAt })
      .from(recoVoice)
      .innerJoin(member, eq(member.id, recoVoice.memberId))
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(recoVoice.recoId, id))
      .orderBy(asc(recoVoice.createdAt)),
    db
      .select({ id: recoComment.id, authorId: recoComment.authorId, name: user.name, image: user.image, body: recoComment.body, createdAt: recoComment.createdAt })
      .from(recoComment)
      .innerJoin(member, eq(member.id, recoComment.authorId))
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(recoComment.recoId, id))
      .orderBy(asc(recoComment.createdAt)),
    db.select({ memberId: shelfEntry.memberId }).from(shelfEntry).where(and(eq(shelfEntry.recoId, id), eq(shelfEntry.status, "a-lire"))),
  ]);
  return { ...row, voices, comments, wishedBy: wishes.map((w) => w.memberId) };
}

/** The reco already in the library for this work, if any (see sameWork). */
export async function findSameWork(fiche: RecoFiche & { isbn?: string | null }): Promise<string | null> {
  const candidates = await db.select().from(reco).where(eq(reco.shelf, fiche.shelf));
  return candidates.find((r) => sameWork(r, fiche))?.id ?? null;
}

export interface Work {
  id: string;
  shelf: ShelfId;
  title: string;
  creator: string | null;
  year: number | null;
  imagePath: string | null;
  voices: number;
}

/** Every work the club knows, recommended or only on someone's shelves: to spot a twin while adding one. */
export async function listWorks(): Promise<Work[]> {
  const rows = await db
    .select({ id: reco.id, shelf: reco.shelf, title: reco.title, creator: reco.creator, year: reco.year, imagePath: reco.imagePath, voices: sql<number>`(select count(*)::int from reco_voice v where v.reco_id = ${reco.id})` })
    .from(reco);
  return rows.map((r) => ({ ...r, shelf: r.shelf as ShelfId }));
}

/** A work's ISBN, once one is known (a scan, the Babelio import). */
export async function setIsbn(recoId: string, isbn: string): Promise<void> {
  await db.update(reco).set({ isbn }).where(and(eq(reco.id, recoId), isNull(reco.isbn)));
}

/**
 * The club's work of the same series, the nearest tome: a new tome takes its rayon (a book's) and
 * its genres — Lastman 13 is shelved and tagged like Lastman 12, nobody has to.
 */
export async function seriesSibling(title: string): Promise<{ shelf: string; genres: string[] } | null> {
  const s = seriesOf(title);
  if (!s) return null;
  // LIKE's own characters in a title (« 100% », « _ ») taken literally.
  const prefix = s.name.slice(0, 24).replace(/[\\%_]/g, (c) => `\\${c}`);
  const rows = await db.select({ title: reco.title, shelf: reco.shelf, genres: reco.genres }).from(reco).where(ilike(reco.title, `${prefix}%`)).limit(200);
  const same = rows
    .map((r) => ({ ...r, series: seriesOf(r.title) }))
    .filter((r) => r.series?.key === s.key && isBookShelf(r.shelf))
    .sort((a, b) => Math.abs(a.series!.number - s.number) - Math.abs(b.series!.number - s.number) || b.genres.length - a.genres.length);
  return same[0] ? { shelf: same[0].shelf, genres: same[0].genres } : null;
}

/** What a new book takes from its series: the rayon (between book shelves) and the genres. */
async function fromSeries<F extends { shelf: string; title: string }>(fiche: F): Promise<F & { genres?: string[] }> {
  if (!isBookShelf(fiche.shelf)) return fiche;
  const sib = await seriesSibling(fiche.title);
  return sib ? { ...fiche, shelf: sib.shelf, genres: sib.genres } : fiche;
}

/** A work on its own, without a recommendation (added to one's Bibliothèque). */
export async function createWork(memberId: string, fiche: RecoFiche & { isbn?: string | null }): Promise<string> {
  const [row] = await db
    .insert(reco)
    .values({ ...(await fromSeries(fiche)), createdById: memberId })
    .returning({ id: reco.id });
  if (!row) throw new Error("Failed to create work");
  return row.id;
}

export async function createReco(memberId: string, fiche: RecoFiche, note: string | null): Promise<string> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(reco)
      .values({ ...(await fromSeries(fiche)), createdById: memberId })
      .returning({ id: reco.id });
    if (!row) throw new Error("Failed to create reco");
    await tx.insert(recoVoice).values({ recoId: row.id, memberId, note });
    return row.id;
  });
}

export async function updateFiche(id: string, fiche: Omit<RecoFiche, "externalRef" | "shelf"> & { shelf: ShelfId }): Promise<void> {
  await db.update(reco).set(fiche).where(eq(reco.id, id));
}

export async function setCover(id: string, imagePath: string | null): Promise<void> {
  await db.update(reco).set({ imagePath, coverColor: await coverColorOf(imagePath) }).where(eq(reco.id, id));
}

/** « Moi aussi » — or a new word on one's own voice. Recommending it takes it off one's list. */
export async function addVoice(recoId: string, memberId: string, note: string | null): Promise<"added" | "updated"> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ memberId: recoVoice.memberId })
      .from(recoVoice)
      .where(and(eq(recoVoice.recoId, recoId), eq(recoVoice.memberId, memberId)))
      .limit(1);
    if (existing) {
      await tx.update(recoVoice).set({ note }).where(and(eq(recoVoice.recoId, recoId), eq(recoVoice.memberId, memberId)));
      return "updated" as const;
    }
    await tx.insert(recoVoice).values({ recoId, memberId, note });
    // Recommending it takes it off one's « à lire ».
    await tx.update(shelfEntry).set({ status: null, updatedAt: new Date() }).where(and(eq(shelfEntry.recoId, recoId), eq(shelfEntry.memberId, memberId), eq(shelfEntry.status, "a-lire")));
    await tx.delete(shelfEntry).where(and(eq(shelfEntry.recoId, recoId), eq(shelfEntry.memberId, memberId), isNull(shelfEntry.status), eq(shelfEntry.owned, false)));
    return "added" as const;
  });
}

/**
 * Takes one's voice back. The last voice gone, the work leaves the Recos: true then. It's deleted
 * only if nobody keeps it on their shelves either.
 */
export async function removeVoice(recoId: string, memberId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.delete(recoVoice).where(and(eq(recoVoice.recoId, recoId), eq(recoVoice.memberId, memberId)));
    const [left] = await tx.select({ n: sql<number>`count(*)::int` }).from(recoVoice).where(eq(recoVoice.recoId, recoId));
    if ((left?.n ?? 0) > 0) return false;
    const [kept] = await tx.select({ n: sql<number>`count(*)::int` }).from(shelfEntry).where(eq(shelfEntry.recoId, recoId));
    if ((kept?.n ?? 0) === 0) await tx.delete(reco).where(eq(reco.id, recoId));
    return true;
  });
}

export async function deleteReco(id: string): Promise<void> {
  await db.delete(reco).where(eq(reco.id, id));
}

/** « Je le note » / « plus dans ma liste » : the Bibliothèque's « à lire » (kept if one owns it). */
export async function setWish(recoId: string, memberId: string, wish: boolean): Promise<void> {
  if (wish) {
    await db
      .insert(shelfEntry)
      .values({ recoId, memberId, status: "a-lire" })
      .onConflictDoUpdate({ target: [shelfEntry.recoId, shelfEntry.memberId], set: { status: "a-lire", updatedAt: new Date() }, where: isNull(shelfEntry.status) });
    return;
  }
  await db.update(shelfEntry).set({ status: null, updatedAt: new Date() }).where(and(eq(shelfEntry.recoId, recoId), eq(shelfEntry.memberId, memberId), eq(shelfEntry.status, "a-lire")));
  await db.delete(shelfEntry).where(and(eq(shelfEntry.recoId, recoId), eq(shelfEntry.memberId, memberId), isNull(shelfEntry.status), eq(shelfEntry.owned, false)));
}

export async function addComment(recoId: string, authorId: string, body: string): Promise<void> {
  await db.insert(recoComment).values({ recoId, authorId, body });
}

export async function getComment(id: string): Promise<{ recoId: string; authorId: string } | null> {
  const [row] = await db.select({ recoId: recoComment.recoId, authorId: recoComment.authorId }).from(recoComment).where(eq(recoComment.id, id)).limit(1);
  return row ?? null;
}

export async function deleteComment(id: string): Promise<void> {
  await db.delete(recoComment).where(eq(recoComment.id, id));
}

/** Who follows a reco: those who recommend it and those who commented on it. */
export async function followers(recoId: string): Promise<string[]> {
  const [voices, commenters] = await Promise.all([
    db.select({ id: recoVoice.memberId }).from(recoVoice).where(eq(recoVoice.recoId, recoId)),
    db.selectDistinct({ id: recoComment.authorId }).from(recoComment).where(eq(recoComment.recoId, recoId)),
  ]);
  return [...new Set([...voices, ...commenters].map((r) => r.id))];
}

/** A reco's title, for the notifications. */
export async function recoTitle(id: string): Promise<string | null> {
  const [row] = await db.select({ title: reco.title }).from(reco).where(eq(reco.id, id)).limit(1);
  return row?.title ?? null;
}

export const TOP_SIZE = 3;

export interface TopEntry {
  id: string;
  shelf: ShelfId;
  title: string;
  creator: string | null;
  year: number | null;
  imagePath: string | null;
  genres: string[];
}

/** A member's tops, every shelf: what they put in their top 3. */
export async function memberTops(memberId: string): Promise<TopEntry[]> {
  return (await db
    .select({ id: reco.id, shelf: reco.shelf, title: reco.title, creator: reco.creator, year: reco.year, imagePath: reco.imagePath, genres: reco.genres })
    .from(recoVoice)
    .innerJoin(reco, eq(reco.id, recoVoice.recoId))
    .where(and(eq(recoVoice.memberId, memberId), eq(recoVoice.isTop, true)))
    .orderBy(asc(recoVoice.createdAt))) as TopEntry[];
}

/**
 * In or out of one's top 3. Full shelf: `replace` names the one that makes room; without it the
 * answer is `full`, and nothing changes. Only a work one recommends can be in one's top.
 */
export async function setTop(recoId: string, memberId: string, top: boolean, replace?: string | null): Promise<"done" | "full" | "not-mine"> {
  return db.transaction(async (tx) => {
    const [mine] = await tx
      .select({ shelf: reco.shelf })
      .from(recoVoice)
      .innerJoin(reco, eq(reco.id, recoVoice.recoId))
      .where(and(eq(recoVoice.recoId, recoId), eq(recoVoice.memberId, memberId)))
      .limit(1);
    if (!mine) return "not-mine" as const;
    if (top) {
      const others = await tx
        .select({ recoId: recoVoice.recoId })
        .from(recoVoice)
        .innerJoin(reco, eq(reco.id, recoVoice.recoId))
        .where(and(eq(recoVoice.memberId, memberId), eq(recoVoice.isTop, true), eq(reco.shelf, mine.shelf)));
      const rest = others.filter((o) => o.recoId !== recoId);
      if (rest.length >= TOP_SIZE) {
        if (!replace || !rest.some((o) => o.recoId === replace)) return "full" as const;
        await tx.update(recoVoice).set({ isTop: false }).where(and(eq(recoVoice.recoId, replace), eq(recoVoice.memberId, memberId)));
      }
    }
    await tx.update(recoVoice).set({ isTop: top }).where(and(eq(recoVoice.recoId, recoId), eq(recoVoice.memberId, memberId)));
    return "done" as const;
  });
}

/**
 * A book moved to another book shelf, for everyone who has it: its fiche, the Prêtothèque objects
 * made from it (« Livres » ↔ « BD »), and the top 3s — a work that comes in leaves a top that's
 * already full on its new shelf. Refused when that shelf already has the same book (same ISBN): a
 * twin. `byHand`: a member chose it, and a later import's guess won't move it again.
 */
export async function moveBookShelf(recoId: string, to: BookShelfId, byHand = false): Promise<"done" | "twin" | "not-a-book"> {
  return db.transaction(async (tx) => {
    const [work] = await tx.select({ shelf: reco.shelf, isbn: reco.isbn }).from(reco).where(eq(reco.id, recoId)).limit(1);
    if (!work || !isBookShelf(work.shelf) || !isBookShelf(to)) return "not-a-book" as const;
    if (work.shelf === to) {
      if (byHand) await tx.update(reco).set({ shelfByHand: true }).where(eq(reco.id, recoId));
      return "done" as const;
    }
    if (work.isbn) {
      const [twin] = await tx.select({ id: reco.id }).from(reco).where(and(eq(reco.shelf, to), eq(reco.isbn, work.isbn))).limit(1);
      if (twin) return "twin" as const;
    }
    await tx.update(reco).set(byHand ? { shelf: to, shelfByHand: true } : { shelf: to }).where(eq(reco.id, recoId));
    await tx.execute(sql`
      update item set category = ${pretothequeCategoryOf(to) ?? "livres"}
      where category in ('livres', 'bd')
        and id in (select item_id from shelf_entry where reco_id = ${recoId} and item_id is not null)
    `);
    await tx.execute(sql`
      update reco_voice v set is_top = false
      where v.reco_id = ${recoId} and v.is_top
        and (select count(*) from reco_voice o join reco r on r.id = o.reco_id
             where o.member_id = v.member_id and o.is_top and r.shelf = ${to} and o.reco_id <> ${recoId}) >= 3
    `);
    return "done" as const;
  });
}

/** A work's genres, chosen on its fiche (several at once): later sortings of the club's books leave them. */
export async function setGenres(recoId: string, genres: string[]): Promise<void> {
  await db.update(reco).set({ genres, genresByHand: true }).where(eq(reco.id, recoId));
}
