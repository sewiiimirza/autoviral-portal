import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { nichesTable } from "./niches";

export const nichePostsTable = pgTable("niche_posts", {
  id: serial("id").primaryKey(),
  nicheId: integer("niche_id").notNull().references(() => nichesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  mediaType: text("media_type", { enum: ["image", "video", "doc"] }).notNull(),
  mediaUrl: text("media_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type NichePost = typeof nichePostsTable.$inferSelect;
