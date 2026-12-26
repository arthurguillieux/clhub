import { boolean, integer, jsonb, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { child } from "./child";
import { household } from "./household";
import { member } from "./member";

/**
 * What a member chose in « Le village » (src/modules/village). No row until they do something there:
 * a look, and a house, are drawn from their id meanwhile, always the same.
 */
export const villageMember = pgTable("village_member", {
  memberId: uuid("member_id")
    .primaryKey()
    .references(() => member.id, { onDelete: "cascade" }),
  /** Their villager (domain/look.ts), or null: not made yet. */
  look: jsonb("look"),
  /** When they saw the village come out of the ground; until then the home page only shows the button. */
  discoveredAt: timestamp("discovered_at", { withTimezone: true }),
  /** Lives with someone, and would rather have a house to themselves. */
  ownHouse: boolean("own_house").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** A child's villager, dressed by their parents. */
export const villageChild = pgTable("village_child", {
  childId: uuid("child_id")
    .primaryKey()
    .references(() => child.id, { onDelete: "cascade" }),
  look: jsonb("look").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * A home of the village: its plot, for good, and the house once someone has touched it (until then it is drawn
 * from who lives there). `id` is the household's, or the member's who has a house of their own.
 */
export const villageHome = pgTable("village_home", {
  id: uuid("id").primaryKey(),
  /** One of the two is that id, so that the home goes with them. */
  householdId: uuid("household_id").references(() => household.id, { onDelete: "cascade" }),
  memberId: uuid("member_id").references(() => member.id, { onDelete: "cascade" }),
  /** Its number in domain/lots.ts; null when nobody lives there any more and someone else took the plot. */
  plot: integer("plot").unique(),
  /** domain/house.ts › House */
  house: jsonb("house"),
  /** One more at each change: two people of the same home don't undo each other's work unknowingly. */
  rev: integer("rev").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
