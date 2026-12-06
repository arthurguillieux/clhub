import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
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
  },
  (t) => [index("arcade_score_game_idx").on(t.game, t.createdAt), index("arcade_score_member_idx").on(t.memberId)],
);

export type ArcadeScore = typeof arcadeScore.$inferSelect;
