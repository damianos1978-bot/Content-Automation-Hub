import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, projectsTable, contentPacksTable } from "@workspace/db";
import {
  CreateProjectBody,
  UpdateProjectBody,
  UpdateProjectParams,
  GetProjectParams,
  DeleteProjectParams,
  ListProjectsQueryParams,
} from "@workspace/api-zod";
import { generateContentPack } from "../lib/contentGenerator";
import { uploadTextToDrive } from "./gdrive";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/projects", async (req, res): Promise<void> => {
  const query = ListProjectsQueryParams.safeParse(req.query);
  let projects = await db
    .select()
    .from(projectsTable)
    .orderBy(desc(projectsTable.createdAt));

  if (query.success) {
    if (query.data.status) {
      projects = projects.filter((p) => p.status === query.data.status);
    }
    if (query.data.projectType) {
      projects = projects.filter((p) => p.projectType === query.data.projectType);
    }
  }

  res.json(projects);
});

router.post("/projects", async (req, res): Promise<void> => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [project] = await db
    .insert(projectsTable)
    .values({
      title: parsed.data.title,
      projectType: parsed.data.projectType,
      description: parsed.data.description ?? null,
      mediaFiles: parsed.data.mediaFiles ?? [],
      status: "draft",
    })
    .returning();

  res.status(201).json(project);
});

router.get("/projects/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }

  res.json(project);
});

router.patch("/projects/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
  if (parsed.data.projectType !== undefined) updateData.projectType = parsed.data.projectType;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.mediaFiles !== undefined) updateData.mediaFiles = parsed.data.mediaFiles;
  if (parsed.data.scheduledAt !== undefined) updateData.scheduledAt = parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null;

  const [project] = await db
    .update(projectsTable)
    .set(updateData)
    .where(eq(projectsTable.id, id))
    .returning();

  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  res.json(project);
});

router.delete("/projects/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(contentPacksTable).where(eq(contentPacksTable.projectId, id));
  const [project] = await db.delete(projectsTable).where(eq(projectsTable.id, id)).returning();
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  res.sendStatus(204);
});

router.post("/projects/:id/generate", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }

  const generated = generateContentPack(project.projectType, project.title, project.description);

  const existing = await db.select().from(contentPacksTable).where(eq(contentPacksTable.projectId, id));

  let pack;
  if (existing.length > 0) {
    [pack] = await db
      .update(contentPacksTable)
      .set({ ...generated, updatedAt: new Date() })
      .where(eq(contentPacksTable.projectId, id))
      .returning();
  } else {
    [pack] = await db
      .insert(contentPacksTable)
      .values({ projectId: id, ...generated })
      .returning();
  }

  await db.update(projectsTable)
    .set({ status: "needs_review", updatedAt: new Date() })
    .where(eq(projectsTable.id, id));

  res.json(pack);

  // Async Drive backup — non-blocking, never fails the request
  setImmediate(async () => {
    try {
      const summary = [
        `D-Core Content Pack — ${project.title}`,
        `Type: ${project.projectType}`,
        `Generated: ${new Date().toISOString()}`,
        ``,
        `--- GOOGLE BUSINESS ---`,
        generated.googleBusiness ?? "",
        ``,
        `--- FACEBOOK ---`,
        generated.facebook ?? "",
        ``,
        `--- INSTAGRAM ---`,
        generated.instagram ?? "",
        ``,
        `--- LINKEDIN ---`,
        generated.linkedin ?? "",
        ``,
        `--- BLOG ---`,
        generated.blogDraft ?? "",
        ``,
        `--- SEO ---`,
        generated.seoTitle ?? "",
        generated.seoMetaDescription ?? "",
      ].join("\n");
      const filename = `content-pack-${project.id}-${project.title.replace(/[^a-z0-9]/gi, "-").toLowerCase()}.txt`;
      await uploadTextToDrive(filename, summary);
    } catch { /* silent — Drive backup is best-effort */ }
  });
});

router.get("/projects/:id/content", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [pack] = await db.select().from(contentPacksTable).where(eq(contentPacksTable.projectId, id));
  if (!pack) { res.status(404).json({ error: "Content pack not found" }); return; }
  res.json(pack);
});

router.patch("/projects/:id/content", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const body = req.body as Record<string, unknown>;
  const [pack] = await db
    .update(contentPacksTable)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(contentPacksTable.projectId, id))
    .returning();

  if (!pack) { res.status(404).json({ error: "Content pack not found" }); return; }
  res.json(pack);
});

router.post("/projects/:id/approve", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [project] = await db
    .update(projectsTable)
    .set({ status: "approved", updatedAt: new Date() })
    .where(eq(projectsTable.id, id))
    .returning();

  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  res.json(project);
});

router.post("/projects/:id/schedule", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { scheduledAt } = req.body as { scheduledAt: string };
  if (!scheduledAt) { res.status(400).json({ error: "scheduledAt is required" }); return; }

  const [project] = await db
    .update(projectsTable)
    .set({ status: "scheduled", scheduledAt: new Date(scheduledAt), updatedAt: new Date() })
    .where(eq(projectsTable.id, id))
    .returning();

  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  res.json(project);
});

router.post("/projects/:id/mark-posted", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [project] = await db
    .update(projectsTable)
    .set({ status: "posted", postedAt: new Date(), updatedAt: new Date() })
    .where(eq(projectsTable.id, id))
    .returning();

  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  res.json(project);
});

router.get("/projects/:id/export", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }

  const [contentPack] = await db.select().from(contentPacksTable).where(eq(contentPacksTable.projectId, id));

  res.json({ project, contentPack: contentPack ?? null, exportedAt: new Date().toISOString() });
});

export default router;
