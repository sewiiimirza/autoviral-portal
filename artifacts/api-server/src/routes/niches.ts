import { Router, type IRouter } from "express";
import { eq, ilike, and } from "drizzle-orm";
import { db, nichesTable } from "@workspace/db";
import {
  CreateNicheBody,
  UpdateNicheBody,
  GetNicheParams,
  UpdateNicheParams,
  DeleteNicheParams,
  ListNichesResponse,
  GetNicheResponse,
  UpdateNicheResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function nicheToResponse(niche: typeof nichesTable.$inferSelect) {
  return {
    id: niche.id,
    name: niche.name,
    category: niche.category,
    platform: niche.platform,
    contentCount: {
      posts: niche.postsCount,
      videos: niche.videosCount,
      images: niche.imagesCount,
      docs: niche.docsCount,
    },
    engagementRate: Number(niche.engagementRate),
    status: niche.status,
    createdAt: niche.createdAt.toISOString(),
  };
}

router.get("/niches", async (req, res): Promise<void> => {
  const { search, status } = req.query as { search?: string; status?: string };

  let query = db.select().from(nichesTable);
  const conditions = [];

  if (search) {
    conditions.push(ilike(nichesTable.name, `%${search}%`));
  }
  if (status && status !== "all") {
    conditions.push(eq(nichesTable.status, status as "active" | "paused"));
  }

  const niches = conditions.length > 0
    ? await db.select().from(nichesTable).where(and(...conditions))
    : await db.select().from(nichesTable);

  res.json(ListNichesResponse.parse(niches.map(nicheToResponse)));
});

router.post("/niches", async (req, res): Promise<void> => {
  const parsed = CreateNicheBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [niche] = await db.insert(nichesTable).values({
    name: parsed.data.name,
    category: parsed.data.category,
    platform: parsed.data.platform,
    status: parsed.data.status ?? "active",
  }).returning();

  res.status(201).json(GetNicheResponse.parse(nicheToResponse(niche)));
});

router.get("/niches/:id", async (req, res): Promise<void> => {
  const params = GetNicheParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [niche] = await db.select().from(nichesTable).where(eq(nichesTable.id, params.data.id));
  if (!niche) {
    res.status(404).json({ error: "Niche not found" });
    return;
  }

  res.json(GetNicheResponse.parse(nicheToResponse(niche)));
});

router.put("/niches/:id", async (req, res): Promise<void> => {
  const params = UpdateNicheParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateNicheBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof nichesTable.$inferInsert> = {};
  if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
  if (parsed.data.category !== undefined) updateData.category = parsed.data.category;
  if (parsed.data.platform !== undefined) updateData.platform = parsed.data.platform;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;

  const [niche] = await db.update(nichesTable).set(updateData).where(eq(nichesTable.id, params.data.id)).returning();
  if (!niche) {
    res.status(404).json({ error: "Niche not found" });
    return;
  }

  res.json(UpdateNicheResponse.parse(nicheToResponse(niche)));
});

router.delete("/niches/:id", async (req, res): Promise<void> => {
  const params = DeleteNicheParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [niche] = await db.delete(nichesTable).where(eq(nichesTable.id, params.data.id)).returning();
  if (!niche) {
    res.status(404).json({ error: "Niche not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
