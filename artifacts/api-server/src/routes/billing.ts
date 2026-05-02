import { Router, type IRouter } from "express";
import { eq, count, sum } from "drizzle-orm";
import { db, plansTable, subscriptionsTable } from "@workspace/db";
import {
  UpdatePlanBody,
  UpdatePlanResponse,
  SubscribePlanBody,
  SubscribePlanResponse,
  GetBillingPlansResponse,
  GetBillingAdminStatsResponse,
  GetMySubscriptionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function planToResponse(plan: typeof plansTable.$inferSelect) {
  return {
    id: plan.id,
    name: plan.name,
    duration: plan.duration as "1month" | "3months" | "yearly",
    price: Number(plan.price),
    isBestValue: plan.isBestValue,
    paymentMethods: plan.paymentMethods.split(","),
  };
}

router.get("/billing/plans", async (req, res): Promise<void> => {
  const plans = await db.select().from(plansTable);
  res.json(GetBillingPlansResponse.parse(plans.map(planToResponse)));
});

router.put("/billing/plans", async (req, res): Promise<void> => {
  const parsed = UpdatePlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const id = Number(req.query.id);
  if (!id) {
    res.status(400).json({ error: "Plan id required as query param" });
    return;
  }

  const updateData: Partial<typeof plansTable.$inferInsert> = {};
  if (parsed.data.price !== undefined) updateData.price = String(parsed.data.price);
  if (parsed.data.isBestValue !== undefined) updateData.isBestValue = parsed.data.isBestValue;
  if (parsed.data.paymentMethods !== undefined) updateData.paymentMethods = parsed.data.paymentMethods.join(",");

  const [plan] = await db.update(plansTable).set(updateData).where(eq(plansTable.id, id)).returning();
  if (!plan) {
    res.status(404).json({ error: "Plan not found" });
    return;
  }

  res.json(UpdatePlanResponse.parse(planToResponse(plan)));
});

router.get("/billing/admin-stats", async (req, res): Promise<void> => {
  const [totalSubs] = await db.select({ count: count() }).from(subscriptionsTable).where(eq(subscriptionsTable.status, "active"));
  const totalCount = Number(totalSubs?.count ?? 0);

  const response = GetBillingAdminStatsResponse.parse({
    totalSubscriptions: totalCount,
    monthlyRevenue: totalCount * 4,
    pakistanUsers: Math.round(totalCount * 0.65),
    globalUsers: Math.round(totalCount * 0.35),
  });

  res.json(response);
});

router.get("/billing/subscription", async (req, res): Promise<void> => {
  const userId = (req.session as unknown as Record<string, unknown>)?.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [sub] = await db.select().from(subscriptionsTable)
    .where(eq(subscriptionsTable.userId, userId))
    .orderBy(subscriptionsTable.createdAt)
    .limit(1);

  if (!sub) {
    res.json(GetMySubscriptionResponse.parse({
      planName: "Free",
      duration: "none",
      price: 0,
      status: "expired",
      renewalDate: null,
    }));
    return;
  }

  res.json(GetMySubscriptionResponse.parse({
    planName: sub.planName,
    duration: sub.duration,
    price: Number(sub.price),
    status: sub.status,
    renewalDate: sub.renewalDate ? sub.renewalDate.toISOString() : null,
  }));
});

router.post("/billing/subscription", async (req, res): Promise<void> => {
  const userId = (req.session as unknown as Record<string, unknown>)?.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = SubscribePlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [plan] = await db.select().from(plansTable).where(eq(plansTable.id, parsed.data.planId));
  if (!plan) {
    res.status(404).json({ error: "Plan not found" });
    return;
  }

  const months = plan.duration === "1month" ? 1 : plan.duration === "3months" ? 3 : 12;
  const renewalDate = new Date();
  renewalDate.setMonth(renewalDate.getMonth() + months);

  const [sub] = await db.insert(subscriptionsTable).values({
    userId,
    planId: plan.id,
    planName: plan.name,
    duration: plan.duration,
    price: plan.price,
    status: "active",
    paymentMethod: parsed.data.paymentMethod,
    renewalDate,
  }).returning();

  res.json(SubscribePlanResponse.parse({
    planName: sub.planName,
    duration: sub.duration,
    price: Number(sub.price),
    status: sub.status,
    renewalDate: sub.renewalDate ? sub.renewalDate.toISOString() : null,
  }));
});

export default router;
