import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  googleId: text("google_id").unique(),
  role: text("role", { enum: ["super_admin", "admin", "user"] }).notNull().default("user"),
  plan: text("plan"),
  status: text("status", { enum: ["active", "suspended"] }).notNull().default("active"),
  avatarUrl: text("avatar_url"),
  canAccessNicheManager: boolean("can_access_niche_manager").notNull().default(false),
  canAccessAnalytics: boolean("can_access_analytics").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
