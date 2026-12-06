import { sql } from "drizzle-orm";
import { date, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { booking } from "./booking";
import { item } from "./item";
import { member } from "./member";

/**
 * « Besoin d'un coup de main ? » (Prêtothèque): one fiche for what someone needs for a day — things
 * to borrow, and/or people to come. It replaces the Recherches and the Chantiers (their old rows stay
 * readable). Everyone in the club is told; each answers « j'ai ça » or « je viens »; the one who asked
 * picks, and a pick from the Prêtothèque becomes a confirmed loan.
 */
export const helpRequest = pgTable(
  "help_request",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    /** What it is for: « Déménagement », « Refaire la terrasse ». */
    title: text("title").notNull(),
    description: text("description"),
    startsOn: date("starts_on", { mode: "string" }).notNull(),
    endsOn: date("ends_on", { mode: "string" }),
    place: text("place"),
    /** The people part: how many, when in the day, to do what. Null: no one needed. */
    peopleNeeded: integer("people_needed"),
    peopleWhen: text("people_when"),
    peopleTasks: text("people_tasks"),
    status: text("status").notNull().default("open"), // 'open' | 'closed'
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("help_request_status_idx").on(t.status, t.startsOn)],
);

/** One thing to borrow on a request. */
export const helpItem = pgTable("help_item", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => helpRequest.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
  /** The offer the requester picked (no foreign key: offers point back at the item). */
  pickedOfferId: uuid("picked_offer_id"),
  /** The confirmed loan made when the pick was a Prêtothèque object. */
  bookingId: uuid("booking_id").references(() => booking.id, { onDelete: "set null" }),
});

/**
 * A member's answer: « j'ai ça » for a thing (`help_item_id` set; `item_id` is their Prêtothèque
 * object, or null for one they have outside it or can find through a friend or a parent), or
 * « je viens » (`help_item_id` null).
 */
export const helpOffer = pgTable(
  "help_offer",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => helpRequest.id, { onDelete: "cascade" }),
    helpItemId: uuid("help_item_id").references(() => helpItem.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").references(() => item.id, { onDelete: "set null" }),
    /** 'have' (I have it) | 'find' (I can get it from a friend, a parent) | 'hands' (I come). */
    how: text("how").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("help_offer_item_member_idx").on(t.helpItemId, t.memberId).where(sql`help_item_id is not null`),
    uniqueIndex("help_offer_hands_member_idx").on(t.requestId, t.memberId).where(sql`help_item_id is null`),
  ],
);

export type HelpRequest = typeof helpRequest.$inferSelect;
export type HelpItem = typeof helpItem.$inferSelect;
export type HelpOffer = typeof helpOffer.$inferSelect;
