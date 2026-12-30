import { pgTable, uuid, text, integer, jsonb, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * Un duel (jeux/arene/duel) : une partie à deux, coup par coup, qui se joue sur deux téléphones et peut durer la
 * journée. Elle vit dans Postgres : une mise à jour du site ou un téléphone qui s'éteint n'en efface rien.
 * `version` monte à chaque changement, pour que l'autre téléphone sache qu'il faut se rafraîchir.
 *
 * Status : 'invited' (le défi est lancé, l'invité n'a pas répondu) → 'playing' → 'done' ; ou 'declined'.
 * `turnId` : celui qui doit jouer (null hors partie). `winnerId` : null pour un nul. `state` : propre à chaque jeu.
 * Retirer une partie finie la masque pour celui qui la retire (`hostHidden` / `guestHidden`) : elle reste comptée dans
 * le bilan de chacun, et n'est effacée que quand les deux l'ont retirée. Supprimer un membre emporte ses duels.
 */
export const duel = pgTable(
  "duel",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    game: text("game").notNull(), // 'morpion' | 'bataille'
    hostId: uuid("host_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("invited"),
    turnId: uuid("turn_id").references(() => member.id, { onDelete: "set null" }),
    winnerId: uuid("winner_id").references(() => member.id, { onDelete: "set null" }),
    state: jsonb("state").notNull().default({}),
    version: integer("version").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    hostHidden: boolean("host_hidden").notNull().default(false),
    guestHidden: boolean("guest_hidden").notNull().default(false),
    /** Lancé au Cercle, dans l'aile du village : les deux bannières y restent levées jusqu'à la fin de la partie. */
    circle: boolean("circle").notNull().default(false),
  },
  (t) => [index("duel_host_idx").on(t.hostId), index("duel_guest_idx").on(t.guestId)],
);

export type Duel = typeof duel.$inferSelect;
export type NewDuel = typeof duel.$inferInsert;
