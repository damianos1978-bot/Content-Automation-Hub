import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const lettersTable = pgTable("letters", {
  id: serial("id").primaryKey(),
  type: text("type").notNull().default("postal"),
  recipientType: text("recipient_type").notNull().default("homeowner"),
  linkedLeadId: integer("linked_lead_id"),
  linkedContactId: integer("linked_contact_id"),
  recipientName: text("recipient_name").notNull(),
  recipientCompany: text("recipient_company"),
  recipientAddress: text("recipient_address"),
  recipientEmail: text("recipient_email"),
  projectType: text("project_type"),
  projectAddress: text("project_address"),
  applicationRef: text("application_ref"),
  salutation: text("salutation"),
  subject: text("subject"),
  body: text("body").notNull(),
  status: text("status").notNull().default("draft"),
  approvedAt: timestamp("approved_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertLetterSchema = createInsertSchema(lettersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertLetter = z.infer<typeof insertLetterSchema>;
export type Letter = typeof lettersTable.$inferSelect;
