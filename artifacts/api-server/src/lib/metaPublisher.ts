import { eq } from "drizzle-orm";
import { db, systemTokensTable } from "@workspace/db";
import { logger } from "./logger";

const GRAPH_API = "https://graph.facebook.com/v19.0";
const META_CREDS_KEY = "meta_credentials";
const META_STATUS_KEY = "meta_status";
export const META_PUBLISH_LOG_KEY = "meta_publish_log";

interface MetaCredentials {
  appId: string;
  appSecret: string;
  pageId: string;
  instagramAccountId: string;
  pageAccessToken: string;
}

export interface PublishLogEntry {
  ts: string;
  projectId: number | null;
  platform: "facebook" | "instagram";
  status: "ok" | "error" | "no_credentials" | "no_content" | "no_image";
  postId?: string;
  error?: string;
  messagePreview?: string;
}

export interface MetaPublishResult {
  facebook: { ok: boolean; postId?: string; error?: string; skipped?: string };
  instagram: { ok: boolean; postId?: string; error?: string; skipped?: string };
  credentialsMissing: boolean;
}

async function getCreds(): Promise<MetaCredentials | null> {
  try {
    const rows = await db
      .select()
      .from(systemTokensTable)
      .where(eq(systemTokensTable.key, META_CREDS_KEY))
      .limit(1);
    if (!rows.length) return null;
    const v = rows[0].value as MetaCredentials;
    if (!v?.pageAccessToken || !v?.pageId) return null;
    return v;
  } catch {
    return null;
  }
}

async function getValidatedStatus(): Promise<string> {
  try {
    const rows = await db
      .select()
      .from(systemTokensTable)
      .where(eq(systemTokensTable.key, META_STATUS_KEY))
      .limit(1);
    if (!rows.length) return "not_configured";
    return (rows[0].value as { status?: string })?.status ?? "not_configured";
  } catch {
    return "not_configured";
  }
}

async function appendPublishLog(entry: PublishLogEntry): Promise<void> {
  try {
    const rows = await db
      .select()
      .from(systemTokensTable)
      .where(eq(systemTokensTable.key, META_PUBLISH_LOG_KEY))
      .limit(1);
    const existing: PublishLogEntry[] = rows.length
      ? ((rows[0].value as { items: PublishLogEntry[] })?.items ?? [])
      : [];
    const updated = [entry, ...existing].slice(0, 200);
    await db
      .insert(systemTokensTable)
      .values({ key: META_PUBLISH_LOG_KEY, value: { items: updated } })
      .onConflictDoUpdate({
        target: systemTokensTable.key,
        set: { value: { items: updated }, updatedAt: new Date() },
      });
  } catch (e) {
    logger.error({ err: e }, "Failed to write meta publish log");
  }
}

export async function publishToMeta(opts: {
  projectId: number | null;
  facebookMessage: string;
  instagramCaption: string;
  imageUrl?: string;
}): Promise<MetaPublishResult> {
  const creds = await getCreds();

  if (!creds) {
    await appendPublishLog({
      ts: new Date().toISOString(),
      projectId: opts.projectId,
      platform: "facebook",
      status: "no_credentials",
      error: "No Meta credentials configured",
    });
    return {
      facebook: { ok: false, error: "No Meta credentials configured. Add them in Meta Connect." },
      instagram: { ok: false, error: "No Meta credentials configured." },
      credentialsMissing: true,
    };
  }

  const validStatus = await getValidatedStatus();
  const validatedStatuses = ["token_valid", "page_accessible", "instagram_accessible", "ready_for_publishing"];
  if (!validatedStatuses.includes(validStatus)) {
    logger.warn({ validStatus }, "Meta credentials exist but not yet validated — attempting publish anyway");
  }

  const result: MetaPublishResult = {
    facebook: { ok: false },
    instagram: { ok: false },
    credentialsMissing: false,
  };

  const fbMessage = opts.facebookMessage.trim();

  if (!fbMessage) {
    result.facebook = { ok: false, skipped: "No Facebook message content" };
    await appendPublishLog({
      ts: new Date().toISOString(),
      projectId: opts.projectId,
      platform: "facebook",
      status: "no_content",
    });
  } else {
    try {
      const fbRes = await fetch(`${GRAPH_API}/${encodeURIComponent(creds.pageId)}/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: fbMessage, access_token: creds.pageAccessToken }),
      });
      const fbData = await fbRes.json() as {
        id?: string;
        error?: { message: string; code: number; type: string };
      };
      if (fbData.error) {
        const errMsg = `${fbData.error.message} (code ${fbData.error.code})`;
        result.facebook = { ok: false, error: errMsg };
        await appendPublishLog({
          ts: new Date().toISOString(),
          projectId: opts.projectId,
          platform: "facebook",
          status: "error",
          error: errMsg,
          messagePreview: fbMessage.slice(0, 120),
        });
        logger.error({ fbError: fbData.error, projectId: opts.projectId }, "Facebook publish failed");
      } else {
        result.facebook = { ok: true, postId: fbData.id };
        await appendPublishLog({
          ts: new Date().toISOString(),
          projectId: opts.projectId,
          platform: "facebook",
          status: "ok",
          postId: fbData.id,
          messagePreview: fbMessage.slice(0, 120),
        });
        logger.info({ postId: fbData.id, projectId: opts.projectId }, "Facebook post published");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error";
      result.facebook = { ok: false, error: msg };
      await appendPublishLog({
        ts: new Date().toISOString(),
        projectId: opts.projectId,
        platform: "facebook",
        status: "error",
        error: msg,
      });
      logger.error({ err: e, projectId: opts.projectId }, "Facebook publish network error");
    }
  }

  if (!creds.instagramAccountId) {
    result.instagram = { ok: false, skipped: "No Instagram Account ID configured in Meta Connect" };
  } else if (!opts.imageUrl?.trim()) {
    result.instagram = {
      ok: false,
      skipped: "Instagram API requires a public image URL — text-only posts are not supported. Provide imageUrl.",
    };
    await appendPublishLog({
      ts: new Date().toISOString(),
      projectId: opts.projectId,
      platform: "instagram",
      status: "no_image",
    });
  } else {
    const caption = opts.instagramCaption.trim() || fbMessage;
    try {
      const containerRes = await fetch(
        `${GRAPH_API}/${encodeURIComponent(creds.instagramAccountId)}/media`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: opts.imageUrl.trim(),
            caption,
            access_token: creds.pageAccessToken,
          }),
        },
      );
      const container = await containerRes.json() as {
        id?: string;
        error?: { message: string; code: number };
      };
      if (container.error || !container.id) {
        const err = container.error?.message ?? "Failed to create media container";
        result.instagram = { ok: false, error: err };
        await appendPublishLog({
          ts: new Date().toISOString(),
          projectId: opts.projectId,
          platform: "instagram",
          status: "error",
          error: err,
        });
        logger.error({ igError: container.error, projectId: opts.projectId }, "Instagram container creation failed");
      } else {
        const publishRes = await fetch(
          `${GRAPH_API}/${encodeURIComponent(creds.instagramAccountId)}/media_publish`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              creation_id: container.id,
              access_token: creds.pageAccessToken,
            }),
          },
        );
        const published = await publishRes.json() as {
          id?: string;
          error?: { message: string; code: number };
        };
        if (published.error || !published.id) {
          const err = published.error?.message ?? "Failed to publish Instagram media";
          result.instagram = { ok: false, error: err };
          await appendPublishLog({
            ts: new Date().toISOString(),
            projectId: opts.projectId,
            platform: "instagram",
            status: "error",
            error: err,
          });
          logger.error({ igError: published.error, projectId: opts.projectId }, "Instagram publish failed");
        } else {
          result.instagram = { ok: true, postId: published.id };
          await appendPublishLog({
            ts: new Date().toISOString(),
            projectId: opts.projectId,
            platform: "instagram",
            status: "ok",
            postId: published.id,
          });
          logger.info({ postId: published.id, projectId: opts.projectId }, "Instagram post published");
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error";
      result.instagram = { ok: false, error: msg };
      await appendPublishLog({
        ts: new Date().toISOString(),
        projectId: opts.projectId,
        platform: "instagram",
        status: "error",
        error: msg,
      });
      logger.error({ err: e, projectId: opts.projectId }, "Instagram publish network error");
    }
  }

  return result;
}

export async function getPublishLog(): Promise<PublishLogEntry[]> {
  try {
    const rows = await db
      .select()
      .from(systemTokensTable)
      .where(eq(systemTokensTable.key, META_PUBLISH_LOG_KEY))
      .limit(1);
    if (!rows.length) return [];
    return (rows[0].value as { items: PublishLogEntry[] })?.items ?? [];
  } catch {
    return [];
  }
}
