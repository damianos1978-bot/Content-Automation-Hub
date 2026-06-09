import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const planningLeadsTable = pgTable("planning_leads", {
  id: serial("id").primaryKey(),
  council: text("council").notNull(),
  applicationRef: text("application_ref"),
  projectAddress: text("project_address").notNull(),
  postcode: text("postcode"),
  applicant: text("applicant"),
  agent: text("agent"),
  architect: text("architect"),
  planningUrl: text("planning_url"),
  projectType: text("project_type").notNull(),
  applicationStatus: text("application_status").notNull().default("pending"),
  decisionDate: text("decision_date"),
  leadQuality: text("lead_quality").notNull().default("warm"),
  nextAction: text("next_action"),
  postalLetterReady: boolean("postal_letter_ready").notNull().default(false),
  emailReady: boolean("email_ready").notNull().default(false),
  notes: text("notes"),
  leadStatus: text("lead_status").notNull().default("new"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertPlanningLeadSchema = createInsertSchema(planningLeadsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertPlanningLead = z.infer<typeof insertPlanningLeadSchema>;
export type PlanningLead = typeof planningLeadsTable.$inferSelect;
