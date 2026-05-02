import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const nichesTable = pgTable("niches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  platform: text("platform", { enum: ["youtube", "tiktok", "both"] }).notNull().default("both"),
  postsCount: integer("posts_count").notNull().default(0),
  videosCount: integer("videos_count").notNull().default(0),
  imagesCount: integer("images_count").notNull().default(0),
  docsCount: integer("docs_count").notNull().default(0),
  engagementRate: numeric("engagement_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  status: text("status", { enum: ["active", "paused"] }).notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNicheSchema = createInsertSchema(nichesTable).omit({ id: true, createdAt: true });
export type InsertNiche = z.infer<typeof insertNicheSchema>;
export type Niche = typeof nichesTable.$inferSelect;
