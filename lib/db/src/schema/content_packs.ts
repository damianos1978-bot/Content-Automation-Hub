import { pgTable, serial, integer, text, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const contentPacksTable = pgTable("content_packs", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  googleBusiness: text("google_business").notNull().default(""),
  facebook: text("facebook").notNull().default(""),
  instagram: text("instagram").notNull().default(""),
  linkedin: text("linkedin").notNull().default(""),
  pinterestTitle: text("pinterest_title").notNull().default(""),
  pinterestDescription: text("pinterest_description").notNull().default(""),
  youtubeShortsTitle: text("youtube_shorts_title").notNull().default(""),
  youtubeShortsDescription: text("youtube_shorts_description").notNull().default(""),
  blogDraft: text("blog_draft").notNull().default(""),
  seoTitle: text("seo_title").notNull().default(""),
  seoMetaDescription: text("seo_meta_description").notNull().default(""),
  imageAltText: text("image_alt_text").notNull().default(""),
  hashtags: json("hashtags").$type<string[]>().default([]),
  localKeywords: json("local_keywords").$type<string[]>().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertContentPackSchema = createInsertSchema(contentPacksTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertContentPack = z.infer<typeof insertContentPackSchema>;
export type ContentPack = typeof contentPacksTable.$inferSelect;
