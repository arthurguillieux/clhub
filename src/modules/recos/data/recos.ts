import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, reco, recoComment, recoVoice, recoWish, user, type Reco } from "@/core/db/schema";
import { sameWork, type RecoScope, type ShelfId } from "@/modules/recos/domain/shelves";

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
    db.select({ recoId: recoWish.recoId, memberId: recoWish.memberId }).from(recoWish),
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
    db.select({ memberId: recoWish.memberId }).from(recoWish).where(eq(recoWish.recoId, id)),
  ]);
  if (voices.length === 0) return null;
  return { ...row, voices, comments, wishedBy: wishes.map((w) => w.memberId) };
}

/** The reco already in the library for this work, if any (see sameWork). */
export async function findSameWork(fiche: RecoFiche): Promise<string | null> {
  const candidates = await db.select().from(reco).where(eq(reco.shelf, fiche.shelf));
  return candidates.find((r) => sameWork(r, fiche))?.id ?? null;
}

export async function createReco(memberId: string, fiche: RecoFiche, note: string | null): Promise<string> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(reco)
      .values({ ...fiche, createdById: memberId })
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
  await db.update(reco).set({ imagePath }).where(eq(reco.id, id));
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
    await tx.delete(recoWish).where(and(eq(recoWish.recoId, recoId), eq(recoWish.memberId, memberId)));
    return "added" as const;
  });
}

/** Takes one's voice back. The last voice gone, the reco leaves the library: true then. */
export async function removeVoice(recoId: string, memberId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.delete(recoVoice).where(and(eq(recoVoice.recoId, recoId), eq(recoVoice.memberId, memberId)));
    const [left] = await tx.select({ n: sql<number>`count(*)::int` }).from(recoVoice).where(eq(recoVoice.recoId, recoId));
    if ((left?.n ?? 0) > 0) return false;
    await tx.delete(reco).where(eq(reco.id, recoId));
    return true;
  });
}

export async function deleteReco(id: string): Promise<void> {
  await db.delete(reco).where(eq(reco.id, id));
}

export async function setWish(recoId: string, memberId: string, wish: boolean): Promise<void> {
  if (wish) await db.insert(recoWish).values({ recoId, memberId }).onConflictDoNothing();
  else await db.delete(recoWish).where(and(eq(recoWish.recoId, recoId), eq(recoWish.memberId, memberId)));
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
}

/** A member's tops, every shelf: what they put in their top 3. */
export async function memberTops(memberId: string): Promise<TopEntry[]> {
  return (await db
    .select({ id: reco.id, shelf: reco.shelf, title: reco.title, creator: reco.creator, year: reco.year, imagePath: reco.imagePath })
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
