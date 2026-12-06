"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/core/auth/admin";
import { createDonCategory, deleteDonCategory } from "@/modules/dons/data/categories";

const nameSchema = z.string().trim().min(1, "Donne un nom à la catégorie.").max(60);

export type CreateCategoryState = { status: "idle" } | { status: "error"; message: string };

export async function createDonCategoryAction(
  _prevState: CreateCategoryState,
  formData: FormData,
): Promise<CreateCategoryState> {
  await requireAdmin();

  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Nom invalide." };
  }

  try {
    await createDonCategory(parsed.data);
  } catch {
    return { status: "error", message: "Cette catégorie existe déjà." };
  }

  revalidatePath("/admin/dons");
  revalidatePath("/dons");
  revalidatePath("/dons/new");
  return { status: "idle" };
}

export async function deleteDonCategoryAction(id: string): Promise<{ ok: true } | { ok: false; message: string }> {
  await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Cette catégorie n'existe plus." };
  const r = await deleteDonCategory(id);
  if (!r.ok) return { ok: false, message: `${r.listings} annonce${r.listings > 1 ? "s y sont rangées" : " y est rangée"} : change${r.listings > 1 ? "-les" : "-la"} de catégorie, ou supprime${r.listings > 1 ? "-les" : "-la"} d'abord.` };
  revalidatePath("/admin/dons");
  revalidatePath("/dons");
  revalidatePath("/dons/new");
  return { ok: true };
}
