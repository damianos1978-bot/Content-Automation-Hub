import { pgTable, serial, text, timestamp, integer, boolean, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const estimatesTable = pgTable("estimates", {
  id: serial("id").primaryKey(),
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email"),
  clientPhone: text("client_phone"),
  postcode: text("postcode"),
  address: text("address"),
  projectType: text("project_type").notNull(),
  propertyType: text("property_type"),
  approximateSize: text("approximate_size"),
  scope: text("scope"),
  standardLevel: text("standard_level").default("standard"),
  materialsBy: text("materials_by").default("d_core"),
  attachments: json("attachments").$type<string[]>().default([]),
  guidePriceLow: integer("guide_price_low"),
  guidePriceHigh: integer("guide_price_high"),
  labourDays: integer("labour_days"),
  dayRate: integer("day_rate"),
  materialAllowance: integer("material_allowance"),
  preliminaries: integer("preliminaries"),
  waste: integer("waste"),
  accessParking: integer("access_parking"),
  contingencyPct: integer("contingency_pct").default(10),
  ohpPct: integer("ohp_pct").default(15),
  vatIncluded: boolean("vat_included").default(false),
  totalExVat: integer("total_ex_vat"),
  totalIncVat: integer("total_inc_vat"),
  assumptions: text("assumptions"),
  exclusions: text("exclusions"),
  siteVisitRequired: boolean("site_visit_required").default(false),
  siteVisitDate: timestamp("site_visit_date"),
  siteVisitNotes: text("site_visit_notes"),
  status: text("status").notNull().default("new_estimate"),
  notes: text("notes"),
  convertedToContactId: integer("converted_to_contact_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertEstimateSchema = createInsertSchema(estimatesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertEstimate = z.infer<typeof insertEstimateSchema>;
export type Estimate = typeof estimatesTable.$inferSelect;
