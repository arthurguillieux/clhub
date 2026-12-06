import { and, desc, eq, inArray, isNotNull, isNull, ne, or } from "drizzle-orm";
import { db } from "@/core/db/client";
import { activity, item, member, reco, recoVoice, shelfEntry, user, type Item, type ShelfEntry } from "@/core/db/schema";
import { createItem, setItemPhoto } from "@/modules/pretotheque/data/items";
import { coverColorOf } from "@/core/storage/recoCover";
import { createWork, findSameWork, setCover } from "@/modules/recos/data/recos";
import { guessShelf, pretothequeCategoryOf, type ReadingStatus } from "@/modules/recos/domain/library";
import { householdOf } from "@/modules/household/data";
import type { RecoScope, ShelfId } from "@/modules/recos/domain/shelves";

export async function getEntry(recoId: string, memberId: string): Promise<ShelfEntry | null> {
  const [row] = await db.select().from(shelfEntry).where(and(eq(shelfEntry.recoId, recoId), eq(shelfEntry.memberId, memberId))).limit(1);
  return row ?? null;
}

/**
 * The fields of an entry one changes; an entry left with no status and not owned is removed.
 * `updatedAt` orders the shelves (« the latest change first »): only reading moves a work, not
 * saying one has it or making it discreet — or a long press would send the cover to the front of
 * the shelf, and the page (anchored on it) along with it.
 */
export async function saveEntry(
  recoId: string,
  memberId: string,
  change: Partial<Pick<ShelfEntry, "status" | "finishedOn" | "rating" | "owned" | "itemId" | "discreet">>,
): Promise<ShelfEntry | null> {
  const [row] = await db
    .insert(shelfEntry)
    .values({ recoId, memberId, ...change })
    .onConflictDoUpdate({
      target: [shelfEntry.recoId, shelfEntry.memberId],
      set: "status" in change || "finishedOn" in change || "rating" in change ? { ...change, updatedAt: new Date() } : change,
    })
    .returning();
  if (row && !row.status && !row.owned) {
    await db.delete(shelfEntry).where(and(eq(shelfEntry.recoId, recoId), eq(shelfEntry.memberId, memberId)));
    return null;
  }
  return row ?? null;
}

export interface ShelfItem {
  recoId: string;
  shelf: ShelfId;
  scope: RecoScope | null;
  title: string;
  creator: string | null;
  year: number | null;
  imagePath: string | null;
  /** The spine's colour, from the cover (null: no cover, the shelves pick one). */
  coverColor: string | null;
  status: ReadingStatus | null;
  finishedOn: string | null;
  rating: number | null;
  owned: boolean;
  itemSlug: string | null;
  discreet: boolean;
  recommended: boolean;
  updatedAt: string;
  /** When it came onto one's shelves (for a Babelio import, the day it entered Babelio). */
  addedAt: string;
  genres: string[];
}

/**
 * A member's shelves, newest first. Seen by someone else, the « discret » entries stay out.
 * `recommended`: whether that member recommends the work in the Recos.
 */
export async function listShelves(memberId: string, viewerId: string): Promise<ShelfItem[]> {
  const rows = await db
    .select({ entry: shelfEntry, work: reco, itemSlug: item.slug })
    .from(shelfEntry)
    .innerJoin(reco, eq(reco.id, shelfEntry.recoId))
    .leftJoin(item, eq(item.id, shelfEntry.itemId))
    .where(and(eq(shelfEntry.memberId, memberId), memberId === viewerId ? undefined : eq(shelfEntry.discreet, false)))
    .orderBy(desc(shelfEntry.updatedAt));
  // Covers saved before the shelves knew colours: a few each time, the page stays quick.
  const colourless = rows.filter((r) => r.work.imagePath && !r.work.coverColor).slice(0, 40);
  for (const r of colourless) {
    const colour = await coverColorOf(r.work.imagePath);
    if (!colour) continue;
    r.work.coverColor = colour;
    await db.update(reco).set({ coverColor: colour }).where(eq(reco.id, r.work.id));
  }
  const voices = rows.length
    ? new Set(
        (await db.select({ recoId: recoVoice.recoId }).from(recoVoice).where(and(eq(recoVoice.memberId, memberId), inArray(recoVoice.recoId, rows.map((r) => r.work.id))))).map((v) => v.recoId),
      )
    : new Set<string>();
  return rows.map((r) => ({
    recoId: r.work.id,
    shelf: r.work.shelf as ShelfId,
    scope: (r.work.scope as RecoScope | null) ?? null,
    title: r.work.title,
    creator: r.work.creator,
    year: r.work.year,
    imagePath: r.work.imagePath,
    coverColor: r.work.coverColor,
    status: (r.entry.status as ReadingStatus | null) ?? null,
    finishedOn: r.entry.finishedOn,
    rating: r.entry.rating,
    owned: r.entry.owned,
    itemSlug: r.itemSlug,
    discreet: r.entry.discreet,
    recommended: voices.has(r.work.id),
    updatedAt: r.entry.updatedAt.toISOString(),
    addedAt: r.entry.createdAt.toISOString(),
    genres: r.work.genres,
  }));
}

export interface WorkPeople {
  /** Those who have it, and the Prêtothèque item to borrow it through. */
  owners: { memberId: string; name: string; itemSlug: string | null }[];
  readers: { memberId: string; name: string }[];
  current: { memberId: string; name: string }[];
}

/** Around a work: who has it, who read (watched, played…) it, who is on it right now — the « discret » ones aside. */
export async function workPeople(recoId: string, viewerId: string): Promise<WorkPeople> {
  const rows = await db
    .select({ memberId: shelfEntry.memberId, name: user.name, status: shelfEntry.status, owned: shelfEntry.owned, itemSlug: item.slug })
    .from(shelfEntry)
    .innerJoin(member, eq(member.id, shelfEntry.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .leftJoin(item, eq(item.id, shelfEntry.itemId))
    .where(and(eq(shelfEntry.recoId, recoId), or(eq(shelfEntry.discreet, false), eq(shelfEntry.memberId, viewerId))));
  return {
    owners: rows.filter((r) => r.owned).map((r) => ({ memberId: r.memberId, name: r.name, itemSlug: r.itemSlug })),
    readers: rows.filter((r) => r.status === "lu").map((r) => ({ memberId: r.memberId, name: r.name })),
    current: rows.filter((r) => r.status === "en-cours").map((r) => ({ memberId: r.memberId, name: r.name })),
  };
}

/** The members who keep a Bibliothèque someone else may look at (at least one entry not « discret »). */
export async function membersWithShelves(viewerId: string): Promise<{ id: string; name: string }[]> {
  const rows = await db
    .selectDistinct({ id: member.id, name: user.name })
    .from(shelfEntry)
    .innerJoin(member, eq(member.id, shelfEntry.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(or(eq(shelfEntry.discreet, false), eq(shelfEntry.memberId, viewerId)));
  return rows.sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

/** The member's entries owned with no Prêtothèque item yet, or with one: for the Babelio import's « je l'ai » and for clean-ups. */
export async function ownedWithoutItem(memberId: string): Promise<string[]> {
  return (await db.select({ recoId: shelfEntry.recoId }).from(shelfEntry).where(and(eq(shelfEntry.memberId, memberId), eq(shelfEntry.owned, true), isNull(shelfEntry.itemId)))).map((r) => r.recoId);
}

/** The work a Prêtothèque item stands for, if it was made from « Je l'ai » (to show the fiche on the item's page). */
export async function workOfItem(itemId: string): Promise<{ recoId: string; title: string } | null> {
  const [row] = await db
    .select({ recoId: reco.id, title: reco.title })
    .from(shelfEntry)
    .innerJoin(reco, eq(reco.id, shelfEntry.recoId))
    .where(and(eq(shelfEntry.itemId, itemId), ne(shelfEntry.owned, false)))
    .limit(1);
  return row ?? null;
}

/**
 * « Je veux bien le prêter » : the work becomes an object of the Prêtothèque, in its shelf, with its
 * cover, and the entry points to it. Null when it can't be lent (a podcast) or already is.
 */
export async function lendWork(recoId: string, memberId: string): Promise<Item | null> {
  const [work] = await db.select().from(reco).where(eq(reco.id, recoId)).limit(1);
  if (!work) return null;
  const category = pretothequeCategoryOf(work.shelf as ShelfId);
  if (!category) return null;
  const entry = await getEntry(recoId, memberId);
  if (entry?.itemId) return null;
  // One copy per household: the one already lent by someone one lives with is « ours ».
  const others = (await householdOf(memberId))?.members.filter((m) => m.id !== memberId).map((m) => m.id) ?? [];
  if (others.length) {
    const [shared] = await db
      .select({ itemId: shelfEntry.itemId })
      .from(shelfEntry)
      .where(and(eq(shelfEntry.recoId, recoId), inArray(shelfEntry.memberId, others), isNotNull(shelfEntry.itemId)))
      .limit(1);
    if (shared?.itemId) {
      await saveEntry(recoId, memberId, { owned: true, itemId: shared.itemId });
      return null;
    }
  }
  const created = await createItem(memberId, {
    name: work.title.slice(0, 200),
    description: [work.creator, work.year].filter(Boolean).join(" · ") || null,
    category,
    brand: null,
    model: null,
    productUrl: null,
    priceCents: null,
    replacementValueCents: null,
    condition: "bon",
    accessories: null,
    consumables: null,
    safetyNotes: null,
    pickupLocation: null,
    pickupNotes: null,
    autoApprove: false,
    maxLoanDays: null,
    bufferDays: 0,
  });
  // The same picture file: uploads are never deleted, so sharing its path is safe.
  if (work.imagePath) await setItemPhoto(created.id, work.imagePath);
  await saveEntry(recoId, memberId, { owned: true, itemId: created.id });
  return created;
}

/** What a Prêtothèque object of these categories is, on the Bibliothèque's shelves (the tools have no work behind them). */
const SHELF_OF_CATEGORY: Record<string, ShelfId | "livres"> = { livres: "livres", bd: "bd", films: "film", "jeux-video": "jeu-video", jeux: "jeu-societe", musique: "musique" };

/**
 * A book, a comic, a film, a game or an album added to the Prêtothèque is also « chez moi » in the
 * Bibliothèque (« ma bibliothèque, c'est tous mes objets »): the work is found or made, and the
 * member's entry points at the object. Tools and the like (no work behind them) return null.
 */
export async function shelveItem(memberId: string, created: Pick<Item, "id" | "name" | "category" | "photoPath">): Promise<string | null> {
  const kind = SHELF_OF_CATEGORY[created.category];
  if (!kind) return null;
  const shelf: ShelfId = kind === "livres" ? guessShelf(created.name, null, null) : kind;
  const fiche = { shelf, scope: null, title: created.name, creator: null, year: null, link: null, externalRef: null, isbn: null };
  const existing = await findSameWork(fiche);
  const recoId = existing ?? (await createWork(memberId, fiche));
  // A picture hotlinked from a shop is never shown from there: only our own files become the cover.
  if (!existing && created.photoPath && !/^https?:/i.test(created.photoPath)) await setCover(recoId, created.photoPath);
  const entry = await getEntry(recoId, memberId);
  // Already lent by someone at home (one copy per household), or by this member: nothing to change.
  if (entry?.itemId) return recoId;
  await saveEntry(recoId, memberId, { owned: true, itemId: created.id });
  return recoId;
}

/** A finish made « discret » afterwards leaves the club's feed too. */
export async function forgetFinished(recoId: string, memberId: string): Promise<void> {
  await db.delete(activity).where(and(eq(activity.kind, "library.finished"), eq(activity.actorId, memberId), eq(activity.subjectRef, `reco:${recoId}`)));
}
