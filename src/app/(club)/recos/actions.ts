"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { logActivity } from "@/core/activity";
import { createNotification } from "@/core/notifications";
import { allow } from "@/core/net/rateLimit";
import { saveRecoCover } from "@/core/storage/recoCover";
import { flash } from "@/core/ui/flash";
import { catalogueCreator, describeLink, downloadCover, searchCatalogues } from "@/modules/recos/data/lookup";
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
  recoTitle,
  removeVoice,
  setCover,
  setTop,
  setWish,
  updateFiche,
  type RecoFiche,
} from "@/modules/recos/data/recos";
import type { Candidate } from "@/modules/recos/domain/lookup";
import { SHELF_IDS, isScopeOf, looksLikeUrl, SCOPES, type RecoScope } from "@/modules/recos/domain/shelves";

const shelfSchema = z.enum(SHELF_IDS);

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

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const httpLink = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .nullable()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || (z.url().safeParse(v).success && /^https?:\/\//i.test(v)), "Ce lien n'a pas l'air d'une adresse internet (elle commence par https://).");

const ficheSchema = z.object({
  shelf: shelfSchema,
  scope: optionalText(20),
  title: z.string().trim().min(1, "Donne le titre.").max(300),
  creator: optionalText(300),
  year: z.coerce
    .number()
    .int()
    .min(1000, "Cette année n'a pas l'air juste.")
    .max(2200, "Cette année n'a pas l'air juste.")
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  link: httpLink,
  note: optionalText(2000),
});

function readFiche(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : null;
  };
  const parsed = ficheSchema.safeParse({
    shelf: get("shelf"),
    scope: get("scope"),
    title: get("title"),
    creator: get("creator"),
    year: get("year") || null,
    link: get("link"),
    note: get("note"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." } as const;
  const { shelf, scope, ...rest } = parsed.data;
  // A shelf that mixes kinds needs one; the others have none.
  const kinds = SCOPES[shelf];
  const cleanScope: RecoScope | null = kinds ? (isScopeOf(shelf, scope) ? scope : kinds[0]!.id) : null;
  return { data: { shelf, scope: cleanScope, ...rest } } as const;
}

/** The cover: a photo from the member's device first, else the catalogue's picture they chose. */
async function coverFrom(recoId: string, formData: FormData): Promise<string | null> {
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > 15_000_000) return null;
    return saveRecoCover(recoId, Buffer.from(await photo.arrayBuffer()));
  }
  const url = formData.get("imageUrl");
  const fallback = formData.get("imageFallback");
  if (typeof url === "string" && /^https:\/\//i.test(url) && z.url().safeParse(url).success) {
    const data = await downloadCover(url, typeof fallback === "string" && /^https:\/\//i.test(fallback) ? fallback : null);
    return data ? saveRecoCover(recoId, data) : null;
  }
  return null;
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
    await flash(result === "added" ? "Déjà dans la bibliothèque : ta reco s'y ajoute" : "Tu le recommandais déjà : ton mot est à jour");
    redirect(`/recos/${same}`);
  }

  const id = await createReco(session.member.id, fiche, note);
  const cover = await coverFrom(id, formData);
  if (cover) await setCover(id, cover);
  await logActivity({ section: "recos", kind: "reco.added", actorId: session.member.id, subjectRef: `reco:${id}`, payload: { title: fiche.title, shelf: fiche.shelf } });
  revalidatePath("/recos");
  await flash("Reco ajoutée à la bibliothèque");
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
  const result = await addVoice(recoId, session.member.id, note.data);
  if (result === "added") {
    await tell(recoId, session.member.id, "reco.voice", { title, by: session.user.name });
    const shelf = (await getReco(recoId))?.shelf;
    await logActivity({ section: "recos", kind: "reco.voice", actorId: session.member.id, subjectRef: `reco:${recoId}`, payload: { title, shelf } });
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
    await flash("Reco retirée de la bibliothèque");
    redirect("/recos");
  }
  revalidatePath(`/recos/${recoId}`);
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

