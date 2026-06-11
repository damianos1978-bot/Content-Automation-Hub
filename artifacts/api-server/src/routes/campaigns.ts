import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, campaignsTable, contactsTable } from "@workspace/db";
import type { EmailDraft } from "@workspace/db";
import { z } from "zod";
import nodemailer from "nodemailer";
import {
  generateArchitectOutreachEmail,
  generateHomeownerOutreachEmail,
} from "../lib/campaignEmailGenerator";
import { getSmtpConfig, createSmtpTransporter } from "./email";

const router: IRouter = Router();

const CampaignBody = z.object({
  name: z.string().min(1),
  type: z.enum(["architect_outreach", "homeowner", "general"]).optional(),
  brochureFile: z.string().optional(),
  targetAudience: z.string().optional(),
  notes: z.string().optional(),
});

router.get("/campaigns/stats", async (req, res): Promise<void> => {
  const campaigns = await db.select().from(campaignsTable);
  const allDrafts: EmailDraft[] = campaigns.flatMap(c => (c.emailDrafts ?? []) as EmailDraft[]);

  res.json({
    totalCampaigns: campaigns.length,
    newLeads: allDrafts.filter(d => d.status === "draft").length,
    brochureSent: allDrafts.filter(d => d.status === "sent").length,
    followUpsDue: allDrafts.filter(d => d.status === "approved").length,
    replied: allDrafts.filter(d => d.status === "replied").length,
    interested: allDrafts.filter(d => d.status === "interested").length,
    notSuitable: allDrafts.filter(d => d.status === "not_suitable").length,
    converted: campaigns.reduce((s, c) => s + c.totalConverted, 0),
  });
});

router.get("/campaigns", async (req, res): Promise<void> => {
  const campaigns = await db.select().from(campaignsTable).orderBy(desc(campaignsTable.createdAt));
  res.json(campaigns);
});

router.post("/campaigns", async (req, res): Promise<void> => {
  const parsed = CampaignBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [campaign] = await db.insert(campaignsTable).values({
    name: parsed.data.name,
    type: parsed.data.type ?? "architect_outreach",
    brochureFile: parsed.data.brochureFile ?? null,
    targetAudience: parsed.data.targetAudience ?? null,
    notes: parsed.data.notes ?? null,
    status: "draft",
    emailDrafts: [],
    totalContacts: 0,
    totalSent: 0,
    totalReplied: 0,
    totalInterested: 0,
    totalConverted: 0,
  }).returning();
  res.status(201).json(campaign);
});

router.get("/campaigns/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [c] = await db.select().from(campaignsTable).where(eq(campaignsTable.id, id));
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  res.json(c);
});

router.patch("/campaigns/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const body = req.body as Record<string, unknown>;
  const upd: Record<string, unknown> = { updatedAt: new Date() };
  const allowed = ["name", "type", "status", "brochureFile", "targetAudience", "notes", "emailDrafts", "totalContacts", "totalSent", "totalReplied", "totalInterested", "totalConverted"];
  allowed.forEach(k => { if (k in body) upd[k] = body[k]; });

  const [updated] = await db.update(campaignsTable).set(upd).where(eq(campaignsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/campaigns/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(campaignsTable).where(eq(campaignsTable.id, id));
  res.status(204).end();
});

router.post("/campaigns/:id/generate-emails", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [campaign] = await db.select().from(campaignsTable).where(eq(campaignsTable.id, id));
  if (!campaign) { res.status(404).json({ error: "Campaign not found" }); return; }

  const { contactIds } = req.body as { contactIds?: number[] };

  let contacts = await db.select().from(contactsTable).orderBy(desc(contactsTable.createdAt));
  if (contactIds && contactIds.length > 0) {
    contacts = contacts.filter(c => contactIds.includes(c.id));
  }

  const existingIds = new Set(((campaign.emailDrafts ?? []) as EmailDraft[]).map(d => String(d.contactId)));
  const newDrafts: EmailDraft[] = [];

  for (const contact of contacts) {
    if (existingIds.has(String(contact.id))) continue;
    if (!contact.email) continue;

    let draft: EmailDraft;
    if (campaign.type === "architect_outreach") {
      draft = generateArchitectOutreachEmail(contact.contactName, contact.email, contact.company ?? undefined);
    } else {
      draft = generateHomeownerOutreachEmail(contact.contactName, contact.email);
    }
    draft.contactId = contact.id;
    newDrafts.push(draft);
  }

  const allDrafts = [...((campaign.emailDrafts ?? []) as EmailDraft[]), ...newDrafts];

  const [updated] = await db
    .update(campaignsTable)
    .set({
      emailDrafts: allDrafts,
      totalContacts: allDrafts.length,
      status: "draft",
      updatedAt: new Date(),
    })
    .where(eq(campaignsTable.id, id))
    .returning();

  res.json({ generated: newDrafts.length, campaign: updated });
});

router.post("/campaigns/:id/approve", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [updated] = await db
    .update(campaignsTable)
    .set({ status: "approved", approvedAt: new Date(), updatedAt: new Date() })
    .where(eq(campaignsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.patch("/campaigns/:id/drafts/:draftId", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const { draftId } = req.params;
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [campaign] = await db.select().from(campaignsTable).where(eq(campaignsTable.id, id));
  if (!campaign) { res.status(404).json({ error: "Campaign not found" }); return; }

  const drafts = ((campaign.emailDrafts ?? []) as EmailDraft[]).map(d =>
    d.id === draftId ? { ...d, ...(req.body as Partial<EmailDraft>) } : d
  );

  const [updated] = await db
    .update(campaignsTable)
    .set({ emailDrafts: drafts, updatedAt: new Date() })
    .where(eq(campaignsTable.id, id))
    .returning();
  res.json(updated);
});

router.post("/campaigns/:id/send", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const cfg = await getSmtpConfig();
  if (!cfg) {
    res.status(400).json({
      ok: false,
      error: "SMTP not configured. Open Settings → SMTP Email to enter your credentials.",
    });
    return;
  }

  const [campaign] = await db.select().from(campaignsTable).where(eq(campaignsTable.id, id));
  if (!campaign) { res.status(404).json({ error: "Campaign not found" }); return; }
  if (campaign.status !== "approved") {
    res.status(400).json({ error: "Campaign must be approved before sending." }); return;
  }

  const drafts = (campaign.emailDrafts ?? []) as EmailDraft[];
  const toSend = drafts.filter(d => d.status === "draft" || d.status === "approved");
  if (toSend.length === 0) {
    res.status(400).json({ error: "No unsent drafts. All drafts are already sent or marked." }); return;
  }

  const transporter = createSmtpTransporter(cfg);
  let sent = 0;
  const errors: string[] = [];
  const updatedDrafts = drafts.map(d => ({ ...d }));

  for (const draft of toSend) {
    try {
      await transporter.sendMail({
        from: `"D-Core Construction Ltd" <${cfg.from}>`,
        to: draft.recipientEmail,
        subject: draft.subjectLine,
        text: draft.body + "\n\n---\nTo unsubscribe reply UNSUBSCRIBE.\nD-Core Construction Ltd · dcoreconstruction.co.uk · 07538 001562",
        html: `<div style="font-family:Arial,sans-serif;max-width:580px;line-height:1.6">
          <pre style="white-space:pre-wrap;font-family:Arial,sans-serif">${draft.body}</pre>
          <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
          <p style="color:#999;font-size:12px">D-Core Construction Ltd · dcoreconstruction.co.uk · 07538 001562<br/>
          To unsubscribe reply UNSUBSCRIBE to this email.</p>
        </div>`,
      });
      const idx = updatedDrafts.findIndex(d => d.id === draft.id);
      if (idx !== -1) updatedDrafts[idx]!.status = "sent";
      sent++;
    } catch (err) {
      errors.push(`${draft.recipientEmail}: ${err instanceof Error ? err.message : "failed"}`);
    }
    await new Promise(r => setTimeout(r, 300));
  }

  const totalSent = updatedDrafts.filter(d => d.status === "sent").length;
  const [updated] = await db.update(campaignsTable)
    .set({ emailDrafts: updatedDrafts, totalSent, status: "sent", updatedAt: new Date() })
    .where(eq(campaignsTable.id, id))
    .returning();

  res.json({ ok: true, sent, failed: errors.length, errors, campaign: updated });
});

export default router;
