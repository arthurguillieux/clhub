import { z } from "zod";
import { saveRecoCover } from "@/core/storage/recoCover";
import { downloadCover } from "@/modules/recos/data/lookup";
import { SHELF_IDS, isScopeOf, SCOPES, type RecoScope } from "@/modules/recos/domain/shelves";

/** The fiche of a work, as the Recos' and the Bibliothèque's forms send it. */
export const shelfSchema = z.enum(SHELF_IDS);

export const optionalText = (max: number) =>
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

export function readFiche(formData: FormData) {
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
export async function coverFrom(recoId: string, formData: FormData): Promise<string | null> {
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
