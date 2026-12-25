import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** The few settings that hold for the whole club, chosen by the admins (the décor, for a start). */
export const clubSetting = pgTable("club_setting", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
