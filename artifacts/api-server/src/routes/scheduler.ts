import { Router, type IRouter } from "express";
import { eq, lte, and } from "drizzle-orm";
import { db, projectsTable } from "@workspace/db";
import { getSchedulerStatus, getSchedulerLog, runSchedulerTick } from "../lib/scheduler";

const router: IRouter = Router();

router.get("/scheduler/status", async (req, res): Promise<void> => {
  const status = getSchedulerStatus();
  const log = getSchedulerLog();

  const now = new Date();
  const queued = await db
    .select({ id: projectsTable.id })
    .from(projectsTable)
    .where(and(eq(projectsTable.status, "scheduled"), lte(projectsTable.scheduledAt, now)));

  res.json({ ...status, pendingNow: queued.length, log });
});

router.post("/scheduler/run", async (req, res): Promise<void> => {
  const processed = await runSchedulerTick();
  res.json({ ok: true, processed, status: getSchedulerStatus() });
});

export default router;
