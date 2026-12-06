import { and, asc, eq, gte, inArray, ne } from "drizzle-orm";
import { db } from "@/core/db/client";
import { booking, helpItem, helpOffer, helpRequest, item, member, user, type HelpRequest } from "@/core/db/schema";
import { addDays, today } from "@/core/date";
import { createNotification } from "@/core/notifications";
import { afterRemoval } from "@/core/notifications/removed";
import { homeIds } from "@/modules/household/data";
import { notifyHome } from "@/modules/household/notify";
import { createBookingRequest } from "@/modules/pretotheque/data/bookings";
import { answers, askText, parseThings, whenLabel, type OfferHow } from "./domain/ask";

export interface HelpInput {
  title: string;
  description: string | null;
  startsOn: string;
  endsOn: string | null;
  place: string | null;
  things: string[];
  peopleNeeded: number | null;
  peopleWhen: string | null;
  peopleTasks: string | null;
}

const nameOf = async (memberId: string) => (await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, memberId)).limit(1))[0]?.name ?? "Quelqu'un";

/** The fiche, and a call to the whole club: one notification each, the same heading whatever is needed. */
export async function createHelpRequest(requesterId: string, input: HelpInput): Promise<string> {
  const [row] = await db
    .insert(helpRequest)
    .values({
      requesterId,
      title: input.title,
      description: input.description,
      startsOn: input.startsOn,
      endsOn: input.endsOn && input.endsOn > input.startsOn ? input.endsOn : null,
      place: input.place,
      peopleNeeded: input.peopleNeeded,
      peopleWhen: input.peopleWhen,
      peopleTasks: input.peopleTasks,
    })
    .returning();
  if (!row) throw new Error("Failed to create help request");
  if (input.things.length) await db.insert(helpItem).values(input.things.map((name, position) => ({ requestId: row.id, name, position })));

  const by = await nameOf(requesterId);
  const text = askText(by, row.title, row.startsOn, row.endsOn, row.peopleNeeded, input.things);
  const others = await db.select({ id: member.id }).from(member).where(ne(member.id, requesterId));
  for (const m of others) {
    try {
      await createNotification({ memberId: m.id, kind: "help.asked", entityRef: `help:${row.id}`, payload: { requestId: row.id, by, title: row.title, text } });
    } catch (error) {
      console.error("Help request notification failed", error);
    }
  }
  return row.id;
}

export interface OfferView {
  id: string;
  memberId: string;
  memberName: string;
  how: OfferHow;
  note: string | null;
  itemId: string | null;
  itemName: string | null;
  itemSlug: string | null;
  picked: boolean;
}

export interface ThingView {
  id: string;
  name: string;
  offers: OfferView[];
  pickedOfferId: string | null;
  bookingId: string | null;
  /** The viewer's own Prêtothèque objects that could answer it. */
  myObjects: { id: string; name: string; slug: string }[];
}

export interface HelpView {
  request: HelpRequest;
  requesterName: string;
  things: ThingView[];
  hands: OfferView[];
}

async function offersOf(requestId: string): Promise<(OfferView & { helpItemId: string | null })[]> {
  const rows = await db
    .select({
      id: helpOffer.id,
      helpItemId: helpOffer.helpItemId,
      memberId: helpOffer.memberId,
      memberName: user.name,
      how: helpOffer.how,
      note: helpOffer.note,
      itemId: helpOffer.itemId,
      itemName: item.name,
      itemSlug: item.slug,
    })
    .from(helpOffer)
    .innerJoin(member, eq(member.id, helpOffer.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .leftJoin(item, eq(item.id, helpOffer.itemId))
    .where(eq(helpOffer.requestId, requestId))
    .orderBy(asc(helpOffer.createdAt));
  const picked = new Set((await db.select({ p: helpItem.pickedOfferId }).from(helpItem).where(eq(helpItem.requestId, requestId))).map((r) => r.p));
  return rows.map((r) => ({ ...r, how: r.how as OfferHow, picked: picked.has(r.id) }));
}

export async function getHelpRequest(id: string, viewerId: string): Promise<HelpView | null> {
  const [request] = await db.select().from(helpRequest).where(eq(helpRequest.id, id)).limit(1);
  if (!request) return null;
  const [items, offers, mine, requesterName] = await Promise.all([
    db.select().from(helpItem).where(eq(helpItem.requestId, id)).orderBy(asc(helpItem.position)),
    offersOf(id),
    db.select({ id: item.id, name: item.name, slug: item.slug }).from(item).where(and(inArray(item.ownerId, await homeIds(viewerId)), eq(item.status, "available"))),
    nameOf(request.requesterId),
  ]);
  return {
    request,
    requesterName,
    things: items.map((t) => ({
      id: t.id,
      name: t.name,
      offers: offers.filter((o) => o.helpItemId === t.id),
      pickedOfferId: t.pickedOfferId,
      bookingId: t.bookingId,
      myObjects: mine.filter((o) => answers(t.name, o.name)),
    })),
    hands: offers.filter((o) => !o.helpItemId),
  };
}

export interface HelpSummary {
  id: string;
  title: string;
  requesterId: string;
  requesterName: string;
  startsOn: string;
  endsOn: string | null;
  status: string;
  things: number;
  thingsFound: number;
  peopleNeeded: number | null;
  hands: number;
  /** The viewer already answered something on it. */
  answered: boolean;
}

/** Open calls (soonest first), then the viewer's own and the recently closed. */
export async function listHelpRequests(viewerId: string): Promise<HelpSummary[]> {
  const since = addDays(today(), -30);
  const rows = await db
    .select({ r: helpRequest, name: user.name })
    .from(helpRequest)
    .innerJoin(member, eq(member.id, helpRequest.requesterId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(gte(helpRequest.startsOn, since))
    .orderBy(asc(helpRequest.startsOn));
  if (!rows.length) return [];
  const ids = rows.map((x) => x.r.id);
  const [items, offers] = await Promise.all([db.select().from(helpItem).where(inArray(helpItem.requestId, ids)), db.select().from(helpOffer).where(inArray(helpOffer.requestId, ids))]);
  return rows.map(({ r, name }) => {
    const its = items.filter((i) => i.requestId === r.id);
    return {
      id: r.id,
      title: r.title,
      requesterId: r.requesterId,
      requesterName: name,
      startsOn: r.startsOn,
      endsOn: r.endsOn,
      status: r.status,
      things: its.length,
      thingsFound: its.filter((i) => i.pickedOfferId).length,
      peopleNeeded: r.peopleNeeded,
      hands: offers.filter((o) => o.requestId === r.id && !o.helpItemId).length,
      answered: offers.some((o) => o.requestId === r.id && o.memberId === viewerId),
    };
  });
}

type OfferResult = { ok: true } | { ok: false; message: string };

/** « J'ai ça » on a thing: with one of my Prêtothèque objects, outside it, or through a friend or a parent. */
export async function offerThing(memberId: string, helpItemId: string, input: { how: "have" | "find"; itemId: string | null; note: string | null }): Promise<OfferResult> {
  const [thing] = await db.select().from(helpItem).where(eq(helpItem.id, helpItemId)).limit(1);
  if (!thing) return { ok: false, message: "Cette demande n'existe plus." };
  const [request] = await db.select().from(helpRequest).where(eq(helpRequest.id, thing.requestId)).limit(1);
  if (!request || request.status !== "open") return { ok: false, message: "Cette demande est terminée." };
  if (request.requesterId === memberId) return { ok: false, message: "C'est ta propre demande." };
  let itemId: string | null = null;
  if (input.how === "have" && input.itemId) {
    const [mine] = await db.select({ id: item.id }).from(item).where(and(eq(item.id, input.itemId), inArray(item.ownerId, await homeIds(memberId)), eq(item.status, "available"))).limit(1);
    itemId = mine?.id ?? null;
  }
  const existing = await db.select({ id: helpOffer.id }).from(helpOffer).where(and(eq(helpOffer.helpItemId, helpItemId), eq(helpOffer.memberId, memberId))).limit(1);
  if (existing[0]) {
    await db.update(helpOffer).set({ how: input.how, itemId, note: input.note }).where(eq(helpOffer.id, existing[0].id));
    return { ok: true };
  }
  await db.insert(helpOffer).values({ requestId: request.id, helpItemId, memberId, itemId, how: input.how, note: input.note });
  const by = await nameOf(memberId);
  await createNotification({
    memberId: request.requesterId,
    kind: "help.offer",
    entityRef: `help:${request.id}`,
    payload: { requestId: request.id, by, title: request.title, text: `🤝 ${by} a ${thing.name.toLowerCase()} pour « ${request.title} »${input.how === "find" ? " (par un ami ou un parent)" : ""}.` },
  });
  return { ok: true };
}

/** « Je viens ». */
export async function offerHands(memberId: string, requestId: string, note: string | null): Promise<OfferResult> {
  const [request] = await db.select().from(helpRequest).where(eq(helpRequest.id, requestId)).limit(1);
  if (!request || request.status !== "open") return { ok: false, message: "Cette demande est terminée." };
  if (request.requesterId === memberId) return { ok: false, message: "C'est ta propre demande." };
  if (!request.peopleNeeded) return { ok: false, message: "Il n'y a pas besoin de bras pour celle-ci." };
  const existing = await db.select({ id: helpOffer.id }).from(helpOffer).where(and(eq(helpOffer.requestId, requestId), eq(helpOffer.memberId, memberId), eq(helpOffer.how, "hands"))).limit(1);
  if (existing[0]) {
    await db.update(helpOffer).set({ note }).where(eq(helpOffer.id, existing[0].id));
    return { ok: true };
  }
  await db.insert(helpOffer).values({ requestId, helpItemId: null, memberId, how: "hands", note });
  const by = await nameOf(memberId);
  await createNotification({
    memberId: request.requesterId,
    kind: "help.offer",
    entityRef: `help:${request.id}`,
    payload: { requestId, by, title: request.title, text: `🤝 ${by} vient te donner un coup de main pour « ${request.title} ».` },
  });
  return { ok: true };
}

/** Taking an answer back — one's own; a pick it was part of is released first. */
export async function withdrawOffer(memberId: string, offerId: string): Promise<boolean> {
  const [offer] = await db.select().from(helpOffer).where(and(eq(helpOffer.id, offerId), eq(helpOffer.memberId, memberId))).limit(1);
  if (!offer) return false;
  const [thing] = offer.helpItemId ? await db.select().from(helpItem).where(eq(helpItem.id, offer.helpItemId)).limit(1) : [];
  if (thing?.pickedOfferId === offerId) await release(thing, null);
  await db.delete(helpOffer).where(eq(helpOffer.id, offerId));
  return true;
}

/** A thing's pick dropped: the loan made for it is cancelled. */
async function release(thing: { id: string; bookingId: string | null }, tell: { name: string; title: string; memberId: string } | null): Promise<void> {
  if (thing.bookingId) await db.update(booking).set({ status: "cancelled", updatedAt: new Date() }).where(and(eq(booking.id, thing.bookingId), inArray(booking.status, ["pending", "approved"])));
  await db.update(helpItem).set({ pickedOfferId: null, bookingId: null }).where(eq(helpItem.id, thing.id));
  if (tell) await createNotification({ memberId: tell.memberId, kind: "help.released", payload: { title: tell.title, thing: tell.name, text: `Pour « ${tell.title} », on n'a finalement plus besoin de ${tell.name.toLowerCase()} de ta part. Merci d'avoir proposé !` } });
}

export type PickResult = { ok: true; booked: boolean } | { ok: false; message: string };

const MESSAGES: Record<string, string> = {
  overlap: "Cet objet est déjà prêté à ces dates : choisis quelqu'un d'autre.",
  "too-long": "Les dates dépassent la durée maximale de prêt de cet objet.",
  "item-unavailable": "Cet objet n'est pas disponible au prêt pour le moment.",
  "invalid-range": "Les dates de la demande ne sont pas valides.",
};

/**
 * The requester picks who brings a thing. An object of the Prêtothèque becomes a loan confirmed at
 * once (the lender already said yes by offering it); a friend's or a parent's is only noted. Whoever
 * was picked before is released and told.
 */
export async function pickOffer(requesterId: string, offerId: string): Promise<PickResult> {
  const [offer] = await db.select().from(helpOffer).where(eq(helpOffer.id, offerId)).limit(1);
  if (!offer?.helpItemId) return { ok: false, message: "Cette proposition n'existe plus." };
  const [request] = await db.select().from(helpRequest).where(eq(helpRequest.id, offer.requestId)).limit(1);
  if (!request || request.requesterId !== requesterId) return { ok: false, message: "Cette demande n'est pas à toi." };
  if (request.status !== "open") return { ok: false, message: "Cette demande est terminée." };
  const [thing] = await db.select().from(helpItem).where(eq(helpItem.id, offer.helpItemId)).limit(1);
  if (!thing) return { ok: false, message: "Cette proposition n'existe plus." };
  if (thing.pickedOfferId === offerId) return { ok: true, booked: !!thing.bookingId };

  const by = await nameOf(requesterId);
  let bookingId: string | null = null;
  if (offer.how === "have" && offer.itemId) {
    const made = await createBookingRequest({
      itemId: offer.itemId,
      borrowerId: requesterId,
      startDate: request.startsOn,
      endDate: request.endsOn ?? request.startsOn,
      message: `Coup de main : ${request.title}`,
      forceApprove: true,
      silent: true,
    });
    if (!made.ok) return { ok: false, message: MESSAGES[made.reason] ?? "Impossible de réserver cet objet pour ces dates." };
    bookingId = made.booking.id;
    const [lent] = await db.select({ name: item.name }).from(item).where(eq(item.id, offer.itemId)).limit(1);
    // Whoever the lender lives with learns that the thing is going out.
    await notifyHome(offer.memberId, { kind: "booking.auto-approved", entityRef: `booking:${bookingId}`, payload: { itemName: lent?.name ?? thing.name, startDate: made.booking.startDate, endDate: made.booking.endDate } }, [offer.memberId, requesterId]);
  }

  if (thing.pickedOfferId) {
    const [previous] = await db.select().from(helpOffer).where(eq(helpOffer.id, thing.pickedOfferId)).limit(1);
    await release(thing, previous ? { name: thing.name, title: request.title, memberId: previous.memberId } : null);
  }
  await db.update(helpItem).set({ pickedOfferId: offerId, bookingId }).where(eq(helpItem.id, thing.id));
  await createNotification({
    memberId: offer.memberId,
    kind: "help.picked",
    entityRef: `help:${request.id}`,
    payload: {
      requestId: request.id,
      title: request.title,
      text: `🤝 ${by} compte sur toi pour ${thing.name.toLowerCase()} (${request.title}, ${whenLabel(request.startsOn, request.endsOn)})${bookingId ? " : c'est réservé dans la Prêtothèque." : "."}`,
    },
  });
  return { ok: true, booked: !!bookingId };
}

/** « C'est bon, merci ! »: the call is over; everyone who answered without being picked is thanked. */
export async function closeHelpRequest(requesterId: string, requestId: string): Promise<boolean> {
  const [request] = await db.select().from(helpRequest).where(and(eq(helpRequest.id, requestId), eq(helpRequest.requesterId, requesterId), eq(helpRequest.status, "open"))).limit(1);
  if (!request) return false;
  await db.update(helpRequest).set({ status: "closed", closedAt: new Date() }).where(eq(helpRequest.id, requestId));
  const picked = new Set((await db.select({ p: helpItem.pickedOfferId }).from(helpItem).where(eq(helpItem.requestId, requestId))).map((r) => r.p));
  const offers = await db.select().from(helpOffer).where(eq(helpOffer.requestId, requestId));
  const by = await nameOf(requesterId);
  const told = new Set<string>();
  for (const o of offers) {
    if (picked.has(o.id) || told.has(o.memberId) || offers.some((x) => x.memberId === o.memberId && picked.has(x.id))) continue;
    told.add(o.memberId);
    await createNotification({ memberId: o.memberId, kind: "help.closed", entityRef: `help:${requestId}`, payload: { requestId, title: request.title, text: `🤝 ${by} a trouvé ce qu'il lui fallait pour « ${request.title} » : merci d'avoir proposé !` } });
  }
  return true;
}

/**
 * Gone for good: whoever asked, or an admin. While the day is still to come, what it had set up comes
 * undone (the loans it confirmed are cancelled) and everyone who had answered is told; afterwards the
 * loans stay as they are.
 */
export async function deleteHelpRequest(memberId: string, requestId: string, isAdmin: boolean): Promise<boolean> {
  const [request] = await db.select().from(helpRequest).where(eq(helpRequest.id, requestId)).limit(1);
  if (!request || (request.requesterId !== memberId && !isAdmin)) return false;
  const ahead = (request.endsOn ?? request.startsOn) >= today();
  const [offers, loans] = await Promise.all([
    db.select({ memberId: helpOffer.memberId }).from(helpOffer).where(eq(helpOffer.requestId, requestId)),
    db.select({ bookingId: helpItem.bookingId }).from(helpItem).where(eq(helpItem.requestId, requestId)),
  ]);
  const booked = loans.flatMap((l) => (l.bookingId ? [l.bookingId] : []));
  await db.transaction(async (tx) => {
    if (ahead && booked.length) await tx.update(booking).set({ status: "cancelled", updatedAt: new Date() }).where(and(inArray(booking.id, booked), inArray(booking.status, ["pending", "approved"])));
    await tx.delete(helpRequest).where(eq(helpRequest.id, requestId));
  });
  await afterRemoval(
    { kinds: "help.", key: "requestId", value: requestId },
    { memberIds: ahead ? offers.map((o) => o.memberId).filter((id) => id !== memberId) : [], text: `🤝 « ${request.title} » (${whenLabel(request.startsOn, request.endsOn)}) est annulé : on n'a plus besoin de toi. Merci d'avoir proposé !` },
  );
  return true;
}

/** The day before: whoever was picked, and whoever comes, hears it once. */
export async function sendHelpReminders(): Promise<number> {
  const tomorrow = addDays(today(), 1);
  const due = await db.select().from(helpRequest).where(and(eq(helpRequest.status, "open"), eq(helpRequest.startsOn, tomorrow)));
  let sent = 0;
  for (const r of due) {
    const picked = new Set((await db.select({ p: helpItem.pickedOfferId }).from(helpItem).where(eq(helpItem.requestId, r.id))).map((x) => x.p));
    const offers = await db.select().from(helpOffer).where(eq(helpOffer.requestId, r.id));
    const targets = new Set(offers.filter((o) => o.how === "hands" || picked.has(o.id)).map((o) => o.memberId));
    const by = await nameOf(r.requesterId);
    for (const memberId of targets) {
      const already = await db.query.notification.findFirst({ where: (n, { and, eq }) => and(eq(n.entityRef, `help:${r.id}`), eq(n.kind, "help.reminder"), eq(n.memberId, memberId)) });
      if (already) continue;
      await createNotification({ memberId, kind: "help.reminder", entityRef: `help:${r.id}`, payload: { requestId: r.id, title: r.title, text: `🤝 Demain, ${by} compte sur toi : ${r.title}${r.place ? ` (${r.place})` : ""}.` } });
      sent += 1;
    }
  }
  return sent;
}

/** What a form sent: trimmed and bounded. */
export function parseHelpForm(form: FormData): { ok: true; input: HelpInput } | { ok: false; message: string } {
  const text = (k: string, max: number) => {
    const v = form.get(k);
    return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
  };
  const title = text("title", 120);
  if (!title) return { ok: false, message: "Dis en quelques mots pour quoi tu as besoin d'un coup de main." };
  const startsOn = text("startsOn", 10);
  if (!startsOn || !/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return { ok: false, message: "Choisis le jour." };
  if (startsOn < today()) return { ok: false, message: "Le jour est déjà passé." };
  const endsRaw = text("endsOn", 10);
  const endsOn = endsRaw && /^\d{4}-\d{2}-\d{2}$/.test(endsRaw) ? endsRaw : null;
  const things = parseThings(typeof form.get("things") === "string" ? (form.get("things") as string) : "");
  const peopleRaw = Number(form.get("peopleNeeded"));
  const peopleNeeded = Number.isInteger(peopleRaw) && peopleRaw > 0 ? Math.min(peopleRaw, 99) : null;
  if (!things.length && !peopleNeeded) return { ok: false, message: "Ajoute du matériel (une ligne par objet) ou le nombre de personnes qu'il te faut." };
  return {
    ok: true,
    input: {
      title,
      description: text("description", 1000),
      startsOn,
      endsOn,
      place: text("place", 120),
      things,
      peopleNeeded,
      peopleWhen: peopleNeeded ? text("peopleWhen", 120) : null,
      peopleTasks: peopleNeeded ? text("peopleTasks", 400) : null,
    },
  };
}

