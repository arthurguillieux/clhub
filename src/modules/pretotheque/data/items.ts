import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { booking, item, itemUnit, member, shelfEntry, user, type Item } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { deleteItemCascade } from "@/modules/admin/data/items";
import { today } from "@/core/date";
import { isTheirs } from "@/modules/household/data";

const COMBINING_DIACRITICS = /[̀-ͯ]/g;

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(COMBINING_DIACRITICS, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-+|-+$)/g, "") || "objet"
  );
}

async function uniqueSlug(base: string): Promise<string> {
  let candidate = base;
  let suffix = 1;
  // Small, bounded table — a loop is simpler and clearer than a clever query.
  while (await db.query.item.findFirst({ where: (i, { eq }) => eq(i.slug, candidate) })) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

export interface ItemInput {
  name: string;
  description: string | null;
  category: string;
  brand: string | null;
  model: string | null;
  productUrl: string | null;
  priceCents: number | null;
  replacementValueCents: number | null;
  condition: string;
  accessories: string | null;
  consumables: string | null;
  safetyNotes: string | null;
  pickupLocation: string | null;
  pickupNotes: string | null;
  autoApprove: boolean;
  maxLoanDays: number | null;
  bufferDays: number;
}

/** Every item starts with exactly one unit (ADR-004) — owners add more from the item page if they have several copies. */
export async function createItem(ownerId: string, input: ItemInput): Promise<Item> {
  const slug = await uniqueSlug(slugify(input.name));
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(item)
      .values({ ...input, ownerId, slug })
      .returning();
    if (!created) {
      throw new Error("Failed to create item");
    }
    await tx.insert(itemUnit).values({ itemId: created.id });
    return created;
  });
}

export async function setItemPhoto(itemId: string, photoPath: string): Promise<void> {
  await db.update(item).set({ photoPath, updatedAt: new Date() }).where(eq(item.id, itemId));
}

/** Never touches the slug — existing links (and any QR label printed back when the club made them) must keep working after a rename. */
export async function updateItem(itemId: string, input: ItemInput): Promise<Item> {
  const [updated] = await db
    .update(item)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(item.id, itemId))
    .returning();
  if (!updated) {
    throw new Error("Failed to update item");
  }
  return updated;
}

export async function getItemBySlug(slug: string): Promise<Item | undefined> {
  return db.query.item.findFirst({ where: (i, { eq }) => eq(i.slug, slug) });
}

export interface ItemWithOwner extends Item {
  ownerName: string;
}

function withOwnerName() {
  return db
    .select({ item, ownerName: user.name })
    .from(item)
    .innerJoin(member, eq(member.id, item.ownerId))
    .innerJoin(user, eq(user.id, member.userId));
}

export async function getItemWithOwnerBySlug(slug: string): Promise<ItemWithOwner | undefined> {
  const [row] = await withOwnerName().where(eq(item.slug, slug)).limit(1);
  return row ? { ...row.item, ownerName: row.ownerName } : undefined;
}

export async function listItems(filters?: {
  category?: string;
  ownerIds?: string[];
  status?: string;
}): Promise<ItemWithOwner[]> {
  const conditions = [];
  if (filters?.category) conditions.push(eq(item.category, filters.category));
  if (filters?.ownerIds) conditions.push(inArray(item.ownerId, filters.ownerIds));
  if (filters?.status) conditions.push(eq(item.status, filters.status));

  const rows = await withOwnerName()
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(item.createdAt));

  return rows.map((row) => ({ ...row.item, ownerName: row.ownerName }));
}

export type RetireResult = { ok: true; cancelled: number } | { ok: false; reason: "not-found" | "forbidden" | "on-loan" };

/**
 * « Retirer de la Prêtothèque »: the owner, someone they live with or an admin takes an object out of the catalogue. Its
 * history stays. Refused while it is out on loan; the reservations still to come are cancelled and
 * their borrowers told; a work lent from the Bibliothèque stays « chez moi » there, no longer lent.
 */
export async function retireItem(itemId: string, memberId: string, isAdmin: boolean): Promise<RetireResult> {
  const [row] = await db.select().from(item).where(eq(item.id, itemId)).limit(1);
  if (!row) return { ok: false, reason: "not-found" };
  if (!isAdmin && !(await isTheirs(row.ownerId, memberId))) return { ok: false, reason: "forbidden" };
  const open = await db
    .select()
    .from(booking)
    .where(and(eq(booking.itemId, itemId), inArray(booking.status, ["pending", "approved", "active"]), gte(booking.endDate, today())));
  if (open.some((b) => b.status === "active")) return { ok: false, reason: "on-loan" };
  // An active loan whose date has passed is still out: never retire under it.
  const [late] = await db.select({ id: booking.id }).from(booking).where(and(eq(booking.itemId, itemId), eq(booking.status, "active"))).limit(1);
  if (late) return { ok: false, reason: "on-loan" };

  await db.transaction(async (tx) => {
    if (open.length) await tx.update(booking).set({ status: "cancelled", updatedAt: new Date() }).where(inArray(booking.id, open.map((b) => b.id)));
    await tx.update(item).set({ status: "retired", updatedAt: new Date() }).where(eq(item.id, itemId));
    await tx.update(shelfEntry).set({ itemId: null }).where(eq(shelfEntry.itemId, itemId));
  });
  for (const b of open) {
    if (b.borrowerId === row.ownerId || b.borrowerId === memberId) continue;
    await createNotification({ memberId: b.borrowerId, kind: "booking.owner-cancelled", entityRef: `booking:${b.id}`, payload: { itemName: row.name, reason: "retired" } });
  }
  return { ok: true, cancelled: open.length };
}

/** The owner changed their mind: back in the catalogue. */
export async function restoreItem(itemId: string, memberId: string, isAdmin: boolean): Promise<boolean> {
  const [row] = await db.select({ ownerId: item.ownerId, status: item.status }).from(item).where(eq(item.id, itemId)).limit(1);
  if (!row || row.status !== "retired" || (!isAdmin && !(await isTheirs(row.ownerId, memberId)))) return false;
  await db.update(item).set({ status: "available", updatedAt: new Date() }).where(eq(item.id, itemId));
  return true;
}

/** The owner (or someone they live with) deletes for good a thing added by mistake: possible while nobody has borrowed it or asked to. Otherwise it's retired, its history kept. */
export async function deleteOwnItem(itemId: string, memberId: string): Promise<{ ok: true; name: string } | { ok: false; reason: "not-yours" | "lent" }> {
  const [row] = await db.select().from(item).where(eq(item.id, itemId)).limit(1);
  if (!row || !(await isTheirs(row.ownerId, memberId))) return { ok: false, reason: "not-yours" };
  if (await everBooked(itemId)) return { ok: false, reason: "lent" };
  await deleteItemCascade(itemId);
  return { ok: true, name: row.name };
}

/** Somebody borrowed it or has asked to (refused and cancelled requests don't count). */
export async function everBooked(itemId: string): Promise<boolean> {
  return (await db.$count(booking, and(eq(booking.itemId, itemId), inArray(booking.status, ["pending", "approved", "active", "returned"])))) > 0;
}
