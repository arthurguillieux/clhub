"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { today } from "@/core/date";
import { DIETARY_TAGS } from "@/core/dietaryTags";
import { CHILD_LIMITS, addChild, removeChild, updateChild } from "@/modules/children/data";

/** `values` isn't needed: the form keeps what was typed, its fields are controlled. */
export type ChildState = { ok: true } | { ok: false; error: string };

const schema = z.object({
  name: z.string().trim().max(CHILD_LIMITS.name, "Prénom trop long."),
  kind: z.enum(["fille", "fils", ""]),
  bornOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date de naissance invalide.")
    .nullable(),
  dietaryTags: z.array(z.enum(DIETARY_TAGS)).max(DIETARY_TAGS.length),
  dietaryNotes: z.string().trim().max(CHILD_LIMITS.notes, "Précisions trop longues."),
  withIds: z.array(z.string().uuid()).max(10),
});

const done = () => {
  revalidatePath("/settings/foyer");
  revalidatePath("/repas", "layout");
  revalidatePath("/membres", "layout");
};

/** A new child, or changes to one of mine. */
export async function saveChildAction(childId: string | null, input: unknown): Promise<ChildState> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Tu dois être connecté." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };
  if (parsed.data.bornOn && (Number.isNaN(Date.parse(parsed.data.bornOn)) || parsed.data.bornOn > today())) return { ok: false, error: "Vérifie sa date de naissance." };
  if (childId !== null && !z.string().uuid().safeParse(childId).success) return { ok: false, error: "Profil introuvable." };
  const result = childId ? await updateChild(childId, session.member.id, parsed.data) : await addChild(session.member.id, parsed.data);
  if (result.ok) done();
  return result;
}

export async function removeChildAction(childId: string): Promise<ChildState> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Tu dois être connecté." };
  if (!z.string().uuid().safeParse(childId).success) return { ok: false, error: "Profil introuvable." };
  const result = await removeChild(childId, session.member.id);
  if (result.ok) done();
  return result;
}
