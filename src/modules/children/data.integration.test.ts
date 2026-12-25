/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * A child's profile: only their parents touch it, they bring the child to a potluck, and a parent and
 * their child are kept apart in a Secret Santa, whichever of them joins first.
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { addDays, today } from "@/core/date";
import { activity, child, childParent, household, householdMember, mealGuest, member, menuEvent, notification, santaEvent, santaParticipant, user } from "@/core/db/schema";
import { deleteMemberCascade } from "@/modules/admin/data/members";
import { claimGuest, createMeal, duplicateMeal, getMeal, getMealView, guestOfMember, listMealsFor, setChildComing } from "@/modules/repas/data/meals";
import { addChildParticipant, addMemberParticipant, createEvent, getEventByCode, getOrgView, listForMember, redoNextYear, removeExclusion } from "@/modules/santa/data/events";
import { addChild, childrenOf, isParent, myChildren, removeChild, updateChild, type ChildInput } from "./data";

describe("a child without an account", () => {
  const users: string[] = [];
  let lea: string;
  let sam: string;
  let noe: string;
  let homeId: string;
  let kid: string;
  const input = (over: Partial<ChildInput> = {}): ChildInput => ({ name: "", kind: "fils", bornOn: "2021-03-02", dietaryTags: ["vegetarien"], dietaryNotes: "noisettes", withIds: [], ...over });

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `enfants-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    users.push(userId);
    return m!.id;
  }

  beforeAll(async () => {
    lea = await someone("Léa");
    sam = await someone("Sam");
    noe = await someone("Noé");
    const [home] = await db.insert(household).values({}).returning();
    homeId = home!.id;
    await db.insert(householdMember).values([lea, sam].map((memberId) => ({ householdId: homeId, memberId })));
  });
  afterAll(async () => {
    const ids = [lea, sam, noe];
    const theirs = db.select({ id: childParent.childId }).from(childParent).where(inArray(childParent.memberId, ids));
    await db.delete(child).where(inArray(child.id, theirs));
    await db.delete(santaEvent).where(inArray(santaEvent.hostMemberId, ids));
    await db.delete(menuEvent).where(inArray(menuEvent.createdById, ids));
    await db.delete(household).where(eq(household.id, homeId));
    await db.delete(notification).where(inArray(notification.memberId, ids));
    await db.delete(activity).where(inArray(activity.actorId, ids));
    await db.delete(member).where(inArray(member.id, ids));
    await db.delete(user).where(inArray(user.id, users));
  });

  it("belongs to both parents, and to nobody from another household", async () => {
    expect(await addChild(lea, input({ withIds: [sam, noe] }))).toEqual({ ok: true });
    const [mine] = await myChildren(lea);
    kid = mine!.id;
    expect(mine!.label).toBe("Le fils de Léa et Sam");
    expect(await isParent(kid, sam)).toBe(true);
    expect(await isParent(kid, noe)).toBe(false);
    expect((await updateChild(kid, noe, input({ name: "Pris" }))).ok).toBe(false);
    expect((await removeChild(kid, noe)).ok).toBe(false);
    // What the others get: an age, never the date of birth.
    expect(JSON.stringify(await childrenOf(sam))).not.toContain("2021-03-02");
  });

  it("comes to a potluck with their parents' word, and nobody else's", async () => {
    const meal = await createMeal(noe, "Noé", { title: "Raclette d'essai", date: addDays(today(), 9), time: "", place: "", note: "", open: true });
    const as = async (memberId: string) => ({ organizer: memberId === noe, guest: await guestOfMember(meal.id, memberId), memberId });
    expect((await setChildComing(meal, await as(noe), kid, true)).ok).toBe(false);
    expect((await setChildComing(meal, await as(sam), kid, true)).ok).toBe(true);

    const forNoe = await getMealView(meal, await as(noe));
    const guest = forNoe.guests.find((g) => g.child !== null)!;
    expect(guest).toMatchObject({ name: "Le fils de Léa et Sam", status: "yes", diet: "noisettes" });
    expect(forNoe.counts).toMatchObject({ vege: 1 });
    // The allergy is for the organizer; another parent of the club doesn't read it.
    const forLea = await getMealView(meal, await as(lea));
    expect(forLea.guests.find((g) => g.child !== null)!.diet).toBeNull();
    expect(forLea.mine).toEqual([{ id: kid, name: "Le fils de Léa et Sam", coming: true }]);
    // Someone on the meal's link can't say « c'est moi » for a child.
    expect((await claimGuest(meal, guest.id)).ok).toBe(false);
    expect((await listMealsFor(lea, false)).some((m) => m.id === meal.id)).toBe(true);

    const again = await duplicateMeal((await getMeal(meal.id))!, addDays(today(), 30));
    const [copy] = await db.select().from(mealGuest).where(and(eq(mealGuest.eventId, again.id), eq(mealGuest.childId, kid)));
    expect(copy?.status).toBeNull();

    expect((await setChildComing(meal, await as(lea), kid, false)).ok).toBe(true);
    expect((await getMealView(meal, await as(noe))).counts.vege).toBe(0);
  });

  it("never draws a parent, whichever joins first, unless the organizer lifts the rule", async () => {
    const event = await createEvent(noe, "Noël des enfants");
    await addMemberParticipant(event, lea);
    expect(await addChildParticipant(event, kid)).toEqual({ ok: true });
    await addMemberParticipant(event, sam);
    await addMemberParticipant(event, noe);
    expect((await addChildParticipant(event, kid)).ok).toBe(false);
    const view = await getOrgView((await getEventByCode(event.code))!);
    expect(view.exclusions).toHaveLength(2);
    expect(view.exclusions.every((r) => r.mutual)).toBe(true);
    const names = view.exclusions.map((r) => [r.fromName, r.toName].find((n) => n !== "Le fils de Léa et Sam")).sort();
    expect(names).toEqual(["Léa", "Sam"]);
    expect(await removeExclusion(event, view.exclusions[0]!.id)).toEqual({ ok: true });

    // A launched draw: the page is on both parents' lists, and the profile can't go.
    await db.update(santaEvent).set({ status: "launched", launchedAt: new Date() }).where(eq(santaEvent.id, event.id));
    for (const parent of [lea, sam]) expect((await listForMember(parent)).participating.filter((p) => p.child).map((p) => p.child)).toEqual(["Le fils de Léa et Sam"]);
    expect((await listForMember(noe)).participating.some((p) => p.child)).toBe(false);
    expect((await removeChild(kid, lea)).ok).toBe(false);

    await db.update(santaEvent).set({ archivedAt: new Date() }).where(eq(santaEvent.id, event.id));
    const next = await redoNextYear((await getEventByCode(event.code))!, noe);
    expect(await db.select().from(santaParticipant).where(and(eq(santaParticipant.eventId, next.id), eq(santaParticipant.childId, kid)))).toHaveLength(1);
  });

  it("takes their new first name along, and leaves what's to come when the profile goes", async () => {
    await updateChild(kid, sam, input({ name: "Milo", withIds: [lea] }));
    expect((await db.select().from(santaParticipant).where(eq(santaParticipant.childId, kid))).every((p) => p.name === "Milo")).toBe(true);
    expect(await removeChild(kid, lea)).toEqual({ ok: true });
    expect(await childrenOf(sam)).toEqual([]);
    // The finished Secret Santa keeps the name; the one being prepared, and the potlucks to come, don't.
    const events = await db.select({ id: santaEvent.id }).from(santaEvent).where(eq(santaEvent.hostMemberId, noe));
    expect((await db.select().from(santaParticipant).where(inArray(santaParticipant.eventId, events.map((e) => e.id)))).filter((p) => p.name === "Milo")).toHaveLength(1);
    const meals = await db.select({ id: menuEvent.id }).from(menuEvent).where(eq(menuEvent.createdById, noe));
    expect((await db.select().from(mealGuest).where(inArray(mealGuest.eventId, meals.map((m) => m.id)))).some((g) => g.name === "Milo")).toBe(false);
  });

  it("goes with the last parent's account, not with the first", async () => {
    const [mum, dad] = [await someone("Ana"), await someone("Luc")];
    const [row] = await db.insert(child).values({ name: "Petit" }).returning();
    await db.insert(childParent).values([mum, dad].map((memberId) => ({ childId: row!.id, memberId })));
    await deleteMemberCascade(mum);
    expect(await db.select().from(child).where(eq(child.id, row!.id))).toHaveLength(1);
    await deleteMemberCascade(dad);
    expect(await db.select().from(child).where(eq(child.id, row!.id))).toHaveLength(0);
  });
});
