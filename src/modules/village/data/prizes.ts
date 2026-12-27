import { asc, count, eq, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { arcadeScore, householdMember, member, memberAchievement, villageMember } from "@/core/db/schema";
import { GAMES } from "@/modules/arcade/domain/games";
import { haveSword } from "./souvenirs";
import { featsFrom, prizeKey, PRIZES, type Progress } from "../domain/prizes";

/** Who shares this member's home in the village, and its id. */
export async function homeOf(memberId: string): Promise<{ id: string; members: string[] } | null> {
  const [mine] = await db
    .select({ ownHouse: villageMember.ownHouse, householdId: householdMember.householdId })
    .from(member)
    .leftJoin(villageMember, eq(villageMember.memberId, member.id))
    .leftJoin(householdMember, eq(householdMember.memberId, member.id))
    .where(eq(member.id, memberId));
  if (!mine) return null;
  if (!mine.householdId || mine.ownHouse) return { id: memberId, members: [memberId] };
  return { id: mine.householdId, members: await underTheRoof(mine.householdId) };
}
async function underTheRoof(householdId: string): Promise<string[]> {
  const all = await db
    .select({ id: householdMember.memberId, ownHouse: villageMember.ownHouse })
    .from(householdMember)
    .leftJoin(villageMember, eq(villageMember.memberId, householdMember.memberId))
    .where(eq(householdMember.householdId, householdId));
  return all.filter((m) => !m.ownHouse).map((m) => m.id);
}
/** A home has the id of its household, or of the only member there. */
export async function membersOf(homeId: string): Promise<string[]> {
  const [alone] = await db.select({ id: member.id }).from(member).where(eq(member.id, homeId));
  return alone ? [alone.id] : underTheRoof(homeId);
}

export async function progressOf(members: string[]): Promise<Progress> {
  const low = new Set<string>(GAMES.filter((g) => g.better === "low").map((g) => g.id));
  const [scores, badges, swords] = await Promise.all([
    db.select({ game: arcadeScore.game, memberId: arcadeScore.memberId, score: arcadeScore.score }).from(arcadeScore).orderBy(asc(arcadeScore.createdAt)),
    db.select({ id: memberAchievement.memberId, n: count() }).from(memberAchievement).where(inArray(memberAchievement.memberId, members)).groupBy(memberAchievement.memberId),
    haveSword(members),
  ]);
  const feats = featsFrom(
    scores.filter((s) => GAMES.some((g) => g.id === s.game)),
    (game) => low.has(game),
  );
  const each = members.map((id) => ({ ...(feats.get(id) ?? { crowns: [], podiums: [], games: [] }), badges: badges.find((b) => b.id === id)?.n ?? 0, sword: swords.has(id) }));
  return Object.fromEntries(PRIZES.map((p) => [prizeKey(p.where, p.k), Math.min(p.of, Math.max(0, ...each.map((f) => p.done(f))))]));
}
