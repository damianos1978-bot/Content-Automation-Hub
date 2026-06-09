import { pgTable, serial, text, timestamp, integer, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export interface EmailDraft {
  id: string;
  contactId?: number;
  recipientName: string;
  recipientEmail: string;
  company?: string;
  subjectLine: string;
  body: string;
  followUp1Subject: string;
  followUp1Body: string;
  followUp2Subject: string;
  followUp2Body: string;
  status: "draft" | "approved" | "sent" | "replied" | "interested" | "not_suitable";
  sentAt?: string;
  repliedAt?: string;
}

export const campaignsTable = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull().default("architect_outreach"),
  status: text("status").notNull().default("draft"),
  brochureFile: text("brochure_file"),
  targetAudience: text("target_audience"),
  notes: text("notes"),
  emailDrafts: json("email_drafts").$type<EmailDraft[]>().default([]),
  totalContacts: integer("total_contacts").notNull().default(0),
  totalSent: integer("total_sent").notNull().default(0),
  totalReplied: integer("total_replied").notNull().default(0),
  totalInterested: integer("total_interested").notNull().default(0),
  totalConverted: integer("total_converted").notNull().default(0),
  approvedAt: timestamp("approved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertCampaignSchema = createInsertSchema(campaignsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Campaign = typeof campaignsTable.$inferSelect;
