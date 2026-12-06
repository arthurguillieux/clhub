/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * « Besoin d'un coup de main ? »: the call to the club, the answers, the pick (a Prêtothèque object
 * becomes a confirmed loan), the thanks, the reminder.
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { addDays, today } from "@/core/date";
import { activity, booking, helpRequest, item, itemUnit, member, notification, user } from "@/core/db/schema";
import { closeHelpRequest, createHelpRequest, getHelpRequest, offerHands, offerThing, pickOffer, sendHelpReminders, withdrawOffer } from "./data";

describe("coup de main", () => {
  const ids = { users: [] as string[], members: [] as string[], requests: [] as string[] };
  let asker: string;
  let lea: string;
  let sam: string;
  let trailer: { itemId: string; unitId: string };
  const d = (n: number) => addDays(today(), n);

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `coup-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    ids.users.push(userId);
    ids.members.push(m!.id);
    return m!.id;
  }
  const noted = (memberId: string, kind: string) => db.select().from(notification).where(and(eq(notification.memberId, memberId), eq(notification.kind, kind)));
  const make = async (when: number, extra: Partial<Parameters<typeof createHelpRequest>[1]> = {}) => {
    const id = await createHelpRequest(asker, { title: "Déménagement", description: null, startsOn: d(when), endsOn: null, place: "Rue des Lilas", things: ["Une remorque", "Des sangles"], peopleNeeded: 2, peopleWhen: null, peopleTasks: null, ...extra });
    ids.requests.push(id);
    return id;
  };

  beforeAll(async () => {
    asker = await someone("Jordan Demandeur");
    lea = await someone("Léa Prêteuse");
    sam = await someone("Sam Ami");
    const [it] = await db.insert(item).values({ slug: `coup-${randomUUID()}`, ownerId: lea, name: "Remorque 750 kg", category: "bricolage" }).returning();
    const [unit] = await db.insert(itemUnit).values({ itemId: it!.id }).returning();
    trailer = { itemId: it!.id, unitId: unit!.id };
  });

  afterAll(async () => {
    // The call goes to the whole club: its notifications too, whoever got them.
    for (const id of ids.requests) await db.delete(notification).where(eq(notification.entityRef, `help:${id}`));
    await db.delete(notification).where(inArray(notification.memberId, ids.members));
    await db.delete(activity).where(inArray(activity.actorId, ids.members));
    await db.delete(booking).where(eq(booking.itemId, trailer.itemId));
    await db.delete(helpRequest).where(inArray(helpRequest.id, ids.requests));
    await db.delete(itemUnit).where(eq(itemUnit.itemId, trailer.itemId));
    await db.delete(item).where(eq(item.id, trailer.itemId));
    await db.delete(member).where(inArray(member.id, ids.members));
    await db.delete(user).where(inArray(user.id, ids.users));
  });

  it("tells every member but the asker, with the same heading whatever is needed", async () => {
    const id = await make(10);
    for (const m of [lea, sam]) {
      const [n] = await noted(m, "help.asked");
      expect(n!.entityRef).toBe(`help:${id}`);
      expect((n!.payload as { text: string }).text).toContain("Jordan Demandeur a besoin d'un coup de main : Déménagement");
      expect((n!.payload as { text: string }).text).toContain("2 personnes · une remorque et des sangles");
    }
    expect(await noted(asker, "help.asked")).toHaveLength(0);
  });

  it("an offer with a Prêtothèque object, once picked, is a confirmed loan; another pick releases it", async () => {
    const id = await make(20);
    const view = await getHelpRequest(id, lea);
    const thing = view!.things.find((t) => t.name === "Une remorque")!;
    expect(thing.myObjects.map((o) => o.name)).toEqual(["Remorque 750 kg"]);
    expect(await offerThing(asker, thing.id, { how: "have", itemId: null, note: null })).toMatchObject({ ok: false });
    expect(await offerThing(lea, thing.id, { how: "have", itemId: trailer.itemId, note: "attelage inclus" })).toEqual({ ok: true });
    expect(await noted(asker, "help.offer")).toHaveLength(1);
    // Someone else's object can't be offered as one's own.
    expect(await offerThing(sam, thing.id, { how: "have", itemId: trailer.itemId, note: null })).toEqual({ ok: true });

    const offers = (await getHelpRequest(id, asker))!.things.find((t) => t.id === thing.id)!.offers;
    const leas = offers.find((o) => o.memberId === lea)!;
    const sams = offers.find((o) => o.memberId === sam)!;
    expect(sams.itemId).toBeNull();

    expect(await pickOffer(lea, leas.id)).toMatchObject({ ok: false }); // not the asker's call... it's Léa's own offer
    expect(await pickOffer(asker, leas.id)).toEqual({ ok: true, booked: true });
    const [loan] = await db.select().from(booking).where(and(eq(booking.itemId, trailer.itemId), eq(booking.borrowerId, asker), eq(booking.startDate, d(20))));
    expect(loan!.status).toBe("approved");
    expect(await noted(lea, "help.picked")).toHaveLength(1);
    expect(await noted(lea, "booking.auto-approved")).toHaveLength(0); // told once, in the call's words

    // Plutôt Sam (no object): Léa's loan is cancelled and she is told.
    expect(await pickOffer(asker, sams.id)).toEqual({ ok: true, booked: false });
    const [after] = await db.select().from(booking).where(eq(booking.id, loan!.id));
    expect(after!.status).toBe("cancelled");
    expect(await noted(lea, "help.released")).toHaveLength(1);
    expect(await noted(sam, "help.picked")).toHaveLength(1);

    // Hands, a friend's, then the thanks.
    expect(await offerHands(lea, id, "plutôt l'après-midi")).toEqual({ ok: true });
    expect(await offerHands(asker, id, null)).toMatchObject({ ok: false });
    expect((await getHelpRequest(id, asker))!.hands).toHaveLength(1);
    expect(await closeHelpRequest(sam, id)).toBe(false);
    expect(await closeHelpRequest(asker, id)).toBe(true);
    expect(await noted(lea, "help.closed")).toHaveLength(1);
    expect(await noted(sam, "help.closed")).toHaveLength(0); // picked: not thanked as « not needed »
    expect(await offerHands(sam, id, null)).toMatchObject({ ok: false }); // closed
  });

  it("refuses a pick that would clash with another loan, and a withdrawn offer frees the thing", async () => {
    await db.insert(booking).values({ itemId: trailer.itemId, unitId: trailer.unitId, borrowerId: sam, startDate: d(30), endDate: d(31), status: "approved" });
    const id = await make(30);
    const thing = (await getHelpRequest(id, lea))!.things.find((t) => t.name === "Une remorque")!;
    await offerThing(lea, thing.id, { how: "have", itemId: trailer.itemId, note: null });
    const offer = (await getHelpRequest(id, asker))!.things[0]!.offers[0]!;
    expect(await pickOffer(asker, offer.id)).toMatchObject({ ok: false, message: expect.stringContaining("déjà prêté") });

    const other = (await getHelpRequest(id, lea))!.things.find((t) => t.name === "Des sangles")!;
    await offerThing(sam, other.id, { how: "find", itemId: null, note: "chez mon père" });
    const sangles = (await getHelpRequest(id, asker))!.things.find((t) => t.id === other.id)!.offers[0]!;
    expect(await pickOffer(asker, sangles.id)).toEqual({ ok: true, booked: false });
    expect(await withdrawOffer(sam, sangles.id)).toBe(true);
    expect((await getHelpRequest(id, asker))!.things.find((t) => t.id === other.id)!.pickedOfferId).toBeNull();
  });

  it("reminds, the day before, who was picked and who comes — once", async () => {
    const id = await make(1);
    const sangles = (await getHelpRequest(id, lea))!.things.find((t) => t.name === "Des sangles")!;
    await offerThing(sam, sangles.id, { how: "find", itemId: null, note: null });
    await pickOffer(asker, (await getHelpRequest(id, asker))!.things.find((t) => t.id === sangles.id)!.offers[0]!.id);
    await offerHands(lea, id, null);
    await sendHelpReminders();
    await sendHelpReminders();
    const reminders = await db.select().from(notification).where(and(eq(notification.entityRef, `help:${id}`), like(notification.kind, "help.reminder")));
    expect(reminders.map((n) => n.memberId).sort()).toEqual([lea, sam].sort());
  });
});
