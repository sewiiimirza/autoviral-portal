import { Router, type IRouter } from "express";
import { eq, ilike, and, sql } from "drizzle-orm";
import { db, nichesTable, nichePostsTable } from "@workspace/db";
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
import { z } from "zod";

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

function postToResponse(post: typeof nichePostsTable.$inferSelect) {
  return {
    id: post.id,
    nicheId: post.nicheId,
    title: post.title,
    mediaType: post.mediaType,
    mediaUrl: post.mediaUrl,
    thumbnailUrl: post.thumbnailUrl ?? null,
    createdAt: post.createdAt.toISOString(),
  };
}

router.get("/niches", async (req, res): Promise<void> => {
  const { search, status } = req.query as { search?: string; status?: string };

  const conditions = [];
  if (search) conditions.push(ilike(nichesTable.name, `%${search}%`));
  if (status && status !== "all") conditions.push(eq(nichesTable.status, status as "active" | "paused"));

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
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [niche] = await db.select().from(nichesTable).where(eq(nichesTable.id, params.data.id));
  if (!niche) { res.status(404).json({ error: "Niche not found" }); return; }

  res.json(GetNicheResponse.parse(nicheToResponse(niche)));
});

router.put("/niches/:id", async (req, res): Promise<void> => {
  const params = UpdateNicheParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateNicheBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateData: Partial<typeof nichesTable.$inferInsert> = {};
  if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
  if (parsed.data.category !== undefined) updateData.category = parsed.data.category;
  if (parsed.data.platform !== undefined) updateData.platform = parsed.data.platform;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;

  const [niche] = await db.update(nichesTable).set(updateData).where(eq(nichesTable.id, params.data.id)).returning();
  if (!niche) { res.status(404).json({ error: "Niche not found" }); return; }

  res.json(UpdateNicheResponse.parse(nicheToResponse(niche)));
});

router.delete("/niches/:id", async (req, res): Promise<void> => {
  const params = DeleteNicheParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [niche] = await db.delete(nichesTable).where(eq(nichesTable.id, params.data.id)).returning();
  if (!niche) { res.status(404).json({ error: "Niche not found" }); return; }

  res.sendStatus(204);
});

// ── Niche Posts ──────────────────────────────────────────────────────────────

const CreateNichePostBodySchema = z.object({
  title: z.string().min(1),
  mediaType: z.enum(["image", "video", "doc"]),
  mediaUrl: z.string().min(1),
  thumbnailUrl: z.string().nullable().optional(),
});

router.get("/niches/:id/posts", async (req, res): Promise<void> => {
  const nicheId = Number(req.params.id);
  if (!nicheId) { res.status(400).json({ error: "Invalid niche id" }); return; }

  const { mediaType } = req.query as { mediaType?: string };

  const conditions = [eq(nichePostsTable.nicheId, nicheId)];
  if (mediaType && mediaType !== "all") {
    conditions.push(eq(nichePostsTable.mediaType, mediaType as "image" | "video" | "doc"));
  }

  const posts = await db.select().from(nichePostsTable).where(and(...conditions)).orderBy(nichePostsTable.createdAt);
  res.json(posts.map(postToResponse));
});

router.post("/niches/:id/posts", async (req, res): Promise<void> => {
  const nicheId = Number(req.params.id);
  if (!nicheId) { res.status(400).json({ error: "Invalid niche id" }); return; }

  const parsed = CreateNichePostBodySchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [post] = await db.insert(nichePostsTable).values({
    nicheId,
    title: parsed.data.title,
    mediaType: parsed.data.mediaType,
    mediaUrl: parsed.data.mediaUrl,
    thumbnailUrl: parsed.data.thumbnailUrl ?? null,
  }).returning();

  // Update the count column
  if (parsed.data.mediaType === "image") {
    await db.update(nichesTable).set({ imagesCount: sql`${nichesTable.imagesCount} + 1` }).where(eq(nichesTable.id, nicheId));
  } else if (parsed.data.mediaType === "video") {
    await db.update(nichesTable).set({ videosCount: sql`${nichesTable.videosCount} + 1` }).where(eq(nichesTable.id, nicheId));
  } else if (parsed.data.mediaType === "doc") {
    await db.update(nichesTable).set({ docsCount: sql`${nichesTable.docsCount} + 1` }).where(eq(nichesTable.id, nicheId));
  }
  await db.update(nichesTable).set({ postsCount: sql`${nichesTable.postsCount} + 1` }).where(eq(nichesTable.id, nicheId));

  res.status(201).json(postToResponse(post));
});

router.delete("/niches/:id/posts/:postId", async (req, res): Promise<void> => {
  const nicheId = Number(req.params.id);
  const postId = Number(req.params.postId);
  if (!nicheId || !postId) { res.status(400).json({ error: "Invalid ids" }); return; }

  const [post] = await db.delete(nichePostsTable)
    .where(and(eq(nichePostsTable.id, postId), eq(nichePostsTable.nicheId, nicheId)))
    .returning();

  if (!post) { res.status(404).json({ error: "Post not found" }); return; }

  // Decrement count
  if (post.mediaType === "image") {
    await db.update(nichesTable).set({ imagesCount: sql`${nichesTable.imagesCount} - 1` }).where(eq(nichesTable.id, nicheId));
  } else if (post.mediaType === "video") {
    await db.update(nichesTable).set({ videosCount: sql`${nichesTable.videosCount} - 1` }).where(eq(nichesTable.id, nicheId));
  } else if (post.mediaType === "doc") {
    await db.update(nichesTable).set({ docsCount: sql`${nichesTable.docsCount} - 1` }).where(eq(nichesTable.id, nicheId));
  }
  await db.update(nichesTable).set({ postsCount: sql`${nichesTable.postsCount} - 1` }).where(eq(nichesTable.id, nicheId));

  res.sendStatus(204);
});

export default router;
