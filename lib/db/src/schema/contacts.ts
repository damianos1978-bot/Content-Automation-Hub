import { pgTable, serial, text, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const contactsTable = pgTable("contacts", {
  id: serial("id").primaryKey(),
  company: text("company"),
  contactName: text("contact_name").notNull(),
  role: text("role"),
  email: text("email"),
  phone: text("phone"),
  website: text("website"),
  source: text("source"),
  area: text("area"),
  consentStatus: text("consent_status").notNull().default("unknown"),
  consentNotes: text("consent_notes"),
  tags: text("tags").array().default([]),
  lastContacted: timestamp("last_contacted"),
  followUpDate: timestamp("follow_up_date"),
  campaignStatus: text("campaign_status").notNull().default("new"),
  relationshipStatus: text("relationship_status").notNull().default("prospect"),
  brochureSent: boolean("brochure_sent").notNull().default(false),
  brochureSentAt: timestamp("brochure_sent_at"),
  callbackDate: timestamp("callback_date"),
  dealValue: integer("deal_value"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertContactSchema = createInsertSchema(contactsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contactsTable.$inferSelect;
