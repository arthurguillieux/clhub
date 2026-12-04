import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { reco, shelfEntry } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { coverColorOf, saveRecoCover } from "@/core/storage/recoCover";
import type { BabelioBook } from "@/modules/recos/domain/library";
import { BOOK_SHELF_IDS, isBookShelf, sameWork, seriesOf } from "@/modules/recos/domain/shelves";
import { bookCover } from "./lookup";
import { moveBookShelf } from "./recos";
import { tellListHolders } from "./club";

export interface ImportOptions {
  /** « Ces livres sont chez moi » : « Je l'ai » on every one (lending stays one by one). */
  owned: boolean;
  discreet: boolean;
}

export interface ImportResult {
  books: number;
  created: number;
  /** Already in the club (someone's reco or shelves): one's entry joins the same fiche. */
  matched: number;
  /** Covers to look for, in the background. */
  covers: number;
  /** Fiches already in the club put on a finer shelf (a manga that was in « BD »…). */
  moved: number;
}

const BOOK_SHELVES = [...BOOK_SHELF_IDS];

/**
 * A Babelio library into one's Bibliothèque: each book finds the club's fiche (same ISBN, or same
 * title and author, on either book shelf) or gets one; one's entry takes Babelio's status, stars
 * and day. Quiet: nothing in the club's feed — six hundred « a fini de lire » would bury it.
 * Covers come afterwards, slowly (see fetchCoversLater).
 */
export async function importBooks(memberId: string, books: BabelioBook[], options: ImportOptions): Promise<ImportResult> {
  const works = await db
    .select({ id: reco.id, shelf: reco.shelf, scope: reco.scope, title: reco.title, creator: reco.creator, externalRef: reco.externalRef, isbn: reco.isbn, imagePath: reco.imagePath, shelfByHand: reco.shelfByHand, genres: reco.genres })
    .from(reco)
    .where(inArray(reco.shelf, BOOK_SHELVES));
  let created = 0;
  let matched = 0;
  let moved = 0;
  // What was already at home before: the works newly « chez moi » are told to the club's lists.
  const ownedBefore = options.owned
    ? new Set((await db.select({ recoId: shelfEntry.recoId }).from(shelfEntry).where(and(eq(shelfEntry.memberId, memberId), eq(shelfEntry.owned, true)))).map((r) => r.recoId))
    : new Set<string>();
  const nowOwned: string[] = [];
  // A new tome takes its series' rayon and genres (the nearest tome already in the club).
  const sibling = (title: string) => {
    const s = seriesOf(title);
    if (!s) return null;
    return works
      .map((w) => ({ w, n: seriesOf(w.title) }))
      .filter((x) => x.n?.key === s.key)
      .sort((a, b) => Math.abs(a.n!.number - s.number) - Math.abs(b.n!.number - s.number) || b.w.genres.length - a.w.genres.length)[0]?.w;
  };
  const coverless = new Map<string, string>();

  for (const b of books) {
    if (!b.status && !options.owned) continue;
    const key = { shelf: b.shelf, scope: null, title: b.title, creator: b.author, externalRef: b.isbn ? `isbn:${b.isbn}` : null, isbn: b.isbn };
    // Babelio doesn't say comic or novel: the guess may differ from the club's fiche.
    const found = works.find((w) => sameWork(w, key)) ?? works.find((w) => sameWork(w, { ...key, shelf: w.shelf }));
    let id: string;
    if (found) {
      id = found.id;
      matched++;
      if (b.isbn && !found.isbn) {
        await db.update(reco).set({ isbn: b.isbn }).where(sql`${reco.id} = ${found.id} and ${reco.isbn} is null`);
        found.isbn = b.isbn;
      }
      if (!found.imagePath && (found.isbn ?? b.isbn)) coverless.set(id, (found.isbn ?? b.isbn)!);
      // A finer shelf than the old guess (a manga in « BD », a children's book in « Romans »): moved,
      // unless someone put it there by hand. « Roman » is the guess with nothing to go on: never a reason.
      if (found.shelf !== b.shelf && b.shelf !== "roman" && (found.shelf === "bd" || found.shelf === "roman") && !found.shelfByHand) {
        if ((await moveBookShelf(found.id, b.shelf)) === "done") {
          found.shelf = b.shelf;
          moved++;
        }
      }
    } else {
      const sib = sibling(b.title);
      const shelf = sib && isBookShelf(sib.shelf) ? sib.shelf : b.shelf;
      const genres = sib?.genres ?? [];
      const [row] = await db
        .insert(reco)
        .values({ shelf, scope: null, title: b.title, creator: b.author, year: b.year, link: null, externalRef: key.externalRef, isbn: b.isbn, createdById: memberId, genres })
        .returning({ id: reco.id });
      if (!row) continue;
      id = row.id;
      created++;
      works.push({ id, shelf, scope: null, title: b.title, creator: b.author, externalRef: key.externalRef, isbn: b.isbn, imagePath: null, shelfByHand: false, genres });
      if (b.isbn) coverless.set(id, b.isbn);
    }

    if (options.owned && !ownedBefore.has(id)) nowOwned.push(id);
    const at = b.addedOn ? new Date(`${b.addedOn}T12:00:00Z`) : new Date();
    const finishedOn = b.status === "lu" ? b.addedOn : null;
    await db
      .insert(shelfEntry)
      .values({ recoId: id, memberId, status: b.status, finishedOn, rating: b.rating, owned: options.owned, discreet: options.discreet, createdAt: at, updatedAt: at })
      .onConflictDoUpdate({
        target: [shelfEntry.recoId, shelfEntry.memberId],
        // Babelio says where one stands; what it doesn't know (stars, « Je l'ai ») stays.
        set: {
          status: sql`coalesce(excluded.status, ${shelfEntry.status})`,
          finishedOn: sql`coalesce(${shelfEntry.finishedOn}, excluded.finished_on)`,
          rating: sql`coalesce(excluded.rating, ${shelfEntry.rating})`,
          owned: options.owned ? true : sql`${shelfEntry.owned}`,
          discreet: options.discreet ? true : sql`${shelfEntry.discreet}`,
          updatedAt: new Date(),
        },
      });
  }

  await tellListHolders(memberId, nowOwned);
  const covers = [...coverless].map(([recoId, isbn]) => ({ recoId, isbn }));
  if (covers.length) await db.update(reco).set({ coverWantedById: memberId }).where(inArray(reco.id, covers.map((c) => c.recoId)));
  fetchCoversLater(memberId, covers, books.length);
  return { books: books.length, created, matched, covers: covers.length, moved };
}

/** Open Library lets one ask a cover by ISBN 100 times every 5 minutes: one book every 3.2 s. */
const COVER_SPACING_MS = 3200;
/** The French catalogue alone: still one at a time, a little apart. */
const GENTLE_SPACING_MS = 600;
// On globalThis so the page, the actions and the API route (separate bundles) share one state.
const holder = globalThis as typeof globalThis & { __clhubCovers?: { fetching: Set<string>; progress: Map<string, Omit<CoverProgress, "minutesLeft"> & { finishedAt: number | null }> } };
const coverState = (holder.__clhubCovers ??= { fetching: new Set(), progress: new Map() });
const fetching = coverState.fetching;

/** Where one's covers are, for the bar on the Bibliothèque (in memory: a restart forgets it). */
export interface CoverProgress {
  total: number;
  done: number;
  found: number;
  /** When the last one should be looked for, by the pace so far (ms since epoch). */
  endsAt: number;
  /** Minutes still to go, as the server counts them. */
  minutesLeft: number;
  finished: boolean;
}
const progress = coverState.progress;
/** A finished run stays shown a while, then goes. */
const SHOWN_AFTER_MS = 15 * 60_000;

export function coverProgressOf(memberId: string): CoverProgress | null {
  const p = progress.get(memberId);
  if (!p) return null;
  if (p.finishedAt && Date.now() - p.finishedAt > SHOWN_AFTER_MS) {
    progress.delete(memberId);
    return null;
  }
  return { total: p.total, done: p.done, found: p.found, endsAt: p.endsAt, minutesLeft: Math.max(0, Math.round((p.endsAt - Date.now()) / 60_000)), finished: p.finished };
}

/**
 * The covers, one after the other in the background, then a notification. A restart of the
 * server stops it: importing again picks up the books still without one.
 */
function fetchCoversLater(memberId: string, list: { recoId: string; isbn: string }[], books: number | null) {
  if (fetching.has(memberId) || list.length === 0) return;
  fetching.add(memberId);
  const started = Date.now();
  const p = { total: list.length, done: 0, found: 0, endsAt: started + list.length * 1200, finished: false, finishedAt: null as number | null };
  progress.set(memberId, p);
  void (async () => {
    let found = 0;
    try {
      for (const { recoId, isbn } of list) {
        const { data, openLibrary } = await bookCover(isbn).catch(() => ({ data: null, openLibrary: true }));
        const path = data ? await saveRecoCover(recoId, data) : null;
        if (path) {
          // Someone may have given it a picture meanwhile.
          await db.update(reco).set({ imagePath: path, coverColor: await coverColorOf(path) }).where(sql`${reco.id} = ${recoId} and ${reco.imagePath} is null`);
          found++;
        }
        await db.update(reco).set({ coverWantedById: null }).where(eq(reco.id, recoId));
        p.done++;
        p.found = found;
        // The pace so far (lookups take time too) gives the end.
        p.endsAt = Date.now() + ((Date.now() - started) / p.done) * (p.total - p.done);
        await new Promise((resolve) => setTimeout(resolve, openLibrary ? COVER_SPACING_MS : GENTLE_SPACING_MS));
      }
    } catch (error) {
      console.error("[bibliothèque] couvertures", error);
    } finally {
      fetching.delete(memberId);
      Object.assign(p, { finished: true, finishedAt: Date.now(), endsAt: Date.now(), found });
      await createNotification({
        memberId,
        kind: "library.imported",
        payload: {
          text:
            books === null
              ? `📚 Couvertures cherchées : ${found} trouvée${found > 1 ? "s" : ""} sur ${list.length} livre${list.length > 1 ? "s" : ""}.`
              : `📚 Ton import Babelio est fini : ${books} livre${books > 1 ? "s" : ""}, ${found} couverture${found > 1 ? "s" : ""} trouvée${found > 1 ? "s" : ""}.`,
        },
      }).catch((error) => console.error("[bibliothèque] notification", error));
    }
  })();
}

/**
 * After a restart (a new version, the NAS rebooting), the covers still to look for start again
 * where they stopped: each member's in turn, with the bar and the notification at the end.
 */
export async function resumeCovers(): Promise<void> {
  const rows = await db
    .select({ recoId: reco.id, isbn: reco.isbn, memberId: reco.coverWantedById })
    .from(reco)
    .where(and(isNotNull(reco.coverWantedById), isNotNull(reco.isbn), isNull(reco.imagePath)));
  const byMember = new Map<string, { recoId: string; isbn: string }[]>();
  for (const r of rows) if (r.memberId && r.isbn) byMember.set(r.memberId, [...(byMember.get(r.memberId) ?? []), { recoId: r.recoId, isbn: r.isbn }]);
  for (const [memberId, list] of byMember) fetchCoversLater(memberId, list, null);
  // A cover given meanwhile (by hand, by another import): nothing left to look for.
  await db.update(reco).set({ coverWantedById: null }).where(and(isNotNull(reco.coverWantedById), isNotNull(reco.imagePath)));
}

/**
 * « Chercher les couvertures manquantes »: one's books with an ISBN and no cover, looked for again
 * (the sources get better: the French catalogue came on 04/12). Nothing if a search already runs.
 */
export async function fetchMissingCovers(memberId: string): Promise<number> {
  if (fetching.has(memberId)) return 0;
  const rows = await db
    .select({ recoId: reco.id, isbn: reco.isbn })
    .from(shelfEntry)
    .innerJoin(reco, eq(reco.id, shelfEntry.recoId))
    .where(and(eq(shelfEntry.memberId, memberId), isNotNull(reco.isbn), isNull(reco.imagePath)));
  const list = rows.filter((r): r is { recoId: string; isbn: string } => !!r.isbn);
  if (!list.length) return 0;
  await db.update(reco).set({ coverWantedById: memberId }).where(inArray(reco.id, list.map((r) => r.recoId)));
  fetchCoversLater(memberId, list, null);
  return list.length;
}

/** How many of one's books have an ISBN and still no cover. */
export async function missingCoversOf(memberId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(shelfEntry)
    .innerJoin(reco, eq(reco.id, shelfEntry.recoId))
    .where(and(eq(shelfEntry.memberId, memberId), isNotNull(reco.isbn), isNull(reco.imagePath)));
  return row?.n ?? 0;
}
