import { Router, type IRouter } from "express";
import { db, nichesTable, usersTable, subscriptionsTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import {
  GetDashboardStatsResponse,
  GetDashboardActivityResponse,
  GetDashboardEngagementChartResponse,
  GetDashboardRevenueChartResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/stats", async (req, res): Promise<void> => {
  const activeNiches = await db
    .select({ count: count() })
    .from(nichesTable)
    .where(eq(nichesTable.status, "active"));

  const totalSubs = await db
    .select({ count: count() })
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.status, "active"));

  const monthlyRevenue = Number(totalSubs[0]?.count ?? 0) * 4;

  const response = GetDashboardStatsResponse.parse({
    totalViews: 1_482_350,
    totalViewsChange: 12.4,
    totalLikes: 87_210,
    totalLikesChange: 8.7,
    activeNiches: Number(activeNiches[0]?.count ?? 0),
    monthlyRevenue,
    monthlyRevenueChange: 15.2,
    platformSplit: { youtube: 58, tiktok: 42 },
  });

  res.json(response);
});

router.get("/dashboard/activity", async (req, res): Promise<void> => {
  const response = GetDashboardActivityResponse.parse([
    { id: 1, type: "niche_created", description: "New niche 'Tech Reviews' was created", timestamp: new Date(Date.now() - 3600000).toISOString(), actor: "Super Admin" },
    { id: 2, type: "tool_launched", description: "AI Writing tool was launched", timestamp: new Date(Date.now() - 7200000).toISOString(), actor: "John Doe" },
    { id: 3, type: "user_subscribed", description: "New user subscribed to Yearly plan", timestamp: new Date(Date.now() - 86400000).toISOString(), actor: "System" },
    { id: 4, type: "niche_updated", description: "Niche 'Gaming Clips' status changed to Active", timestamp: new Date(Date.now() - 172800000).toISOString(), actor: "Admin User" },
    { id: 5, type: "report_exported", description: "Monthly analytics report exported", timestamp: new Date(Date.now() - 259200000).toISOString(), actor: "Super Admin" },
  ]);
  res.json(response);
});

router.get("/dashboard/engagement-chart", async (req, res): Promise<void> => {
  const data = [
    { label: "Mon", views: 42000, likes: 3200 },
    { label: "Tue", views: 58000, likes: 4100 },
    { label: "Wed", views: 51000, likes: 3800 },
    { label: "Thu", views: 67000, likes: 5200 },
    { label: "Fri", views: 73000, likes: 6100 },
    { label: "Sat", views: 89000, likes: 7400 },
    { label: "Sun", views: 62000, likes: 4900 },
  ];
  const response = GetDashboardEngagementChartResponse.parse(data);
  res.json(response);
});

router.get("/dashboard/revenue-chart", async (req, res): Promise<void> => {
  const data = [
    { month: "Nov", revenue: 2140 },
    { month: "Dec", revenue: 2890 },
    { month: "Jan", revenue: 3120 },
    { month: "Feb", revenue: 2760 },
    { month: "Mar", revenue: 3450 },
    { month: "Apr", revenue: 4120 },
  ];
  const response = GetDashboardRevenueChartResponse.parse(data);
  res.json(response);
});

export default router;
