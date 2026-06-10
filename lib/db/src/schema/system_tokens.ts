import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";

export const systemTokensTable = pgTable("system_tokens", {
  key:       text("key").primaryKey(),
  value:     jsonb("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type SystemToken = typeof systemTokensTable.$inferSelect;
