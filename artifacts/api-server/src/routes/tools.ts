import { Router, type IRouter } from "express";
import { eq, ilike, and } from "drizzle-orm";
import { db, toolsTable } from "@workspace/db";
import {
  CreateToolBody,
  UpdateToolBody,
  UpdateToolParams,
  DeleteToolParams,
  ListToolsResponse,
  UpdateToolResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toolToResponse(tool: typeof toolsTable.$inferSelect) {
  return {
    id: tool.id,
    name: tool.name,
    description: tool.description,
    category: tool.category as "AI Writing" | "Design" | "SEO" | "Automation" | "Analytics",
    usageCount: tool.usageCount,
    status: tool.status,
    launchUrl: tool.launchUrl ?? null,
    imageUrl: tool.imageUrl ?? null,
  };
}

router.get("/tools", async (req, res): Promise<void> => {
  const { search, category } = req.query as { search?: string; category?: string };

  const conditions = [];
  if (search) conditions.push(ilike(toolsTable.name, `%${search}%`));
  if (category) conditions.push(eq(toolsTable.category, category as "AI Writing" | "Design" | "SEO" | "Automation" | "Analytics"));

  const tools = conditions.length > 0
    ? await db.select().from(toolsTable).where(and(...conditions))
    : await db.select().from(toolsTable);

  res.json(ListToolsResponse.parse(tools.map(toolToResponse)));
});

router.post("/tools", async (req, res): Promise<void> => {
  const parsed = CreateToolBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [tool] = await db.insert(toolsTable).values({
    name: parsed.data.name,
    description: parsed.data.description,
    category: parsed.data.category,
    status: parsed.data.status ?? "active",
    launchUrl: parsed.data.launchUrl ?? null,
    imageUrl: (parsed.data as any).imageUrl ?? null,
  }).returning();

  res.status(201).json(toolToResponse(tool));
});

router.put("/tools/:id", async (req, res): Promise<void> => {
  const params = UpdateToolParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateToolBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof toolsTable.$inferInsert> = {};
  if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.category !== undefined) updateData.category = parsed.data.category;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.launchUrl !== undefined) updateData.launchUrl = parsed.data.launchUrl ?? undefined;
  if ((parsed.data as any).imageUrl !== undefined) updateData.imageUrl = (parsed.data as any).imageUrl ?? undefined;

  const [tool] = await db.update(toolsTable).set(updateData).where(eq(toolsTable.id, params.data.id)).returning();
  if (!tool) {
    res.status(404).json({ error: "Tool not found" });
    return;
  }

  res.json(UpdateToolResponse.parse(toolToResponse(tool)));
});

router.delete("/tools/:id", async (req, res): Promise<void> => {
  const params = DeleteToolParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [tool] = await db.delete(toolsTable).where(eq(toolsTable.id, params.data.id)).returning();
  if (!tool) {
    res.status(404).json({ error: "Tool not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
