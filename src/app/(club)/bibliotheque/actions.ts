"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { logActivity } from "@/core/activity";
import { createNotification } from "@/core/notifications";
import { allow } from "@/core/net/rateLimit";
import { flash } from "@/core/ui/flash";
import { today } from "@/core/date";
import { lookupBarcode, type BarcodeLookup } from "@/modules/recos/data/lookup";
import { forgetFinished, getEntry, lendWork, saveEntry } from "@/modules/recos/data/library";
import { fetchMissingCovers, importBooks, type ImportResult } from "@/modules/recos/data/import";
import { addVoice, createWork, findSameWork, followers, getReco, setCover, setIsbn, type RecoFiche } from "@/modules/recos/data/recos";
import { guessShelf, isReadingStatus, normalizeIsbn, pretothequeCategoryOf, type ReadingStatus } from "@/modules/recos/domain/library";
import { BOOK_SHELF_IDS, type ShelfId } from "@/modules/recos/domain/shelves";
import { coverFrom, readFiche } from "../recos/fiche";
import type { RecoFormState } from "../recos/actions";
import { eq } from "drizzle-orm";
import { shopCheck, tellListHolders, type ShopAnswer } from "@/modules/recos/data/club";
import { bookCover } from "@/modules/recos/data/lookup";
import { saveRecoCover } from "@/core/storage/recoCover";
import { db } from "@/core/db/client";
import { booking, item } from "@/core/db/schema";
import { deleteItemCascade } from "@/modules/admin/data/items";

/** A scanned barcode: a book's ISBN, or a disc's shop code. */
export async function scanBarcodeAction(code: string): Promise<BarcodeLookup> {
  const none: BarcodeLookup = { kind: null, isbn: null, productName: null, candidates: [] };
  const session = await getSession();
  if (!session || typeof code !== "string" || code.length > 40) return none;
  if (!allow(`barcode:${session.member.id}`, 30, 60_000)) return none;
  return lookupBarcode(code);
}

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * Where one stands with a work. Finishing it (« Lu », « Vu »…) tells the club's feed, unless it's
 * « discret »; made « discret » later, it leaves the feed.
 */
async function applyReading(
  recoId: string,
  memberId: string,
  change: { status?: ReadingStatus | null; finishedOn?: string | null; rating?: number | null; discreet?: boolean },
): Promise<void> {
  const before = await getEntry(recoId, memberId);
  const next = { ...change };
  if (next.status === "lu" && !next.finishedOn && !before?.finishedOn) next.finishedOn = today();
  const saved = await saveEntry(recoId, memberId, next);
  if (!saved) return;
  if (saved.discreet && !before?.discreet) await forgetFinished(recoId, memberId);
  if (saved.status === "lu" && before?.status !== "lu" && !saved.discreet) {
    const work = await getReco(recoId);
    if (work) await logActivity({ section: "bibliotheque", kind: "library.finished", actorId: memberId, subjectRef: `reco:${recoId}`, payload: { title: work.title, shelf: work.shelf } });
  }
}

const readingSchema = z.object({
  status: z.enum(["a-lire", "en-cours", "lu"]).nullable().optional(),
  finishedOn: isoDay.nullable().optional(),
  rating: z.number().int().min(1).max(10).nullable().optional(),
  discreet: z.boolean().optional(),
});

/** The « Ma bibliothèque » panel of a fiche: one change at a time. */
export async function readingAction(recoId: string, change: z.input<typeof readingSchema>): Promise<void> {
  const session = await getSession();
  if (!session) return;
  const parsed = readingSchema.safeParse(change);
  if (!parsed.success || !(await getReco(recoId))) return;
  await applyReading(recoId, session.member.id, parsed.data);
  revalidatePath(`/recos/${recoId}`);
  revalidatePath("/bibliotheque");
  revalidatePath("/recos");
}

/**
 * « Je l'ai » — and with « je veux bien le prêter », the work joins the Prêtothèque. Taking « Je
 * l'ai » back leaves the Prêtothèque's object alone (it may be lent right now): its page removes it.
 */
export async function ownAction(recoId: string, owned: boolean, lend: boolean): Promise<{ itemSlug: string | null }> {
  const session = await getSession();
  if (!session || !(await getReco(recoId))) return { itemSlug: null };
  const me = session.member.id;
  let itemSlug: string | null = null;
  if (!owned) await saveEntry(recoId, me, { owned: false, itemId: null });
  else {
    const before = await getEntry(recoId, me);
    await saveEntry(recoId, me, { owned: true });
    // Those who have it on their list hear it's now at someone's they can ask.
    if (!before?.owned) await tellListHolders(me, [recoId]);
    if (lend) itemSlug = await lendAndLog(recoId, me);
  }
  revalidatePath(`/recos/${recoId}`);
  revalidatePath("/bibliotheque");
  revalidatePath("/pretotheque");
  return { itemSlug };
}

/**
 * A long press on a cover: « Je l'ai » (and lending it, if asked), quietly — going through a whole
 * collection would otherwise fill the club's news with « a ajouté … à la Prêtothèque ».
 */
export async function quickOwnAction(recoId: string, lend: boolean): Promise<{ owned: boolean; lent: boolean; already: boolean }> {
  const session = await getSession();
  const none = { owned: false, lent: false, already: false };
  if (!session || typeof recoId !== "string" || !(await getReco(recoId))) return none;
  const me = session.member.id;
  const before = await getEntry(recoId, me);
  if (before?.owned) return { owned: true, lent: !!before.itemId, already: true };
  await saveEntry(recoId, me, { owned: true });
  // Lent: a new object, or the household's copy already in the Prêtothèque.
  const lent = lend === true ? !!(await lendWork(recoId, me)) || !!(await getEntry(recoId, me))?.itemId : false;
  revalidatePath("/bibliotheque");
  revalidatePath(`/recos/${recoId}`);
  if (lent) revalidatePath("/pretotheque");
  return { owned: true, lent, already: false };
}

/** « Annuler » right after a long press: not owned any more, and the Prêtothèque object it just made goes too. */
export async function undoQuickOwnAction(recoId: string): Promise<boolean> {
  const session = await getSession();
  if (!session || typeof recoId !== "string") return false;
  const me = session.member.id;
  const entry = await getEntry(recoId, me);
  if (!entry?.owned) return false;
  if (entry.itemId) {
    const [made] = await db.select({ id: item.id, ownerId: item.ownerId, createdAt: item.createdAt }).from(item).where(eq(item.id, entry.itemId)).limit(1);
    const [booked] = await db.select({ id: booking.id }).from(booking).where(eq(booking.itemId, entry.itemId)).limit(1);
    // Only an object made a moment ago, by oneself, that nobody has asked for yet.
    if (made && made.ownerId === me && Date.now() - made.createdAt.getTime() < 30 * 60_000 && !booked) await deleteItemCascade(made.id);
  }
  await saveEntry(recoId, me, { owned: false, itemId: null });
  revalidatePath("/bibliotheque");
  revalidatePath(`/recos/${recoId}`);
  revalidatePath("/pretotheque");
  return true;
}

async function lendAndLog(recoId: string, memberId: string): Promise<string | null> {
  const created = await lendWork(recoId, memberId);
  if (!created) return null;
  await logActivity({ section: "pretotheque", kind: "item.created", actorId: memberId, subjectRef: `item:${created.id}`, payload: { name: created.name, category: created.category } });
  return created.slug;
}

/**
 * Adding to one's Bibliothèque: the work (the club's fiche if it already has one, else a new one),
 * where one stands with it, « Je l'ai », and — ticked — « Je le recommande », straight into the Recos.
 */
export async function addToLibraryAction(_prev: RecoFormState, formData: FormData): Promise<RecoFormState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const me = session.member.id;
  const read = readFiche(formData);
  if ("error" in read) return { status: "error", message: read.error ?? "Formulaire invalide." };
  const { note, ...rest } = read.data;
  const isbn = normalizeIsbn(formData.get("isbn"));
  const ref = formData.get("externalRef");
  const fiche: RecoFiche = { ...rest, externalRef: typeof ref === "string" && /^[\w:./@-]{3,300}$/.test(ref) ? ref : isbn ? `isbn:${isbn}` : null };

  const rawStatus = formData.get("status");
  const status: ReadingStatus | null = isReadingStatus(rawStatus) ? rawStatus : null;
  const day = isoDay.safeParse(formData.get("finishedOn"));
  const stars = Number(formData.get("rating"));
  const rating = Number.isInteger(stars) && stars >= 1 && stars <= 10 ? stars : null;
  const owned = formData.get("owned") === "1" && pretothequeCategoryOf(fiche.shelf as ShelfId) !== null;
  const lend = owned && formData.get("lend") === "1";
  const recommend = formData.get("recommend") === "1";
  const discreet = formData.get("discreet") === "1" && !recommend;
  if (!status && !owned && !recommend) return { status: "error", message: "Dis où tu en es, ou coche « Je l'ai »." };

  const same = await findSameWork({ ...fiche, isbn });
  const id = same ?? (await createWork(me, { ...fiche, isbn }));
  const existing = same ? await getReco(same) : null;
  if (!existing?.imagePath) {
    const cover = await coverFrom(id, formData);
    if (cover) await setCover(id, cover);
  }
  if (isbn && same) await setIsbn(same, isbn);

  // What wasn't said keeps what was there (a work added twice keeps its date and its stars).
  await applyReading(id, me, { status: status ?? undefined, finishedOn: status === "lu" && day.success ? day.data : undefined, rating: rating ?? undefined, discreet });
  let lentSlug: string | null = null;
  if (owned) {
    const before = await getEntry(id, me);
    await saveEntry(id, me, { owned: true });
    if (lend) lentSlug = await lendAndLog(id, me);
    if (!before?.owned) await tellListHolders(me, [id]);
  }
  if (recommend) {
    const first = (existing?.voices.length ?? 0) === 0;
    const result = await addVoice(id, me, note);
    if (result === "added") {
      const who = (await followers(id)).filter((m) => m !== me);
      await Promise.all(who.map((memberId) => createNotification({ memberId, kind: "reco.voice", entityRef: `reco:${id}`, payload: { recoId: id, title: fiche.title, by: session.user.name } })));
      await logActivity({ section: "recos", kind: first ? "reco.added" : "reco.voice", actorId: me, subjectRef: `reco:${id}`, payload: { title: fiche.title, shelf: fiche.shelf } });
    }
  }
  revalidatePath("/bibliotheque");
  revalidatePath("/recos");
  revalidatePath("/pretotheque");
  await flash(lentSlug ? "Dans ta bibliothèque, et prêtable dans la Prêtothèque" : recommend ? "Dans ta bibliothèque, et recommandé" : "Ajouté à ta bibliothèque");
  redirect(`/recos/${id}`);
}

/** « Je le prête » later, for a work one already has. */
export async function lendAction(recoId: string): Promise<string | null> {
  const session = await getSession();
  if (!session) return null;
  const entry = await getEntry(recoId, session.member.id);
  if (!entry?.owned) return null;
  const slug = await lendAndLog(recoId, session.member.id);
  revalidatePath(`/recos/${recoId}`);
  revalidatePath("/pretotheque");
  return slug;
}

// One odd field (a date Babelio doesn't know, a too long name) drops that field, never the book or the file.
const babelioBook = z.object({
  isbn: z.string().regex(/^97[89]\d{10}$/).nullable().catch(null),
  title: z.string().trim().min(1).max(300),
  author: z.string().trim().max(300).nullable().catch(null),
  publisher: z.string().max(300).nullable().catch(null),
  year: z.number().int().min(1000).max(2200).nullable().catch(null),
  addedOn: isoDay.nullable().catch(null),
  status: z.enum(["a-lire", "en-cours", "lu"]).nullable().catch(null),
  rating: z.number().int().min(1).max(10).nullable().catch(null),
  shelf: z.enum(BOOK_SHELF_IDS).catch("roman"),
});

export type ImportState = { status: "idle" } | { status: "done"; result: ImportResult } | { status: "error"; message: string };

/** Babelio's export, read in the browser, sent here as books. */
export async function importBabelioAction(books: unknown, options: { owned: boolean; discreet: boolean }): Promise<ImportState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const parsed = z.array(babelioBook).min(1).max(5000).safeParse(books);
  if (!parsed.success) return { status: "error", message: "Ce fichier n'a pas l'air d'un export Babelio." };
  if (!allow(`babelio:${session.member.id}`, 3, 60 * 60_000)) return { status: "error", message: "Tu as déjà importé plusieurs fois cette heure-ci : réessaie un peu plus tard." };
  const result = await importBooks(session.member.id, parsed.data, { owned: options.owned === true, discreet: options.discreet === true });
  revalidatePath("/bibliotheque");
  revalidatePath("/recos");
  return { status: "done", result };
}

/** « Chercher leurs couvertures »: one's books without one, looked for again in the background. */
export async function missingCoversAction(): Promise<number> {
  const session = await getSession();
  if (!session) return 0;
  if (!allow(`covers:${session.member.id}`, 3, 60 * 60_000)) return 0;
  return fetchMissingCovers(session.member.id);
}

/** « En librairie »: a scanned (or typed) ISBN, and what the club says about that book. */
export async function shopScanAction(code: string): Promise<{ ok: true; answer: ShopAnswer } | { ok: false; message: string }> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (typeof code !== "string" || code.length > 40) return { ok: false, message: "Ce code ne se lit pas." };
  if (!allow(`barcode:${session.member.id}`, 30, 60_000)) return { ok: false, message: "Doucement : réessaie dans un moment." };
  const isbn = normalizeIsbn(code);
  if (!isbn) return { ok: false, message: "Ce n'est pas le code-barres d'un livre : essaie celui au dos, qui commence par 978 ou 979." };
  const found = (await lookupBarcode(isbn).catch(() => null))?.candidates[0] ?? null;
  const answer = await shopCheck(session.member.id, isbn, found ? { title: found.title, creator: found.creator, image: found.image } : null);
  if (!answer) return { ok: false, message: "Ni le club ni les catalogues ne connaissent ce livre." };
  return { ok: true, answer };
}

/** « Je le note » from the bookshop: on one's list (« Ma liste »), the fiche made if the club doesn't have it. */
export async function shopNoteAction(answer: { recoId: string | null; isbn: string; title: string; creator: string | null }): Promise<{ ok: true; recoId: string } | { ok: false; message: string }> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const isbn = normalizeIsbn(answer?.isbn);
  const title = typeof answer?.title === "string" ? answer.title.trim().slice(0, 300) : "";
  if (!isbn || !title) return { ok: false, message: "Ce livre ne se note pas : ajoute-le à la main." };
  const me = session.member.id;
  let id = typeof answer.recoId === "string" && (await getReco(answer.recoId)) ? answer.recoId : null;
  if (!id) {
    const creator = typeof answer.creator === "string" ? answer.creator.slice(0, 300) : null;
    id = await createWork(me, { shelf: guessShelf(title, null, isbn), scope: null, title, creator, year: null, link: null, externalRef: `isbn:${isbn}`, isbn });
    const { data } = await bookCover(isbn).catch(() => ({ data: null }));
    const path = data ? await saveRecoCover(id, data) : null;
    if (path) await setCover(id, path);
  }
  const entry = await getEntry(id, me);
  if (!entry?.status && !entry?.owned) await applyReading(id, me, { status: "a-lire" });
  revalidatePath("/bibliotheque");
  return { ok: true, recoId: id };
}
