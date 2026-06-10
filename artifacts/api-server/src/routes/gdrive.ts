import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { systemTokensTable } from "@workspace/db";

const router: IRouter = Router();

const SCOPES = "https://www.googleapis.com/auth/drive.readonly";
const DEFAULT_FOLDER_ID = "1wNlXtRIkh9c8Vq2jtwMlXGkytiv_vT-U";

interface DriveToken {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  expiry_date?: number;
  authorizedAt?: string;
}

function getGoogleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

function getRedirectUri(req: Parameters<Parameters<typeof router.get>[1]>[0]): string {
  const env = process.env.GOOGLE_REDIRECT_URI;
  if (env) return env;
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) {
    const domain = domains.split(",")[0].trim();
    return `https://${domain}/api/gdrive/callback`;
  }
  const host = req.get("host") ?? "localhost";
  return `${req.protocol}://${host}/api/gdrive/callback`;
}

async function getStoredToken(): Promise<DriveToken | null> {
  const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, "google_drive_token"));
  if (!rows.length) return null;
  return rows[0].value as DriveToken;
}

async function saveToken(token: DriveToken): Promise<void> {
  await db.insert(systemTokensTable)
    .values({ key: "google_drive_token", value: token as unknown as Record<string, unknown>, updatedAt: new Date() })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: token as unknown as Record<string, unknown>, updatedAt: new Date() } });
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

router.get("/gdrive/status", async (req, res): Promise<void> => {
  const cfg = getGoogleConfig();
  if (!cfg) {
    res.json({ configured: false, authorized: false, redirectUri: null });
    return;
  }
  const token = await getStoredToken();
  res.json({
    configured: true,
    authorized: !!token?.access_token,
    authorizedAt: token?.authorizedAt ?? null,
    redirectUri: getRedirectUri(req),
  });
});

router.get("/gdrive/auth", (req, res): void => {
  const cfg = getGoogleConfig();
  if (!cfg) {
    res.status(400).json({ error: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET not set in Replit Secrets." });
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

  const cfg = getGoogleConfig();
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
  const cfg = getGoogleConfig();
  if (!cfg) {
    res.status(400).json({ ok: false, error: "not_configured", message: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to Replit Secrets." });
    return;
  }

  let token = await getStoredToken();
  if (!token?.access_token) {
    res.status(401).json({ ok: false, error: "not_authorized", message: "Not authorized. Click 'Authorize Google Drive' to connect." });
    return;
  }

  const folderId = process.env.GDRIVE_FOLDER_ID ?? DEFAULT_FOLDER_ID;

  const tryFetch = async (accessToken: string) =>
    fetch(
      `https://www.googleapis.com/drive/v3/files?q='${folderId}'+in+parents&pageSize=20&orderBy=name&fields=files(id,name,mimeType,size,modifiedTime)`,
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
    const body = await filesRes.text();
    if (filesRes.status === 401) {
      res.status(401).json({ ok: false, error: "access_denied", message: "Access denied — please re-authorize.", needsReauth: true });
    } else {
      res.status(filesRes.status).json({ ok: false, error: "drive_api_error", message: body });
    }
    return;
  }

  const data = await filesRes.json() as { files?: { id: string; name: string; mimeType: string; size?: string; modifiedTime?: string }[] };
  res.json({ ok: true, fileCount: data.files?.length ?? 0, files: data.files ?? [], authorizedAt: token.authorizedAt ?? null });
});

router.delete("/gdrive/token", async (req, res): Promise<void> => {
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, "google_drive_token"));
  res.json({ ok: true });
});

export default router;
