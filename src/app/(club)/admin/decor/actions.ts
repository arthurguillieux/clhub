"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/core/auth/admin";
import { parseMode } from "@/core/decor/decors";
import { saveDecorMode } from "@/core/decor/server";

export async function setDecorAction(mode: string): Promise<void> {
  await requireAdmin();
  await saveDecorMode(parseMode(mode));
  revalidatePath("/", "layout");
}
