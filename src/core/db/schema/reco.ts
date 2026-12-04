import { sql } from "drizzle-orm";
import { pgTable, uuid, text, integer, timestamp, primaryKey, index, boolean, date, smallint } from "drizzle-orm/pg-core";
import { item } from "./item";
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
    /** The cover's main colour (#rrggbb), for the spine on the Bibliothèque's shelves. */
    coverColor: text("cover_color"),
    /** Where the fiche was found (`tmdb:movie:603`, `itunes:…`), to spot the same work twice. */
    externalRef: text("external_ref"),
    /** A book's ISBN-13 (from a scan, a catalogue or a Babelio import): the surest way to know two fiches are one book. */
    isbn: text("isbn"),
    createdById: uuid("created_by_id").references(() => member.id, { onDelete: "set null" }),
    /** Its cover still to look for, after this member's Babelio import: picked up again after a restart. */
    coverWantedById: uuid("cover_wanted_by_id").references(() => member.id, { onDelete: "set null" }),
    /** A member put it on this shelf by hand (« Ranger en… »): a later import's guess leaves it there. */
    shelfByHand: boolean("shelf_by_hand").notNull().default(false),
    /** Its genres (modules/recos/domain/genres.ts): polar, fantasy… several at once, unlike its shelf. */
    genres: text("genres").array().notNull().default(sql`'{}'::text[]`),
    /** Chosen on the fiche by a member: a later sorting of the club's books leaves them alone. */
    genresByHand: boolean("genres_by_hand").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reco_shelf_idx").on(t.shelf), index("reco_external_ref_idx").on(t.externalRef), index("reco_isbn_idx").on(t.isbn)],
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

/**
 * La Bibliothèque (03/12/2026): where each member stands with a work — on their list (« à lire »,
 * which is the Recos' « Je le note »), reading/watching it, done with it (when, and how much they
 * liked it) — and whether they own it, in which case it's lent through the Prêtothèque (`itemId`).
 * A work needs no recommendation to be here; « Je le recommande » adds a voice on top.
 */
export const shelfEntry = pgTable(
  "shelf_entry",
  {
    recoId: uuid("reco_id")
      .notNull()
      .references(() => reco.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    /** 'a-lire' | 'en-cours' | 'lu', or null for a work one only owns. */
    status: text("status"),
    finishedOn: date("finished_on", { mode: "string" }),
    /** Out of 10 (half stars); null: not rated. A member's own taste, never compared between members. */
    rating: smallint("rating"),
    owned: boolean("owned").notNull().default(false),
    /** The Prêtothèque item made from « Je l'ai » (when the member agreed to lend it). */
    itemId: uuid("item_id").references(() => item.id, { onDelete: "set null" }),
    /** Kept to oneself: not in the club's feed, not on one's shelves as others see them. */
    discreet: boolean("discreet").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.recoId, t.memberId] }), index("shelf_entry_member_idx").on(t.memberId)],
);

export type ShelfEntry = typeof shelfEntry.$inferSelect;
export type Reco = typeof reco.$inferSelect;
export type RecoVoice = typeof recoVoice.$inferSelect;
export type RecoComment = typeof recoComment.$inferSelect;
