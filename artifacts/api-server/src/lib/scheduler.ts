import { and, eq, lte } from "drizzle-orm";
import { db, projectsTable } from "@workspace/db";
import { logger } from "./logger";

export interface SchedulerEvent {
  ts: string;
  message: string;
  projectId?: number;
  status: "ok" | "error" | "info";
}

let running = false;
let intervalId: ReturnType<typeof setInterval> | null = null;
let lastRun: string | null = null;
let runCount = 0;
let processedTotal = 0;
const eventLog: SchedulerEvent[] = [];

function logEvent(message: string, projectId?: number, status: SchedulerEvent["status"] = "info") {
  const event: SchedulerEvent = { ts: new Date().toISOString(), message, projectId, status };
  eventLog.unshift(event);
  if (eventLog.length > 100) eventLog.pop();
  logger.info({ schedulerEvent: event }, message);
}

export async function runSchedulerTick(): Promise<number> {
  const now = new Date();
  lastRun = now.toISOString();
  runCount++;
  let processed = 0;

  try {
    const due = await db
      .select()
      .from(projectsTable)
      .where(and(eq(projectsTable.status, "scheduled"), lte(projectsTable.scheduledAt, now)));

    if (due.length > 0) {
      logEvent(`Tick #${runCount}: ${due.length} project(s) due for publishing`, undefined, "info");
    }

    for (const project of due) {
      try {
        await db
          .update(projectsTable)
          .set({ status: "posted", updatedAt: new Date() })
          .where(eq(projectsTable.id, project.id));
        logEvent(`Published project #${project.id} (${project.projectType})`, project.id, "ok");
        processed++;
        processedTotal++;
      } catch (err) {
        logEvent(
          `Failed to publish project #${project.id}: ${err instanceof Error ? err.message : "unknown"}`,
          project.id,
          "error",
        );
      }
    }
  } catch (err) {
    logEvent(`Scheduler tick error: ${err instanceof Error ? err.message : "unknown"}`, undefined, "error");
  }

  return processed;
}

export function startScheduler(): void {
  if (running) return;
  running = true;
  logEvent("Scheduler started — checking every 60 seconds", undefined, "info");
  void runSchedulerTick();
  intervalId = setInterval(() => void runSchedulerTick(), 60_000);
}

export function stopScheduler(): void {
  if (!running) return;
  if (intervalId) clearInterval(intervalId);
  running = false;
  logEvent("Scheduler stopped", undefined, "info");
}

export function getSchedulerStatus() {
  return {
    running,
    lastRun,
    runCount,
    processedTotal,
    intervalSeconds: 60,
  };
}

export function getSchedulerLog(): SchedulerEvent[] {
  return eventLog.slice(0, 50);
}
