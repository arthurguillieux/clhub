"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { inArray } from "drizzle-orm";
import { homeIds } from "@/modules/household/data";
import { getSession } from "@/core/auth/session";
import { logActivity } from "@/core/activity";
import { allow } from "@/core/net/rateLimit";
import { flash } from "@/core/ui/flash";
import { db } from "@/core/db/client";
import { item } from "@/core/db/schema";
import { createItem } from "@/modules/pretotheque/data/items";
import { garageThing } from "@/modules/pretotheque/garage";
import { fold } from "@/modules/recos/domain/shelves";

export type GarageState = { status: "idle" } | { status: "error"; message: string };

/**
 * The things ticked on the garage tour, into the Prêtothèque at once: their category, what a
 * borrower should know, « bon état »; photos and details later. One line in the club's news.
 */
export async function garageTourAction(names: unknown): Promise<GarageState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  if (!Array.isArray(names) || names.length === 0) return { status: "error", message: "Coche au moins un objet." };
  if (!allow(`garage:${session.member.id}`, 5, 60 * 60_000)) return { status: "error", message: "Doucement : réessaie dans un moment." };
  const me = session.member.id;
  const mine = new Set((await db.select({ name: item.name }).from(item).where(inArray(item.ownerId, await homeIds(me)))).map((r) => fold(r.name)));
  const things = [...new Set(names.filter((n): n is string => typeof n === "string"))]
    .map(garageThing)
    .filter((t): t is NonNullable<typeof t> => !!t && !mine.has(fold(t.name)))
    .slice(0, 120);
  if (!things.length) return { status: "error", message: "Tout ça est déjà dans ta Prêtothèque." };

  for (const t of things) {
    await createItem(me, {
      name: t.name,
      description: null,
      category: t.category,
      brand: null,
      model: null,
      productUrl: null,
      priceCents: null,
      replacementValueCents: null,
      condition: "bon",
      accessories: null,
      consumables: t.consumables ?? null,
      safetyNotes: t.safetyNotes ?? null,
      pickupLocation: null,
      pickupNotes: null,
      autoApprove: false,
      maxLoanDays: t.maxLoanDays ?? null,
      bufferDays: 0,
    });
  }
  await logActivity({ section: "pretotheque", kind: "items.garage", actorId: me, subjectRef: `member:${me}`, payload: { count: things.length, names: things.slice(0, 4).map((t) => t.name) } });
  revalidatePath("/pretotheque");
  await flash(`${things.length} objet${things.length > 1 ? "s" : ""} dans la Prêtothèque : ajoute leurs photos quand tu veux`);
  redirect("/pretotheque/mine");
}
