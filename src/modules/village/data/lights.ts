import { and, asc, eq, gt, isNull, ne, or } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, user, villageLight } from "@/core/db/schema";
import { alias } from "drizzle-orm/pg-core";
import { createNotification } from "@/core/notifications";
import { hearsOfIt } from "./access";

/** On the water of the Source: a light laid there, with a word if one likes, for someone or for everybody. It burns a week. */
export const LIGHT_MAX = 200;
const BURNS_MS = 7 * 86_400_000;
/** As many as are on the water at once, and as many of mine. */
const ON_WATER = 24;
const MINE_MAX = 5;
const UUID = /^[0-9a-f-]{36}$/i;
const clean = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, LIGHT_MAX) : "");
const since = () => new Date(Date.now() - BURNS_MS);

export interface Light {
  id: string;
  by: string;
  mine: boolean;
  /** The member it is for; null: everybody. */
  to: { id: string; name: string } | null;
  forMe: boolean;
  /** What is written on it: read by who laid it, by who it is for, by all when it is for everybody. Null: it isn't for my eyes. */
  text: string | null;
  removable: boolean;
}

export async function lights(me: { id: string; admin: boolean }): Promise<Light[]> {
  const them = alias(member, "them"),
    theirs = alias(user, "theirs");
  const rows = await db
    .select({ id: villageLight.id, byId: villageLight.byMember, by: user.name, toId: villageLight.toMember, to: theirs.name, text: villageLight.text })
    .from(villageLight)
    .innerJoin(member, eq(member.id, villageLight.byMember))
    .innerJoin(user, eq(user.id, member.userId))
    .leftJoin(them, eq(them.id, villageLight.toMember))
    .leftJoin(theirs, eq(theirs.id, them.userId))
    .where(gt(villageLight.createdAt, since()))
    .orderBy(asc(villageLight.createdAt));
  return rows.slice(-ON_WATER).map((l) => {
    const mine = l.byId === me.id,
      forMe = l.toId === me.id,
      open = !l.toId || mine || forMe;
    return { id: l.id, by: l.by, mine, forMe, to: open && l.toId ? { id: l.toId, name: l.to ?? "" } : null, text: open ? l.text : null, removable: mine || (me.admin && !l.toId) };
  });
}

/** « full »: enough of mine are burning already. */
export async function layLight(by: { id: string; name: string }, to: unknown, text: unknown): Promise<"laid" | "full" | "no"> {
  const target = typeof to === "string" && to ? to : null;
  if (target && (!UUID.test(target) || target === by.id)) return "no";
  const [them] = target ? await db.select({ id: member.id, role: member.role }).from(member).where(eq(member.id, target)) : [];
  if (target && (!them || !(await hearsOfIt(them)))) return "no";
  if ((await db.$count(villageLight, and(eq(villageLight.byMember, by.id), gt(villageLight.createdAt, since())))) >= MINE_MAX) return "full";
  await db.insert(villageLight).values({ byMember: by.id, toMember: target, text: clean(text) });
  if (target) await createNotification({ memberId: target, kind: "village.light", payload: { byName: by.name } }).catch((e: unknown) => console.error("village.light:", e)); // the light is there all the same
  return "laid";
}
export async function rewriteLight(id: string, me: string, text: unknown): Promise<boolean> {
  if (!UUID.test(id)) return false;
  return (await db.update(villageLight).set({ text: clean(text) }).where(and(eq(villageLight.id, id), eq(villageLight.byMember, me))).returning({ id: villageLight.id })).length > 0;
}
/** By who laid it; by an admin when it is for everybody. */
export async function putOutLight(id: string, me: { id: string; admin: boolean }): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const may = me.admin ? or(eq(villageLight.byMember, me.id), and(ne(villageLight.byMember, me.id), isNull(villageLight.toMember))) : eq(villageLight.byMember, me.id);
  return (await db.delete(villageLight).where(and(eq(villageLight.id, id), may)).returning({ id: villageLight.id })).length > 0;
}
