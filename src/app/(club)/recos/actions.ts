"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { logActivity } from "@/core/activity";
import { createNotification } from "@/core/notifications";
import { allow } from "@/core/net/rateLimit";
import { flash } from "@/core/ui/flash";
import { catalogueCreator, describeLink, searchCatalogues } from "@/modules/recos/data/lookup";
import { coverFrom, optionalText, readFiche, shelfSchema } from "./fiche";
import { getEntry } from "@/modules/recos/data/library";
import { cleanGenres, hasGenres } from "@/modules/recos/domain/genres";
import {
  addComment,
  addVoice,
  createReco,
  deleteComment,
  deleteReco,
  findSameWork,
  followers,
  getComment,
  getReco,
  moveBookShelf,
  setGenres,
  recoTitle,
  removeVoice,
  setCover,
  setTop,
  setWish,
  updateFiche,
  type RecoFiche,
} from "@/modules/recos/data/recos";
import type { Candidate } from "@/modules/recos/domain/lookup";
import { isBookShelf, isScopeOf, looksLikeUrl, shelfOf, type BookShelfId } from "@/modules/recos/domain/shelves";

/** Suggestions while the member types: the catalogues for words, the page itself for a pasted link. */
export async function lookupRecoAction(shelf: string, scope: string | null, query: string): Promise<Candidate[]> {
  const session = await getSession();
  if (!session) return [];
  const s = shelfSchema.safeParse(shelf);
  const words = query.trim().slice(0, 300);
  if (!s.success || words.length < 2) return [];
  if (!allow(`reco-lookup:${session.member.id}`, 90, 60_000)) return [];
  if (looksLikeUrl(words)) {
    if (!z.url().safeParse(words).success) return [];
    const found = await describeLink(words);
    return found ? [found] : [];
  }
  return searchCatalogues(s.data, isScopeOf(s.data, scope) ? scope : null, words);
}

/** Once a film, a series or a game is picked: who made it (TMDB and RAWG tell it on a second call). */
export async function creatorOfAction(ref: string): Promise<string | null> {
  const session = await getSession();
  if (!session || !/^(tmdb:(movie|tv)|rawg):\d+$/.test(ref)) return null;
  return catalogueCreator(ref);
}

async function tell(recoId: string, actorId: string, kind: "reco.voice" | "reco.comment", payload: Record<string, unknown>) {
  const who = (await followers(recoId)).filter((id) => id !== actorId);
  await Promise.all(who.map((memberId) => createNotification({ memberId, kind, entityRef: `reco:${recoId}`, payload: { recoId, ...payload } })));
}

export type RecoFormState = { status: "idle" } | { status: "error"; message: string };

export async function createRecoAction(_prev: RecoFormState, formData: FormData): Promise<RecoFormState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const read = readFiche(formData);
  if ("error" in read) return { status: "error", message: read.error ?? "Formulaire invalide." };
  const { note, ...rest } = read.data;
  const ref = formData.get("externalRef");
  const fiche: RecoFiche = { ...rest, externalRef: typeof ref === "string" && /^[\w:./@-]{3,300}$/.test(ref) ? ref : null };

  // Already in the library: the member's voice joins it rather than making a twin.
  const same = await findSameWork(fiche);
  if (same) {
    const result = await addVoice(same, session.member.id, note);
    if (result === "added") {
      await tell(same, session.member.id, "reco.voice", { title: fiche.title, by: session.user.name });
      await logActivity({ section: "recos", kind: "reco.voice", actorId: session.member.id, subjectRef: `reco:${same}`, payload: { title: fiche.title, shelf: fiche.shelf } });
    }
    revalidatePath("/recos");
    await flash(result === "added" ? "Déjà dans les recos : la tienne s'y ajoute" : "Tu le recommandais déjà : ton mot est à jour");
    redirect(`/recos/${same}`);
  }

  const id = await createReco(session.member.id, fiche, note);
  const cover = await coverFrom(id, formData);
  if (cover) await setCover(id, cover);
  await logActivity({ section: "recos", kind: "reco.added", actorId: session.member.id, subjectRef: `reco:${id}`, payload: { title: fiche.title, shelf: fiche.shelf } });
  revalidatePath("/recos");
  await flash("Reco ajoutée");
  redirect(`/recos/${id}`);
}

/** The fiche itself (title, picture, link…): whoever added it, or the admin. */
export async function updateRecoAction(recoId: string, _prev: RecoFormState, formData: FormData): Promise<RecoFormState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const current = await getReco(recoId);
  if (!current) return { status: "error", message: "Cette reco n'existe plus." };
  if (current.createdById !== session.member.id && !(await isAdminModeActive())) return { status: "error", message: "Seule la personne qui a ajouté cette reco peut changer sa fiche." };
  const read = readFiche(formData);
  if ("error" in read) return { status: "error", message: read.error ?? "Formulaire invalide." };
  const { note, ...fiche } = read.data;
  await updateFiche(recoId, fiche);
  if (formData.get("removeImage") === "1") await setCover(recoId, null);
  const cover = await coverFrom(recoId, formData);
  if (cover) await setCover(recoId, cover);
  if (current.voices.some((v) => v.memberId === session.member.id)) await addVoice(recoId, session.member.id, note);
  revalidatePath("/recos");
  revalidatePath(`/recos/${recoId}`);
  await flash("Fiche modifiée");
  redirect(`/recos/${recoId}`);
}

export type SmallState = { status: "idle" } | { status: "done" } | { status: "error"; message: string };

/** « Moi aussi » — or changing one's own word. */
export async function voiceAction(recoId: string, _prev: SmallState, formData: FormData): Promise<SmallState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const note = optionalText(2000).safeParse(formData.get("note"));
  if (!note.success) return { status: "error", message: "Ton mot est trop long (2 000 caractères au plus)." };
  const title = await recoTitle(recoId);
  if (!title) return { status: "error", message: "Cette reco n'existe plus." };
  const before = await getReco(recoId);
  const result = await addVoice(recoId, session.member.id, note.data);
  if (result === "added") {
    await tell(recoId, session.member.id, "reco.voice", { title, by: session.user.name });
    // A work only on shelves until now: this is its first reco.
    const first = (before?.voices.length ?? 0) === 0;
    await logActivity({ section: "recos", kind: first ? "reco.added" : "reco.voice", actorId: session.member.id, subjectRef: `reco:${recoId}`, payload: { title, shelf: before?.shelf } });
  }
  revalidatePath("/recos");
  revalidatePath(`/recos/${recoId}`);
  return { status: "done" };
}

export async function removeVoiceAction(recoId: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  const gone = await removeVoice(recoId, session.member.id);
  revalidatePath("/recos");
  if (gone) {
    await flash("Reco retirée");
    redirect("/recos");
  }
  revalidatePath(`/recos/${recoId}`);
}

/** « Ranger en BD » / « Ranger en romans »: the creator, an admin, or anyone who has it on their shelves or recommends it. */
export async function moveShelfAction(recoId: string, to: BookShelfId): Promise<{ ok: true } | { ok: false; message: string }> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (!isBookShelf(to)) return { ok: false, message: "Seuls les livres changent de rayon." };
  const r = await getReco(recoId);
  if (!r) return { ok: false, message: "Cette fiche n'existe plus." };
  const me = session.member.id;
  const mine = r.createdById === me || r.voices.some((v) => v.memberId === me) || !!(await getEntry(recoId, me)) || (await isAdminModeActive());
  if (!mine) return { ok: false, message: "Seuls ceux qui l'ont dans leur bibliothèque peuvent la changer de rayon." };
  const result = await moveBookShelf(recoId, to, true);
  if (result === "twin") return { ok: false, message: `Ce livre est déjà dans le club, rangé en ${shelfOf(to).name} : demande à un admin de réunir les deux fiches.` };
  if (result === "not-a-book") return { ok: false, message: "Seuls les livres changent de rayon." };
  revalidatePath(`/recos/${recoId}`);
  revalidatePath("/recos");
  revalidatePath("/bibliotheque", "layout");
  revalidatePath("/pretotheque");
  return { ok: true };
}

/** « Demander à Léa »: a work she has at home and doesn't lend through the Prêtothèque — she hears of it. */
export async function askToBorrowAction(recoId: string, ownerId: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (ownerId === session.member.id) return { ok: false, message: "C'est déjà chez toi !" };
  if (!allow(`ask:${session.member.id}`, 20, 60 * 60_000)) return { ok: false, message: "Doucement : réessaie dans un moment." };
  const [title, entry] = await Promise.all([recoTitle(recoId), getEntry(recoId, ownerId)]);
  if (!title || !entry?.owned || entry.discreet) return { ok: false, message: "Ce livre n'est plus chez ce membre." };
  await createNotification({ memberId: ownerId, kind: "library.ask", entityRef: `reco:${recoId}`, payload: { recoId, title, by: session.user.name } });
  return { ok: true };
}

/** A work's genres, chosen on its fiche: the same people as for its rayon. */
export async function genresAction(recoId: string, genres: string[]): Promise<{ ok: true } | { ok: false; message: string }> {
  const session = await getSession();
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  const r = await getReco(recoId);
  if (!r || !hasGenres(r.shelf)) return { ok: false, message: "Cette fiche n'a pas de genres." };
  const me = session.member.id;
  const mine = r.createdById === me || r.voices.some((v) => v.memberId === me) || !!(await getEntry(recoId, me)) || (await isAdminModeActive());
  if (!mine) return { ok: false, message: "Seuls ceux qui l'ont dans leur bibliothèque peuvent changer ses genres." };
  await setGenres(recoId, cleanGenres(Array.isArray(genres) ? genres : []));
  revalidatePath(`/recos/${recoId}`);
  revalidatePath("/bibliotheque", "layout");
  return { ok: true };
}

export async function wishAction(recoId: string, wish: boolean): Promise<void> {
  const session = await getSession();
  if (!session) return;
  if (!(await recoTitle(recoId))) return;
  await setWish(recoId, session.member.id, wish);
  revalidatePath("/recos");
  revalidatePath(`/recos/${recoId}`);
}

/** In or out of one's top 3 for this shelf; `replace` makes room in a full one. */
export async function topAction(recoId: string, top: boolean, replace?: string | null): Promise<"done" | "full" | "not-mine"> {
  const session = await getSession();
  if (!session) return "not-mine";
  const result = await setTop(recoId, session.member.id, top, replace ?? null);
  if (result === "done") {
    revalidatePath("/recos");
    revalidatePath(`/recos/${recoId}`);
    revalidatePath(`/membres/${session.member.id}`);
  }
  return result;
}

export async function commentAction(recoId: string, _prev: SmallState, formData: FormData): Promise<SmallState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const body = z.string().trim().min(1, "Écris ton commentaire.").max(2000, "Ton commentaire est trop long (2 000 caractères au plus).").safeParse(formData.get("body"));
  if (!body.success) return { status: "error", message: body.error.issues[0]?.message ?? "Commentaire invalide." };
  const title = await recoTitle(recoId);
  if (!title) return { status: "error", message: "Cette reco n'existe plus." };
  await addComment(recoId, session.member.id, body.data);
  await tell(recoId, session.member.id, "reco.comment", { title, by: session.user.name });
  revalidatePath(`/recos/${recoId}`);
  revalidatePath("/recos");
  return { status: "done" };
}

export async function deleteCommentAction(commentId: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  const c = await getComment(commentId);
  if (!c) return;
  if (c.authorId !== session.member.id && !(await isAdminModeActive())) return;
  await deleteComment(commentId);
  revalidatePath(`/recos/${c.recoId}`);
  revalidatePath("/recos");
}

/** The whole reco, every voice with it: the admin only (each member takes back their own voice). */
export async function deleteRecoAction(recoId: string): Promise<void> {
  if (!(await isAdminModeActive())) return;
  await deleteReco(recoId);
  revalidatePath("/recos");
  await flash("Reco supprimée");
  redirect("/recos");
}

