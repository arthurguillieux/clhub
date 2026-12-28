import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { pgTable, uuid, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * The app-facing profile. Identity (email, name, session) belongs to Better
 * Auth's `user` table — this is where club-specific data lives instead:
 * member number, parrainage, bio, notification preferences.
 */
export const member = pgTable("member", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  // Postgres-assigned, in creation order — avoids a race between two
  // invitations accepted at the same instant computing the same "next" number.
  memberNumber: integer("member_number").generatedAlwaysAsIdentity().unique(),
  bio: text("bio"),
  phone: text("phone"),
  role: text("role").notNull().default("member"), // 'member' | 'admin'
  // Structured, exact-match tags (see core/dietaryTags.ts) — what makes
  // "recettes sans gluten" and the menu attendee summary possible.
  // dietaryNotes is free text for anything the fixed list doesn't cover.
  dietaryTags: jsonb("dietary_tags").notNull().default([]),
  dietaryNotes: text("dietary_notes"),
  // How many people this profile actually represents — "Marine et Arthur"
  // share one account since they lend/borrow as a pair. Pre-fills a new
  // caisse event's default share count for this member; adjustable per
  // event from there (docs/03-roadmap.md, Caisse commune).
  householdSize: integer("household_size").notNull().default(1),
  // « MM-DD », theirs to give or not: never the year. The village puts balloons on their letterbox that day.
  birthday: text("birthday"),
  invitedById: uuid("invited_by_id").references((): AnyPgColumn => member.id),
  notifPrefs: jsonb("notif_prefs").notNull().default({}),
  // Generated lazily on first request for the iCal feed URL — null until then.
  calendarToken: text("calendar_token").unique(),
  // The member's own private ICS feed URL (Google/Outlook/Apple "secret
  // address"), pasted in Settings — read-only, server-side only, and only
  // ever reduced to busy/free days (see core/ical/parse.ts). Never shown to
  // other members, never re-exposed through any API.
  personalCalendarUrl: text("personal_calendar_url"),
  // How they last left « L'agenda en commun »: the calendars unticked, the view (modules/agenda/domain.ts).
  agendaPrefs: jsonb("agenda_prefs").notNull().default({}),
  // Shown to the others in « Qui est là ? » while on the site (core/presence); nothing of it is stored.
  showPresence: boolean("show_presence").notNull().default(true),
  // When they last opened « Nouveautés »: the home page only mentions what came after.
  newsSeenAt: timestamp("news_seen_at", { withTimezone: true }),
  // Flags for the three trigger-based secret achievements (src/core/achievements/catalog.ts)
  // that can't be computed from existing activity data — set once by the
  // easter-egg record actions in src/core/easterEggs/actions.ts, never reset.
  foundKonamiCode: boolean("found_konami_code").notNull().default(false),
  foundRageRoom: boolean("found_rage_room").notNull().default(false),
  rolledNaturalTwenty: boolean("rolled_natural_twenty").notNull().default(false),
  rolledNaturalOne: boolean("rolled_natural_one").notNull().default(false),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Member = typeof member.$inferSelect;
export type NewMember = typeof member.$inferInsert;
