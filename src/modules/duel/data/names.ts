import { eq, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";

/** Le nom de chacun des membres demandés (ceux qui n'existent pas sont absents). */
export async function namesOf(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const rows = await db.select({ id: member.id, name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(inArray(member.id, ids));
  return new Map(rows.map((r) => [r.id, r.name]));
}
