import { and, asc, count, eq, isNull } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, villageChest, villageChestOpened } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { GIFTS, grantedBy, type Chest } from "../domain/chests";
import { hearsOfIt, villageMode } from "./access";

export interface SentChest extends Chest {
  sentAt: Date;
  withdrawn: boolean;
}
export async function sentChests(): Promise<SentChest[]> {
  const rows = await db.select().from(villageChest).orderBy(asc(villageChest.sentAt));
  return rows.map((r) => ({ id: r.id, title: r.title, text: r.text, pieces: r.pieces, sentAt: r.sentAt, withdrawn: !!r.withdrawnAt }));
}
/** What each member has opened. */
export async function openedBy(): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  for (const r of await db.select({ memberId: villageChestOpened.memberId, chest: villageChestOpened.chest }).from(villageChestOpened)) out.set(r.memberId, [...(out.get(r.memberId) ?? []), r.chest]);
  return out;
}
/** What one of these people has opened is for their whole home. */
export const givenTo = (members: string[], opened: Map<string, string[]>, sent: Chest[]) => grantedBy(members.flatMap((id) => opened.get(id) ?? []), sent);

export const markOpened = (memberId: string, chests: string[]) => db.insert(villageChestOpened).values(chests.map((chest) => ({ memberId, chest }))).onConflictDoNothing();

/** For the admin page: each one sent, and by how many it was opened. */
export async function chestsForAdmin(): Promise<(SentChest & { opened: number })[]> {
  const [sent, counts] = await Promise.all([sentChests(), db.select({ chest: villageChestOpened.chest, n: count() }).from(villageChestOpened).groupBy(villageChestOpened.chest)]);
  return sent.map((c) => ({ ...c, opened: counts.find((r) => r.chest === c.id)?.n ?? 0 })).reverse();
}
/** What is drawn and that nobody has been offered yet. */
export const giftsLeft = (sent: SentChest[]) => GIFTS.filter((k) => !sent.some((c) => !c.withdrawn && c.pieces.includes(k)));

/** To every door. While the village is being tried, only the admins who are in hear of it: the others will find it on the opening day. */
export async function sendChest(chest: Omit<Chest, "id">, by: string): Promise<number | null> {
  const left = giftsLeft(await sentChests());
  const pieces = [...new Set(chest.pieces)].filter((k) => left.includes(k));
  if (!pieces.length) return null;
  await db.insert(villageChest).values({ title: chest.title, text: chest.text, pieces, sentBy: by });
  const mode = await villageMode();
  if (mode === "closed") return 0;
  const all = await db.select({ id: member.id, role: member.role }).from(member).where(mode === "open" ? undefined : eq(member.role, "admin"));
  const hears = await Promise.all(all.map(hearsOfIt));
  const people = all.filter((_, i) => hears[i]);
  const told = await Promise.allSettled(people.map((p) => createNotification({ memberId: p.id, kind: "village.chest", payload: { title: chest.title } })));
  return told.filter((r) => r.status === "fulfilled").length;
}
export const updateChest = (id: string, title: string, text: string) => db.update(villageChest).set({ title, text }).where(eq(villageChest.id, id));
export const withdrawChest = (id: string) => db.update(villageChest).set({ withdrawnAt: new Date() }).where(and(eq(villageChest.id, id), isNull(villageChest.withdrawnAt)));
