import { index, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * A household: members who live together (a couple, mostly). What they have at home is one
 * Bibliothèque — « Chez nous » —, one copy in the Prêtothèque; what each reads, wants to read,
 * finished, rated and recommends stays their own.
 */
export const household = pgTable("household", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One household per member at most. */
export const householdMember = pgTable(
  "household_member",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" })
      .unique(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("household_member_household_idx").on(t.householdId)],
);

/** « On vit ensemble ? » — asked by one member, waiting for the other's yes. */
export const householdInvite = pgTable(
  "household_invite",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fromId: uuid("from_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    toId: uuid("to_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("household_invite_pair").on(t.fromId, t.toId), index("household_invite_to_idx").on(t.toId)],
);
