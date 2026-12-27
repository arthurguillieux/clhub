import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, user, villageClimb, villageTower } from "@/core/db/schema";
import { HEROES, readRun, type HeroKey, type Run } from "../domain/tower";

/** The climbs of the tower of the east: the one under way, and the best of each. */
export interface Climb {
  id: string;
  name: string;
  score: number;
  floor: number;
  hero: HeroKey;
}
const heroOf = (v: string): HeroKey => (v in HEROES ? (v as HeroKey) : "bran");

export async function climbOf(me: string): Promise<Run | null> {
  const [row] = await db.select({ run: villageTower.run }).from(villageTower).where(eq(villageTower.memberId, me));
  return readRun(row?.run);
}
/** Kept where it stands. Once it is over, only its score stays, if it is their best. */
export async function saveClimb(me: string, run: Run): Promise<void> {
  if (run.phase !== "over") {
    await db
      .insert(villageTower)
      .values({ memberId: me, run })
      .onConflictDoUpdate({ target: villageTower.memberId, set: { run, updatedAt: new Date() } });
    return;
  }
  const { score, floor, hero } = run,
    values = { memberId: me, day: run.day ?? "", score, floor, hero };
  await db.transaction(async (tx) => {
    await tx
      .insert(villageClimb)
      .values(values)
      .onConflictDoUpdate({ target: [villageClimb.memberId, villageClimb.day], set: { score, floor, hero, at: new Date() }, setWhere: sql`${villageClimb.score} < ${score}` });
    await tx.delete(villageTower).where(eq(villageTower.memberId, me));
  });
}
/** They give up the climb under way: nothing is counted. */
export const dropClimb = (me: string) => db.delete(villageTower).where(eq(villageTower.memberId, me));

const FIELDS = { id: villageClimb.memberId, name: user.name, score: villageClimb.score, floor: villageClimb.floor, hero: villageClimb.hero };
/** Of that day's challenge, the best first. */
export async function climbsOn(day: string): Promise<Climb[]> {
  const rows = await db.select(FIELDS).from(villageClimb).innerJoin(member, eq(member.id, villageClimb.memberId)).innerJoin(user, eq(user.id, member.userId)).where(eq(villageClimb.day, day)).orderBy(desc(villageClimb.score), villageClimb.at).limit(20);
  return rows.map((r) => ({ ...r, hero: heroOf(r.hero) }));
}
/** The best climb of each, whatever the day. */
export async function records(): Promise<Climb[]> {
  const rows = await db.selectDistinctOn([villageClimb.memberId], FIELDS).from(villageClimb).innerJoin(member, eq(member.id, villageClimb.memberId)).innerJoin(user, eq(user.id, member.userId)).orderBy(villageClimb.memberId, desc(villageClimb.score));
  return rows
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
    .map((r) => ({ ...r, hero: heroOf(r.hero) }));
}
