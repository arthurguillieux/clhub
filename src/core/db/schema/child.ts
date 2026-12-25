import { date, index, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * A member's child: a profile without an account, that nobody signs in to. The parents look after it
 * and act for the child, at a potluck or in a Secret Santa. Not a `member` on purpose: a child has no
 * presence, no notifications, no badges, and never shows among the members.
 */
export const child = pgTable("child", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Optional: a child without a first name is « le fils de Léa et Sam ». */
  name: text("name").notNull().default(""),
  /** 'fille', 'fils', or '' when the parents would rather not say. */
  kind: text("kind").notNull().default(""),
  /** Optional; the others only ever see an age. */
  bornOn: date("born_on", { mode: "string" }),
  dietaryTags: jsonb("dietary_tags").notNull().default([]),
  dietaryNotes: text("dietary_notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Who looks after a child. Tied to the parents, not to the household: it outlives a separation. */
export const childParent = pgTable(
  "child_parent",
  {
    childId: uuid("child_id")
      .notNull()
      .references(() => child.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.childId, t.memberId] }), index("child_parent_member_idx").on(t.memberId)],
);

export type Child = typeof child.$inferSelect;
