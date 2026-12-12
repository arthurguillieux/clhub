import { pgTable, uuid, text, integer, jsonb, timestamp, boolean, primaryKey, index } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * Une table de Perudo (jeux/perudo) : de 2 à 4 joueurs, coup par coup, sur autant de téléphones. Comme un duel, elle vit
 * dans Postgres et `version` monte à chaque changement.
 *
 * Status : 'lobby' (l'hôte a invité, on attend les réponses) → 'playing' → 'done' ; ou 'cancelled' (l'hôte l'a annulée
 * avant de lancer). `state` : la partie (dés de tout le monde : ne jamais l'envoyer telle quelle, voir viewPerudo).
 */
export const perudo = pgTable(
  "perudo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    hostId: uuid("host_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("lobby"),
    state: jsonb("state").notNull().default({}),
    version: integer("version").notNull().default(0),
    winnerId: uuid("winner_id").references(() => member.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("perudo_host_idx").on(t.hostId)],
);

/**
 * Qui est à la table. `position` : l'ordre d'invitation (l'hôte est 0). `seat` : la place à la table de jeu, donnée au
 * lancement (null pour qui n'est pas venu). `answer` : 'host' | 'invited' | 'joined' | 'declined' | 'left'.
 * `hidden` : la personne a retiré la partie de sa liste (elle reste dans les bilans tant qu'un joueur la garde).
 */
export const perudoPlayer = pgTable(
  "perudo_player",
  {
    perudoId: uuid("perudo_id")
      .notNull()
      .references(() => perudo.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    seat: integer("seat"),
    answer: text("answer").notNull().default("invited"),
    hidden: boolean("hidden").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.perudoId, t.memberId] }), index("perudo_player_member_idx").on(t.memberId)],
);

export type Perudo = typeof perudo.$inferSelect;
export type PerudoPlayer = typeof perudoPlayer.$inferSelect;
