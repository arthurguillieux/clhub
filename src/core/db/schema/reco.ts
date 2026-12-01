import { pgTable, uuid, text, integer, timestamp, primaryKey, index, boolean } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * Les recos du club (Partager, 01/12/2026): a film, a series, a comic, a novel, a podcast or a
 * channel, a video game, a board game — recommended by members, kept in one library sorted by
 * shelf. One row per work: a second member recommending the same one adds their voice to it
 * rather than a duplicate.
 */
export const reco = pgTable(
  "reco",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** See modules/recos/domain/shelves.ts: film, serie, bd, roman, audio, jeu-video, jeu-societe. */
    shelf: text("shelf").notNull(),
    /** Podcasts and YouTube only: the whole show or channel (`whole`), or one episode or video (`episode`). */
    scope: text("scope"),
    title: text("title").notNull(),
    /** The director, the author, the studio, the podcast or channel an episode belongs to. */
    creator: text("creator"),
    year: integer("year"),
    link: text("link"),
    /** Under /uploads/recos, downloaded once: never shown from the site it came from. */
    imagePath: text("image_path"),
    /** Where the fiche was found (`tmdb:movie:603`, `itunes:…`), to spot the same work twice. */
    externalRef: text("external_ref"),
    createdById: uuid("created_by_id").references(() => member.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reco_shelf_idx").on(t.shelf), index("reco_external_ref_idx").on(t.externalRef)],
);

/** A member who recommends this work, with a word on why. The first voice is the one who added it. */
export const recoVoice = pgTable(
  "reco_voice",
  {
    recoId: uuid("reco_id")
      .notNull()
      .references(() => reco.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    note: text("note"),
    /** In this member's top 3 of its shelf (unordered; three at most per shelf, checked by the action). */
    isTop: boolean("is_top").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.recoId, t.memberId] })],
);

/** « Je le note » : on the member's list of things to watch, read, listen to or play. */
export const recoWish = pgTable(
  "reco_wish",
  {
    recoId: uuid("reco_id")
      .notNull()
      .references(() => reco.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.recoId, t.memberId] })],
);

export const recoComment = pgTable(
  "reco_comment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recoId: uuid("reco_id")
      .notNull()
      .references(() => reco.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reco_comment_reco_idx").on(t.recoId)],
);

export type Reco = typeof reco.$inferSelect;
export type RecoVoice = typeof recoVoice.$inferSelect;
export type RecoComment = typeof recoComment.$inferSelect;
