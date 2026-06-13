import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { systemTokensTable } from "@workspace/db";

const router: IRouter = Router();

const META_CREDS_KEY = "meta_credentials";
const META_STATUS_KEY = "meta_status";
const GRAPH_API = "https://graph.facebook.com/v19.0";

interface MetaCredentials {
  appId: string;
  appSecret: string;
  pageId: string;
  instagramAccountId: string;
  pageAccessToken: string;
  webhookVerifyToken: string;
}

interface MetaStatus {
  status: "not_configured" | "credentials_saved" | "token_valid" | "page_accessible" | "instagram_accessible" | "ready_for_publishing" | "requires_api_approval";
  lastTested: string | null;
  lastError: string | null;
  tokenInfo?: { userId?: string; name?: string };
  pageInfo?: { id?: string; name?: string; category?: string };
  instagramInfo?: { id?: string; username?: string; name?: string };
  missingPermissions?: string[];
}

async function getCreds(): Promise<MetaCredentials | null> {
  try {
    const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, META_CREDS_KEY)).limit(1);
    if (!rows.length) return null;
    const v = rows[0].value as MetaCredentials;
    if (!v?.appId) return null;
    return v;
  } catch { return null; }
}

async function getMetaStatus(): Promise<MetaStatus> {
  try {
    const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, META_STATUS_KEY)).limit(1);
    if (!rows.length) return { status: "not_configured", lastTested: null, lastError: null };
    return rows[0].value as MetaStatus;
  } catch { return { status: "not_configured", lastTested: null, lastError: null }; }
}

async function saveMetaStatus(s: MetaStatus): Promise<void> {
  await db.insert(systemTokensTable)
    .values({ key: META_STATUS_KEY, value: s as unknown as Record<string, unknown> })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: s as unknown as Record<string, unknown>, updatedAt: new Date() } });
}

// GET /api/meta/status
router.get("/meta/status", async (req, res): Promise<void> => {
  const creds = await getCreds();
  const status = await getMetaStatus();
  res.json({
    ...status,
    configured: !!creds,
    hasToken: !!(creds?.pageAccessToken),
    hasPageId: !!(creds?.pageId),
    hasInstagramId: !!(creds?.instagramAccountId),
    // Return masked fields only — never return secrets
    appId: creds?.appId ?? null,
    pageId: creds?.pageId ?? null,
    instagramAccountId: creds?.instagramAccountId ?? null,
    webhookVerifyToken: creds?.webhookVerifyToken ?? null,
    appSecretSaved: !!(creds?.appSecret),
    tokenSaved: !!(creds?.pageAccessToken),
  });
});

// POST /api/meta/credentials
router.post("/meta/credentials", async (req, res): Promise<void> => {
  const { appId, appSecret, pageId, instagramAccountId, pageAccessToken, webhookVerifyToken } = req.body as Partial<MetaCredentials>;
  const existing = await getCreds();
  const next: MetaCredentials = {
    appId: appId?.trim() ?? existing?.appId ?? "",
    appSecret: appSecret?.trim() ? appSecret.trim() : (existing?.appSecret ?? ""),
    pageId: pageId?.trim() ?? existing?.pageId ?? "",
    instagramAccountId: instagramAccountId?.trim() ?? existing?.instagramAccountId ?? "",
    pageAccessToken: pageAccessToken?.trim() ?? existing?.pageAccessToken ?? "",
    webhookVerifyToken: webhookVerifyToken?.trim() ?? existing?.webhookVerifyToken ?? "",
  };
  if (!next.appId) { res.status(400).json({ ok: false, error: "Meta App ID is required" }); return; }
  await db.insert(systemTokensTable)
    .values({ key: META_CREDS_KEY, value: next as unknown as Record<string, unknown> })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: next as unknown as Record<string, unknown>, updatedAt: new Date() } });
  const newStatus: MetaStatus = { status: "credentials_saved", lastTested: null, lastError: null };
  await saveMetaStatus(newStatus);
  res.json({ ok: true, status: "credentials_saved" });
});

// DELETE /api/meta/credentials
router.delete("/meta/credentials", async (req, res): Promise<void> => {
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, META_CREDS_KEY));
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, META_STATUS_KEY));
  res.json({ ok: true });
});

// POST /api/meta/test-token  — validate Page Access Token via Graph API
router.post("/meta/test-token", async (req, res): Promise<void> => {
  const creds = await getCreds();
  if (!creds?.pageAccessToken) { res.status(400).json({ ok: false, error: "No page access token saved." }); return; }

  try {
    // Validate token via debug_token or /me
    const meRes = await fetch(`${GRAPH_API}/me?access_token=${encodeURIComponent(creds.pageAccessToken)}&fields=id,name`);
    const me = await meRes.json() as { id?: string; name?: string; error?: { message: string; type: string; code: number } };

    if (me.error) {
      const errMsg = me.error.message;
      await saveMetaStatus({ status: "credentials_saved", lastTested: new Date().toISOString(), lastError: errMsg });
      res.json({ ok: false, error: errMsg, code: me.error.code });
      return;
    }

    // Also check permissions
    const permRes = await fetch(`${GRAPH_API}/me/permissions?access_token=${encodeURIComponent(creds.pageAccessToken)}`);
    const permData = await permRes.json() as { data?: { permission: string; status: string }[] };
    const granted = (permData.data ?? []).filter(p => p.status === "granted").map(p => p.permission);
    const required = ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "instagram_basic", "instagram_content_publish"];
    const missing = required.filter(p => !granted.includes(p));

    const newStatus: MetaStatus = {
      status: missing.length > 0 ? "requires_api_approval" : "token_valid",
      lastTested: new Date().toISOString(),
      lastError: null,
      tokenInfo: { userId: me.id, name: me.name },
      missingPermissions: missing.length > 0 ? missing : undefined,
    };
    await saveMetaStatus(newStatus);
    res.json({ ok: true, userId: me.id, name: me.name, grantedPermissions: granted, missingPermissions: missing, status: newStatus.status });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    await saveMetaStatus({ status: "credentials_saved", lastTested: new Date().toISOString(), lastError: msg });
    res.status(500).json({ ok: false, error: msg });
  }
});

// POST /api/meta/test-page  — test Facebook Page access
router.post("/meta/test-page", async (req, res): Promise<void> => {
  const creds = await getCreds();
  if (!creds?.pageAccessToken || !creds?.pageId) {
    res.status(400).json({ ok: false, error: "Page ID and access token required." }); return;
  }
  try {
    const r = await fetch(`${GRAPH_API}/${encodeURIComponent(creds.pageId)}?access_token=${encodeURIComponent(creds.pageAccessToken)}&fields=id,name,category,fan_count,link`);
    const data = await r.json() as { id?: string; name?: string; category?: string; fan_count?: number; link?: string; error?: { message: string } };
    if (data.error) { res.json({ ok: false, error: data.error.message }); return; }
    const cur = await getMetaStatus();
    const updated: MetaStatus = { ...cur, status: "page_accessible", pageInfo: { id: data.id, name: data.name, category: data.category }, lastError: null };
    await saveMetaStatus(updated);
    res.json({ ok: true, page: { id: data.id, name: data.name, category: data.category, fanCount: data.fan_count, link: data.link } });
  } catch (e) {
    res.status(500).json({ ok: false, error: e instanceof Error ? e.message : "Network error" });
  }
});

// POST /api/meta/test-instagram  — test Instagram Business Account
router.post("/meta/test-instagram", async (req, res): Promise<void> => {
  const creds = await getCreds();
  if (!creds?.pageAccessToken || !creds?.instagramAccountId) {
    res.status(400).json({ ok: false, error: "Instagram Account ID and access token required." }); return;
  }
  try {
    const r = await fetch(`${GRAPH_API}/${encodeURIComponent(creds.instagramAccountId)}?access_token=${encodeURIComponent(creds.pageAccessToken)}&fields=id,name,username,biography,followers_count,media_count`);
    const data = await r.json() as { id?: string; name?: string; username?: string; biography?: string; followers_count?: number; media_count?: number; error?: { message: string } };
    if (data.error) { res.json({ ok: false, error: data.error.message }); return; }
    const cur = await getMetaStatus();
    const updated: MetaStatus = { ...cur, status: "instagram_accessible", instagramInfo: { id: data.id, username: data.username, name: data.name }, lastError: null };
    await saveMetaStatus(updated);
    res.json({ ok: true, instagram: { id: data.id, username: data.username, name: data.name, followers: data.followers_count, posts: data.media_count } });
  } catch (e) {
    res.status(500).json({ ok: false, error: e instanceof Error ? e.message : "Network error" });
  }
});

// POST /api/meta/draft-post  — save a draft post to queue (approval gate, NOT published)
router.post("/meta/draft-post", async (req, res): Promise<void> => {
  const { message, platform, projectId } = req.body as { message?: string; platform?: string; projectId?: number };
  if (!message?.trim()) { res.status(400).json({ ok: false, error: "Post message is required." }); return; }
  // Store as a pending draft in system_tokens
  const DRAFTS_KEY = "meta_draft_queue";
  let drafts: object[] = [];
  try {
    const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, DRAFTS_KEY)).limit(1);
    if (rows.length) drafts = (rows[0].value as { items: object[] })?.items ?? [];
  } catch { /* ignore */ }
  const draft = { id: Date.now(), message: message.trim(), platform: platform ?? "facebook", projectId: projectId ?? null, createdAt: new Date().toISOString(), status: "pending_approval" };
  drafts = [draft, ...drafts].slice(0, 50); // Keep last 50 drafts
  await db.insert(systemTokensTable)
    .values({ key: DRAFTS_KEY, value: { items: drafts } })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: { items: drafts }, updatedAt: new Date() } });
  res.json({ ok: true, draft, message: "Draft saved to approval queue. No post has been published." });
});

// GET /api/meta/drafts
router.get("/meta/drafts", async (req, res): Promise<void> => {
  const DRAFTS_KEY = "meta_draft_queue";
  try {
    const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, DRAFTS_KEY)).limit(1);
    if (!rows.length) { res.json({ items: [] }); return; }
    res.json({ items: (rows[0].value as { items: object[] })?.items ?? [] });
  } catch { res.json({ items: [] }); }
});

export default router;
