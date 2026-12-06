import { and, eq, inArray, or } from "drizzle-orm";
import { db } from "@/core/db/client";
import { household, householdInvite, householdMember, member, user } from "@/core/db/schema";

export interface Household {
  id: string;
  /** Everyone in it, by name. */
  members: { id: string; name: string }[];
}

/** « Léa et Sam », « Léa, Sam et Noé ». */
export const householdNames = (names: string[]) => (names.length <= 2 ? names.join(" et ") : `${names.slice(0, -1).join(", ")} et ${names.at(-1)}`);

/** The household a member lives in, with the others, or null. */
export async function householdOf(memberId: string): Promise<Household | null> {
  const [mine] = await db.select({ id: householdMember.householdId }).from(householdMember).where(eq(householdMember.memberId, memberId)).limit(1);
  if (!mine) return null;
  const members = await db
    .select({ id: member.id, name: user.name })
    .from(householdMember)
    .innerJoin(member, eq(member.id, householdMember.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(householdMember.householdId, mine.id))
    .orderBy(householdMember.joinedAt);
  return members.length > 1 ? { id: mine.id, members } : null;
}

/** Every household of the club, as member id → the others' ids (for the Bibliothèques' list). */
export async function householdsById(): Promise<Map<string, string[]>> {
  const rows = await db.select({ householdId: householdMember.householdId, memberId: householdMember.memberId }).from(householdMember).orderBy(householdMember.joinedAt);
  const by = new Map<string, string[]>();
  for (const r of rows) by.set(r.householdId, [...(by.get(r.householdId) ?? []), r.memberId]);
  const out = new Map<string, string[]>();
  for (const ids of by.values()) if (ids.length > 1) for (const id of ids) out.set(id, ids);
  return out;
}

/** Everyone under a member's roof, themselves included: whose things are theirs too. */
export const homeIds = async (memberId: string): Promise<string[]> => (await householdOf(memberId))?.members.map((m) => m.id) ?? [memberId];

/** Is this thing theirs: added by them, or by someone they live with? */
export const isTheirs = async (ownerId: string, memberId: string): Promise<boolean> => ownerId === memberId || (await homeIds(ownerId)).includes(memberId);

/** Every household of the club, as member id → everyone in it, by name (to say « chez Léa et Sam »). */
export async function homesByMember(): Promise<Map<string, { id: string; name: string }[]>> {
  const homes = await householdsById();
  if (!homes.size) return new Map();
  const names = new Map((await db.select({ id: member.id, name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(inArray(member.id, [...homes.keys()]))).map((r) => [r.id, r.name]));
  return new Map([...homes].map(([id, ids]) => [id, ids.map((x) => ({ id: x, name: names.get(x) ?? "un membre" }))]));
}

/** The invitations a member sent and received, still waiting. */
export async function pendingInvites(memberId: string) {
  const rows = await db
    .select({ id: householdInvite.id, fromId: householdInvite.fromId, toId: householdInvite.toId, createdAt: householdInvite.createdAt })
    .from(householdInvite)
    .where(or(eq(householdInvite.fromId, memberId), eq(householdInvite.toId, memberId)));
  const ids = [...new Set(rows.flatMap((r) => [r.fromId, r.toId]))];
  const names = ids.length ? await db.select({ id: member.id, name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(inArray(member.id, ids)) : [];
  const nameOf = (id: string) => names.find((n) => n.id === id)?.name ?? "Un membre";
  return {
    sent: rows.filter((r) => r.fromId === memberId).map((r) => ({ id: r.id, to: { id: r.toId, name: nameOf(r.toId) } })),
    received: rows.filter((r) => r.toId === memberId).map((r) => ({ id: r.id, from: { id: r.fromId, name: nameOf(r.fromId) } })),
  };
}

/**
 * « On vit ensemble ? » to another member. Refused when one of them already lives with someone else
 * (the one asking may already have a household: the other joins it).
 */
export async function inviteToHousehold(fromId: string, toId: string): Promise<"sent" | "already" | "taken" | "self"> {
  if (fromId === toId) return "self";
  const [theirs] = await db.select({ id: householdMember.householdId }).from(householdMember).where(eq(householdMember.memberId, toId)).limit(1);
  const [mine] = await db.select({ id: householdMember.householdId }).from(householdMember).where(eq(householdMember.memberId, fromId)).limit(1);
  if (theirs && mine && theirs.id === mine.id) return "already";
  if (theirs) return "taken";
  const inserted = await db.insert(householdInvite).values({ fromId, toId }).onConflictDoNothing().returning({ id: householdInvite.id });
  return inserted.length ? "sent" : "already";
}

/** The yes: into the household of the one who asked (made now if they had none). */
export async function acceptHouseholdInvite(inviteId: string, memberId: string): Promise<{ fromId: string } | null> {
  return db.transaction(async (tx) => {
    const [inv] = await tx.select().from(householdInvite).where(and(eq(householdInvite.id, inviteId), eq(householdInvite.toId, memberId))).limit(1);
    if (!inv) return null;
    const [already] = await tx.select({ id: householdMember.householdId }).from(householdMember).where(eq(householdMember.memberId, memberId)).limit(1);
    if (already) return null;
    let [theirs] = await tx.select({ id: householdMember.householdId }).from(householdMember).where(eq(householdMember.memberId, inv.fromId)).limit(1);
    if (!theirs) {
      const [made] = await tx.insert(household).values({}).returning({ id: household.id });
      await tx.insert(householdMember).values({ householdId: made!.id, memberId: inv.fromId });
      theirs = made!;
    }
    await tx.insert(householdMember).values({ householdId: theirs.id, memberId });
    // Nothing else waits for either of them any more.
    await tx.delete(householdInvite).where(or(eq(householdInvite.toId, memberId), eq(householdInvite.fromId, memberId), eq(householdInvite.toId, inv.fromId)));
    return { fromId: inv.fromId };
  });
}

/** A no, or an invitation taken back: gone either way. */
export async function dropHouseholdInvite(inviteId: string, memberId: string): Promise<boolean> {
  const gone = await db
    .delete(householdInvite)
    .where(and(eq(householdInvite.id, inviteId), or(eq(householdInvite.toId, memberId), eq(householdInvite.fromId, memberId))))
    .returning({ id: householdInvite.id });
  return gone.length > 0;
}

/** Leaving the household: one's own shelves again; the household goes when one is left alone in it. */
export async function leaveHousehold(memberId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [mine] = await tx.delete(householdMember).where(eq(householdMember.memberId, memberId)).returning({ id: householdMember.householdId });
    if (!mine) return false;
    const left = await tx.select({ memberId: householdMember.memberId }).from(householdMember).where(eq(householdMember.householdId, mine.id));
    if (left.length <= 1) await tx.delete(household).where(eq(household.id, mine.id));
    return true;
  });
}
