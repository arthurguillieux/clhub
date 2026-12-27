/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). The tower of the east: who may go there, and what is kept of its climbs. */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { clubSetting, member, user, villageClimb, villageTower } from "@/core/db/schema";
import { begin, play, type Run } from "../domain/tower";
import { climbOf, climbsOn, dropClimb, records, saveClimb } from "./climbs";
import { east, eastFor, keepEast, saveEast } from "./east";

const { seeing } = vi.hoisted(() => ({ seeing: { asMember: false } }));
vi.mock("@/core/auth/admin", () => ({ isViewingAsMember: async () => seeing.asMember }));

const users: string[] = [];
const ids: string[] = [];
let [lea, sam, nour] = ["", "", ""];
beforeAll(async () => {
  for (const name of ["Léa", "Sam", "Nour"]) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `east-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    ids.push((await db.insert(member).values({ userId, role: name === "Nour" ? "member" : "admin" }).returning())[0]!.id);
  }
  [lea, sam, nour] = ids as [string, string, string];
});
const nobody = () => db.delete(clubSetting).where(eq(clubSetting.key, "village.east"));
afterAll(async () => {
  await nobody();
  await db.delete(member).where(inArray(member.id, ids));
  await db.delete(user).where(inArray(user.id, users));
});

describe("who goes to the tower", () => {
  beforeEach(nobody);
  const [dare, shut] = [{ way: "dare", plaque: "" }, { way: "shut", plaque: "" }];
  it("stops everybody; the admins may go all the same, whether someone keeps it or not", async () => {
    expect([await east(), await eastFor(lea), await eastFor(nour)]).toEqual([null, dare, shut]);
    expect([await keepEast(lea), await keepEast(sam)]).toEqual([true, false]);
    expect([await eastFor(lea), await eastFor(sam), await eastFor(nour)]).toEqual([dare, dare, shut]);
  });
  it("stops its keeper too, while they see the club as a member", async () => {
    await keepEast(lea);
    seeing.asMember = true;
    expect(await eastFor(lea)).toEqual(shut);
    seeing.asMember = false;
  });
  it("lets its keeper, and nobody else, choose who comes and what the stone says", async () => {
    await keepEast(lea);
    expect(await saveEast(sam, { guests: [sam], open: true, plaque: "À moi" })).toBe(false);
    expect(await saveEast(lea, { guests: [nour, randomUUID(), "pas un membre", 3], open: false, plaque: "  Merci !  " })).toBe(true);
    expect(await east()).toEqual({ keeper: lea, guests: [nour], open: false, plaque: "Merci !" });
    expect([await eastFor(sam), await eastFor(nour)]).toEqual([{ way: "dare", plaque: "Merci !" }, { way: "dare", plaque: "Merci !" }]);
    // The stone tells nothing to those who may not stand before it.
    await saveEast(lea, { guests: [], open: false, plaque: "Merci !" });
    expect(await eastFor(nour)).toEqual(shut);
    await saveEast(lea, { guests: [], open: true, plaque: "" });
    expect([await eastFor(sam), await eastFor(nour)]).toEqual([{ way: "open", plaque: "" }, { way: "open", plaque: "" }]);
  });
});

describe("the climbs", () => {
  const DAY = "2001-02-03";
  const over = (day: string | null, score: number, floor = 4): Run => ({ ...begin("maelle", day).run, phase: "over", score, floor });
  const best = async (id: string) => (await records()).find((c) => c.id === id);
  it("keeps one under way, move after move, until it is given up", async () => {
    const { run } = begin("bran", null);
    await saveClimb(lea, run);
    const next = play(run, { t: "arme", i: 0, foe: run.foes[0]!.id })!.run;
    await saveClimb(lea, next);
    expect(await climbOf(lea)).toEqual(next);
    expect(await climbOf(sam)).toBeNull();
    await dropClimb(lea);
    expect(await climbOf(lea)).toBeNull();
  });
  it("keeps the best score of each, for the day and for ever", async () => {
    await saveClimb(lea, begin("maelle", DAY).run);
    await saveClimb(lea, over(DAY, 500));
    expect(await climbOf(lea)).toBeNull();
    await saveClimb(lea, over(DAY, 300, 9));
    await saveClimb(sam, over(DAY, 800));
    expect((await climbsOn(DAY)).map((c) => [c.name, c.score, c.floor, c.hero])).toEqual([["Sam", 800, 4, "maelle"], ["Léa", 500, 4, "maelle"]]);
    await saveClimb(lea, over(null, 900, 7));
    expect((await climbsOn(DAY)).map((c) => c.score)).toEqual([800, 500]);
    expect([(await best(lea))?.score, (await best(sam))?.score]).toEqual([900, 800]);
  });
  it("goes with whoever leaves the club", async () => {
    await saveClimb(nour, begin("bran", null).run);
    await saveClimb(nour, over(null, 10));
    await saveClimb(nour, begin("bran", null).run);
    await db.delete(member).where(eq(member.id, nour));
    expect(await db.select().from(villageClimb).where(eq(villageClimb.memberId, nour))).toEqual([]);
    expect(await db.select().from(villageTower).where(eq(villageTower.memberId, nour))).toEqual([]);
  });
});
