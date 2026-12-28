import { and, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, notification, user, villageBottle, villageBottleFound } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { hearsOfIt } from "./access";

/**
 * Bottles in the pond: a word for nobody in particular. Each member fishes a bottle out once, reads it, answers if they
 * like, and it goes back to the water for the next one. Whoever threw it keeps it in sight, changes it or takes it back.
 */
export const BOTTLE_MAX = 300;
/** As many of mine on the water at once. */
const MINE_MAX = 5;
const UUID = /^[0-9a-f-]{36}$/i;
const clean = (s: unknown) => (typeof s === "string" ? s.replace(/[^\S\n]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, BOTTLE_MAX) : "");

export interface Reply {
  by: string;
  text: string;
}
export interface MyBottle {
  id: string;
  text: string;
  signed: boolean;
  /** Somebody has read it. */
  found: boolean;
  replies: Reply[];
}
export interface FoundBottle {
  id: string;
  /** Null: they didn't sign it. */
  by: string | null;
  text: string;
  /** What I answered. */
  reply: string | null;
  removable: boolean;
}
export interface Bottles {
  /** One at least floats that I haven't found. */
  waiting: boolean;
  mine: MyBottle[];
  found: FoundBottle[];
}

const unfound = (me: string) =>
  and(ne(villageBottle.byMember, me), sql`not exists (select 1 from ${villageBottleFound} f where f.bottle_id = ${villageBottle.id} and f.member_id = ${me})`);

export async function bottlesOf(me: { id: string; admin: boolean }): Promise<Bottles> {
  const [mine, replies, readers, found, waiting] = await Promise.all([
    db.select({ id: villageBottle.id, text: villageBottle.text, signed: villageBottle.signed }).from(villageBottle).where(eq(villageBottle.byMember, me.id)).orderBy(desc(villageBottle.createdAt)),
    db
      .select({ bottle: villageBottleFound.bottleId, by: user.name, text: villageBottleFound.reply })
      .from(villageBottleFound)
      .innerJoin(villageBottle, eq(villageBottle.id, villageBottleFound.bottleId))
      .innerJoin(member, eq(member.id, villageBottleFound.memberId))
      .innerJoin(user, eq(user.id, member.userId))
      .where(and(eq(villageBottle.byMember, me.id), isNotNull(villageBottleFound.reply)))
      .orderBy(villageBottleFound.foundAt),
    db.selectDistinct({ bottle: villageBottleFound.bottleId }).from(villageBottleFound).innerJoin(villageBottle, eq(villageBottle.id, villageBottleFound.bottleId)).where(eq(villageBottle.byMember, me.id)),
    db
      .select({ id: villageBottle.id, by: user.name, signed: villageBottle.signed, text: villageBottle.text, reply: villageBottleFound.reply })
      .from(villageBottleFound)
      .innerJoin(villageBottle, eq(villageBottle.id, villageBottleFound.bottleId))
      .innerJoin(member, eq(member.id, villageBottle.byMember))
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(villageBottleFound.memberId, me.id))
      .orderBy(desc(villageBottleFound.foundAt)),
    db.select({ id: villageBottle.id }).from(villageBottle).where(unfound(me.id)).limit(1),
  ]);
  const read = new Set(readers.map((r) => r.bottle));
  return {
    waiting: waiting.length > 0,
    mine: mine.map((b) => ({ ...b, found: read.has(b.id), replies: replies.flatMap((r) => (r.bottle === b.id && r.text ? [{ by: r.by, text: r.text }] : [])) })),
    found: found.map(({ signed, by, ...b }) => ({ ...b, by: signed ? by : null, removable: me.admin })),
  };
}

/** Their answers are under my eyes: the notification has nothing more to say. */
export async function readAnswers(me: string): Promise<void> {
  await db.update(notification).set({ readAt: new Date() }).where(and(eq(notification.memberId, me), eq(notification.kind, "village.bottle"), sql`${notification.readAt} is null`));
}

export async function throwBottle(me: string, text: unknown, signed: unknown): Promise<"thrown" | "full" | "no"> {
  const words = clean(text);
  if (!words) return "no";
  if ((await db.$count(villageBottle, eq(villageBottle.byMember, me))) >= MINE_MAX) return "full";
  await db.insert(villageBottle).values({ byMember: me, text: words, signed: signed !== false });
  return "thrown";
}
export async function rewriteBottle(id: string, me: string, text: unknown, signed: unknown): Promise<boolean> {
  const words = clean(text);
  if (!UUID.test(id) || !words) return false;
  return (await db.update(villageBottle).set({ text: words, signed: signed !== false }).where(and(eq(villageBottle.id, id), eq(villageBottle.byMember, me))).returning({ id: villageBottle.id })).length > 0;
}
/** By who threw it; or by an admin, who has found it. Its answers go with it. */
export async function takeBottle(id: string, me: { id: string; admin: boolean }): Promise<boolean> {
  if (!UUID.test(id)) return false;
  return (await db.delete(villageBottle).where(and(eq(villageBottle.id, id), me.admin ? undefined : eq(villageBottle.byMember, me.id))).returning({ id: villageBottle.id })).length > 0;
}

/** One of those I haven't found yet, whichever comes; null: there is none left for me. */
export async function fishBottle(me: string): Promise<string | null> {
  const [bottle] = await db.select({ id: villageBottle.id }).from(villageBottle).where(unfound(me)).orderBy(sql`random()`).limit(1);
  if (!bottle) return null;
  await db.insert(villageBottleFound).values({ bottleId: bottle.id, memberId: me }).onConflictDoNothing();
  return bottle.id;
}
/** An answer slipped into a bottle I have found; written again as often as one likes, empty: taken out. Its author is told once. */
export async function answerBottle(id: string, me: { id: string; name: string }, text: unknown): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const reply = clean(text) || null,
    mine = and(eq(villageBottleFound.bottleId, id), eq(villageBottleFound.memberId, me.id));
  const [was] = await db
    .select({ reply: villageBottleFound.reply, author: member.id, role: member.role })
    .from(villageBottleFound)
    .innerJoin(villageBottle, eq(villageBottle.id, villageBottleFound.bottleId))
    .innerJoin(member, eq(member.id, villageBottle.byMember))
    .where(mine);
  if (!was) return false;
  await db.update(villageBottleFound).set({ reply }).where(mine);
  if (reply && !was.reply && (await hearsOfIt({ id: was.author, role: was.role }))) await createNotification({ memberId: was.author, kind: "village.bottle", payload: { byName: me.name } }).catch((e: unknown) => console.error("village.bottle:", e)); // the answer is in the bottle all the same
  return true;
}
