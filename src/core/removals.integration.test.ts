/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * What a member adds, they can take away: who may, what goes with it, who is told.
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { addDays, today } from "@/core/date";
import { activity, birthday, birthdayParticipant, booking, donCategory, donListing, helpItem, helpOffer, helpRequest, item, itemComment, itemUnit, maintenanceLog, mealGuest, member, menuEvent, menuResponse, notification, nyeEdition, nyeGuest, project, quiz, quizSoiree, user, wantedInterest, wantedPost } from "@/core/db/schema";
import { removeParticipant } from "@/modules/anniversaire/data";
import { deleteHelpRequest } from "@/modules/coup-de-main/data";
import { deleteDonCategory } from "@/modules/dons/data/categories";
import { deleteEdition, listRemovable, mayDeleteEdition } from "@/modules/nouvel-an/data";
import { deleteComment } from "@/modules/pretotheque/data/comments";
import { deleteOwnItem } from "@/modules/pretotheque/data/items";
import { deleteLogEntry, reportIssue } from "@/modules/pretotheque/data/maintenance";
import { deleteProject } from "@/modules/pretotheque/data/projects";
import { deleteWantedPost } from "@/modules/pretotheque/data/wantedPosts";
import { deleteSoiree } from "@/modules/quiz/data";
import { deleteMeal } from "@/modules/repas/data/meals";

describe("what one adds, one can take away", () => {
  const users: string[] = [];
  const members: string[] = [];
  let lea: string;
  let sam: string;
  let noe: string;
  const soon = addDays(today(), 10);

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `retrait-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    users.push(userId);
    members.push(m!.id);
    return m!.id;
  }
  async function thing(ownerId: string) {
    const [it] = await db.insert(item).values({ slug: `retrait-${randomUUID()}`, ownerId, name: "Échelle", category: "bricolage" }).returning();
    const [unit] = await db.insert(itemUnit).values({ itemId: it!.id }).returning();
    return { id: it!.id, unitId: unit!.id };
  }
  const heard = (memberId: string, kind: string) => db.select().from(notification).where(and(eq(notification.memberId, memberId), eq(notification.kind, kind)));

  beforeAll(async () => {
    lea = await someone("Léa");
    sam = await someone("Sam");
    noe = await someone("Noé");
  });
  afterAll(async () => {
    const mine = db.select({ id: item.id }).from(item).where(inArray(item.ownerId, members));
    await db.delete(notification).where(inArray(notification.memberId, members));
    await db.delete(activity).where(inArray(activity.actorId, members));
    await db.delete(booking).where(inArray(booking.itemId, mine));
    await db.delete(itemComment).where(inArray(itemComment.itemId, mine));
    await db.delete(maintenanceLog).where(inArray(maintenanceLog.itemId, mine));
    await db.delete(itemUnit).where(inArray(itemUnit.itemId, mine));
    await db.delete(item).where(inArray(item.ownerId, members));
    await db.delete(menuEvent).where(inArray(menuEvent.createdById, members));
    await db.delete(birthday).where(inArray(birthday.createdById, members));
    await db.delete(quiz).where(inArray(quiz.authorId, members));
    await db.delete(donListing).where(inArray(donListing.createdById, members));
    await db.delete(donCategory).where(like(donCategory.name, "Retrait %"));
    await db.delete(member).where(inArray(member.id, members));
    await db.delete(user).where(inArray(user.id, users));
  });

  it("a nouvel an: its creator or an admin, and those who were coming are told", async () => {
    const [e] = await db.insert(nyeEdition).values({ code: randomUUID().slice(0, 6).toUpperCase(), hostMemberId: lea, title: "Nouvel an d'essai", startsOn: soon, endsOn: soon }).returning();
    await db.insert(nyeGuest).values([
      { editionId: e!.id, memberId: lea, name: "Léa", token: randomUUID(), answer: "yes" },
      { editionId: e!.id, memberId: sam, name: "Sam", token: randomUUID(), answer: "yes" },
      { editionId: e!.id, memberId: noe, name: "Noé", token: randomUUID(), answer: "no" },
    ]);
    await db.insert(notification).values({ memberId: noe, kind: "nye.invited", payload: { code: e!.code } });
    expect([mayDeleteEdition(e!, lea, false), mayDeleteEdition(e!, sam, false), mayDeleteEdition(e!, sam, true)]).toEqual([true, false, true]);
    expect(await listRemovable(sam, false)).toEqual([]);
    expect((await listRemovable(lea, false))[0]).toMatchObject({ code: e!.code, guests: 3, answered: 3 });
    expect((await listRemovable(sam, true)).some((r) => r.code === e!.code)).toBe(true);

    await deleteEdition(e!, lea);
    expect(await db.select().from(nyeGuest).where(eq(nyeGuest.editionId, e!.id))).toHaveLength(0);
    expect([(await heard(lea, "nye.removed")).length, (await heard(sam, "nye.removed")).length, (await heard(noe, "nye.removed")).length]).toEqual([0, 1, 0]);
    // The invitation would have led nowhere.
    expect(await heard(noe, "nye.invited")).toHaveLength(0);
  });

  it("a potluck, with its guests and the answers of the old menus; nobody is told of a past one", async () => {
    for (const [eventDate, told] of [[soon, 1], [addDays(today(), -3), 1]] as const) {
      const [meal] = await db.insert(menuEvent).values({ createdById: lea, title: "Raclette d'essai", eventDate }).returning();
      await db.insert(mealGuest).values([{ eventId: meal!.id, memberId: lea, name: "Léa" }, { eventId: meal!.id, memberId: sam, name: "Sam" }]);
      await db.insert(menuResponse).values({ eventId: meal!.id, memberId: sam, attending: true });
      await deleteMeal(meal!, lea);
      expect(await db.select().from(menuEvent).where(eq(menuEvent.id, meal!.id))).toHaveLength(0);
      expect(await heard(sam, "meal.removed")).toHaveLength(told);
    }
    expect(await heard(lea, "meal.removed")).toHaveLength(0);
  });

  it("a coup de main: its loan is cancelled and those who answered are told", async () => {
    const ladder = await thing(sam);
    const [loan] = await db.insert(booking).values({ itemId: ladder.id, unitId: ladder.unitId, borrowerId: lea, startDate: soon, endDate: soon, status: "approved" }).returning();
    const [r] = await db.insert(helpRequest).values({ requesterId: lea, title: "Élagage", startsOn: soon }).returning();
    await db.insert(helpItem).values({ requestId: r!.id, name: "Échelle", bookingId: loan!.id });
    await db.insert(helpOffer).values({ requestId: r!.id, memberId: sam, how: "hands" });
    expect(await deleteHelpRequest(noe, r!.id, false)).toBe(false);
    expect(await deleteHelpRequest(lea, r!.id, false)).toBe(true);
    expect((await db.select().from(booking).where(eq(booking.id, loan!.id)))[0]!.status).toBe("cancelled");
    expect(await heard(sam, "help.removed")).toHaveLength(1);
  });

  it("in the Prêtothèque: a comment, a signalement, a recherche, a chantier, a thing never lent", async () => {
    const ladder = await thing(lea);
    const [c] = await db.insert(itemComment).values({ itemId: ladder.id, authorId: sam, body: "Très bien" }).returning();
    const comments = () => db.$count(itemComment, eq(itemComment.itemId, ladder.id));
    await deleteComment(c!.id, ladder.id, noe, false);
    expect(await comments()).toBe(1);
    await deleteComment(c!.id, ladder.id, sam, false);
    expect(await comments()).toBe(0);

    // Two signalements: the object stays out of order until the last one is taken back.
    const status = async () => (await db.select({ s: item.status }).from(item).where(eq(item.id, ladder.id)))[0]!.s;
    await reportIssue(ladder.id, sam, "Barreau cassé");
    await reportIssue(ladder.id, sam, "Pied tordu");
    const log = await db.select().from(maintenanceLog).where(eq(maintenanceLog.itemId, ladder.id));
    expect(await deleteLogEntry(log[0]!.id, noe, false)).toBe(false);
    expect(await deleteLogEntry(log[0]!.id, sam, false)).toBe(true);
    expect(await status()).toBe("broken");
    expect(await deleteLogEntry(log[1]!.id, lea, false)).toBe(true);
    expect(await status()).toBe("available");

    const [post] = await db.insert(wantedPost).values({ requesterId: lea, title: "Un broyeur" }).returning();
    await db.insert(wantedInterest).values({ wantedPostId: post!.id, memberId: sam });
    expect(await deleteWantedPost(post!.id, sam, false)).toBe(false);
    expect(await deleteWantedPost(post!.id, lea, false)).toBe(true);

    const [site] = await db.insert(project).values({ requesterId: sam, name: "Terrasse", startDate: soon, endDate: soon }).returning();
    const [loan] = await db.insert(booking).values({ itemId: ladder.id, unitId: ladder.unitId, borrowerId: sam, startDate: soon, endDate: soon, status: "approved", projectId: site!.id }).returning();
    expect(await deleteProject(site!.id, lea)).toBe(false);
    expect(await deleteProject(site!.id, sam)).toBe(true);
    expect((await db.select().from(booking).where(eq(booking.id, loan!.id)))[0]).toMatchObject({ status: "approved", projectId: null });

    expect(await deleteOwnItem(ladder.id, lea)).toEqual({ ok: false, reason: "lent" });
    const mistake = await thing(lea);
    expect(await deleteOwnItem(mistake.id, sam)).toEqual({ ok: false, reason: "not-yours" });
    expect(await deleteOwnItem(mistake.id, lea)).toEqual({ ok: true, name: "Échelle" });
  });

  it("a dons category, once nothing is filed under it", async () => {
    const [cat] = await db.insert(donCategory).values({ name: `Retrait ${randomUUID()}` }).returning();
    const [don] = await db.insert(donListing).values({ createdById: lea, categoryId: cat!.id, title: "Pull" }).returning();
    expect(await deleteDonCategory(cat!.id)).toEqual({ ok: false, listings: 1 });
    await db.delete(donListing).where(eq(donListing.id, don!.id));
    expect(await deleteDonCategory(cat!.id)).toEqual({ ok: true });
  });

  it("someone invited to a birthday by mistake, by its organiser only, and never once their part is counted", async () => {
    const [b] = await db.insert(birthday).values({ createdById: lea, honoreeName: "Alex", eventDate: soon }).returning();
    await db.insert(birthdayParticipant).values([lea, sam, noe].map((memberId) => ({ birthdayId: b!.id, memberId, answer: "yes" })));
    expect((await removeParticipant(b!.id, sam, noe)).ok).toBe(false);
    expect((await removeParticipant(b!.id, lea, lea)).ok).toBe(false);
    expect((await removeParticipant(b!.id, lea, noe)).ok).toBe(true);
    await db.update(birthday).set({ boughtAt: new Date(), buyerMemberId: lea }).where(eq(birthday.id, b!.id));
    expect((await removeParticipant(b!.id, lea, sam)).ok).toBe(false);
  });

  it("a soirée's results: its host or the quiz's author", async () => {
    const [q] = await db.insert(quiz).values({ authorId: lea, title: "Quiz d'essai" }).returning();
    const soiree = async () => (await db.insert(quizSoiree).values({ quizId: q!.id, hostId: sam, roomCode: "ABCD", results: [] }).returning())[0]!.id;
    const id = await soiree();
    expect(await deleteSoiree(id, noe, false)).toBeNull();
    expect(await deleteSoiree(id, sam, false)).toBe(q!.id);
    expect(await deleteSoiree(await soiree(), lea, false)).toBe(q!.id);
  });
});
