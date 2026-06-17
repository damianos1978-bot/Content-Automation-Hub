import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiContextItems = pgTable("ai_context_items", {
  id:        serial("id").primaryKey(),
  label:     text("label").notNull(),
  content:   text("content").notNull(),
  type:      text("type").notNull().default("general"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertAiContextItemSchema = createInsertSchema(aiContextItems).omit({
  id: true, createdAt: true,
});

export type AiContextItem    = typeof aiContextItems.$inferSelect;
export type InsertAiContextItem = z.infer<typeof insertAiContextItemSchema>;
