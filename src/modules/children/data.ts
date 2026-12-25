import { and, asc, eq, gte, inArray, isNull, notExists } from "drizzle-orm";
import { db } from "@/core/db/client";
import { child, childParent, mealGuest, member, menuEvent, santaEvent, santaParticipant, user, type Child } from "@/core/db/schema";
import { today } from "@/core/date";
import type { DietaryTag } from "@/core/dietaryTags";
import { homeIds } from "@/modules/household/data";
import { ageLabel, childName } from "./domain";

export type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

export const CHILD_LIMITS = { perMember: 12, name: 40, notes: 300 };

export interface ChildView {
  id: string;
  /** What to call them: their first name, or « Le fils de Léa et Sam ». */
  label: string;
  /** « 5 ans », or null. Their date of birth never leaves the parents' own page. */
  age: string | null;
  parents: { id: string; name: string }[];
}

async function withParents(rows: Child[]): Promise<(ChildView & { row: Child })[]> {
  if (!rows.length) return [];
  const parents = await db
    .select({ childId: childParent.childId, id: member.id, name: user.name })
    .from(childParent)
    .innerJoin(member, eq(member.id, childParent.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(inArray(childParent.childId, rows.map((r) => r.id)))
    .orderBy(asc(childParent.createdAt), asc(user.name));
  const now = today();
  return rows.map((row) => {
    const theirs = parents.filter((p) => p.childId === row.id).map(({ id, name }) => ({ id, name }));
    return { id: row.id, label: childName(row, theirs.map((p) => p.name)), age: ageLabel(row.bornOn, now), parents: theirs, row };
  });
}

const publicView = ({ id, label, age, parents }: ChildView): ChildView => ({ id, label, age, parents });

/** Every child of the club, for whoever organizes something. */
export async function listChildren(): Promise<ChildView[]> {
  return (await withParents(await db.select().from(child).orderBy(asc(child.createdAt)))).map(publicView).sort((a, b) => a.label.localeCompare(b.label, "fr"));
}

export async function getChild(childId: string): Promise<ChildView | null> {
  const [found] = await withParents(await db.select().from(child).where(eq(child.id, childId)).limit(1));
  return found ? publicView(found) : null;
}

/** The children a member looks after, as the others see them. */
export async function childrenOf(memberId: string): Promise<ChildView[]> {
  return (await myChildren(memberId)).map(publicView);
}

/** The same with everything the parents may change, for their own page. */
export async function myChildren(memberId: string): Promise<(ChildView & { row: Child })[]> {
  const rows = await db.select({ child }).from(child).innerJoin(childParent, eq(childParent.childId, child.id)).where(eq(childParent.memberId, memberId)).orderBy(asc(child.createdAt));
  return withParents(rows.map((r) => r.child));
}

export async function isParent(childId: string, memberId: string): Promise<boolean> {
  const [row] = await db.select({ id: childParent.childId }).from(childParent).where(and(eq(childParent.childId, childId), eq(childParent.memberId, memberId))).limit(1);
  return !!row;
}

/** Whom to write to about a child: their parents. */
export async function parentsToTell(childId: string) {
  return db
    .select({ id: member.id, email: user.email, prefs: member.notifPrefs })
    .from(childParent)
    .innerJoin(member, eq(member.id, childParent.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(childParent.childId, childId));
}

// ───────── The parents' side ─────────

export interface ChildInput {
  name: string;
  kind: "fille" | "fils" | "";
  bornOn: string | null;
  dietaryTags: DietaryTag[];
  dietaryNotes: string;
  /** People of the household who look after them too. */
  withIds: string[];
}

/** Only people one lives with can be made a parent: nobody gets a child by surprise. */
const allowedParents = async (memberId: string, ids: string[]) => {
  const home = await homeIds(memberId);
  return ids.filter((id) => id !== memberId && home.includes(id));
};

const fieldsOf = ({ name, kind, bornOn, dietaryTags, dietaryNotes }: ChildInput) => ({ name, kind, bornOn, dietaryTags, dietaryNotes });

export async function addChild(memberId: string, input: ChildInput): Promise<Result> {
  const mine = await db.select({ id: childParent.childId }).from(childParent).where(eq(childParent.memberId, memberId));
  if (mine.length >= CHILD_LIMITS.perMember) return fail(`${CHILD_LIMITS.perMember} enfants au plus.`);
  const others = await allowedParents(memberId, input.withIds);
  const fields = fieldsOf(input);
  await db.transaction(async (tx) => {
    const [row] = await tx.insert(child).values(fields).returning({ id: child.id });
    await tx.insert(childParent).values([memberId, ...others].map((id) => ({ childId: row!.id, memberId: id })));
  });
  return { ok: true };
}

export async function updateChild(childId: string, memberId: string, input: ChildInput): Promise<Result> {
  if (!(await isParent(childId, memberId))) return fail("Seuls ses parents peuvent modifier ce profil.");
  const before = await getChild(childId);
  const home = await homeIds(memberId);
  const others = await allowedParents(memberId, input.withIds);
  const fields = fieldsOf(input);
  await db.transaction(async (tx) => {
    await tx.update(child).set(fields).where(eq(child.id, childId));
    // Someone who has left the household stays a parent: this page only decides for those who live here.
    const gone = home.filter((id) => id !== memberId && !others.includes(id));
    if (gone.length) await tx.delete(childParent).where(and(eq(childParent.childId, childId), inArray(childParent.memberId, gone)));
    if (others.length) await tx.insert(childParent).values(others.map((id) => ({ childId, memberId: id }))).onConflictDoNothing();
  });
  // Where they went by their former name, they go by the new one; a name an organizer chose stays.
  const after = await getChild(childId);
  if (before && after && before.label !== after.label) {
    await db.update(mealGuest).set({ name: after.label }).where(and(eq(mealGuest.childId, childId), eq(mealGuest.name, before.label)));
    await db.update(santaParticipant).set({ name: after.label }).where(and(eq(santaParticipant.childId, childId), eq(santaParticipant.name, before.label)));
  }
  return { ok: true };
}

/**
 * Taking a child's profile away. Refused while a Secret Santa they were drawn in is running: someone
 * is getting them a present, and someone waits for theirs. They leave what's to come; what's over keeps their name.
 */
export async function removeChild(childId: string, memberId: string): Promise<Result> {
  if (!(await isParent(childId, memberId))) return fail("Seuls ses parents peuvent supprimer ce profil.");
  const running = await db
    .select({ title: santaEvent.title })
    .from(santaParticipant)
    .innerJoin(santaEvent, eq(santaEvent.id, santaParticipant.eventId))
    .where(and(eq(santaParticipant.childId, childId), eq(santaEvent.status, "launched"), isNull(santaEvent.archivedAt)))
    .limit(1);
  if (running[0]) return fail(`Le tirage du Secret Santa « ${running[0].title} » a eu lieu : attends qu'il soit terminé, ou demande à son organisateur.`);
  await db.transaction(async (tx) => {
    const upcoming = tx.select({ id: menuEvent.id }).from(menuEvent).where(gte(menuEvent.eventDate, today()));
    await tx.delete(mealGuest).where(and(eq(mealGuest.childId, childId), inArray(mealGuest.eventId, upcoming)));
    const preparing = tx.select({ id: santaEvent.id }).from(santaEvent).where(eq(santaEvent.status, "preparation"));
    await tx.delete(santaParticipant).where(and(eq(santaParticipant.childId, childId), inArray(santaParticipant.eventId, preparing)));
    await tx.delete(child).where(eq(child.id, childId));
  });
  return { ok: true };
}

/** Children nobody looks after any more, once a member's account is deleted. */
export async function dropOrphans(tx: Pick<typeof db, "delete" | "select"> = db): Promise<void> {
  await tx.delete(child).where(notExists(tx.select({ id: childParent.childId }).from(childParent).where(eq(childParent.childId, child.id))));
}
