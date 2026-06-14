import { and, eq, lte } from "drizzle-orm";
import { db, projectsTable, contentPacksTable } from "@workspace/db";
import { logger } from "./logger";
import { publishToMeta } from "./metaPublisher";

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
        // Fetch the project's content pack
        const packRows = await db
          .select()
          .from(contentPacksTable)
          .where(eq(contentPacksTable.projectId, project.id))
          .limit(1);
        const pack = packRows[0] ?? null;

        if (!pack || (!pack.facebook.trim() && !pack.instagram.trim())) {
          // No content pack or empty content — mark posted (nothing to publish externally)
          await db
            .update(projectsTable)
            .set({ status: "posted", postedAt: now, updatedAt: new Date() })
            .where(eq(projectsTable.id, project.id));
          logEvent(
            `Project #${project.id} (${project.projectType}) — posted (no content pack)`,
            project.id,
            "info",
          );
          processed++;
          processedTotal++;
          continue;
        }

        // Attempt Meta publish (Facebook + Instagram if imageUrl available)
        const publishResult = await publishToMeta({
          projectId: project.id,
          facebookMessage: pack.facebook,
          instagramCaption: pack.instagram,
          // imageUrl: not available in scheduler — project.mediaFiles contains filenames only,
          // not hosted URLs. Instagram will be skipped with "no_image" log entry.
        });

        if (publishResult.credentialsMissing) {
          // No Meta credentials — mark posted (no external publish attempted, original behaviour)
          await db
            .update(projectsTable)
            .set({ status: "posted", postedAt: now, updatedAt: new Date() })
            .where(eq(projectsTable.id, project.id));
          logEvent(
            `Project #${project.id} (${project.projectType}) — posted (no Meta credentials, no external publish)`,
            project.id,
            "info",
          );
        } else if (publishResult.facebook.ok) {
          await db
            .update(projectsTable)
            .set({ status: "posted", postedAt: now, updatedAt: new Date() })
            .where(eq(projectsTable.id, project.id));
          const igNote = publishResult.instagram.ok
            ? ` · Instagram ✓ ${publishResult.instagram.postId ?? ""}`
            : publishResult.instagram.skipped
              ? ` · Instagram skipped (${publishResult.instagram.skipped})`
              : ` · Instagram failed: ${publishResult.instagram.error ?? "unknown"}`;
          logEvent(
            `Project #${project.id} (${project.projectType}) — Facebook ✓ post ${publishResult.facebook.postId ?? "?"}${igNote}`,
            project.id,
            "ok",
          );
        } else {
          // Credentials exist but Facebook publish failed — mark as failed for visibility
          await db
            .update(projectsTable)
            .set({ status: "failed", updatedAt: new Date() })
            .where(eq(projectsTable.id, project.id));
          logEvent(
            `Project #${project.id} (${project.projectType}) — Facebook publish FAILED: ${publishResult.facebook.error ?? publishResult.facebook.skipped ?? "unknown"}`,
            project.id,
            "error",
          );
        }

        processed++;
        processedTotal++;
      } catch (err) {
        logEvent(
          `Failed to process project #${project.id}: ${err instanceof Error ? err.message : "unknown"}`,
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
