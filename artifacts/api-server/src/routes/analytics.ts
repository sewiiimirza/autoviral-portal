import { Router, type IRouter } from "express";
import { db, nichesTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import {
  GetAnalyticsStatsResponse,
  GetPlatformPerformanceResponse,
  GetTopNichesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/analytics/stats", async (req, res): Promise<void> => {
  const period = (req.query.period as string) || "monthly";

  const multiplier = period === "yearly" ? 12 : period === "weekly" ? 0.25 : 1;

  const response = GetAnalyticsStatsResponse.parse({
    totalImpressions: Math.round(4_820_000 * multiplier),
    totalWatchTimeHours: Math.round(12400 * multiplier),
    newSubscribers: Math.round(3280 * multiplier),
    averageCtr: 4.7,
    contentBreakdown: {
      videos: Math.round(142 * multiplier),
      images: Math.round(381 * multiplier),
      docs: Math.round(64 * multiplier),
    },
  });

  res.json(response);
});

router.get("/analytics/platform-performance", async (req, res): Promise<void> => {
  const period = (req.query.period as string) || "monthly";

  const labels = period === "weekly"
    ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    : period === "yearly"
    ? ["Q1", "Q2", "Q3", "Q4"]
    : ["Week 1", "Week 2", "Week 3", "Week 4"];

  const data = labels.map((label, i) => ({
    label,
    youtube: 42000 + i * 3200 + Math.round(Math.random() * 5000),
    tiktok: 31000 + i * 2800 + Math.round(Math.random() * 4000),
  }));

  const response = GetPlatformPerformanceResponse.parse(data);
  res.json(response);
});

router.get("/analytics/top-niches", async (req, res): Promise<void> => {
  const niches = await db
    .select()
    .from(nichesTable)
    .orderBy(desc(nichesTable.engagementRate))
    .limit(4);

  const response = GetTopNichesResponse.parse(
    niches.map((n) => ({
      id: n.id,
      name: n.name,
      engagementRate: Number(n.engagementRate),
      platform: n.platform,
    }))
  );

  res.json(response);
});

export default router;
