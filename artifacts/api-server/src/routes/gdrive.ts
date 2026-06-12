import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { systemTokensTable } from "@workspace/db";

const router: IRouter = Router();

const SCOPES = [
  "https://www.googleapis.com/auth/drive.readonly",
  "https://www.googleapis.com/auth/drive.metadata.readonly",
  "https://www.googleapis.com/auth/drive.file",
].join(" ");

const GDRIVE_CFG_KEY = "gdrive_oauth_config";
const GDRIVE_TOKEN_KEY = "google_drive_token";
const GDRIVE_CONNECTED_KEY = "gdrive_connected";

interface GdriveOAuthConfig {
  clientId: string;
  clientSecret: string;
  folderId?: string;
}

interface DriveToken {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  expiry_date?: number;
  authorizedAt?: string;
}

async function getOAuthConfigFromDb(): Promise<GdriveOAuthConfig | null> {
  try {
    const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, GDRIVE_CFG_KEY)).limit(1);
    if (!rows.length) return null;
    const v = rows[0].value as GdriveOAuthConfig;
    if (!v?.clientId || !v?.clientSecret) return null;
    return v;
  } catch { return null; }
}

async function getGoogleConfig(): Promise<{ clientId: string; clientSecret: string; folderId?: string } | null> {
  const db_cfg = await getOAuthConfigFromDb();
  if (db_cfg) return db_cfg;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret, folderId: process.env.GDRIVE_FOLDER_ID };
}

async function getStoredToken(): Promise<DriveToken | null> {
  const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, GDRIVE_TOKEN_KEY)).limit(1);
  if (!rows.length) return null;
  return rows[0].value as DriveToken;
}

async function saveToken(token: DriveToken): Promise<void> {
  await db.insert(systemTokensTable)
    .values({ key: GDRIVE_TOKEN_KEY, value: token as unknown as Record<string, unknown>, updatedAt: new Date() })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: token as unknown as Record<string, unknown>, updatedAt: new Date() } });
}

async function setConnected(val: boolean): Promise<void> {
  await db.insert(systemTokensTable)
    .values({ key: GDRIVE_CONNECTED_KEY, value: { connected: val } })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: { connected: val }, updatedAt: new Date() } });
}

async function isConnected(): Promise<boolean> {
  const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, GDRIVE_CONNECTED_KEY)).limit(1);
  if (!rows.length) return false;
  return (rows[0].value as { connected: boolean })?.connected === true;
}

async function refreshAccessToken(cfg: { clientId: string; clientSecret: string }, refreshToken: string): Promise<string | null> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json() as { access_token?: string };
  return data.access_token ?? null;
}

function getRedirectUri(req: Parameters<Parameters<typeof router.get>[1]>[0]): string {
  const env = process.env.GOOGLE_REDIRECT_URI;
  if (env) return env;
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) {
    const domain = domains.split(",")[0]!.trim();
    return `https://${domain}/api/gdrive/callback`;
  }
  const host = req.get("host") ?? "localhost";
  return `${req.protocol}://${host}/api/gdrive/callback`;
}

router.get("/gdrive/redirect-uri", (req, res): void => {
  res.json({ redirectUri: getRedirectUri(req) });
});

router.get("/gdrive/config", async (req, res): Promise<void> => {
  const dbCfg = await getOAuthConfigFromDb();
  const token = await getStoredToken();
  const connected = await isConnected();
  const redirectUri = getRedirectUri(req);

  if (!dbCfg) {
    const envId = process.env.GOOGLE_CLIENT_ID;
    if (envId) {
      res.json({
        saved: true, source: "env", redirectUri,
        clientId: envId, hasSecret: true,
        folderId: process.env.GDRIVE_FOLDER_ID ?? null,
        authorized: !!token?.access_token,
        connected,
      });
      return;
    }
    res.json({ saved: false, source: null, redirectUri, clientId: null, hasSecret: false, folderId: null, authorized: false, connected: false });
    return;
  }

  res.json({
    saved: true, source: "database", redirectUri,
    clientId: dbCfg.clientId,
    hasSecret: !!dbCfg.clientSecret,
    folderId: dbCfg.folderId ?? null,
    authorized: !!token?.access_token,
    connected,
    authorizedAt: token?.authorizedAt ?? null,
  });
});

router.post("/gdrive/config", async (req, res): Promise<void> => {
  const { clientId, clientSecret, folderId } = req.body as { clientId?: string; clientSecret?: string; folderId?: string };
  if (!clientId?.trim()) {
    res.status(400).json({ ok: false, error: "clientId is required" });
    return;
  }
  const existing = await getOAuthConfigFromDb();
  const finalSecret = clientSecret?.trim() || existing?.clientSecret;
  if (!finalSecret) {
    res.status(400).json({ ok: false, error: "Client Secret is required" });
    return;
  }
  const cfg: GdriveOAuthConfig = {
    clientId: clientId.trim(),
    clientSecret: finalSecret,
    folderId: folderId?.trim() || existing?.folderId,
  };
  await db.insert(systemTokensTable)
    .values({ key: GDRIVE_CFG_KEY, value: cfg })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: cfg, updatedAt: new Date() } });
  await setConnected(false);
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, GDRIVE_TOKEN_KEY));
  res.json({ ok: true, message: "Google OAuth credentials saved. Click Authorize to connect your account." });
});

router.delete("/gdrive/config", async (req, res): Promise<void> => {
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, GDRIVE_CFG_KEY));
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, GDRIVE_TOKEN_KEY));
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, GDRIVE_CONNECTED_KEY));
  res.json({ ok: true });
});

router.get("/gdrive/status", async (req, res): Promise<void> => {
  const cfg = await getGoogleConfig();
  if (!cfg) {
    res.json({ configured: false, authorized: false, connected: false, redirectUri: getRedirectUri(req) });
    return;
  }
  const token = await getStoredToken();
  const connected = await isConnected();
  res.json({
    configured: true,
    authorized: !!token?.access_token,
    connected,
    authorizedAt: token?.authorizedAt ?? null,
    redirectUri: getRedirectUri(req),
  });
});

router.get("/gdrive/auth", async (req, res): Promise<void> => {
  const cfg = await getGoogleConfig();
  if (!cfg) {
    res.status(400).json({ error: "Google OAuth credentials not configured. Add them in the Google Drive settings page." });
    return;
  }
  const redirectUri = getRedirectUri(req);
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    prompt: "consent",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

router.get("/gdrive/callback", async (req, res): Promise<void> => {
  const { code, error } = req.query as { code?: string; error?: string };
  const basePath = process.env.BASE_PATH ?? "";
  const spaBase = basePath.replace(/\/$/, "");

  if (error || !code) {
    res.redirect(`${spaBase}/google-drive?oauth=error&message=${encodeURIComponent(error ?? "no_code")}`);
    return;
  }

  const cfg = await getGoogleConfig();
  if (!cfg) {
    res.redirect(`${spaBase}/google-drive?oauth=error&message=not_configured`);
    return;
  }

  const redirectUri = getRedirectUri(req);

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json() as DriveToken & { error?: string };
    if (tokenData.error || !tokenData.access_token) {
      res.redirect(`${spaBase}/google-drive?oauth=error&message=${encodeURIComponent(tokenData.error ?? "token_failed")}`);
      return;
    }

    await saveToken({ ...tokenData, authorizedAt: new Date().toISOString() });
    res.redirect(`${spaBase}/google-drive?oauth=success`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown_error";
    res.redirect(`${spaBase}/google-drive?oauth=error&message=${encodeURIComponent(msg)}`);
  }
});

router.get("/gdrive/test", async (req, res): Promise<void> => {
  const cfg = await getGoogleConfig();
  if (!cfg) {
    res.status(400).json({ ok: false, error: "not_configured", message: "Configure Google OAuth credentials first." });
    return;
  }

  let token = await getStoredToken();
  if (!token?.access_token) {
    res.status(401).json({ ok: false, error: "not_authorized", message: "Not authorized. Click Authorize to connect your Google account." });
    return;
  }

  const folderId = cfg.folderId ?? "root";
  const query = folderId === "root"
    ? "'root' in parents"
    : `'${folderId}' in parents`;

  const tryFetch = async (accessToken: string) =>
    fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&pageSize=20&orderBy=name&fields=files(id,name,mimeType,size,modifiedTime)`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

  let filesRes = await tryFetch(token.access_token);

  if (filesRes.status === 401 && token.refresh_token) {
    const newToken = await refreshAccessToken(cfg, token.refresh_token);
    if (newToken) {
      token = { ...token, access_token: newToken };
      await saveToken(token);
      filesRes = await tryFetch(newToken);
    }
  }

  if (!filesRes.ok) {
    await setConnected(false);
    const body = await filesRes.text();
    if (filesRes.status === 401) {
      res.status(401).json({ ok: false, error: "access_denied", message: "Access denied — please re-authorize.", needsReauth: true });
    } else {
      res.status(filesRes.status).json({ ok: false, error: "drive_api_error", message: body });
    }
    return;
  }

  const data = await filesRes.json() as { files?: { id: string; name: string; mimeType: string; size?: string; modifiedTime?: string }[] };
  await setConnected(true);
  res.json({
    ok: true,
    fileCount: data.files?.length ?? 0,
    files: data.files ?? [],
    authorizedAt: token.authorizedAt ?? null,
    folderId,
  });
});

async function getValidAccessToken(): Promise<string | null> {
  const cfg = await getGoogleConfig();
  if (!cfg) return null;
  const token = await getStoredToken();
  if (!token?.access_token) return null;
  if (token.expiry_date && Date.now() < token.expiry_date - 60_000) return token.access_token;
  if (!token.refresh_token) return null;
  const fresh = await refreshAccessToken(cfg, token.refresh_token);
  if (!fresh) return null;
  await saveToken({ ...token, access_token: fresh, expiry_date: Date.now() + 3600_000 });
  return fresh;
}

export async function uploadTextToDrive(filename: string, content: string): Promise<string | null> {
  const cfg = await getGoogleConfig();
  const accessToken = await getValidAccessToken();
  if (!accessToken) return null;

  const folderId = cfg?.folderId;
  const metadata: Record<string, unknown> = { name: filename, mimeType: "text/plain" };
  if (folderId) metadata.parents = [folderId];

  const boundary = "dcore_boundary_" + Date.now();
  const body = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "",
    content,
    `--${boundary}--`,
  ].join("\r\n");

  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!res.ok) return null;
  const data = await res.json() as { id?: string };
  return data.id ?? null;
}

router.post("/gdrive/upload-text", async (req, res): Promise<void> => {
  const { filename, content } = req.body as { filename?: string; content?: string };
  if (!filename?.trim() || !content?.trim()) {
    res.status(400).json({ ok: false, error: "filename and content are required" });
    return;
  }
  const connected = await isConnected();
  if (!connected) {
    res.status(400).json({ ok: false, error: "Google Drive not connected. Authorize first." });
    return;
  }
  const fileId = await uploadTextToDrive(filename.trim(), content.trim());
  if (!fileId) {
    res.status(500).json({ ok: false, error: "Upload failed. Check Drive authorization." });
    return;
  }
  res.json({ ok: true, fileId });
});

router.post("/gdrive/folder", async (req, res): Promise<void> => {
  const { folderId } = req.body as { folderId?: string };
  if (!folderId?.trim()) {
    res.status(400).json({ ok: false, error: "folderId is required" });
    return;
  }
  const existing = await getOAuthConfigFromDb();
  if (!existing) {
    res.status(400).json({ ok: false, error: "No OAuth config found. Save credentials first." });
    return;
  }
  const updated = { ...existing, folderId: folderId.trim() };
  await db.insert(systemTokensTable)
    .values({ key: GDRIVE_CFG_KEY, value: updated })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: updated, updatedAt: new Date() } });
  await setConnected(false);
  res.json({ ok: true, message: "Folder updated. Run Test again to confirm." });
});

router.delete("/gdrive/token", async (req, res): Promise<void> => {
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, GDRIVE_TOKEN_KEY));
  await setConnected(false);
  res.json({ ok: true });
});

export default router;
