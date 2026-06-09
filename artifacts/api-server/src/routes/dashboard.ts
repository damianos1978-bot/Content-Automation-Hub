import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, projectsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable).orderBy(desc(projectsTable.createdAt));

  const byStatus: Record<string, number> = {
    draft: 0,
    needs_review: 0,
    approved: 0,
    scheduled: 0,
    posted: 0,
    failed: 0,
    pending_connection: 0,
  };

  for (const p of projects) {
    if (byStatus[p.status] !== undefined) byStatus[p.status]++;
    else byStatus[p.status] = 1;
  }

  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);

  const thisWeekPosted = projects.filter(
    (p) => p.status === "posted" && p.postedAt && new Date(p.postedAt) >= weekStart
  ).length;

  const pendingReview = projects.filter((p) => p.status === "needs_review").length;

  const recentActivity = projects.slice(0, 5);

  res.json({
    totalProjects: projects.length,
    byStatus,
    recentActivity,
    thisWeekPosted,
    pendingReview,
  });
});

router.get("/calendar", async (req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable).orderBy(desc(projectsTable.createdAt));

  const entries = projects.map((p) => ({
    id: p.id,
    projectId: p.id,
    projectTitle: p.title,
    projectType: p.projectType,
    status: p.status,
    date: p.scheduledAt?.toISOString() ?? p.createdAt.toISOString(),
    platforms: ["google_business", "facebook", "instagram", "linkedin", "pinterest", "youtube"],
  }));

  res.json(entries);
});

export default router;
