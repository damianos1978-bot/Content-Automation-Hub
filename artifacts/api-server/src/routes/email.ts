import { Router, type IRouter } from "express";
import nodemailer from "nodemailer";
import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { systemTokensTable } from "@workspace/db";

const router: IRouter = Router();

const SMTP_CFG_KEY = "smtp_config";
const SMTP_CONNECTED_KEY = "smtp_connected";

interface SmtpStoredConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

async function getSmtpConfigFromDb(): Promise<SmtpStoredConfig | null> {
  try {
    const row = await db
      .select()
      .from(systemTokensTable)
      .where(eq(systemTokensTable.key, SMTP_CFG_KEY))
      .limit(1);
    if (row.length === 0) return null;
    const v = row[0].value as SmtpStoredConfig;
    if (!v?.host || !v?.user || !v?.pass) return null;
    return v;
  } catch {
    return null;
  }
}

async function isSmtpConnected(): Promise<boolean> {
  try {
    const row = await db
      .select()
      .from(systemTokensTable)
      .where(eq(systemTokensTable.key, SMTP_CONNECTED_KEY))
      .limit(1);
    if (row.length === 0) return false;
    return (row[0].value as { connected: boolean })?.connected === true;
  } catch {
    return false;
  }
}

async function setSmtpConnected(val: boolean) {
  await db
    .insert(systemTokensTable)
    .values({ key: SMTP_CONNECTED_KEY, value: { connected: val } })
    .onConflictDoUpdate({
      target: systemTokensTable.key,
      set: { value: { connected: val }, updatedAt: new Date() },
    });
}

export async function getSmtpConfig(): Promise<SmtpConfig | null> {
  const dbCfg = await getSmtpConfigFromDb();
  if (dbCfg) return dbCfg;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  return {
    host,
    port: parseInt(process.env.SMTP_PORT ?? "587", 10),
    user,
    pass,
    from: process.env.SMTP_FROM ?? user,
  };
}

export function createSmtpTransporter(cfg: SmtpConfig) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    auth: { user: cfg.user, pass: cfg.pass },
    tls: { rejectUnauthorized: false },
  });
}

router.get("/email/status", async (req, res): Promise<void> => {
  const cfg = await getSmtpConfig();
  const connected = cfg ? await isSmtpConnected() : false;
  res.json({
    configured: !!cfg,
    connected,
    host: cfg?.host ?? null,
    port: cfg?.port ?? null,
    user: cfg?.user ? cfg.user.replace(/(?<=.{2}).(?=.*@)/g, "*") : null,
    source: await getSmtpConfigFromDb() ? "database" : (cfg ? "env" : null),
  });
});

router.get("/smtp/config", async (req, res): Promise<void> => {
  const dbCfg = await getSmtpConfigFromDb();
  const connected = dbCfg ? await isSmtpConnected() : false;
  if (!dbCfg) {
    const envHost = process.env.SMTP_HOST;
    const envUser = process.env.SMTP_USER;
    if (envHost && envUser) {
      res.json({
        saved: true,
        source: "env",
        connected: true,
        host: envHost,
        port: parseInt(process.env.SMTP_PORT ?? "587", 10),
        user: envUser,
        from: process.env.SMTP_FROM ?? envUser,
        hasPass: true,
      });
      return;
    }
    res.json({ saved: false, source: null, connected: false, host: null, port: 587, user: null, from: null, hasPass: false });
    return;
  }
  res.json({
    saved: true,
    source: "database",
    connected,
    host: dbCfg.host,
    port: dbCfg.port,
    user: dbCfg.user,
    from: dbCfg.from,
    hasPass: !!dbCfg.pass,
  });
});

router.post("/smtp/config", async (req, res): Promise<void> => {
  const { host, port, user, pass, from } = req.body as {
    host: string; port: number; user: string; pass?: string; from?: string;
  };
  if (!host || !user) {
    res.status(400).json({ ok: false, error: "host and user are required" });
    return;
  }
  const existing = await getSmtpConfigFromDb();
  const finalPass = pass && pass.trim() ? pass.trim() : (existing?.pass ?? "");
  if (!finalPass) {
    res.status(400).json({ ok: false, error: "Password is required" });
    return;
  }
  const cfg: SmtpStoredConfig = {
    host: host.trim(),
    port: Number(port) || 587,
    user: user.trim(),
    pass: finalPass,
    from: (from?.trim() || user.trim()),
  };
  await db
    .insert(systemTokensTable)
    .values({ key: SMTP_CFG_KEY, value: cfg })
    .onConflictDoUpdate({
      target: systemTokensTable.key,
      set: { value: cfg, updatedAt: new Date() },
    });
  await setSmtpConnected(false);
  res.json({ ok: true, message: "SMTP configuration saved. Run Test Connection to verify." });
});

router.delete("/smtp/config", async (req, res): Promise<void> => {
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, SMTP_CFG_KEY));
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, SMTP_CONNECTED_KEY));
  res.json({ ok: true, message: "SMTP configuration removed." });
});

router.post("/smtp/test", async (req, res): Promise<void> => {
  const { to } = req.body as { to?: string };
  const cfg = await getSmtpConfig();
  if (!cfg) {
    res.status(400).json({ ok: false, error: "SMTP not configured. Save your settings first." });
    return;
  }
  const recipient = to?.trim() || cfg.user;
  try {
    const transporter = createSmtpTransporter(cfg);
    await transporter.verify();
    await transporter.sendMail({
      from: `"D-Core Auto Publisher" <${cfg.from}>`,
      to: recipient,
      subject: "D-Core SMTP Test — Connection Verified ✓",
      text: `SMTP test passed at ${new Date().toLocaleString("en-GB")}. Your email configuration is working correctly.`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;padding:28px;background:#0f2444;color:#e0e8f0;border-radius:10px;border:1px solid #c9a84c40">
          <div style="border-left:4px solid #c9a84c;padding-left:16px;margin-bottom:20px">
            <h2 style="color:#c9a84c;margin:0 0 4px">D-Core Auto Publisher</h2>
            <p style="color:#9fb3c8;margin:0;font-size:13px">Email Campaign Engine</p>
          </div>
          <h3 style="color:#4ade80;margin:0 0 12px">✓ SMTP Connection Verified</h3>
          <p style="color:#9fb3c8;font-size:14px">Test sent at <strong style="color:#e0e8f0">${new Date().toLocaleString("en-GB")}</strong>.</p>
          <p style="color:#9fb3c8;font-size:14px">Your email configuration is working correctly. You can now send campaigns from D-Core Auto Publisher.</p>
          <hr style="border:none;border-top:1px solid #1e3a5f;margin:20px 0"/>
          <p style="color:#4a6480;font-size:12px">D-Core Construction Ltd · Northolt · West London · dcoreconstruction.co.uk</p>
        </div>`,
    });
    await setSmtpConnected(true);
    res.json({ ok: true, message: `Test email sent to ${recipient}. SMTP is now marked as Connected.` });
  } catch (err) {
    await setSmtpConnected(false);
    const message = err instanceof Error ? err.message : "Unknown SMTP error";
    res.status(500).json({ ok: false, error: message });
  }
});

router.post("/email/test", async (req, res): Promise<void> => {
  const cfg = await getSmtpConfig();
  if (!cfg) {
    res.status(400).json({ ok: false, error: "SMTP not configured." });
    return;
  }
  try {
    const transporter = createSmtpTransporter(cfg);
    await transporter.verify();
    await transporter.sendMail({
      from: `"D-Core Auto Publisher" <${cfg.from}>`,
      to: cfg.user,
      subject: "D-Core SMTP Test — Connection Verified ✓",
      text: `SMTP test passed at ${new Date().toLocaleString("en-GB")}.`,
      html: `<p>SMTP test passed at ${new Date().toLocaleString("en-GB")}.</p>`,
    });
    await setSmtpConnected(true);
    res.json({ ok: true, message: `Test email sent to ${cfg.user}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown SMTP error";
    res.status(500).json({ ok: false, error: message });
  }
});

export default router;
