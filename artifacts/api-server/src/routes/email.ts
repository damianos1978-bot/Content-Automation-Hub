import { Router, type IRouter } from "express";
import nodemailer from "nodemailer";

const router: IRouter = Router();

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

export function getSmtpConfig(): SmtpConfig | null {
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

router.get("/email/status", (req, res): void => {
  const cfg = getSmtpConfig();
  res.json({
    configured: !!cfg,
    host: cfg?.host ?? null,
    port: cfg?.port ?? null,
    user: cfg?.user ? cfg.user.replace(/(?<=.{2}).(?=.*@)/g, "*") : null,
  });
});

router.post("/email/test", async (req, res): Promise<void> => {
  const cfg = getSmtpConfig();
  if (!cfg) {
    res.status(400).json({
      ok: false,
      error: "SMTP not configured. Add SMTP_HOST, SMTP_USER, SMTP_PASS to Replit Secrets.",
    });
    return;
  }
  try {
    const transporter = createSmtpTransporter(cfg);
    await transporter.verify();
    await transporter.sendMail({
      from: `"D-Core Auto Publisher" <${cfg.from}>`,
      to: cfg.user,
      subject: "D-Core SMTP Test — Connection Verified ✓",
      text: `SMTP test passed at ${new Date().toLocaleString("en-GB")}. Your email sending is configured correctly.`,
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
    res.json({ ok: true, message: `Test email sent to ${cfg.user}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown SMTP error";
    res.status(500).json({ ok: false, error: message });
  }
});

export default router;
