import { randomBytes, randomInt } from "node:crypto";
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import {
  member,
  nyeBed,
  nyeBedRequest,
  nyeCohost,
  nyeCost,
  nyeDish,
  nyeEdition,
  nyeExpense,
  nyeGuest,
  nyeItem,
  nyeList,
  nyeMeal,
  nyeOption,
  nyeTask,
  nyeTaskGuest,
  user,
  type NyeEdition,
  type NyeGuest,
} from "@/core/db/schema";
import { euros } from "@/core/money";
import { sendMail } from "@/core/mail/send";
import { NyeEmail, type NyeLook } from "@/core/mail/templates/NyeEmail";
import { createNotification } from "@/core/notifications";
import { afterRemoval } from "@/core/notifications/removed";
import { today } from "@/core/date";
import { whyNotSent } from "@/core/mail/failure";
import { mailEvents } from "@/core/mail/status";
import { wantsEmail } from "@/core/notifications/preferences";
import { createRecipe } from "@/modules/recipes/data/recipes";
import { dishAsRecipe, dishCost } from "./domain/menus";
import { DIETARY_TAG_LABELS, type DietaryTag } from "@/core/dietaryTags";
import { plain } from "./domain/people";
import { AISLES, isCooked, tidySheet, type Kind, type Scope, type SheetFields } from "./domain/dish";
import { STEPS, follow, type Follow, type Step } from "./domain/follow";
import { defaultInviteText, defaultSubject, forGuest, invitation, ownLines, paragraphs, type InviteLines } from "./domain/invite";
import { whatsappNumber } from "./domain/phone";
import { budget, dinersAtMeal, invitedMeals, eventDays, headcount, itemNeed, type Answer, type Budget, type Headcount, type ItemNeed, type PriceFor, type Rule, type Split } from "./domain/plan";
import { MODULES, STARTING_MODULES, TEMPLATE_COSTS, TEMPLATE_LISTS, TEMPLATE_TASKS, MAIN_MOMENTS, momentRank, placeFor, templateMeals } from "./domain/template";

/*
 * « Nouvel an »: the organizers (the creator and their co-organizers) change everything; a guest —
 * a member, or anyone through their personal link — answers, takes on a mission, notes what they
 * advanced, says « j'ai payé ». Nothing goes to the club's activity feed: it's a private party.
 */

export type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });
const OK: Result = { ok: true };

export const LIMITS = { guests: 80, title: 80, name: 60, text: 2000, short: 200 };
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const appUrl = () => process.env.APP_URL ?? "http://localhost:3000";
const newToken = () => randomBytes(24).toString("base64url");
export const editionPath = (code: string) => `/celebrer/nouvel-an/${code}`;
export const guestLink = (token: string) => `${appUrl()}/nouvel-an/${token}`;
const longDate = (d: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${d}T12:00:00Z`));
/** « du mercredi 31 décembre au jeudi 1er janvier ». */
export const span = (from: string, to: string) => (from === to ? `le ${longDate(from)}` : `du ${longDate(from)} au ${longDate(to)}`).replace(/ 1 /g, " 1er ");

// ───────── Finding an edition, and who may do what ─────────

export async function getEditionByCode(code: string): Promise<NyeEdition | null> {
  if (!/^[A-Z0-9]{6}$/i.test(code)) return null;
  const [e] = await db.select().from(nyeEdition).where(eq(nyeEdition.code, code.toUpperCase())).limit(1);
  return e ?? null;
}

export async function isOrganizer(e: NyeEdition, memberId: string): Promise<boolean> {
  if (e.hostMemberId === memberId) return true;
  const [row] = await db
    .select({ id: nyeCohost.memberId })
    .from(nyeCohost)
    .where(and(eq(nyeCohost.editionId, e.id), eq(nyeCohost.memberId, memberId)))
    .limit(1);
  return !!row;
}

export async function guestOfMember(e: NyeEdition, memberId: string): Promise<NyeGuest | null> {
  const [g] = await db
    .select()
    .from(nyeGuest)
    .where(and(eq(nyeGuest.editionId, e.id), eq(nyeGuest.memberId, memberId)))
    .limit(1);
  return g ?? null;
}

export async function findByToken(token: string): Promise<{ guest: NyeGuest; edition: NyeEdition } | null> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [row] = await db.select({ guest: nyeGuest, edition: nyeEdition }).from(nyeGuest).innerJoin(nyeEdition, eq(nyeEdition.id, nyeGuest.editionId)).where(eq(nyeGuest.token, token)).limit(1);
  return row ?? null;
}

/** The days of one guest: those they are invited for. */
const daysFor = (e: Pick<NyeEdition, "startsOn" | "endsOn">, openDays: string[] | null) => {
  const all = eventDays(e.startsOn, e.endsOn);
  const mine = openDays?.length ? all.filter((d) => openDays.includes(d)) : all;
  return mine.length ? mine : all;
};
/** « du 31 au 1er » for them: a guest never reads the days they aren't asked to. */
const spanFor = (e: Pick<NyeEdition, "startsOn" | "endsOn">, openDays: string[] | null) => {
  const days = daysFor(e, openDays);
  return span(days[0]!, days.at(-1)!);
};

/** Se retrouver › Nouvel an: the editions I organize, and those I'm invited to. */
export async function listForMember(memberId: string) {
  const cohosted = db.select({ id: nyeCohost.editionId }).from(nyeCohost).where(eq(nyeCohost.memberId, memberId));
  const invited = db.select({ id: nyeGuest.editionId }).from(nyeGuest).where(eq(nyeGuest.memberId, memberId));
  const rows = await db
    .select()
    .from(nyeEdition)
    .where(or(eq(nyeEdition.hostMemberId, memberId), inArray(nyeEdition.id, cohosted), inArray(nyeEdition.id, invited)))
    .orderBy(desc(nyeEdition.startsOn));
  const mine = new Set((await db.select({ id: nyeCohost.editionId }).from(nyeCohost).where(eq(nyeCohost.memberId, memberId))).map((r) => r.id));
  const invitedFor = new Map((await db.select({ id: nyeGuest.editionId, open: nyeGuest.openDays }).from(nyeGuest).where(eq(nyeGuest.memberId, memberId))).map((g) => [g.id, g.open]));
  return rows.map((e) => {
    const organizer = e.hostMemberId === memberId || mine.has(e.id);
    const days = daysFor(e, organizer ? null : (invitedFor.get(e.id) ?? null));
    return { code: e.code, title: e.title, startsOn: days[0]!, endsOn: days.at(-1)!, place: e.place, organizer };
  });
}

export async function listClubMembers() {
  return db.select({ id: member.id, name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).orderBy(asc(user.name));
}

// ───────── Creating an edition ─────────

async function newCode(): Promise<string> {
  for (;;) {
    const code = Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
    const [taken] = await db.select({ id: nyeEdition.id }).from(nyeEdition).where(eq(nyeEdition.code, code)).limit(1);
    if (!taken) return code;
  }
}

const shiftDay = (d: string, days: number) => new Date(Date.parse(`${d}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * A new edition: from scratch (the old spreadsheet's lists, missions and meals), or from a previous
 * one (its guests, options, missions, lists, costs and organizers; answers, payments, assignments and
 * expenses start afresh). The creator is a guest who said yes.
 */
export async function createEdition(input: { hostId: string; title: string; startsOn: string; endsOn: string; fromCode: string | null }): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  if (input.endsOn < input.startsOn) return fail("La fin ne peut pas être avant le début.");
  if (eventDays(input.startsOn, input.endsOn).length > 14) return fail("Deux semaines au plus.");
  const from = input.fromCode ? await getEditionByCode(input.fromCode) : null;
  if (input.fromCode && (!from || !(await isOrganizer(from, input.hostId)))) return fail("Cette édition n'est pas à toi.");
  const [host] = await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, input.hostId)).limit(1);
  const code = await newCode();
  const [e] = await db
    .insert(nyeEdition)
    .values({ code, hostMemberId: input.hostId, title: input.title, startsOn: input.startsOn, endsOn: input.endsOn, place: from?.place ?? "", message: from?.message ?? "", paymentInfo: from?.paymentInfo ?? "", placeByNights: from?.placeByNights ?? false, previousEditionId: from?.id ?? null })
    .returning();
  if (!e) return fail("L'édition n'a pas pu être créée.");

  if (!from) {
    await db.insert(nyeGuest).values({ editionId: e.id, memberId: input.hostId, name: host?.name ?? "Moi", token: newToken(), answer: "yes" });
    const meals = templateMeals(e.startsOn, e.endsOn);
    if (meals.length) await db.insert(nyeMeal).values(meals.map((m, n) => ({ editionId: e.id, day: m.day, label: m.label, sort: n })));
    // A new party starts light: missions and lists are suggested, to take or leave. The budget's usual lines wait for the module to be switched on.
    await db.insert(nyeCost).values(TEMPLATE_COSTS.map((c, n) => ({ editionId: e.id, label: c.label, split: c.split, sort: n })));
    await db.update(nyeEdition).set({ modules: STARTING_MODULES }).where(eq(nyeEdition.id, e.id));
    return { ok: true, code };
  }

  // From last year: the same people and the same habits, a year later.
  const shift = Math.round((Date.parse(`${e.startsOn}T12:00:00Z`) - Date.parse(`${from.startsOn}T12:00:00Z`)) / 86_400_000);
  const optionIds = new Map<string, string>();
  for (const o of await db.select().from(nyeOption).where(eq(nyeOption.editionId, from.id)).orderBy(asc(nyeOption.sort))) {
    const [copy] = await db.insert(nyeOption).values({ editionId: e.id, label: o.label, priceCents: o.priceCents, sort: o.sort }).returning({ id: nyeOption.id });
    if (copy) optionIds.set(o.id, copy.id);
  }
  const oldGuests = await db.select().from(nyeGuest).where(eq(nyeGuest.editionId, from.id)).orderBy(asc(nyeGuest.createdAt));
  const guests = oldGuests.some((g) => g.memberId === input.hostId) ? oldGuests : [{ memberId: input.hostId, name: host?.name ?? "Moi", email: null, phone: null, optionId: null, diet: "" } as Pick<NyeGuest, "memberId" | "name" | "email" | "phone" | "optionId" | "diet">, ...oldGuests];
  if (guests.length)
    await db.insert(nyeGuest).values(
      guests.map((g) => ({
        editionId: e.id,
        memberId: g.memberId,
        name: g.name,
        email: g.email,
        phone: g.phone,
        token: newToken(),
        answer: g.memberId === input.hostId ? "yes" : "pending",
        optionId: g.optionId ? (optionIds.get(g.optionId) ?? null) : null,
        diet: g.diet,
      })),
    );
  const meals = await db.select().from(nyeMeal).where(eq(nyeMeal.editionId, from.id)).orderBy(asc(nyeMeal.sort));
  const days = eventDays(e.startsOn, e.endsOn);
  const kept = meals.map((m) => ({ ...m, day: shiftDay(m.day, shift) })).filter((m) => days.includes(m.day));
  const newMeals = kept.length ? kept : templateMeals(e.startsOn, e.endsOn).map((m, n) => ({ ...m, id: null, menu: "", sort: n }));
  const mealIds = new Map<string, string>();
  for (const m of newMeals) {
    const [copy] = await db.insert(nyeMeal).values({ editionId: e.id, day: m.day, label: m.label, menu: m.menu, sort: m.sort }).returning({ id: nyeMeal.id });
    if (copy && m.id) mealIds.set(m.id, copy.id);
  }
  const dishIds = new Map<string, string>();
  const places = await db.select().from(nyeBed).where(and(eq(nyeBed.editionId, from.id), sql`${nyeBed.ownerGuestId} is null`));
  for (const b of places) await db.insert(nyeBed).values({ editionId: e.id, kind: b.kind, label: b.label, qty: b.qty, address: b.address, note: b.note });
  const dishes = mealIds.size ? await db.select().from(nyeDish).where(and(inArray(nyeDish.mealId, [...mealIds.keys()]), sql`${nyeDish.guestId} is null and not ${nyeDish.idea}`)).orderBy(asc(nyeDish.sort), asc(nyeDish.createdAt)) : [];
  for (const d of dishes) {
    const [copy] = await db.insert(nyeDish).values({ mealId: mealIds.get(d.mealId)!, name: d.name, pricing: d.pricing, priceCents: d.priceCents, pricePerPerson: d.pricePerPerson, recipeId: d.recipeId, sort: d.sort, kind: d.kind, amount: d.amount, duration: d.duration, category: d.category, parts: d.parts, needs: d.needs, suits: d.suits, note: d.note, steps: d.steps }).returning({ id: nyeDish.id });
    if (copy) dishIds.set(d.id, copy.id);
  }
  const tasks = await db.select().from(nyeTask).where(eq(nyeTask.editionId, from.id)).orderBy(asc(nyeTask.sort));
  if (tasks.length) await db.insert(nyeTask).values(tasks.map((t) => ({ editionId: e.id, pole: t.pole, title: t.title, due: t.due, note: t.note, menus: t.menus, sort: t.sort })));
  const costs = await db.select().from(nyeCost).where(eq(nyeCost.editionId, from.id)).orderBy(asc(nyeCost.sort));
  if (costs.length) await db.insert(nyeCost).values(costs.map((c) => ({ editionId: e.id, label: c.label, cents: c.cents, split: c.split, sort: c.sort })));
  for (const l of await db.select().from(nyeList).where(eq(nyeList.editionId, from.id)).orderBy(asc(nyeList.sort))) {
    const [list] = await db.insert(nyeList).values({ editionId: e.id, name: l.name, split: l.split, kind: l.kind, sort: l.sort }).returning();
    // An ingredient follows its dish; a dish of a meal that isn't there this year stays behind.
    const items = (await db.select().from(nyeItem).where(eq(nyeItem.listId, l.id)).orderBy(asc(nyeItem.sort))).filter((it) => it.scope === "common" && (!it.dishId || dishIds.has(it.dishId)));
    if (list && items.length)
      await db.insert(nyeItem).values(items.map((it) => ({ listId: list.id, name: it.name, rule: it.rule, ratio: it.ratio, unit: it.unit, perPack: it.perPack, packPriceCents: it.packPriceCents, priceFor: it.priceFor, category: it.category, dishId: it.dishId ? dishIds.get(it.dishId)! : null, sort: it.sort })));
  }
  await db.update(nyeEdition).set({ modules: from.modules }).where(eq(nyeEdition.id, e.id));
  const team = (await db.select({ id: nyeCohost.memberId }).from(nyeCohost).where(eq(nyeCohost.editionId, from.id))).map((c) => c.id);
  for (const id of [...team, from.hostMemberId].filter((id) => id !== input.hostId)) await db.insert(nyeCohost).values({ editionId: e.id, memberId: id }).onConflictDoNothing();
  return { ok: true, code };
}

/** Its creator, or an admin. Not a co-organizer: what everyone filled in goes with it. */
export const mayDeleteEdition = (e: Pick<NyeEdition, "hostMemberId">, memberId: string, admin: boolean) => e.hostMemberId === memberId || admin;

/** Everything goes with it. The members who were coming are told, unless it's over. */
export async function deleteEdition(e: NyeEdition, byId: string): Promise<void> {
  const coming = await db.select({ memberId: nyeGuest.memberId }).from(nyeGuest).where(and(eq(nyeGuest.editionId, e.id), eq(nyeGuest.answer, "yes")));
  await db.delete(nyeEdition).where(eq(nyeEdition.id, e.id));
  await afterRemoval(
    { kinds: "nye.", key: "code", value: e.code },
    { memberIds: e.endsOn >= today() ? coming.flatMap((g) => (g.memberId && g.memberId !== byId ? [g.memberId] : [])) : [], text: `🥂 « ${e.title} » (${span(e.startsOn, e.endsOn)}) a été supprimé du CLHUB.` },
  );
}

export interface RemovableEdition {
  code: string;
  title: string;
  startsOn: string;
  endsOn: string;
  hostName: string;
  /** What would go with it, for the question asked first. */
  guests: number;
  answered: number;
}

/** The editions this member may delete: their own, every one of the club's for an admin. */
export async function listRemovable(memberId: string, admin: boolean): Promise<RemovableEdition[]> {
  return db
    .select({
      code: nyeEdition.code,
      title: nyeEdition.title,
      startsOn: nyeEdition.startsOn,
      endsOn: nyeEdition.endsOn,
      hostName: user.name,
      guests: sql<number>`(select count(*)::int from nye_guest g where g.edition_id = ${nyeEdition.id})`,
      answered: sql<number>`(select count(*)::int from nye_guest g where g.edition_id = ${nyeEdition.id} and g.answer <> 'pending')`,
    })
    .from(nyeEdition)
    .innerJoin(member, eq(member.id, nyeEdition.hostMemberId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(admin ? undefined : eq(nyeEdition.hostMemberId, memberId))
    .orderBy(desc(nyeEdition.startsOn));
}

// ───────── The views ─────────

export interface GuestRow {
  id: string;
  name: string;
  isMember: boolean;
  /** Organizers only: the account, when the name here isn't its name (« Marine » for Kazya). */
  accountName: string | null;
  answer: Answer;
  days: string[] | null;
  /** Organizers: the days this guest may take part in (null: all). */
  openDays: string[] | null;
  /** The meals they come to (null: all of their days'). */
  meals: string[] | null;
  /** The meals they are invited to (ids). */
  invitedTo: string[];
  confirmed: boolean;
  bringNothing: boolean;
  /** Their days, in words. */
  when: string;
  optionId: string | null;
  diet: string;
  note: string;
  /** Organizers only. */
  email: string | null;
  /** Organizers: the number for WhatsApp (their own entry, else the member's profile). */
  phone: string | null;
  token: string | null;
  invited: boolean;
  invitedAt: string | null;
  invitedBy: "mail" | "notif" | "link" | "whatsapp" | null;
  /** A member who turned off the New Year's mails: they only get the notification. */
  mailsOff: boolean;
  mailError: string | null;
  /** Their page was opened, first on that day (organizers only). */
  openedAt: string | null;
  paidDeclared: boolean;
  receivedCents: number;
  reminded: string | null;
}

export interface ItemRow {
  id: string;
  name: string;
  rule: Rule;
  ratio: number;
  unit: string;
  perPack: number;
  packPriceCents: number | null;
  stock: number;
  overridePacks: number | null;
  guestId: string | null;
  bought: boolean;
  priceFor: PriceFor;
  dishId: string | null;
  category: string;
  need: ItemNeed;
}

export interface DishRow {
  id: string;
  mealId: string;
  name: string;
  pricing: "ingredient" | "dish";
  priceCents: number | null;
  pricePerPerson: boolean;
  costCents: number;
  recipeId: string | null;
  guestId: string | null;
  guestName: string | null;
  idea: boolean;
  kind: Kind | "";
  amount: string;
  duration: string;
  category: string;
  parts: number | null;
  needs: string[];
  suits: string[];
  note: string;
  steps: string;
  ingredients: FoodRow[];
}

export interface BedRow {
  id: string;
  kind: "place" | "gear";
  label: string;
  qty: number;
  left: number;
  note: string;
  /** Null when whoever looks may not have it. */
  address: string | null;
  ownerGuestId: string | null;
  ownerName: string | null;
  /** Who answers for it, when someone was named. */
  managerGuestId: string | null;
  managerName: string | null;
  /** Not at the party's venue. */
  elsewhere: boolean;
  /** Theirs to answer: the named person, else whoever offers it (the organizers for their own). */
  mine: boolean;
  mayEdit: boolean;
  myRequest: "asked" | "accepted" | "refused" | null;
  requests: { guestId: string; name: string; status: "asked" | "accepted" | "refused"; note: string }[];
}

/** A line written on a dish or on someone's own shopping list. */
export interface FoodRow {
  id: string;
  name: string;
  ratio: number;
  unit: string;
  rule: Rule;
  scope: Scope;
  category: string;
  units: number;
  priceCents: number | null;
  priceFor: PriceFor;
  bought: boolean;
}

export interface EditionView {
  code: string;
  title: string;
  startsOn: string;
  endsOn: string;
  span: string;
  days: string[];
  place: string;
  message: string;
  paymentInfo: string;
  headcountOverride: number | null;
  placeByNights: boolean;
  /** May fill in the menus: the organizers, and whoever took on that mission. */
  canMenus: boolean;
  /** Looked at by a member: their dishes can go to the club's recipes. */
  canKeep: boolean;
  /** The party is behind: its dishes can go to the recipes. */
  over: boolean;
  requestSentAt: string | null;
  organizer: boolean;
  isHost: boolean;
  /** What this party switched on (see MODULES). */
  modules: string[];
  /** Each one's own shopping (someone may keep theirs to themselves: then only they get it). */
  courses: { guestId: string; name: string; hidden: boolean; items: (FoodRow & { dish: string })[] }[];
  beds: BedRow[];
  /** Organizers: what is still missing, step by step, and who was already reminded. */
  following: (Follow & { people: { id: string; name: string; reachable: boolean; nudgedAt: string | null }[] })[];
  /** Who said they need nothing for the night. */
  sleepSelf: string[];
  /** The days most guests are invited for (null: all); new guests start with these. */
  coreDays: string[] | null;
  /** The meals most guests are invited to (ids). */
  coreMeals: string[];
  /** Organizers: the invitation as they wrote it (empty: the club's words). */
  inviteSubject: string;
  inviteText: string;
  inviteLines: InviteLines;
  hostMemberId: string;
  hostName: string;
  cohosts: { memberId: string; name: string }[];
  options: { id: string; label: string; priceCents: number }[];
  guests: GuestRow[];
  /** `diets`: what some at that table don't eat, without their names (for whoever does the menus). */
  meals: { id: string; day: string; label: string; menu: string; diners: number; diets: string[] }[];
  dishes: DishRow[];
  tasks: { id: string; pole: string; title: string; due: string; status: "todo" | "doing" | "done"; note: string; menus: boolean; guestIds: string[] }[];
  lists: { id: string; name: string; kind: "list" | "menus"; split: Split; moreToBuy: boolean; items: ItemRow[]; totalCents: number }[];
  costs: { id: string; label: string; cents: number; split: Split; moreToBuy: boolean }[];
  expenses: { id: string; guestId: string; label: string; cents: number; planned: boolean; lineKey: string | null; at: string }[];
  headcount: Headcount;
  budget: Budget;
  /** The guest whose page this is (for a guest), with their token for their own actions. */
  me: { guestId: string; token: string } | null;
  /** Organizers: members not invited yet; and which member each member guest is. */
  invitable: { id: string; name: string }[];
  memberIds: Record<string, string>;
}

export async function buildView(e: NyeEdition, viewer: { organizer: boolean; memberId: string | null; guest: NyeGuest | null }): Promise<EditionView> {
  const [host] = await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, e.hostMemberId)).limit(1);
  const cohosts = await db.select({ memberId: nyeCohost.memberId, name: user.name }).from(nyeCohost).innerJoin(member, eq(member.id, nyeCohost.memberId)).innerJoin(user, eq(user.id, member.userId)).where(eq(nyeCohost.editionId, e.id));
  const options = await db.select().from(nyeOption).where(eq(nyeOption.editionId, e.id)).orderBy(asc(nyeOption.sort));
  const rawGuests = await db.select().from(nyeGuest).where(eq(nyeGuest.editionId, e.id)).orderBy(asc(nyeGuest.createdAt));
  // A member who said nothing here eats what their profile says: it is there already, not to be typed again.
  const profiles = await profileDiets(rawGuests.flatMap((g) => (g.memberId && !g.diet.trim() ? [g.memberId] : [])));
  const guests = rawGuests.map((g) => (g.memberId && !g.diet.trim() ? { ...g, diet: profiles.get(g.memberId) ?? "" } : g));
  const meals = await db.select().from(nyeMeal).where(eq(nyeMeal.editionId, e.id)).orderBy(asc(nyeMeal.day), asc(nyeMeal.sort), asc(nyeMeal.id));
  const tasks = await db.select().from(nyeTask).where(eq(nyeTask.editionId, e.id)).orderBy(asc(nyeTask.sort), asc(nyeTask.createdAt));
  const assigned = tasks.length ? await db.select().from(nyeTaskGuest).where(inArray(nyeTaskGuest.taskId, tasks.map((t) => t.id))) : [];
  const allLists = await db.select().from(nyeList).where(eq(nyeList.editionId, e.id)).orderBy(asc(nyeList.sort));
  const allItems = allLists.length ? await db.select().from(nyeItem).where(inArray(nyeItem.listId, allLists.map((l) => l.id))).orderBy(asc(nyeItem.sort)) : [];
  // The shared shopping is what the lists and the budget count; the rest is each one's business.
  const items = allItems.filter((it) => it.scope === "common");
  const dishes = meals.length ? await db.select().from(nyeDish).where(inArray(nyeDish.mealId, meals.map((m) => m.id))).orderBy(asc(nyeDish.sort), asc(nyeDish.createdAt)) : [];
  const costs = await db.select().from(nyeCost).where(eq(nyeCost.editionId, e.id)).orderBy(asc(nyeCost.sort));
  const expenses = await db.select().from(nyeExpense).where(eq(nyeExpense.editionId, e.id)).orderBy(asc(nyeExpense.createdAt));
  // The dishes' shopping is there as long as there are dishes, or money spent on it.
  const lists = allLists.filter((l) => l.kind !== "menus" || dishes.length > 0 || items.some((it) => it.listId === l.id) || expenses.some((x) => x.listId === l.id));

  const days = eventDays(e.startsOn, e.endsOn);
  const hc = headcount(
    guests.map((g) => ({ answer: g.answer as Answer, days: g.days })),
    days,
    meals,
    e.headcountOverride,
  );
  const byMeal = e.modules.includes("presence");
  // Nobody sits at a meal they aren't invited to, whatever was ticked before.
  const presence = guests.map((g) => ({ answer: g.answer as Answer, days: g.days, meals: g.closedMeals?.length ? invitedMeals(meals, null, g.closedMeals).filter((id) => !g.meals || g.meals.includes(id)) : g.meals }));
  const diners = new Map(meals.map((m) => [m.id, dinersAtMeal(presence, days, m, e.headcountOverride, byMeal)]));
  const mealOfDish = new Map(dishes.map((d) => [d.id, d.mealId]));
  const atDish = (id: string | null) => (id ? (diners.get(mealOfDish.get(id) ?? "") ?? 0) : undefined);
  const listRows = lists.map((l) => {
    const rows: ItemRow[] = items
      .filter((it) => it.listId === l.id)
      .map((it) => ({ id: it.id, name: it.name, rule: it.rule as Rule, ratio: it.ratio, unit: it.unit, perPack: it.perPack, packPriceCents: it.packPriceCents, stock: it.stock, overridePacks: it.overridePacks, guestId: it.guestId, bought: it.bought, priceFor: it.priceFor as PriceFor, dishId: it.dishId, category: it.category, need: itemNeed({ rule: it.rule as Rule, ratio: it.ratio, perPack: it.perPack, packPriceCents: it.packPriceCents, stock: it.stock, overridePacks: it.overridePacks, priceFor: it.priceFor as PriceFor, diners: atDish(it.dishId) }, hc) }));
    return { id: l.id, name: l.name, kind: l.kind as "list" | "menus", split: l.split as Split, moreToBuy: l.moreToBuy, items: rows, totalCents: rows.reduce((a, r) => a + (r.dishId ? 0 : (r.need.costCents ?? 0)), 0) };
  });
  // The ingredients count through their dish: its own price, when it has one, replaces theirs.
  const ingredients = listRows.flatMap((l) => l.items).filter((it) => it.dishId);
  const seer = viewer.guest?.id ?? null;
  const guestName = new Map(guests.map((g) => [g.id, g.name]));
  // Someone's hidden shopping reaches nobody else, on their dishes either.
  const hiddenOwners = new Set(guests.filter((g) => g.coursesHidden && g.id !== seer).map((g) => g.id));
  const seen = (it: (typeof allItems)[number]) => it.scope !== "mine" || (!!it.guestId && !hiddenOwners.has(it.guestId));
  const foodRow = (it: (typeof allItems)[number]): FoodRow => ({ id: it.id, name: it.name, ratio: it.ratio, unit: it.unit, rule: it.rule as Rule, scope: it.scope as Scope, category: it.category, units: itemNeed({ rule: it.rule as Rule, ratio: it.ratio, perPack: it.perPack, packPriceCents: it.packPriceCents, stock: it.stock, overridePacks: it.overridePacks, priceFor: it.priceFor as PriceFor, diners: atDish(it.dishId) }, hc).units, priceCents: it.packPriceCents, priceFor: it.priceFor as PriceFor, bought: it.bought });
  const dishRows: DishRow[] = dishes.map((d) => {
    const price = { pricing: d.pricing as "ingredient" | "dish", priceCents: d.priceCents, pricePerPerson: d.pricePerPerson };
    return { id: d.id, mealId: d.mealId, name: d.name, ...price, costCents: dishCost(price, ingredients.filter((i) => i.dishId === d.id), diners.get(d.mealId) ?? 0), recipeId: d.recipeId, guestId: d.guestId, guestName: d.guestId ? (guestName.get(d.guestId) ?? null) : null, idea: d.idea, kind: d.kind as Kind | "", amount: d.amount, duration: d.duration, category: d.category, parts: d.parts, needs: d.needs, suits: d.suits, note: d.note, steps: d.steps, ingredients: allItems.filter((it) => it.dishId === d.id && seen(it)).map(foodRow) };
  });
  const dishName = new Map(dishes.map((d) => [d.id, d.name]));
  const bedRows = await db.select().from(nyeBed).where(eq(nyeBed.editionId, e.id)).orderBy(asc(nyeBed.createdAt));
  const asked = bedRows.length ? await db.select().from(nyeBedRequest).where(inArray(nyeBedRequest.bedId, bedRows.map((b) => b.id))).orderBy(asc(nyeBedRequest.createdAt)) : [];
  const beds: BedRow[] = bedRows.map((b) => {
    const all = asked.filter((r) => r.bedId === b.id);
    const organizers = !b.ownerGuestId && viewer.organizer;
    const offered = !!seer && b.ownerGuestId === seer;
    const managed = !!seer && b.managerGuestId === seer;
    const mine = managed || organizers || (!b.managerGuestId && offered);
    const own = all.find((r) => r.guestId === seer);
    return {
      id: b.id,
      kind: b.kind as BedRow["kind"],
      label: b.label,
      qty: b.qty,
      left: Math.max(0, b.qty - all.filter((r) => r.status === "accepted").length),
      note: b.note,
      address: mine || offered || own?.status === "accepted" ? b.address : null,
      ownerGuestId: b.ownerGuestId,
      ownerName: b.ownerGuestId ? (guestName.get(b.ownerGuestId) ?? null) : null,
      managerGuestId: b.managerGuestId,
      managerName: b.managerGuestId ? (guestName.get(b.managerGuestId) ?? null) : null,
      elsewhere: !!b.ownerGuestId || !!b.address,
      mine,
      mayEdit: mine || offered || viewer.organizer,
      myRequest: (own?.status as BedRow["myRequest"]) ?? null,
      requests: (mine || offered || viewer.organizer ? all : []).map((r) => ({ guestId: r.guestId, name: guestName.get(r.guestId) ?? "?", status: r.status as "asked", note: r.note })),
    };
  });
  const courses = guests
    .filter((g) => !hiddenOwners.has(g.id))
    .map((g) => ({ guestId: g.id, name: g.name, hidden: g.coursesHidden, items: allItems.filter((it) => it.scope === "mine" && it.guestId === g.id).map((it) => ({ ...foodRow(it), dish: it.dishId ? (dishName.get(it.dishId) ?? "") : "" })) }))
    .filter((c) => c.items.length || c.guestId === seer);
  const menusList = listRows.find((l) => l.kind === "menus");
  if (menusList) menusList.totalCents += dishRows.reduce((a, d) => a + d.costCents, 0);
  const lineKey = (x: { costId: string | null; listId: string | null }) => (x.costId ? `cost:${x.costId}` : x.listId ? `list:${x.listId}` : null);
  const b = budget({
    days,
    guests: guests.map((g) => ({ id: g.id, answer: g.answer as Answer, days: g.days, optionId: g.optionId, receivedCents: g.receivedCents })),
    options: options.map((o) => ({ id: o.id, priceCents: o.priceCents })),
    lines: [...costs.map((c) => ({ key: `cost:${c.id}`, label: c.label, estimateCents: c.cents, split: c.split as Split, moreToBuy: c.moreToBuy })), ...listRows.map((l) => ({ key: `list:${l.id}`, label: l.name, estimateCents: l.totalCents, split: l.split, moreToBuy: l.moreToBuy }))],
    expenses: expenses.map((x) => ({ guestId: x.guestId, cents: x.cents, lineKey: lineKey(x), planned: x.planned })),
    placeByNights: e.placeByNights,
  });
  const org = viewer.organizer;
  const mine = viewer.guest?.id ?? null;
  const invitedMembers = new Set(guests.map((g) => g.memberId).filter(Boolean));
  const canMenus = org || (!!mine && tasks.some((t) => t.menus && assigned.some((a) => a.taskId === t.id && a.guestId === mine)));
  const prefs = org && invitedMembers.size ? await db.select({ id: member.id, prefs: member.notifPrefs, phone: member.phone }).from(member).where(inArray(member.id, [...invitedMembers] as string[])) : [];
  const mailsOff = new Set(prefs.filter((p) => !wantsEmail(p.prefs, "nouvelan")).map((p) => p.id));
  const phones = new Map(prefs.map((p) => [p.id, p.phone]));
  const clubMembers = org ? await listClubMembers() : [];
  // A guest's page never shows the days and meals they aren't invited to: they are not sent at all.
  const theirs = !org && viewer.guest ? viewer.guest : null;
  const myDays = theirs ? daysFor(e, theirs.openDays) : days;
  const myMeals = new Set(theirs ? invitedMeals(meals, myDays, byMeal ? theirs.closedMeals : null) : meals.map((m) => m.id));
  const accountOf = new Map(clubMembers.map((m) => [m.id, m.name]));
  return {
    code: e.code,
    title: e.title,
    startsOn: myDays[0]!,
    endsOn: myDays.at(-1)!,
    span: span(myDays[0]!, myDays.at(-1)!),
    days: myDays,
    place: e.place,
    message: e.message,
    paymentInfo: e.paymentInfo,
    headcountOverride: e.headcountOverride,
    placeByNights: e.placeByNights,
    canMenus,
    canKeep: !!viewer.memberId,
    over: e.endsOn < today(),
    requestSentAt: e.requestSentAt?.toISOString() ?? null,
    organizer: org,
    isHost: viewer.memberId === e.hostMemberId,
    coreDays: e.coreDays,
    coreMeals: invitedMeals(meals, e.coreDays, e.coreClosed),
    inviteSubject: org ? e.inviteSubject : "",
    inviteText: org ? e.inviteText : "",
    inviteLines: org ? e.inviteLines : {},
    modules: e.modules,
    courses,
    beds,
    following: viewer.organizer
      ? follow(standings(e, guests, dishes, bedRows, asked), e.modules).map((f) => ({
          ...f,
          people: f.missing.map((id) => {
            const g = guests.find((x) => x.id === id)!; // follow only returns ids it was given
            return { id, name: g.name, reachable: !!(g.memberId || g.email), nudgedAt: g.nudgedAt?.toISOString() ?? null };
          }),
        }))
      : [],
    sleepSelf: guests.filter((g) => g.sleepSelf && (viewer.organizer || g.id === seer)).map((g) => g.id),
    hostMemberId: e.hostMemberId,
    hostName: host?.name ?? "?",
    cohosts,
    options: options.map((o) => ({ id: o.id, label: o.label, priceCents: o.priceCents })),
    guests: guests.map((g) => ({
      id: g.id,
      name: g.name,
      isMember: !!g.memberId,
      accountName: org && g.memberId ? (accountOf.get(g.memberId) ?? null) : null,
      answer: g.answer as Answer,
      days: theirs && g.days ? g.days.filter((d) => myDays.includes(d)) : g.days,
      openDays: theirs && g.id !== theirs.id ? null : g.openDays,
      meals: g.meals,
      invitedTo: invitedMeals(meals, g.openDays, g.closedMeals),
      confirmed: g.confirmed,
      bringNothing: g.bringNothing,
      when: spanFor(e, g.openDays),
      optionId: g.optionId,
      diet: org || g.id === mine ? g.diet : g.diet ? "régime noté" : "",
      note: org || g.id === mine ? g.note : "",
      email: org ? g.email : null,
      phone: org ? (g.phone ?? (g.memberId ? (phones.get(g.memberId) ?? null) : null)) : null,
      token: org ? g.token : null,
      invited: !!g.invitedAt,
      invitedAt: org ? (g.invitedAt?.toISOString() ?? null) : null,
      invitedBy: org ? (g.invitedBy as GuestRow["invitedBy"]) : null,
      mailsOff: !!g.memberId && mailsOff.has(g.memberId),
      mailError: org ? g.mailError : null,
      openedAt: org ? (g.openedAt?.toISOString() ?? null) : null,
      paidDeclared: !!g.paidDeclaredAt,
      receivedCents: org || g.id === mine ? g.receivedCents : 0,
      reminded: org ? (g.remindedAt?.toISOString() ?? null) : null,
    })),
    meals: meals.filter((m) => myMeals.has(m.id)).map((m) => ({
      id: m.id,
      day: m.day,
      label: m.label,
      menu: m.menu,
      diners: diners.get(m.id) ?? 0,
      diets: canMenus ? guests.filter((g) => g.answer === "yes" && g.diet.trim() && (!g.days || g.days.includes(m.day)) && (!byMeal || !g.closedMeals?.includes(m.id))).map((g) => g.diet.trim()) : [],
    })),
    dishes: dishRows.filter((d) => myMeals.has(d.mealId)),
    tasks: tasks.map((t) => ({ id: t.id, pole: t.pole, title: t.title, due: t.due, status: t.status as "todo" | "doing" | "done", note: t.note, menus: t.menus, guestIds: assigned.filter((a) => a.taskId === t.id).map((a) => a.guestId) })),
    lists: listRows,
    costs: costs.map((c) => ({ id: c.id, label: c.label, cents: c.cents, split: c.split as Split, moreToBuy: c.moreToBuy })),
    // A guest sees their own expenses; the organizers see them all.
    expenses: expenses.filter((x) => org || x.guestId === mine).map((x) => ({ id: x.id, guestId: x.guestId, label: x.label, cents: x.cents, planned: x.planned, lineKey: lineKey(x), at: x.createdAt.toISOString() })),
    headcount: hc,
    budget: org ? b : { ...b, accounts: b.accounts.filter((a) => a.guestId === mine) },
    me: viewer.guest ? { guestId: viewer.guest.id, token: viewer.guest.token } : null,
    invitable: clubMembers.filter((m) => !invitedMembers.has(m.id)),
    memberIds: org ? Object.fromEntries(guests.filter((g) => g.memberId).map((g) => [g.id, g.memberId!])) : {},
  };
}

// ───────── The settings ─────────

export async function updateSettings(e: NyeEdition, s: { title: string; startsOn: string; endsOn: string; place: string; message: string; paymentInfo: string; headcountOverride: number | null }): Promise<Result> {
  if (s.endsOn < s.startsOn) return fail("La fin ne peut pas être avant le début.");
  const days = eventDays(s.startsOn, s.endsOn);
  if (days.length > 14) return fail("Deux semaines au plus.");
  await db.update(nyeEdition).set(s).where(eq(nyeEdition.id, e.id));
  // A day that appears comes with its three meals, to untick if they aren't planned.
  const before = new Set(eventDays(e.startsOn, e.endsOn));
  const already = new Set((await db.select({ day: nyeMeal.day }).from(nyeMeal).where(eq(nyeMeal.editionId, e.id))).map((m) => m.day));
  const added = days.filter((d) => !before.has(d) && !already.has(d)).flatMap((day) => MAIN_MOMENTS.map((label, n) => ({ editionId: e.id, day, label, sort: n })));
  if (added.length) await db.insert(nyeMeal).values(added);
  // The days that went away take their empty meals with them (a meal with a menu or dishes stays, nothing filled in is lost),
  // and the guests who were « there some days » keep only the days that are left.
  const outside = await db.select({ id: nyeMeal.id, menu: nyeMeal.menu }).from(nyeMeal).where(and(eq(nyeMeal.editionId, e.id), sql`${nyeMeal.day} not in (${sql.join(days.map((d) => sql`${d}`), sql`, `)})`));
  if (outside.length) {
    const withDishes = new Set((await db.select({ id: nyeDish.mealId }).from(nyeDish).where(inArray(nyeDish.mealId, outside.map((m) => m.id)))).map((d) => d.id));
    const empty = outside.filter((m) => !m.menu.trim() && !withDishes.has(m.id)).map((m) => m.id);
    if (empty.length) await db.delete(nyeMeal).where(inArray(nyeMeal.id, empty));
  }
  const some = await db.select({ id: nyeGuest.id, days: nyeGuest.days }).from(nyeGuest).where(and(eq(nyeGuest.editionId, e.id), sql`${nyeGuest.days} is not null`));
  for (const g of some) {
    const kept = (g.days ?? []).filter((d) => days.includes(d));
    if (kept.length !== (g.days ?? []).length) await db.update(nyeGuest).set({ days: kept.length && kept.length < days.length ? kept : null }).where(eq(nyeGuest.id, g.id));
  }
  const opened = await db.select({ id: nyeGuest.id, open: nyeGuest.openDays }).from(nyeGuest).where(and(eq(nyeGuest.editionId, e.id), sql`${nyeGuest.openDays} is not null`));
  for (const g of opened) {
    const kept = (g.open ?? []).filter((d) => days.includes(d));
    if (kept.length !== (g.open ?? []).length) await db.update(nyeGuest).set({ openDays: kept.length && kept.length < days.length ? kept : null }).where(eq(nyeGuest.id, g.id));
  }
  const core = (e.coreDays ?? []).filter((d) => days.includes(d));
  if (core.length !== (e.coreDays ?? []).length) await db.update(nyeEdition).set({ coreDays: core.length && core.length < days.length ? core : null }).where(eq(nyeEdition.id, e.id));
  return OK;
}

/** What each of these members' profiles says they eat (« Végétarien, sans gluten · allergique aux noix »). */
async function profileDiets(memberIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!memberIds.length) return out;
  const rows = await db.select({ id: member.id, tags: member.dietaryTags, notes: member.dietaryNotes }).from(member).where(inArray(member.id, memberIds));
  for (const r of rows) {
    const tags = (Array.isArray(r.tags) ? (r.tags as string[]) : []).map((t) => DIETARY_TAG_LABELS[t as DietaryTag]).filter(Boolean);
    const text = [tags.join(", "), r.notes?.trim() ?? ""].filter(Boolean).join(" · ");
    if (text) out.set(r.id, text);
  }
  return out;
}

/** Whether the place's price follows the nights each one spends there. */
export async function setPlaceByNights(e: NyeEdition, on: boolean): Promise<Result> {
  await db.update(nyeEdition).set({ placeByNights: on }).where(eq(nyeEdition.id, e.id));
  return OK;
}

export async function setCohost(e: NyeEdition, memberId: string, on: boolean): Promise<Result> {
  if (memberId === e.hostMemberId) return fail("La personne qui a créé l'édition l'organise déjà.");
  if (on) await db.insert(nyeCohost).values({ editionId: e.id, memberId }).onConflictDoNothing();
  else await db.delete(nyeCohost).where(and(eq(nyeCohost.editionId, e.id), eq(nyeCohost.memberId, memberId)));
  return OK;
}

// ───────── The guests ─────────

async function guestCount(e: NyeEdition) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(nyeGuest).where(eq(nyeGuest.editionId, e.id));
  return r?.n ?? 0;
}

/** A member, under the name the others know them by here (their account's name by default). */
export async function addMemberGuest(e: NyeEdition, memberId: string, displayName?: string | null): Promise<Result> {
  if ((await guestCount(e)) >= LIMITS.guests) return fail(`${LIMITS.guests} invités au plus.`);
  const [m] = await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, memberId)).limit(1);
  if (!m) return fail("Membre introuvable.");
  if (await guestOfMember(e, memberId)) return fail(`${m.name} est déjà invité·e.`);
  await db.insert(nyeGuest).values({ editionId: e.id, memberId, name: displayName?.trim() || m.name, token: newToken(), ...(await startDays(e)) });
  return OK;
}

/** The name a guest goes by in this edition, a member's too (their account keeps its own). */
export async function renameGuest(e: NyeEdition, id: string, name: string): Promise<Result> {
  await db.update(nyeGuest).set({ name: name.trim() }).where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id)));
  return OK;
}

/** A guest by mail turns out to be a member: tied to the account, under the same name, their link unchanged. */
export async function linkGuestToMember(e: NyeEdition, id: string, memberId: string): Promise<Result> {
  const [m] = await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, memberId)).limit(1);
  if (!m) return fail("Membre introuvable.");
  const already = await guestOfMember(e, memberId);
  if (already) return fail(`${m.name} est déjà invité·e, sous le nom ${already.name}.`);
  const [done] = await db
    .update(nyeGuest)
    .set({ memberId, email: null, mailError: null })
    .where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id), sql`${nyeGuest.memberId} is null`))
    .returning({ id: nyeGuest.id });
  return done ? OK : fail("Cet invité est déjà rattaché à un compte.");
}

/** Undoes a wrong tie: a guest by mail again, at the account's address. */
export async function unlinkGuest(e: NyeEdition, id: string): Promise<Result> {
  const [row] = await db
    .select({ email: user.email })
    .from(nyeGuest)
    .innerJoin(member, eq(member.id, nyeGuest.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id)))
    .limit(1);
  if (!row) return fail("Cet invité n'est rattaché à aucun compte.");
  await db.update(nyeGuest).set({ memberId: null, email: row.email.toLowerCase() }).where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id)));
  return OK;
}

/** Someone outside the club, by email; an address that is a member's adds the member. */
export async function addEmailGuest(e: NyeEdition, name: string, email: string, keepName = false, phone: string | null = null): Promise<Result> {
  const number = readPhone(phone);
  if (number === undefined) return fail(BAD_PHONE);
  const address = email.trim().toLowerCase();
  const [account] = await db.select({ id: member.id }).from(member).innerJoin(user, eq(user.id, member.userId)).where(sql`lower(${user.email}) = ${address}`).limit(1);
  if (account) return addMemberGuest(e, account.id, keepName ? name : null);
  if ((await guestCount(e)) >= LIMITS.guests) return fail(`${LIMITS.guests} invités au plus.`);
  const [taken] = await db
    .select({ id: nyeGuest.id })
    .from(nyeGuest)
    .where(and(eq(nyeGuest.editionId, e.id), sql`lower(${nyeGuest.email}) = ${address}`))
    .limit(1);
  if (taken) return fail("Cette adresse est déjà invitée.");
  await db.insert(nyeGuest).values({ editionId: e.id, name: name.trim(), email: address, phone: number, token: newToken(), ...(await startDays(e)) });
  return OK;
}

/**
 * Many at once: ticked in the club's list, or pasted from a spreadsheet (their mail is optional: an
 * organizer then gives them their link). Those already there are left alone, and counted.
 */
export async function addGuests(e: NyeEdition, people: { name: string; email: string | null; memberId: string | null; phone?: string | null }[]): Promise<{ added: number; already: number; full: boolean }> {
  let added = 0;
  for (const p of people) {
    let r: Result;
    if (p.memberId) r = await addMemberGuest(e, p.memberId, p.name);
    else if (p.email) r = await addEmailGuest(e, p.name, p.email, true, p.phone);
    else {
      const there = await db.select({ name: nyeGuest.name }).from(nyeGuest).where(eq(nyeGuest.editionId, e.id));
      if (there.length >= LIMITS.guests || there.some((g) => plain(g.name) === plain(p.name))) continue;
      // A number that can't be read doesn't keep the person off the list.
      await db.insert(nyeGuest).values({ editionId: e.id, name: p.name, phone: readPhone(p.phone) ?? null, token: newToken(), ...(await startDays(e)) });
      r = OK;
    }
    if (r.ok) added += 1;
  }
  return { added, already: people.length - added, full: added < people.length && (await guestCount(e)) >= LIMITS.guests };
}

const BAD_PHONE = "Ce numéro ne ressemble pas à un numéro de téléphone (avec +, hors de France).";
/** As typed when it can be dialled, null when left empty, undefined when it can't be read. */
function readPhone(raw: string | null | undefined): string | null | undefined {
  const text = raw?.trim() ?? "";
  if (!text) return null;
  return whatsappNumber(text) ? text : undefined;
}

export async function setPhone(e: NyeEdition, id: string, phone: string): Promise<Result> {
  const number = readPhone(phone);
  if (number === undefined) return fail(BAD_PHONE);
  await db.update(nyeGuest).set({ phone: number }).where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id)));
  return OK;
}

/** An organizer opened the invitation in WhatsApp (whether they pressed send there, the club can't know). */
export async function markWhatsapp(e: NyeEdition, id: string): Promise<Result> {
  await db.update(nyeGuest).set({ invitedAt: new Date(), invitedBy: "whatsapp", mailError: null }).where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id)));
  return OK;
}

/** An organizer copied someone's link to send it themselves: for a guest without a mail, that is the invitation. */
export async function markLinkCopied(e: NyeEdition, id: string): Promise<Result> {
  await db
    .update(nyeGuest)
    .set({ invitedAt: new Date(), invitedBy: "link" })
    .where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id), sql`${nyeGuest.invitedAt} is null`, sql`${nyeGuest.memberId} is null`, sql`${nyeGuest.email} is null`));
  return OK;
}

export async function updateEmailGuest(e: NyeEdition, id: string, name: string, email: string): Promise<Result> {
  const address = email.trim().toLowerCase();
  const [taken] = await db
    .select({ id: nyeGuest.id })
    .from(nyeGuest)
    .where(and(eq(nyeGuest.editionId, e.id), sql`lower(${nyeGuest.email}) = ${address}`, sql`${nyeGuest.id} <> ${id}`))
    .limit(1);
  if (taken) return fail("Cette adresse est déjà invitée.");
  await db
    .update(nyeGuest)
    .set({ name: name.trim(), email: address, mailError: null })
    .where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id), sql`${nyeGuest.memberId} is null`));
  return OK;
}

export async function removeGuest(e: NyeEdition, id: string): Promise<Result> {
  await db.delete(nyeGuest).where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id)));
  return OK;
}

/** Guests added after the days were set start invited for those days only (and there for all of them). */
async function startDays(e: NyeEdition): Promise<{ openDays: string[] | null; days: string[] | null; closedMeals: string[] | null }> {
  // Read again: the edition in hand may date from before the settings changed.
  const [now] = await db.select({ days: nyeEdition.coreDays, closed: nyeEdition.coreClosed }).from(nyeEdition).where(eq(nyeEdition.id, e.id)).limit(1);
  const all = eventDays(e.startsOn, e.endsOn);
  const core = now?.days?.length ? all.filter((d) => now.days!.includes(d)) : [];
  const days = core.length && core.length < all.length ? core : null;
  return { openDays: days, days, closedMeals: now?.closed?.length ? now.closed : null };
}

/**
 * From the meals someone is invited to: the ones closed to them, and the days left open (those with
 * such a meal, and the days without any meal the organizer keeps open).
 */
async function fromMeals(e: NyeEdition, mealIds: string[], freeDays: string[]): Promise<{ closed: string[] | null; openDays: string[] | null } | null> {
  const all = eventDays(e.startsOn, e.endsOn);
  const meals = await db.select({ id: nyeMeal.id, day: nyeMeal.day }).from(nyeMeal).where(eq(nyeMeal.editionId, e.id));
  const invited = new Set(mealIds);
  const open = all.filter((d) => (meals.some((m) => m.day === d) ? meals.some((m) => m.day === d && invited.has(m.id)) : freeDays.includes(d)));
  if (!open.length) return null;
  const closed = meals.filter((m) => !invited.has(m.id)).map((m) => m.id);
  return { closed: closed.length ? closed : null, openDays: open.length < all.length ? open : null };
}

const AT_LEAST_ONE = "Laisse au moins un repas.";

/** Which meals a guest is invited to (organizers). */
export async function setInvitedMeals(e: NyeEdition, guestId: string, mealIds: string[], freeDays: string[]): Promise<Result> {
  const to = await fromMeals(e, mealIds, freeDays);
  if (!to) return fail(AT_LEAST_ONE);
  const [g] = await db.select({ days: nyeGuest.days, answer: nyeGuest.answer }).from(nyeGuest).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id))).limit(1);
  if (!g) return fail("Invité introuvable.");
  const all = eventDays(e.startsOn, e.endsOn);
  const may = to.openDays ?? all;
  // Someone who hasn't answered yet starts with everything they are invited to.
  const chosen = g.answer === "pending" ? may : (g.days ?? all).filter((d) => may.includes(d));
  const days = chosen.length ? chosen : may;
  await db.update(nyeGuest).set({ closedMeals: to.closed, openDays: to.openDays, days: days.length < all.length ? days : null }).where(eq(nyeGuest.id, guestId));
  return OK;
}

/** The meals most guests are invited to: the ones added from now on start with them. */
export async function setCoreMeals(e: NyeEdition, mealIds: string[], freeDays: string[]): Promise<Result> {
  const to = await fromMeals(e, mealIds, freeDays);
  if (!to) return fail(AT_LEAST_ONE);
  await db.update(nyeEdition).set({ coreClosed: to.closed, coreDays: to.openDays }).where(eq(nyeEdition.id, e.id));
  return OK;
}

/** The same invitation for everyone already on the list. */
export async function applyCore(e: NyeEdition): Promise<Result> {
  const [now] = await db.select().from(nyeEdition).where(eq(nyeEdition.id, e.id)).limit(1);
  if (!now) return fail("Ce nouvel an n'existe plus.");
  const meals = await db.select({ id: nyeMeal.id, day: nyeMeal.day }).from(nyeMeal).where(eq(nyeMeal.editionId, e.id));
  const ids = invitedMeals(meals, now.coreDays, now.coreClosed);
  const free = now.coreDays ?? eventDays(e.startsOn, e.endsOn);
  for (const g of await db.select({ id: nyeGuest.id }).from(nyeGuest).where(eq(nyeGuest.editionId, e.id))) {
    const r = await setInvitedMeals(now, g.id, ids, free);
    if (!r.ok) return r;
  }
  return OK;
}

/** The days a guest may take part in (organizers): what they had chosen is cut down to them. */
export async function setOpenDays(e: NyeEdition, guestId: string, open: string[] | null): Promise<Result> {
  const all = eventDays(e.startsOn, e.endsOn);
  const kept = open?.length ? all.filter((d) => open.includes(d)) : [];
  const openDays = kept.length && kept.length < all.length ? kept : null;
  const [g] = await db.select({ days: nyeGuest.days }).from(nyeGuest).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id))).limit(1);
  if (!g) return fail("Invité introuvable.");
  const may = openDays ?? all;
  const chosen = (g.days ?? all).filter((d) => may.includes(d));
  const days = (chosen.length ? chosen : may);
  await db.update(nyeGuest).set({ openDays, days: days.length < all.length ? days : null }).where(eq(nyeGuest.id, guestId));
  return OK;
}

/** The days most guests are invited for: the ones added from now on start with them. */
export async function setCoreDays(e: NyeEdition, core: string[] | null): Promise<Result> {
  const all = eventDays(e.startsOn, e.endsOn);
  const kept = core?.length ? all.filter((d) => core.includes(d)) : [];
  await db.update(nyeEdition).set({ coreDays: kept.length && kept.length < all.length ? kept : null }).where(eq(nyeEdition.id, e.id));
  return OK;
}

/** What a guest says of themselves (or an organizer for them): their answer, their days, their option, their diet. */
export async function updateAnswer(e: NyeEdition, guestId: string, a: { answer?: Answer; meals?: string[] | null; days?: string[] | null; optionId?: string | null; diet?: string; note?: string }): Promise<Result> {
  const days = eventDays(e.startsOn, e.endsOn);
  const change: Partial<NyeGuest> = {};
  if (a.answer) change.answer = a.answer;
  if (a.days !== undefined) {
    const [g] = await db.select({ open: nyeGuest.openDays }).from(nyeGuest).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id))).limit(1);
    const may = g?.open?.length ? days.filter((d) => g.open!.includes(d)) : days;
    const chosen = a.days && a.days.length ? may.filter((d) => a.days!.includes(d)) : may;
    change.days = chosen.length && chosen.length < days.length ? chosen : null;
  }
  if (a.optionId !== undefined) {
    if (a.optionId) {
      const [o] = await db
        .select({ id: nyeOption.id })
        .from(nyeOption)
        .where(and(eq(nyeOption.id, a.optionId), eq(nyeOption.editionId, e.id)))
        .limit(1);
      if (!o) return fail("Cette option n'existe plus.");
    }
    change.optionId = a.optionId;
  }
  if (a.meals !== undefined) {
    const [g] = await db.select({ closed: nyeGuest.closedMeals }).from(nyeGuest).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id))).limit(1);
    const all = (await db.select({ id: nyeMeal.id }).from(nyeMeal).where(eq(nyeMeal.editionId, e.id))).filter((m) => !g?.closed?.includes(m.id));
    const mine = a.meals ? all.map((m) => m.id).filter((id) => a.meals!.includes(id)) : null;
    change.meals = mine && mine.length < all.length ? mine : null;
  }
  if (a.diet !== undefined) change.diet = a.diet.trim();
  if (a.days !== undefined || a.meals !== undefined) change.confirmed = true;
  if (a.note !== undefined) change.note = a.note.trim();
  await db
    .update(nyeGuest)
    .set(change)
    .where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id)));
  return OK;
}

// ───────── The mails ─────────

async function addressOf(g: NyeGuest): Promise<{ email: string | null; prefs: unknown }> {
  if (!g.memberId) return { email: g.email, prefs: null };
  const [m] = await db.select({ email: user.email, prefs: member.notifPrefs }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, g.memberId)).limit(1);
  return { email: m?.email ?? null, prefs: m?.prefs ?? null };
}

/**
 * One mail to one guest, and for a member the notification in the club as well. A member who turned
 * off these mails still gets the notification; a guest from outside always gets the mail (it's all
 * they have). Answers how it went, or null when nothing reached them.
 */
async function tell(e: NyeEdition, g: NyeGuest, m: { kind: string; subject: string; heading: string; lines: string[]; amountCents?: number | null; cta: string; look?: NyeLook }): Promise<"mail" | "notif" | null> {
  const { email, prefs } = await addressOf(g);
  if (g.memberId) {
    try {
      await createNotification({ memberId: g.memberId, kind: m.kind, entityRef: `nye:${e.id}`, payload: { code: e.code, title: e.title, text: m.heading || m.subject } });
    } catch (error) {
      console.error("New Year notification failed", error);
    }
  }
  if (!email || (g.memberId && !wantsEmail(prefs, "nouvelan"))) return g.memberId ? "notif" : null;
  const link = guestLink(g.token);
  try {
    const mailId = await sendMail({
      to: email,
      subject: m.subject,
      react: NyeEmail({ heading: m.heading, lines: m.lines, amount: m.amountCents ? euros(m.amountCents) : null, payment: m.amountCents ? e.paymentInfo : null, link, cta: m.cta, site: appUrl(), look: m.look }),
      devFallbackMessage: `New Year link for ${email}:\n${link}`,
    });
    await db.update(nyeGuest).set({ mailError: null, ...(m.kind === "nye.invited" ? { mailId } : {}) }).where(eq(nyeGuest.id, g.id));
    return "mail";
  } catch (error) {
    console.error("New Year mail not sent", error);
    await db.update(nyeGuest).set({ mailError: whyNotSent(error) }).where(eq(nyeGuest.id, g.id));
    return null;
  }
}

// ───────── Suivi ─────────

/** After a reminder to many, every organizer (the sender too) gets who received it and what it asked of them. */
async function recap(e: NyeEdition, organizer: string, what: string, got: string[], unreached: string[]) {
  const heading = `${organizer} a envoyé ${what} à ${got.length} personne${got.length > 1 ? "s" : ""}`;
  await tellOwner(e, null, {
    subject: `📋 ${e.title} : ${heading}`,
    heading,
    lines: ["Pour information, voici ce qui est parti :", ...got, ...(unreached.length ? [`Sans mail, à prévenir autrement : ${unreached.join(", ")}.`] : [])],
  });
}

function standings(e: NyeEdition, guests: NyeGuest[], dishes: { guestId: string | null }[], beds: { id: string; ownerGuestId: string | null }[], asked: { bedId: string; guestId: string; status: string }[]) {
  return guests.map((g) => ({
    id: g.id,
    answer: g.answer as Answer,
    confirmed: g.confirmed,
    brings: dishes.some((d) => d.guestId === g.id),
    nothing: g.bringNothing,
    // Sorting themselves out, waiting for an answer, given a place, or hosting.
    sleeps: g.sleepSelf || asked.some((r) => r.guestId === g.id && r.status !== "refused") || beds.some((b) => b.ownerGuestId === g.id),
  }));
}

/** A reminder of what is missing: one step or all of them, to one guest or to all who miss it. */
export async function nudge(e: NyeEdition, senderId: string, organizer: string, step: Step | "all", guestId: string | null): Promise<{ ok: true; sent: number; missed: number } | { ok: false; error: string }> {
  const view = await buildView(e, { organizer: true, memberId: senderId, guest: null });
  const lines = view.following.filter((f) => step === "all" || f.step === step);
  const guests = await db.select().from(nyeGuest).where(eq(nyeGuest.editionId, e.id));
  const wanted = guests.filter((g) => (guestId ? g.id === guestId : g.memberId !== senderId) && lines.some((f) => f.missing.includes(g.id)));
  if (!wanted.length) return fail("Il ne manque rien à personne pour ça.");
  let sent = 0;
  const got: string[] = [];
  const unreached: string[] = [];
  for (const g of wanted) {
    const steps = STEPS.filter((st) => lines.some((f) => f.step === st.id && f.missing.includes(g.id)));
    const todo = steps.map((st) => `• ${st.todo}`);
    const by = await tell(e, g, { kind: "nye.reminder", subject: `🥂 ${e.title} : il manque quelques réponses`, heading: `${organizer} attend tes réponses pour ${e.title}`, lines: ["Il reste à :", ...todo], cta: "Ouvrir ma page" });
    if (!by) unreached.push(g.name);
    else {
      sent += 1;
      got.push(`• ${g.name} : ${steps.map((st) => st.todo).join(" ; ")}`);
      await db.update(nyeGuest).set({ nudgedAt: new Date() }).where(eq(nyeGuest.id, g.id));
    }
    await gently();
  }
  if (!guestId && sent) await recap(e, organizer, "un rappel", got, unreached);
  return { ok: true, sent, missed: wanted.length - sent };
}

export async function setBringNothing(e: NyeEdition, guestId: string, on: boolean): Promise<Result> {
  await db.update(nyeGuest).set({ bringNothing: on }).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id)));
  return OK;
}

export async function confirmPresence(e: NyeEdition, guestId: string): Promise<Result> {
  await db.update(nyeGuest).set({ confirmed: true }).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id)));
  return OK;
}

// ───────── Couchage ─────────

/** Tell whoever offers it: the guest who did, or the organizers. */
async function tellOwner(e: NyeEdition, ownerGuestId: string | null, m: { subject: string; heading: string; lines: string[] }): Promise<void> {
  const guests = await db.select().from(nyeGuest).where(eq(nyeGuest.editionId, e.id));
  const bosses = new Set([e.hostMemberId, ...(await db.select({ id: nyeCohost.memberId }).from(nyeCohost).where(eq(nyeCohost.editionId, e.id))).map((c) => c.id)]);
  for (const g of guests.filter((x) => (ownerGuestId ? x.id === ownerGuestId : !!x.memberId && bosses.has(x.memberId)))) {
    await tell(e, g, { kind: "nye.news", ...m, cta: "Ouvrir ma page" });
    await gently();
  }
}

async function tellGuest(e: NyeEdition, guestId: string, m: { subject: string; heading: string; lines: string[] }): Promise<void> {
  const [g] = await db.select().from(nyeGuest).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id))).limit(1);
  if (g) await tell(e, g, { kind: "nye.news", ...m, cta: "Ouvrir ma page" });
}

/** A guest's name, to say who did something. */
export const guestCalled = async (id: string) => {
  const [g] = await db.select({ name: nyeGuest.name }).from(nyeGuest).where(eq(nyeGuest.id, id)).limit(1);
  return g?.name ?? "Quelqu'un";
};

export async function bedOf(e: NyeEdition, id: string) {
  const [b] = await db.select().from(nyeBed).where(and(eq(nyeBed.id, id), eq(nyeBed.editionId, e.id))).limit(1);
  return b ?? null;
}

/** Whoever answers for a bed: the named person, else who offers it (null: the organizers). */
const responder = (bed: { managerGuestId: string | null; ownerGuestId: string | null }) => bed.managerGuestId ?? bed.ownerGuestId;

/** A named person must be on the guest list; anything else means nobody was named. */
async function guestOnList(e: NyeEdition, id: string | null): Promise<string | null> {
  if (!id) return null;
  const [g] = await db.select({ id: nyeGuest.id }).from(nyeGuest).where(and(eq(nyeGuest.id, id), eq(nyeGuest.editionId, e.id))).limit(1);
  return g?.id ?? null;
}

const entrusted = (e: NyeEdition, by: string, label: string) => ({
  subject: `🛏️ ${e.title} : « ${label} », c'est toi qui réponds`,
  heading: `${by} te confie « ${label} »`,
  lines: ["Les demandes pour ce couchage arriveront chez toi.", "Retrouve-le sur ta page, onglet « Tu dors où ? »."],
});

export async function addBed(e: NyeEdition, b: { ownerGuestId: string | null; managerGuestId?: string | null; by?: { guestId: string | null; name: string }; kind: "place" | "gear"; label: string; qty: number; address: string; note: string }): Promise<Result> {
  if (!b.label.trim()) return fail("Dis ce que c'est.");
  const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(nyeBed).where(eq(nyeBed.editionId, e.id));
  if ((n?.n ?? 0) >= 100) return fail("C'est déjà beaucoup de couchages.");
  const managerGuestId = await guestOnList(e, b.managerGuestId ?? null);
  const label = b.label.trim().slice(0, 80);
  await db.insert(nyeBed).values({ editionId: e.id, ownerGuestId: b.ownerGuestId, managerGuestId, kind: b.kind, label, qty: Math.min(50, Math.max(1, Math.round(b.qty))), address: b.kind === "place" ? b.address.trim().slice(0, 200) : "", note: b.note.trim().slice(0, 200) });
  if (managerGuestId && b.by && managerGuestId !== b.by.guestId) await tellGuest(e, managerGuestId, entrusted(e, b.by.name, label));
  return OK;
}

export async function updateBed(e: NyeEdition, id: string, v: { label: string; qty: number; address: string; note: string; managerGuestId?: string | null }, by: { guestId: string | null; name: string }): Promise<Result> {
  const bed = await bedOf(e, id);
  if (!bed) return fail("Ce couchage n'est plus proposé.");
  if (!v.label.trim()) return fail("Dis ce que c'est.");
  const accepted = await db.select().from(nyeBedRequest).where(and(eq(nyeBedRequest.bedId, id), eq(nyeBedRequest.status, "accepted")));
  const qty = Math.min(50, Math.max(1, Math.round(v.qty)));
  if (qty < accepted.length) return fail(`Déjà ${accepted.length} personnes dessus : annule d'abord une réservation.`);
  const managerGuestId = v.managerGuestId === undefined ? bed.managerGuestId : await guestOnList(e, v.managerGuestId);
  const label = v.label.trim().slice(0, 80);
  const address = bed.kind === "place" ? v.address.trim().slice(0, 200) : "";
  await db.update(nyeBed).set({ label, qty, address, note: v.note.trim().slice(0, 200), managerGuestId }).where(eq(nyeBed.id, id));
  if (managerGuestId && managerGuestId !== bed.managerGuestId && managerGuestId !== by.guestId) await tellGuest(e, managerGuestId, entrusted(e, by.name, label));
  // Those who have a place are told when the address changes.
  if (address && address !== bed.address)
    for (const r of accepted) await tellGuest(e, r.guestId, { subject: `🛏️ ${e.title} : nouvelle adresse pour « ${label} »`, heading: `Nouvelle adresse pour « ${label} »`, lines: [`L'adresse : ${address}`] });
  return OK;
}

/**
 * A place or a piece of gear kept for someone, by an organizer or by whoever answers for it. Whoever
 * answers gives it at once; an organizer on somebody else's offer only asks, on the guest's behalf.
 */
export async function reserveBed(e: NyeEdition, id: string, guestId: string, by: { guestId: string | null; name: string }, direct: boolean): Promise<Result> {
  const bed = await bedOf(e, id);
  if (!bed) return fail("Ce couchage n'est plus proposé.");
  if (!(await guestOnList(e, guestId))) return fail("Cette personne n'est pas sur la liste.");
  if (!direct) return askBed(e, id, guestId, `Demandé par ${by.name}`);
  const all = await db.select().from(nyeBedRequest).where(eq(nyeBedRequest.bedId, id));
  if (all.some((r) => r.guestId === guestId && r.status === "accepted")) return OK;
  if (all.filter((r) => r.status === "accepted").length >= bed.qty) return fail("Il n'y a plus de place.");
  await db.insert(nyeBedRequest).values({ bedId: id, guestId, status: "accepted", note: "" }).onConflictDoUpdate({ target: [nyeBedRequest.bedId, nyeBedRequest.guestId], set: { status: "accepted" } });
  await db.update(nyeGuest).set({ sleepSelf: false }).where(eq(nyeGuest.id, guestId));
  if (guestId !== by.guestId)
    await tellGuest(e, guestId, { subject: `🛏️ ${e.title} : « ${bed.label} » t'est réservé`, heading: `${by.name} t'a réservé « ${bed.label} »`, lines: [...(bed.address ? [`L'adresse : ${bed.address}`] : []), ...(bed.note ? [bed.note] : []), "Si ça ne te va pas, retire ta réservation depuis ta page."] });
  const named = responder(bed);
  if (named && named !== by.guestId && named !== guestId) {
    const who = await guestCalled(guestId);
    await tellGuest(e, named, { subject: `🛏️ ${e.title} : « ${bed.label} » réservé pour ${who}`, heading: `${by.name} a réservé « ${bed.label} » pour ${who}`, lines: [] });
  }
  return OK;
}

export async function removeBed(e: NyeEdition, id: string): Promise<Result> {
  const bed = await bedOf(e, id);
  if (!bed) return OK;
  const waiting = await db.select().from(nyeBedRequest).where(and(eq(nyeBedRequest.bedId, id), eq(nyeBedRequest.status, "accepted")));
  await db.delete(nyeBed).where(eq(nyeBed.id, id));
  for (const r of waiting) await tellGuest(e, r.guestId, { subject: `🛏️ ${e.title} : « ${bed.label} » n'est plus proposé`, heading: `« ${bed.label} » n'est plus proposé`, lines: ["Retourne sur ta page, onglet « Tu dors où ? », pour trouver autre chose."] });
  return OK;
}

export async function askBed(e: NyeEdition, id: string, guestId: string, note: string): Promise<Result> {
  const bed = await bedOf(e, id);
  if (!bed) return fail("Ce couchage n'est plus proposé.");
  if (bed.ownerGuestId === guestId) return fail("C'est toi qui le proposes.");
  const all = await db.select().from(nyeBedRequest).where(eq(nyeBedRequest.bedId, id));
  if (all.filter((r) => r.status === "accepted").length >= bed.qty) return fail("Il n'y a plus de place.");
  if (all.some((r) => r.guestId === guestId && r.status !== "refused")) return OK;
  const values = { bedId: id, guestId, status: "asked", note: note.trim().slice(0, 200) };
  await db.insert(nyeBedRequest).values(values).onConflictDoUpdate({ target: [nyeBedRequest.bedId, nyeBedRequest.guestId], set: { status: "asked", note: values.note } });
  await db.update(nyeGuest).set({ sleepSelf: false }).where(eq(nyeGuest.id, guestId));
  const who = await guestCalled(guestId);
  await tellOwner(e, responder(bed), { subject: `🛏️ ${e.title} : ${who} demande « ${bed.label} »`, heading: `${who} demande « ${bed.label} »`, lines: [...(values.note ? [`Son mot : ${values.note}`] : []), "Réponds depuis ta page : rien n'est donné sans ton accord."] });
  return OK;
}

export async function answerBed(e: NyeEdition, id: string, guestId: string, accept: boolean): Promise<Result> {
  const bed = await bedOf(e, id);
  if (!bed) return fail("Ce couchage n'est plus proposé.");
  const all = await db.select().from(nyeBedRequest).where(eq(nyeBedRequest.bedId, id));
  const mine = all.find((r) => r.guestId === guestId);
  if (!mine) return fail("Cette demande a été retirée.");
  if (accept && mine.status !== "accepted" && all.filter((r) => r.status === "accepted").length >= bed.qty) return fail("Il n'y a plus de place.");
  await db.update(nyeBedRequest).set({ status: accept ? "accepted" : "refused" }).where(and(eq(nyeBedRequest.bedId, id), eq(nyeBedRequest.guestId, guestId)));
  await tellGuest(e, guestId, accept
    ? { subject: `🛏️ ${e.title} : c'est oui pour « ${bed.label} »`, heading: `C'est oui pour « ${bed.label} »`, lines: [...(bed.address ? [`L'adresse : ${bed.address}`] : []), ...(bed.note ? [bed.note] : [])] }
    : { subject: `🛏️ ${e.title} : « ${bed.label} » n'est pas possible`, heading: `« ${bed.label} » n'est pas possible`, lines: ["Retourne sur ta page, onglet « Tu dors où ? », pour trouver autre chose."] });
  return OK;
}

export async function dropBedRequest(e: NyeEdition, id: string, guestId: string): Promise<Result> {
  const bed = await bedOf(e, id);
  if (!bed) return OK;
  const [gone] = await db.delete(nyeBedRequest).where(and(eq(nyeBedRequest.bedId, id), eq(nyeBedRequest.guestId, guestId))).returning({ status: nyeBedRequest.status });
  if (gone?.status === "accepted") {
    const who = await guestCalled(guestId);
    await tellOwner(e, responder(bed), { subject: `🛏️ ${e.title} : ${who} libère « ${bed.label} »`, heading: `${who} libère « ${bed.label} »`, lines: ["La place est de nouveau disponible."] });
  }
  return OK;
}

export async function setSleepSelf(e: NyeEdition, guestId: string, on: boolean): Promise<Result> {
  await db.update(nyeGuest).set({ sleepSelf: on }).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id)));
  return OK;
}

const gently = () => (process.env.RESEND_API_KEY ? new Promise((r) => setTimeout(r, 600)) : Promise.resolve());

/** The invitation to one guest, in the organizers' words when they wrote some. */
const invitationFor = (e: NyeEdition, organizer: string, name: string, openDays: string[] | null) =>
  invitation({ title: e.title, place: e.place, message: e.message, subject: e.inviteSubject, text: e.inviteText, lines: e.inviteLines }, { name, dates: spanFor(e, openDays), organizer });

/** The organizers' own invitation; what is the same as the club's words is not kept, so it keeps following the settings. */
export async function saveInvite(e: NyeEdition, subject: string, text: string, lines: InviteLines = {}): Promise<Result> {
  const s = subject.trim();
  const t = text.replace(/\r\n/g, "\n").trim();
  await db
    .update(nyeEdition)
    .set({ inviteSubject: s === defaultSubject(e.title) ? "" : s, inviteText: t === defaultInviteText(e) ? "" : t, inviteLines: ownLines(lines) })
    .where(eq(nyeEdition.id, e.id));
  return OK;
}

/** The invitation to the organizer's own address, to see it before anyone does. No notification, nothing marked. */
export async function testInvite(e: NyeEdition, memberId: string, organizer: string): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const [now] = await db.select().from(nyeEdition).where(eq(nyeEdition.id, e.id)).limit(1);
  const [me] = await db.select({ email: user.email, name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, memberId)).limit(1);
  if (!now || !me) return fail("Essai impossible.");
  const mine = await guestOfMember(now, memberId);
  const m = invitationFor(now, organizer, mine?.name ?? me.name, mine?.openDays ?? null);
  const link = mine ? guestLink(mine.token) : `${appUrl()}${editionPath(now.code)}`;
  try {
    await sendMail({ to: me.email, subject: `[Essai] ${m.subject}`, react: NyeEmail({ heading: m.heading, lines: m.lines, link, cta: m.cta, site: appUrl(), look: m.look }), devFallbackMessage: `New Year test for ${me.email}:\n${link}` });
  } catch (error) {
    console.error("New Year test mail not sent", error);
    return fail("Le mail d'essai n'est pas parti.");
  }
  return { ok: true, email: me.email };
}

export type NewsTo = "all" | "coming" | "pending";

/** A word to the guests: a mail to whoever has an address, the club's notification to members. Never to oneself. */
export async function sendNews(e: NyeEdition, senderId: string, organizer: string, n: { subject: string; text: string; to: NewsTo }): Promise<{ ok: true; sent: number; missed: number } | { ok: false; error: string }> {
  const subject = n.subject.trim();
  const text = n.text.replace(/\r\n/g, "\n").trim();
  if (!subject || !text) return fail("Écris un objet et un message.");
  const guests = await db.select().from(nyeGuest).where(eq(nyeGuest.editionId, e.id));
  const wanted = guests.filter((g) => g.memberId !== senderId && (n.to === "all" ? g.answer !== "no" : n.to === "coming" ? g.answer === "yes" || g.answer === "maybe" : g.answer === "pending"));
  if (!wanted.length) return fail("Personne ne correspond à ce choix.");
  let sent = 0;
  for (const g of wanted) {
    if (!g.memberId && !g.email) continue;
    const by = await tell(e, g, { kind: "nye.news", subject: `🥂 ${e.title} : ${forGuest(subject, g.name, spanFor(e, g.openDays))}`, heading: `${organizer} : ${forGuest(subject, g.name, spanFor(e, g.openDays))}`, lines: paragraphs(forGuest(text, g.name, spanFor(e, g.openDays))), cta: "Ouvrir ma page" });
    if (by) sent += 1;
    await gently();
  }
  return { ok: true, sent, missed: wanted.length - sent };
}

/**
 * The invitation: everyone not invited yet (or the ones given), with their personal link to answer.
 * The organizers get theirs along with the first ones, to see what the others see (`copies`: those
 * who had nothing left to answer, so nobody counted them).
 */
export async function sendInvitations(e: NyeEdition, organizer: string, ids: string[] | null): Promise<{ ok: true; sent: number; copies: number; failed: number } | { ok: false; error: string }> {
  const guests = await db.select().from(nyeGuest).where(eq(nyeGuest.editionId, e.id));
  const bosses = new Set([e.hostMemberId, ...(await db.select({ id: nyeCohost.memberId }).from(nyeCohost).where(eq(nyeCohost.editionId, e.id))).map((c) => c.id)]);
  const isCopy = (g: NyeGuest) => !!g.memberId && bosses.has(g.memberId) && !g.invitedAt && (ids ? !ids.includes(g.id) : g.answer !== "pending");
  const targets = guests.filter((g) => (isCopy(g) || (ids ? ids.includes(g.id) : !g.invitedAt)) && (g.memberId || g.email));
  let sent = 0;
  let copies = 0;
  for (const g of targets) {
    const by = await tell(e, g, { kind: "nye.invited", ...invitationFor(e, organizer, g.name, g.openDays) });
    if (by) {
      if (isCopy(g)) copies += 1;
      else sent += 1;
      await db.update(nyeGuest).set({ invitedAt: new Date(), invitedBy: by }).where(eq(nyeGuest.id, g.id));
    }
    await gently();
  }
  return { ok: true, sent, copies, failed: targets.length - sent - copies };
}

/** Their page has just been opened: the first time is kept. An organizer looking at someone else's page doesn't count. */
export async function markOpened(e: NyeEdition, guest: NyeGuest, memberId: string | null): Promise<void> {
  if (guest.openedAt || (memberId && memberId !== guest.memberId && (await isOrganizer(e, memberId)))) return;
  await db.update(nyeGuest).set({ openedAt: new Date() }).where(and(eq(nyeGuest.id, guest.id), sql`${nyeGuest.openedAt} is null`));
}

/** Guest by guest, the sending service's last word on their invitation; null when it can't be read. */
export async function invitationEvents(e: NyeEdition): Promise<Record<string, string> | null> {
  const events = await mailEvents();
  if (!events) return null;
  const guests = await db.select({ id: nyeGuest.id, mailId: nyeGuest.mailId }).from(nyeGuest).where(eq(nyeGuest.editionId, e.id));
  return Object.fromEntries(guests.flatMap((g) => (g.mailId && events.has(g.mailId) ? [[g.id, events.get(g.mailId)!]] : [])));
}

async function balances(e: NyeEdition) {
  const view = await buildView(e, { organizer: true, memberId: null, guest: null });
  return new Map(view.budget.accounts.map((a) => [a.guestId, a.balanceCents]));
}

/**
 * The request to pay, or the reminder: to each guest who said yes and still owes something, their
 * amount and how to pay. The reminder skips those who said « j'ai payé » (the organizers check first).
 */
export async function sendPaymentMails(e: NyeEdition, organizer: string, kind: "request" | "reminder", only?: string): Promise<{ ok: true; sent: number } | { ok: false; error: string }> {
  if (!e.paymentInfo.trim()) return fail("Écris d'abord comment payer (Réglages › Comment payer), par exemple « Wero au 06… ».");
  const owed = await balances(e);
  const guests = await db.select().from(nyeGuest).where(and(eq(nyeGuest.editionId, e.id), eq(nyeGuest.answer, "yes")));
  const targets = guests.filter((g) => (owed.get(g.id) ?? 0) > 0 && (only ? g.id === only : kind === "request" || !g.paidDeclaredAt));
  if (!targets.length) return fail(kind === "request" ? "Personne n'a rien à payer pour l'instant." : "Personne à relancer : tout le monde a payé ou dit l'avoir fait.");
  let sent = 0;
  const got: string[] = [];
  const unreached: string[] = [];
  for (const g of targets) {
    const cents = owed.get(g.id) ?? 0;
    const ok = await tell(e, g, {
      kind: kind === "request" ? "nye.request" : "nye.reminder",
      subject: kind === "request" ? `🥂 ${e.title} : ta participation` : `🥂 ${e.title} : petit rappel pour ta participation`,
      heading: kind === "request" ? `Ta participation au ${e.title}` : `Petit rappel : ta participation au ${e.title}`,
      lines: kind === "request" ? [`${g.name.split(" ")[0]}, voici ta part (le lieu, les repas, les boissons et le reste, ${spanFor(e, g.openDays)}).`, "Le détail est sur ta page. Une fois payé, dis-le d'un clic."] : [`${g.name.split(" ")[0]}, on n'a pas encore vu passer ta participation.`, "Si c'est fait, dis-le d'un clic sur ta page."],
      amountCents: cents,
      cta: "Voir le détail",
    });
    if (!ok) unreached.push(g.name);
    else {
      sent += 1;
      got.push(`• ${g.name} : ${euros(cents)}`);
      if (kind === "reminder") await db.update(nyeGuest).set({ remindedAt: new Date() }).where(eq(nyeGuest.id, g.id));
    }
    await gently();
  }
  if (sent) await recap(e, organizer, kind === "request" ? "la demande de participation" : "une relance de paiement", got, unreached);
  if (kind === "request") await db.update(nyeEdition).set({ requestSentAt: new Date() }).where(eq(nyeEdition.id, e.id));
  return { ok: true, sent };
}

// ───────── Payments ─────────

export async function declarePaid(e: NyeEdition, guestId: string, paid: boolean): Promise<Result> {
  await db
    .update(nyeGuest)
    .set({ paidDeclaredAt: paid ? new Date() : null })
    .where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id)));
  return OK;
}

/** What the organizers confirm having received from a guest (in all). */
export async function setReceived(e: NyeEdition, guestId: string, cents: number): Promise<Result> {
  await db
    .update(nyeGuest)
    .set({ receivedCents: Math.max(0, cents), receivedAt: cents > 0 ? new Date() : null })
    .where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id)));
  return OK;
}

// ───────── Options, meals, missions, lists, costs, expenses ─────────

export async function saveOption(e: NyeEdition, o: { id: string | null; label: string; priceCents: number }): Promise<Result> {
  if (o.id)
    await db
      .update(nyeOption)
      .set({ label: o.label, priceCents: o.priceCents })
      .where(and(eq(nyeOption.id, o.id), eq(nyeOption.editionId, e.id)));
  else await db.insert(nyeOption).values({ editionId: e.id, label: o.label, priceCents: o.priceCents, sort: Date.now() % 1_000_000 });
  return OK;
}

export async function removeOption(e: NyeEdition, id: string): Promise<Result> {
  await db.delete(nyeOption).where(and(eq(nyeOption.id, id), eq(nyeOption.editionId, e.id)));
  return OK;
}

export async function saveMeal(e: NyeEdition, m: { id: string | null; day: string; label: string; menu: string }): Promise<Result> {
  if (!eventDays(e.startsOn, e.endsOn).includes(m.day)) return fail("Ce jour n'est pas dans les dates du nouvel an.");
  const rows = await db.select().from(nyeMeal).where(and(eq(nyeMeal.editionId, e.id), eq(nyeMeal.day, m.day))).orderBy(asc(nyeMeal.sort), asc(nyeMeal.id));
  const old = m.id ? rows.find((x) => x.id === m.id) : undefined;
  if (m.id)
    await db
      .update(nyeMeal)
      .set({ day: m.day, label: m.label, menu: m.menu })
      .where(and(eq(nyeMeal.id, m.id), eq(nyeMeal.editionId, e.id)));
  // A meal places itself by its name when it arrives (or changes moment); after that, the arrows decide.
  if (old && momentRank(old.label) === momentRank(m.label)) return OK;
  const others = rows.filter((x) => x.id !== m.id);
  const at = placeFor(others, m.label);
  const id = m.id ?? (await db.insert(nyeMeal).values({ editionId: e.id, day: m.day, label: m.label, menu: m.menu, sort: at }).returning({ id: nyeMeal.id }))[0]!.id;
  const order = [...others.slice(0, at).map((x) => x.id), id, ...others.slice(at).map((x) => x.id)];
  for (const [n, meal] of order.entries()) await db.update(nyeMeal).set({ sort: n }).where(eq(nyeMeal.id, meal));
  return OK;
}

/** One step earlier or later within its day (the meals of a day are renumbered, so ties never matter). */
export async function moveMeal(e: NyeEdition, id: string, dir: -1 | 1): Promise<Result> {
  const [m] = await db.select().from(nyeMeal).where(and(eq(nyeMeal.id, id), eq(nyeMeal.editionId, e.id))).limit(1);
  if (!m) return fail("Ce repas n'existe plus.");
  const day = await db.select().from(nyeMeal).where(and(eq(nyeMeal.editionId, e.id), eq(nyeMeal.day, m.day))).orderBy(asc(nyeMeal.sort), asc(nyeMeal.id));
  const at = day.findIndex((x) => x.id === id);
  const to = at + dir;
  if (to < 0 || to >= day.length) return OK;
  [day[at], day[to]] = [day[to]!, day[at]!];
  for (const [n, x] of day.entries()) await db.update(nyeMeal).set({ sort: n }).where(eq(nyeMeal.id, x.id));
  return OK;
}

/** Which modules the party uses; the others disappear for everyone, with what was filled in kept. */
export async function setModules(e: NyeEdition, modules: string[]): Promise<Result> {
  const known = new Set<string>(MODULES.map((m) => m.id));
  await db.update(nyeEdition).set({ modules: [...new Set(modules.filter((m) => known.has(m)))] }).where(eq(nyeEdition.id, e.id));
  return OK;
}

export async function addSuggestedTask(e: NyeEdition, title: string): Promise<Result> {
  const t = TEMPLATE_TASKS.find((x) => x.title === title);
  if (!t) return fail("Cette mission n'est pas dans les suggestions.");
  if ((await db.select({ id: nyeTask.id }).from(nyeTask).where(and(eq(nyeTask.editionId, e.id), eq(nyeTask.title, t.title))).limit(1)).length) return OK;
  await db.insert(nyeTask).values({ editionId: e.id, pole: t.pole, title: t.title, due: t.due, menus: t.menus ?? false, sort: Date.now() % 1_000_000 });
  return OK;
}

export async function addSuggestedList(e: NyeEdition, name: string): Promise<Result> {
  const l = TEMPLATE_LISTS.find((x) => x.name === name);
  if (!l) return fail("Cette liste n'est pas dans les suggestions.");
  if ((await db.select({ id: nyeList.id }).from(nyeList).where(and(eq(nyeList.editionId, e.id), eq(nyeList.name, l.name))).limit(1)).length) return OK;
  const [list] = await db.insert(nyeList).values({ editionId: e.id, name: l.name, split: l.split, sort: Date.now() % 1_000_000 }).returning();
  if (list) await db.insert(nyeItem).values(l.items.map((it, k) => ({ listId: list.id, ...it, sort: k })));
  return OK;
}

export async function removeMeal(e: NyeEdition, id: string): Promise<Result> {
  await db.delete(nyeMeal).where(and(eq(nyeMeal.id, id), eq(nyeMeal.editionId, e.id)));
  return OK;
}

export async function saveTask(e: NyeEdition, t: { id: string | null; pole: string; title: string; due: string; status: "todo" | "doing" | "done"; note: string; menus?: boolean }): Promise<Result> {
  if (t.id)
    await db
      .update(nyeTask)
      .set({ pole: t.pole, title: t.title, due: t.due, status: t.status, note: t.note, menus: t.menus })
      .where(and(eq(nyeTask.id, t.id), eq(nyeTask.editionId, e.id)));
  else await db.insert(nyeTask).values({ editionId: e.id, pole: t.pole, title: t.title, due: t.due, status: t.status, note: t.note, menus: t.menus ?? false, sort: 1000 + (Date.now() % 1_000_000) });
  return OK;
}

export async function removeTask(e: NyeEdition, id: string): Promise<Result> {
  await db.delete(nyeTask).where(and(eq(nyeTask.id, id), eq(nyeTask.editionId, e.id)));
  return OK;
}

async function ownTask(e: NyeEdition, taskId: string) {
  const [t] = await db
    .select({ id: nyeTask.id })
    .from(nyeTask)
    .where(and(eq(nyeTask.id, taskId), eq(nyeTask.editionId, e.id)))
    .limit(1);
  return !!t;
}

async function ownGuest(e: NyeEdition, guestId: string) {
  const [g] = await db
    .select({ id: nyeGuest.id })
    .from(nyeGuest)
    .where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id)))
    .limit(1);
  return !!g;
}

/** « Je m'en charge », or an organizer putting someone on a mission (or taking them off). */
export async function assignTask(e: NyeEdition, taskId: string, guestId: string, on: boolean): Promise<Result> {
  if (!(await ownTask(e, taskId)) || !(await ownGuest(e, guestId))) return fail("Mission introuvable.");
  if (on) await db.insert(nyeTaskGuest).values({ taskId, guestId }).onConflictDoNothing();
  else await db.delete(nyeTaskGuest).where(and(eq(nyeTaskGuest.taskId, taskId), eq(nyeTaskGuest.guestId, guestId)));
  return OK;
}

/** A mission's progress, by the organizers or by whoever took it on. */
export async function setTaskStatus(e: NyeEdition, taskId: string, status: "todo" | "doing" | "done"): Promise<Result> {
  await db
    .update(nyeTask)
    .set({ status })
    .where(and(eq(nyeTask.id, taskId), eq(nyeTask.editionId, e.id)));
  return OK;
}

export async function isOnTask(taskId: string, guestId: string): Promise<boolean> {
  const [r] = await db
    .select({ id: nyeTaskGuest.taskId })
    .from(nyeTaskGuest)
    .where(and(eq(nyeTaskGuest.taskId, taskId), eq(nyeTaskGuest.guestId, guestId)))
    .limit(1);
  return !!r;
}

/** Whether a guest took on the mission that opens the menus. */
export async function mayDoMenus(e: NyeEdition, guestId: string): Promise<boolean> {
  const [r] = await db
    .select({ id: nyeTask.id })
    .from(nyeTask)
    .innerJoin(nyeTaskGuest, eq(nyeTaskGuest.taskId, nyeTask.id))
    .where(and(eq(nyeTask.editionId, e.id), eq(nyeTask.menus, true), eq(nyeTaskGuest.guestId, guestId)))
    .limit(1);
  return !!r;
}

// ───────── The menus ─────────

async function dishOf(e: NyeEdition, id: string) {
  const [d] = await db
    .select({ dish: nyeDish })
    .from(nyeDish)
    .innerJoin(nyeMeal, eq(nyeMeal.id, nyeDish.mealId))
    .where(and(eq(nyeDish.id, id), eq(nyeMeal.editionId, e.id)))
    .limit(1);
  return d?.dish ?? null;
}

/** The dishes' shopping list, made with the first dish: until then the edition has no such line. */
async function menusListId(e: NyeEdition): Promise<string> {
  const [l] = await db
    .select({ id: nyeList.id })
    .from(nyeList)
    .where(and(eq(nyeList.editionId, e.id), eq(nyeList.kind, "menus")))
    .limit(1);
  if (l) return l.id;
  const [made] = await db.insert(nyeList).values({ editionId: e.id, name: "Courses des repas", kind: "menus", split: "presence", sort: -1 }).returning({ id: nyeList.id });
  return made!.id; // an insert without a conflict clause gives its row back
}

export async function saveDish(e: NyeEdition, d: { id: string | null; mealId: string; name: string; pricing: "ingredient" | "dish"; priceCents: number | null; pricePerPerson: boolean }): Promise<Result> {
  const [m] = await db
    .select({ id: nyeMeal.id })
    .from(nyeMeal)
    .where(and(eq(nyeMeal.id, d.mealId), eq(nyeMeal.editionId, e.id)))
    .limit(1);
  if (!m) return fail("Ce repas n'existe plus.");
  const values = { mealId: d.mealId, name: d.name, pricing: d.pricing, priceCents: d.priceCents, pricePerPerson: d.pricePerPerson };
  if (d.id) {
    if (!(await dishOf(e, d.id))) return fail("Ce plat n'existe plus.");
    await db.update(nyeDish).set(values).where(eq(nyeDish.id, d.id));
    return OK;
  }
  await menusListId(e);
  await db.insert(nyeDish).values(values);
  return OK;
}

export async function removeDish(e: NyeEdition, id: string): Promise<Result> {
  if (!(await dishOf(e, id))) return fail("Ce plat n'existe plus.");
  await db.delete(nyeDish).where(eq(nyeDish.id, id));
  return OK;
}

export async function saveIngredient(e: NyeEdition, i: { id: string | null; dishId: string; name: string; rule: "fixed" | "person"; ratio: number; unit: string; priceCents: number | null; priceFor: "unit" | "total" }): Promise<Result> {
  if (!(await dishOf(e, i.dishId))) return fail("Ce plat n'existe plus.");
  const values = { name: i.name, rule: i.rule, ratio: i.ratio, unit: i.unit, packPriceCents: i.priceCents, priceFor: i.priceFor };
  if (i.id) {
    if ((await itemOf(e, i.id))?.dishId !== i.dishId) return fail("Cet ingrédient n'existe plus.");
    await db.update(nyeItem).set(values).where(eq(nyeItem.id, i.id));
  } else {
    const [last] = await db.select({ n: sql<number>`coalesce(max(${nyeItem.sort}), 0)::int` }).from(nyeItem).where(eq(nyeItem.dishId, i.dishId));
    await db.insert(nyeItem).values({ listId: await menusListId(e), dishId: i.dishId, ...values, sort: (last?.n ?? 0) + 1 });
  }
  return OK;
}

export async function removeIngredient(e: NyeEdition, id: string): Promise<Result> {
  if (!(await itemOf(e, id))?.dishId) return fail("Cet ingrédient n'existe plus.");
  await db.delete(nyeItem).where(eq(nyeItem.id, id));
  return OK;
}

// ───────── A dish's sheet, and the shopping that comes from it ─────────

/** What someone brings (`guestId`) with its sheet, an idea for whoever takes it, or a dish of the organizers' menu (both null / false). */
export async function addDish(e: NyeEdition, d: { mealId: string; name: string; guestId: string | null; idea: boolean; sheet?: Omit<SheetFields, "name"> }): Promise<Result> {
  const name = d.name.trim();
  if (!name) return fail("Dis ce que c'est.");
  const [m] = await db.select({ id: nyeMeal.id }).from(nyeMeal).where(and(eq(nyeMeal.id, d.mealId), eq(nyeMeal.editionId, e.id))).limit(1);
  if (!m) return fail("Ce repas n'existe plus.");
  if (!d.idea && d.guestId) {
    const [g] = await db.select({ id: nyeGuest.id }).from(nyeGuest).where(and(eq(nyeGuest.id, d.guestId), eq(nyeGuest.editionId, e.id))).limit(1);
    if (!g) return fail("Cette personne n'est pas invitée.");
  }
  const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(nyeDish).innerJoin(nyeMeal, eq(nyeMeal.id, nyeDish.mealId)).where(eq(nyeMeal.editionId, e.id));
  if ((n?.n ?? 0) >= 400) return fail("C'est déjà beaucoup de choses.");
  const menu = !d.idea && !d.guestId;
  await db.insert(nyeDish).values({ mealId: d.mealId, ...(d.sheet ? tidySheet({ ...d.sheet, name }) : { name: name.slice(0, 120), kind: menu ? "dish" : "" }), guestId: d.idea ? null : d.guestId, idea: d.idea });
  return OK;
}

export async function saveSheet(e: NyeEdition, id: string, s: SheetFields): Promise<Result> {
  if (!(await dishOf(e, id))) return fail("Ça n'existe plus.");
  if (!s.name.trim()) return fail("Dis ce que c'est.");
  await db.update(nyeDish).set(tidySheet(s)).where(eq(nyeDish.id, id));
  return OK;
}

/** Someone takes an idea on (their dish now), or lets their dish go back to being an idea. */
export async function takeDish(e: NyeEdition, id: string, guestId: string | null): Promise<Result> {
  if (!(await dishOf(e, id))) return fail("Ce plat n'existe plus.");
  await db.update(nyeDish).set({ guestId, idea: !guestId }).where(eq(nyeDish.id, id));
  return OK;
}

export async function dishOwner(e: NyeEdition, id: string): Promise<{ guestId: string | null; idea: boolean } | null> {
  const d = await dishOf(e, id);
  return d ? { guestId: d.guestId, idea: d.idea } : null;
}

export interface Food {
  dishId: string | null;
  guestId: string | null;
  name: string;
  quantity: number;
  unit: string;
  scope: Scope;
  category: string;
  priceCents: number | null;
  /** For those who make the menus: a quantity per person, a price per unit. */
  rule?: "fixed" | "person";
  priceFor?: "unit" | "total";
}

/** An ingredient of a dish, or a line of someone's own shopping. */
export async function addFood(e: NyeEdition, f: Food): Promise<Result> {
  const name = f.name.trim();
  if (!name) return fail("Dis ce qu'il faut.");
  if (f.dishId && !(await dishOf(e, f.dishId))) return fail("Ce plat n'existe plus.");
  if (f.scope === "mine" && !f.guestId) return fail("À qui est cette liste de courses ?");
  const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(nyeItem).innerJoin(nyeList, eq(nyeList.id, nyeItem.listId)).where(eq(nyeList.editionId, e.id));
  if ((n?.n ?? 0) >= 1500) return fail("La liste est déjà très longue.");
  await db.insert(nyeItem).values({
    listId: await menusListId(e),
    dishId: f.dishId,
    guestId: f.scope === "mine" ? f.guestId : null,
    scope: f.scope,
    category: f.scope === "common" && (AISLES as readonly string[]).includes(f.category) ? f.category : "",
    name: name.slice(0, 80),
    ratio: f.quantity > 0 ? f.quantity : 1,
    unit: f.unit.trim().slice(0, 30),
    rule: f.rule ?? "fixed",
    packPriceCents: f.scope === "common" ? f.priceCents : null,
    priceFor: f.priceFor ?? "total",
    sort: (n?.n ?? 0) + 1,
  });
  return OK;
}

export async function food(e: NyeEdition, id: string) {
  const it = await itemOf(e, id);
  return it ? { guestId: it.guestId, scope: it.scope as Scope, dishId: it.dishId } : null;
}

/** Move a line between the shared shopping, one's own and the dish alone; or change its aisle. */
export async function setFood(e: NyeEdition, id: string, c: { scope?: Scope; category?: string; bought?: boolean; guestId?: string | null }): Promise<Result> {
  const it = await itemOf(e, id);
  if (!it) return fail("Cette ligne n'existe plus.");
  const scope = c.scope ?? (it.scope as Scope);
  const owner = c.scope === undefined ? it.guestId : scope === "mine" ? (c.guestId ?? null) : null;
  if (c.scope === "mine" && !owner) return fail("À qui est cette liste de courses ?");
  await db
    .update(nyeItem)
    .set({ scope, guestId: owner, ...(c.category !== undefined && (AISLES as readonly string[]).includes(c.category) ? { category: c.category } : {}), ...(c.bought === undefined ? {} : { bought: c.bought }), ...(scope === "common" ? {} : { packPriceCents: null }) })
    .where(eq(nyeItem.id, id));
  return OK;
}

/** Correct a line: what it is, how much, in what unit (a « par personne » line keeps its rule). */
export async function editFood(e: NyeEdition, id: string, v: { name: string; quantity: number; unit: string }): Promise<Result> {
  if (!(await itemOf(e, id))) return fail("Cette ligne n'existe plus.");
  if (!v.name.trim()) return fail("Dis ce qu'il faut.");
  await db
    .update(nyeItem)
    .set({ name: v.name.trim().slice(0, 80), ratio: v.quantity > 0 ? v.quantity : 1, unit: v.unit.trim().slice(0, 30), overridePacks: null })
    .where(eq(nyeItem.id, id));
  return OK;
}

export async function removeFood(e: NyeEdition, id: string): Promise<Result> {
  if (!(await itemOf(e, id))) return fail("Cette ligne n'existe plus.");
  await db.delete(nyeItem).where(eq(nyeItem.id, id));
  return OK;
}

export async function setCoursesHidden(e: NyeEdition, guestId: string, hidden: boolean): Promise<Result> {
  await db.update(nyeGuest).set({ coursesHidden: hidden }).where(and(eq(nyeGuest.id, guestId), eq(nyeGuest.editionId, e.id)));
  return OK;
}

/** One dish into the club's recipes, in the name of the member who asks. Once. */
export async function dishToRecipes(e: NyeEdition, id: string, memberId: string): Promise<Result> {
  const view = await buildView(e, { organizer: true, memberId, guest: null });
  const d = view.dishes.find((x) => x.id === id);
  if (!d) return fail("Ce plat n'existe plus.");
  if (d.recipeId) return fail("Ce plat est déjà dans les recettes du CLHUB.");
  const made = await createRecipe(memberId, { ...asRecipe(d, view.meals.find((m) => m.id === d.mealId)?.diners ?? 0, e.title), equipment: null, prepMinutes: null, cookMinutes: null, gfIngredients: null, gfInstructions: null, dietaryTags: [], newYear: e.title });
  await db.update(nyeDish).set({ recipeId: made.id }).where(eq(nyeDish.id, id));
  return OK;
}

function asRecipe(d: DishRow, diners: number, title: string) {
  const r = dishAsRecipe({ name: d.name, ingredients: d.ingredients.map((i) => ({ name: i.name, unit: i.unit, need: { units: i.units, costCents: null } })) }, d.parts ?? diners, title);
  return d.steps ? { ...r, instructions: d.steps } : r;
}

/** After the party, its dishes join the club's recipes, in the name of whoever keeps them. Once each. */
export async function keepRecipes(e: NyeEdition, memberId: string): Promise<{ ok: true; kept: number } | { ok: false; error: string }> {
  const view = await buildView(e, { organizer: true, memberId, guest: null });
  if (!view.over) return fail("Les plats iront dans les recettes une fois la fête passée.");
  let kept = 0;
  for (const d of view.dishes.filter((x) => !x.recipeId && !x.idea && isCooked(x))) {
    const r = asRecipe(d, view.meals.find((m) => m.id === d.mealId)?.diners ?? 0, e.title);
    const made = await createRecipe(memberId, { ...r, equipment: null, prepMinutes: null, cookMinutes: null, gfIngredients: null, gfInstructions: null, dietaryTags: [], newYear: e.title });
    await db.update(nyeDish).set({ recipeId: made.id }).where(eq(nyeDish.id, d.id));
    kept += 1;
  }
  return { ok: true, kept };
}

// ───────── The lists ─────────

export async function saveList(e: NyeEdition, l: { id: string | null; name: string; split: "presence" | "equal" }): Promise<Result> {
  if (l.id)
    await db
      .update(nyeList)
      .set({ name: l.name, split: l.split })
      .where(and(eq(nyeList.id, l.id), eq(nyeList.editionId, e.id)));
  else await db.insert(nyeList).values({ editionId: e.id, name: l.name, split: l.split, sort: Date.now() % 1_000_000 });
  return OK;
}

export async function removeList(e: NyeEdition, id: string): Promise<Result> {
  // The dishes' shopping goes with the dishes, not on its own.
  await db.delete(nyeList).where(and(eq(nyeList.id, id), eq(nyeList.editionId, e.id), eq(nyeList.kind, "list")));
  return OK;
}

async function listOf(e: NyeEdition, listId: string) {
  const [l] = await db
    .select({ id: nyeList.id })
    .from(nyeList)
    .where(and(eq(nyeList.id, listId), eq(nyeList.editionId, e.id)))
    .limit(1);
  return !!l;
}

async function itemOf(e: NyeEdition, itemId: string) {
  const [it] = await db
    .select({ item: nyeItem })
    .from(nyeItem)
    .innerJoin(nyeList, eq(nyeList.id, nyeItem.listId))
    .where(and(eq(nyeItem.id, itemId), eq(nyeList.editionId, e.id)))
    .limit(1);
  return it?.item ?? null;
}

export interface ItemInput {
  id: string | null;
  listId: string;
  name: string;
  rule: Rule;
  ratio: number;
  unit: string;
  perPack: number;
  packPriceCents: number | null;
  stock: number;
  overridePacks: number | null;
}

export async function saveItem(e: NyeEdition, it: ItemInput): Promise<Result> {
  if (!(await listOf(e, it.listId))) return fail("Liste introuvable.");
  const values = { listId: it.listId, name: it.name, rule: it.rule, ratio: it.ratio, unit: it.unit, perPack: Math.max(1, it.perPack), packPriceCents: it.packPriceCents, stock: Math.max(0, it.stock), overridePacks: it.overridePacks };
  if (it.id) {
    if (!(await itemOf(e, it.id))) return fail("Article introuvable.");
    await db.update(nyeItem).set(values).where(eq(nyeItem.id, it.id));
  } else await db.insert(nyeItem).values({ ...values, sort: Date.now() % 1_000_000 });
  return OK;
}

export async function removeItem(e: NyeEdition, id: string): Promise<Result> {
  if (!(await itemOf(e, id))) return fail("Article introuvable.");
  await db.delete(nyeItem).where(eq(nyeItem.id, id));
  return OK;
}

/** Who takes care of a line (a guest for themselves, or an organizer for anyone), and whether it's bought. */
export async function setItemCare(e: NyeEdition, id: string, change: { guestId?: string | null; bought?: boolean }): Promise<Result> {
  const it = await itemOf(e, id);
  if (!it) return fail("Article introuvable.");
  if (change.guestId && !(await ownGuest(e, change.guestId))) return fail("Invité introuvable.");
  await db.update(nyeItem).set(change).where(eq(nyeItem.id, id));
  return OK;
}

export async function itemCarer(e: NyeEdition, id: string): Promise<string | null | undefined> {
  return (await itemOf(e, id))?.guestId;
}

export async function saveCost(e: NyeEdition, c: { id: string | null; label: string; cents: number; split: Split }): Promise<Result> {
  if (c.id)
    await db
      .update(nyeCost)
      .set({ label: c.label, cents: c.cents, split: c.split })
      .where(and(eq(nyeCost.id, c.id), eq(nyeCost.editionId, e.id)));
  else await db.insert(nyeCost).values({ editionId: e.id, label: c.label, cents: c.cents, split: c.split, sort: Date.now() % 1_000_000 });
  return OK;
}

export async function removeCost(e: NyeEdition, id: string): Promise<Result> {
  await db.delete(nyeCost).where(and(eq(nyeCost.id, id), eq(nyeCost.editionId, e.id)));
  return OK;
}

/** A budget line's real expenses are only a part of it (or no longer). */
export async function setMoreToBuy(e: NyeEdition, lineKey: string, on: boolean): Promise<Result> {
  const [kind, id] = lineKey.split(":");
  if (kind === "cost") await db.update(nyeCost).set({ moreToBuy: on }).where(and(eq(nyeCost.id, id!), eq(nyeCost.editionId, e.id)));
  else await db.update(nyeList).set({ moreToBuy: on }).where(and(eq(nyeList.id, id!), eq(nyeList.editionId, e.id)));
  return OK;
}

/**
 * Money someone advanced, on a line of the budget (« cost:… », « list:… ») or on none; or that they
 * say they will (`planned`). A line whose first expense is announced keeps its estimate when the money
 * is spent: 100 € of shopping out of 300 doesn't make it a 100 € line.
 */
export async function addExpense(e: NyeEdition, x: { guestId: string; label: string; cents: number; lineKey: string | null; planned: boolean }): Promise<Result> {
  if (!(await ownGuest(e, x.guestId))) return fail("Invité introuvable.");
  const [kind, id] = (x.lineKey ?? "").split(":");
  let costId: string | null = null;
  let listId: string | null = null;
  if (kind === "cost" && id) {
    const [c] = await db
      .select({ id: nyeCost.id })
      .from(nyeCost)
      .where(and(eq(nyeCost.id, id), eq(nyeCost.editionId, e.id)))
      .limit(1);
    costId = c?.id ?? null;
  }
  if (kind === "list" && id && (await listOf(e, id))) listId = id;
  if (x.planned && (costId || listId)) {
    const [spent] = await db
      .select({ id: nyeExpense.id })
      .from(nyeExpense)
      .where(and(costId ? eq(nyeExpense.costId, costId) : eq(nyeExpense.listId, listId!), eq(nyeExpense.planned, false)))
      .limit(1);
    if (!spent) await setMoreToBuy(e, x.lineKey!, true);
  }
  await db.insert(nyeExpense).values({ editionId: e.id, guestId: x.guestId, label: x.label, cents: x.cents, planned: x.planned, costId, listId });
  return OK;
}

/** What was announced is spent, for its real amount. */
export async function expenseSpent(e: NyeEdition, id: string, cents: number): Promise<Result> {
  await db
    .update(nyeExpense)
    .set({ planned: false, cents })
    .where(and(eq(nyeExpense.id, id), eq(nyeExpense.editionId, e.id)));
  return OK;
}

export async function expenseOwner(e: NyeEdition, id: string): Promise<string | null> {
  const [x] = await db
    .select({ guestId: nyeExpense.guestId })
    .from(nyeExpense)
    .where(and(eq(nyeExpense.id, id), eq(nyeExpense.editionId, e.id)))
    .limit(1);
  return x?.guestId ?? null;
}

export async function editExpense(e: NyeEdition, id: string, label: string, cents: number): Promise<Result> {
  await db
    .update(nyeExpense)
    .set({ label, cents })
    .where(and(eq(nyeExpense.id, id), eq(nyeExpense.editionId, e.id)));
  return OK;
}

export async function removeExpense(e: NyeEdition, id: string): Promise<Result> {
  const [x] = await db
    .delete(nyeExpense)
    .where(and(eq(nyeExpense.id, id), eq(nyeExpense.editionId, e.id)))
    .returning();
  // The last expense of a line takes « more to buy » with it: the line starts afresh.
  if (x && (x.costId || x.listId)) {
    const [other] = await db
      .select({ id: nyeExpense.id })
      .from(nyeExpense)
      .where(x.costId ? eq(nyeExpense.costId, x.costId) : eq(nyeExpense.listId, x.listId!))
      .limit(1);
    if (!other) await setMoreToBuy(e, x.costId ? `cost:${x.costId}` : `list:${x.listId}`, false);
  }
  return OK;
}
