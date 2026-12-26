/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * A home keeps its plot whoever comes and goes, and its house is only changed by those who live there.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { arcadeScore, household, householdMember, member, user, villageHome } from "@/core/db/schema";
import { addPiece, movePiece, turnHouse } from "../domain/edit";
import { plots } from "../domain/homes";
import { gateOf, lots, PLOT } from "../domain/lots";
import { loadPlan, loadVillage, saveHouse, saveOwnHouse } from "./village";

describe("the plots", () => {
  it("are kept, and the first free one goes to who arrives", () => {
    const { at, changed } = plots(["a", "c", "d"], new Map([["a", 0], ["b", 1], ["c", 2]]));
    expect([...at]).toEqual([["a", 0], ["c", 2], ["d", 1]]);
    expect([...changed]).toEqual([["d", 1]]);
  });
});

describe("a house of the village", () => {
  const users: string[] = [];
  let lea: string;
  let sam: string;
  let noe: string;
  let homeId: string;
  const home = async (me: string) => (await loadVillage(me)).homes.find((h) => h.members.includes(me))!;
  const gate = (plot: number) => gateOf(lots(plot + 1)[plot]!);

  beforeAll(async () => {
    const someone = async (name: string) => {
      const userId = randomUUID();
      await db.insert(user).values({ id: userId, email: `village-${userId}@example.com`, name, emailVerified: true });
      users.push(userId);
      return (await db.insert(member).values({ userId }).returning())[0]!.id;
    };
    [lea, sam, noe] = [await someone("Léa"), await someone("Sam"), await someone("Noé")];
    homeId = (await db.insert(household).values({}).returning())[0]!.id;
    await db.insert(householdMember).values([lea, sam].map((memberId) => ({ householdId: homeId, memberId })));
  });
  afterAll(async () => {
    await db.delete(household).where(eq(household.id, homeId));
    await db.delete(member).where(inArray(member.id, [lea, sam, noe]));
    await db.delete(user).where(inArray(user.id, users));
  });

  it("keeps its plot while others arrive and several visitors look at once", async () => {
    const { plot } = await home(lea);
    const more: string[] = [];
    try {
      for (let n = 0; n < 4; n++) {
        const looking = [loadVillage(lea), loadVillage(noe)];
        const userId = randomUUID();
        more.push(userId);
        await db.insert(user).values({ id: userId, email: `village-${userId}@example.com`, name: "Nour", emailVerified: true });
        await db.insert(member).values({ userId });
        const seen = await Promise.all([...looking, loadVillage(sam), loadVillage(lea), loadVillage(noe)]);
        for (const v of seen) expect(v.homes.find((h) => h.id === homeId)!.plot).toBe(plot);
      }
      const rows = await db.select({ plot: villageHome.plot }).from(villageHome).where(eq(villageHome.id, homeId));
      expect(rows).toEqual([{ plot }]);
    } finally {
      await db.delete(member).where(inArray(member.userId, more));
      await db.delete(user).where(inArray(user.id, more));
    }
  }, 20_000);

  it("is saved by those who live there, and by nobody else", async () => {
    const before = await home(lea);
    expect(before).toMatchObject({ id: homeId, members: [lea, sam], rev: 0 });
    const turned = turnHouse(before.house, gate(before.plot))!.house;
    expect(await saveHouse(noe, homeId, turned, 0)).toBe("refused");
    expect(await saveHouse(lea, homeId, { ...turned, hx: PLOT - 1 }, 0)).toBe("refused");
    expect(await saveHouse(lea, homeId, turned, 0)).toBe(1);
    // Sam had it open too: told, rather than undoing what Léa did.
    expect(await saveHouse(sam, homeId, before.house, 0)).toBe("stale");
    const after = await home(sam);
    expect(after).toMatchObject({ plot: before.plot, rev: 1 });
    expect(after.house).toEqual(turned);
    const moved = movePiece(after.house, "in", 0, [3, 3], gate(after.plot))!.house;
    expect(await saveHouse(sam, homeId, moved, 1)).toBe(2);
  });

  it("stays on its plot when someone takes a house of their own, and is there when they come back", async () => {
    const [shared, neighbour] = [await home(lea), await home(noe)];
    await saveOwnHouse(sam, true);
    const own = await home(sam);
    expect(own.id).toBe(sam);
    expect([shared.plot, neighbour.plot]).not.toContain(own.plot);
    expect(await home(lea)).toMatchObject({ plot: shared.plot, rev: 2, members: [lea] });
    expect((await home(noe)).plot).toBe(neighbour.plot);
    expect(await saveHouse(sam, homeId, shared.house, 2)).toBe("refused");
    await saveOwnHouse(sam, false);
    expect(await home(sam)).toMatchObject({ id: homeId, plot: shared.plot, rev: 2 });
  });

  it("only takes a prize once someone there has won it", async () => {
    const { house, plot, rev } = await home(lea);
    const withThrone = addPiece(house, "in", "trone", [3, 3], gate(plot))!.house;
    expect(await saveHouse(lea, homeId, withThrone, rev)).toBe("refused");
    // The first score ever of a game takes its crown: here one far above any other.
    await db.insert(arcadeScore).values({ game: "pigeon", memberId: sam, score: 1_000_000 });
    expect(await saveHouse(lea, homeId, withThrone, rev)).toBe(rev + 1);
    // Won for good: it can still be moved around once the score is gone.
    await db.delete(arcadeScore).where(eq(arcadeScore.memberId, sam));
    const again = movePiece(withThrone, "in", withThrone.items.length - 1, [4, 4], gate(plot))!.house;
    expect(await saveHouse(lea, homeId, again, rev + 1)).toBe(rev + 2);
  });

  it("can come from a file, boards given to those who live there", async () => {
    const plan = structuredClone((await home(noe)).house);
    plan.items = [...plan.items.filter((o) => o.k !== "tableau"), { k: "tableau", x: plan.items.find((o) => o.k === "tableau")!.x, y: plan.items.find((o) => o.k === "tableau")!.y, c: 0, r: plan.items.find((o) => o.k === "tableau")!.r, w: "2" }];
    plan.wall = 1;
    expect(await loadPlan(lea, { rooms: "none" })).toBe(false);
    expect(await loadPlan(lea, plan)).toBe(true);
    const { house } = await home(lea);
    expect(house.wall).toBe(1);
    expect(house.items.filter((o) => o.k === "tableau").map((o) => o.w).sort()).toEqual([lea, sam].sort());
  });

  it("goes with its household, and the plot can be taken again", async () => {
    const { plot } = await home(lea);
    await db.delete(household).where(eq(household.id, homeId));
    expect(await db.select().from(villageHome).where(eq(villageHome.id, homeId))).toHaveLength(0);
    const all = (await loadVillage(lea)).homes;
    expect(all.some((h) => h.plot === plot)).toBe(true);
    expect(new Set(all.map((h) => h.plot)).size).toBe(all.length);
  });
});
