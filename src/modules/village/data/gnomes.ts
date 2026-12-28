import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { villageGnome } from "@/core/db/schema";
import { cleanCode, cleanGnomeName, MAX_GNOMES } from "../domain/gnomes";
import type { HomeGnome } from "../types";

/** The garden gnomes made by those who live together, the last one first; only whoever made one repaints it. */
export async function gnomesOf(me: string, mates: string[]): Promise<HomeGnome[]> {
  const all = await db.select().from(villageGnome).where(inArray(villageGnome.memberId, mates)).orderBy(asc(villageGnome.createdAt));
  return all.reverse().map((g) => ({ id: g.id, name: g.name, code: cleanCode(g.code), mine: g.memberId === me }));
}
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** A new one out of the kiln, or one of mine painted again (`id`). Null: it has no name, it isn't mine, or I have far too many. */
export async function saveGnome(me: string, name: unknown, code: unknown, id?: unknown): Promise<string | null> {
  const set = { name: cleanGnomeName(name), code: cleanCode(code) };
  if (!set.name) return null;
  if (id !== undefined) {
    if (!isId(id)) return null;
    const [done] = await db.update(villageGnome).set(set).where(and(eq(villageGnome.id, id), eq(villageGnome.memberId, me))).returning({ id: villageGnome.id });
    return done?.id ?? null;
  }
  if ((await db.$count(villageGnome, eq(villageGnome.memberId, me))) >= MAX_GNOMES) return null;
  const [made] = await db.insert(villageGnome).values({ memberId: me, ...set }).returning({ id: villageGnome.id });
  return made!.id;
}
export async function breakGnome(me: string, id: unknown): Promise<void> {
  if (isId(id)) await db.delete(villageGnome).where(and(eq(villageGnome.id, id), eq(villageGnome.memberId, me)));
}
