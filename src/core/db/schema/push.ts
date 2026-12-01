import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * A phone or a computer that agreed to receive the club's notifications (Web Push). One row per
 * device: a member with a phone and a laptop has two. Removed when the push service says the
 * device is gone (404/410).
 */
export const pushSubscription = pgTable("push_subscription", {
  id: uuid("id").primaryKey().defaultRandom(),
  memberId: uuid("member_id")
    .notNull()
    .references(() => member.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  /** « iPhone », « Android », « Ordinateur » — to tell one's devices apart. */
  device: text("device"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Secrets the app makes for itself rather than asking for them in the .env — today the VAPID key
 * pair that signs the push notifications, generated on first use.
 */
export const appSecret = pgTable("app_secret", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PushSubscriptionRow = typeof pushSubscription.$inferSelect;
