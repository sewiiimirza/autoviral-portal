import { pgTable, text, serial, timestamp, numeric, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const plansTable = pgTable("plans", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  duration: text("duration", { enum: ["1month", "3months", "yearly"] }).notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  isBestValue: boolean("is_best_value").notNull().default(false),
  paymentMethods: text("payment_methods").notNull().default("Stripe,JazzCash,EasyPaisa,Bank Transfer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPlanSchema = createInsertSchema(plansTable).omit({ id: true, createdAt: true });
export type InsertPlan = z.infer<typeof insertPlanSchema>;
export type Plan = typeof plansTable.$inferSelect;
