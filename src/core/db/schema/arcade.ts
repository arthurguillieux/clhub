import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * « La borne d'arcade »: one row per finished game. The boards keep each member's best score,
 * all-time and « cette semaine » (since Monday, Paris time) — nothing is deleted at the weekly reset.
 */
export const arcadeScore = pgTable(
  "arcade_score",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** 'serpent' | 'demineur' | 'casse-briques' | 'glouton' (see modules/arcade/domain/games.ts). */
    game: text("game").notNull(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** Made by the browser for each finished game: a score sent twice (a retry after a lost answer) counts once. */
    clientId: text("client_id"),
    /** What the game says about how it went (casse-briques: the level reached and the seconds of play) — for judging its difficulty. */
    level: integer("level"),
    durationSeconds: integer("duration_s"),
  },
  (t) => [index("arcade_score_game_idx").on(t.game, t.createdAt), index("arcade_score_member_idx").on(t.memberId), uniqueIndex("arcade_score_client_id_idx").on(t.clientId)],
);

export type ArcadeScore = typeof arcadeScore.$inferSelect;
