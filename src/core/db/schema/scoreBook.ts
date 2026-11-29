import { sql } from "drizzle-orm";
import { date, index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * The club's score book (jeux/points): the games played at the club's evenings, and for each, its
 * games' score sheets. Shared by the whole club; never a ranking between members, only the games.
 */
export const scoreGame = pgTable(
  "score_game",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    createdById: uuid("created_by_id").references(() => member.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("score_game_name_idx").on(sql`lower(${t.name})`)],
);

/** One game's sheet, as the point counter had it: each player's name, colour and final score. */
export const scoreSheet = pgTable(
  "score_sheet",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => scoreGame.id, { onDelete: "cascade" }),
    playedOn: date("played_on", { mode: "string" }).notNull(),
    players: jsonb("players").$type<{ name: string; colorKey: string; score: number }[]>().notNull(),
    note: text("note").notNull().default(""),
    savedById: uuid("saved_by_id").references(() => member.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("score_sheet_game_idx").on(t.gameId, t.playedOn)],
);

export type ScoreGame = typeof scoreGame.$inferSelect;
export type ScoreSheet = typeof scoreSheet.$inferSelect;
