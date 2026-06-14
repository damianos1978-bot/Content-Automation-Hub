import { Router, type IRouter } from "express";
import { eq, desc, ilike, or } from "drizzle-orm";
import { db, contactsTable } from "@workspace/db";
import { z } from "zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const ContactBody = z.object({
  company: z.string().optional(),
  contactName: z.string().min(1),
  role: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  source: z.string().optional(),
  area: z.string().optional(),
  consentStatus: z.string().optional(),
  consentNotes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  lastContacted: z.string().optional(),
  followUpDate: z.string().optional(),
  campaignStatus: z.string().optional(),
  relationshipStatus: z.string().optional(),
  brochureSent: z.boolean().optional(),
  brochureSentAt: z.string().optional(),
  callbackDate: z.string().optional(),
  dealValue: z.number().int().optional(),
  notes: z.string().optional(),
});

router.get("/contacts", async (req, res): Promise<void> => {
  const { search, role, area, campaignStatus, relationshipStatus } = req.query as Record<string, string>;
  let contacts = await db.select().from(contactsTable).orderBy(desc(contactsTable.createdAt));

  if (search) {
    const s = search.toLowerCase();
    contacts = contacts.filter(c =>
      c.contactName.toLowerCase().includes(s) ||
      (c.company ?? "").toLowerCase().includes(s) ||
      (c.email ?? "").toLowerCase().includes(s)
    );
  }
  if (role) contacts = contacts.filter(c => c.role === role);
  if (area) contacts = contacts.filter(c => c.area === area);
  if (campaignStatus) contacts = contacts.filter(c => c.campaignStatus === campaignStatus);
  if (relationshipStatus) contacts = contacts.filter(c => c.relationshipStatus === relationshipStatus);
  const { source, limit } = req.query as Record<string, string>;
  if (source) contacts = contacts.filter(c => c.source === source);
  if (limit) { const n = parseInt(limit, 10); if (!isNaN(n) && n > 0) contacts = contacts.slice(0, n); }

  res.json(contacts);
});

router.post("/contacts", async (req, res): Promise<void> => {
  const parsed = ContactBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const d = parsed.data;
  const [contact] = await db.insert(contactsTable).values({
    company: d.company ?? null,
    contactName: d.contactName,
    role: d.role ?? null,
    email: d.email ?? null,
    phone: d.phone ?? null,
    website: d.website ?? null,
    source: d.source ?? null,
    area: d.area ?? null,
    consentStatus: d.consentStatus ?? "unknown",
    consentNotes: d.consentNotes ?? null,
    tags: d.tags ?? [],
    lastContacted: d.lastContacted ? new Date(d.lastContacted) : null,
    followUpDate: d.followUpDate ? new Date(d.followUpDate) : null,
    campaignStatus: d.campaignStatus ?? "new",
    relationshipStatus: d.relationshipStatus ?? "prospect",
    brochureSent: d.brochureSent ?? false,
    brochureSentAt: d.brochureSentAt ? new Date(d.brochureSentAt) : null,
    callbackDate: d.callbackDate ? new Date(d.callbackDate) : null,
    dealValue: d.dealValue ?? null,
    notes: d.notes ?? null,
  }).returning();
  res.status(201).json(contact);
});

router.post("/contacts/import", async (req, res): Promise<void> => {
  const { rows } = req.body as { rows: Array<Record<string, string>> };
  if (!Array.isArray(rows) || rows.length === 0) {
    res.status(400).json({ error: "No rows provided" }); return;
  }
  const inserted: unknown[] = [];
  for (const row of rows) {
    if (!row.contactName && !row.contact_name) continue;
    const [c] = await db.insert(contactsTable).values({
      company: row.company ?? null,
      contactName: row.contactName ?? row.contact_name ?? "Unknown",
      role: row.role ?? null,
      email: row.email ?? null,
      phone: row.phone ?? null,
      website: row.website ?? null,
      source: row.source ?? "CSV Import",
      area: row.area ?? null,
      consentStatus: row.consentStatus ?? row.consent_status ?? "unknown",
      consentNotes: row.consentNotes ?? row.consent_notes ?? null,
      tags: [],
      campaignStatus: "new",
      relationshipStatus: "prospect",
      brochureSent: false,
      notes: row.notes ?? null,
    }).returning();
    inserted.push(c);
  }
  res.status(201).json({ imported: inserted.length, contacts: inserted });
});

router.get("/contacts/export", async (req, res): Promise<void> => {
  const contacts = await db.select().from(contactsTable).orderBy(desc(contactsTable.createdAt));
  const headers = ["id","contactName","company","role","email","phone","area","source","consentStatus","campaignStatus","relationshipStatus","brochureSent","tags","notes","lastContacted","followUpDate","createdAt"];
  const csv = [
    headers.join(","),
    ...contacts.map(c => headers.map(h => {
      const val = (c as Record<string, unknown>)[h];
      if (Array.isArray(val)) return `"${val.join("; ")}"`;
      if (val instanceof Date) return val.toISOString().split("T")[0];
      return val != null ? `"${String(val).replace(/"/g, '""')}"` : "";
    }).join(","))
  ].join("\n");
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=contacts.csv");
  res.send(csv);
});

router.options("/leads/intake", (_req, res): void => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.status(204).end();
});

router.post("/leads/intake", async (req, res): Promise<void> => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  const body = req.body as {
    name?: string; email?: string; phone?: string;
    message?: string; postcode?: string; source?: string;
  };

  if (!body.name && !body.email) {
    res.status(400).json({ ok: false, error: "name or email is required" });
    return;
  }

  const [contact] = await db.insert(contactsTable).values({
    contactName: body.name ?? body.email ?? "Website Lead",
    email: body.email ?? null,
    phone: body.phone ?? null,
    source: body.source ?? "website_form",
    role: "Homeowner",
    area: body.postcode ?? null,
    notes: body.message ?? null,
    campaignStatus: "new",
    relationshipStatus: "prospect",
    consentStatus: "form_submit",
    consentNotes: `Submitted via ${body.source ?? "website_form"} on ${new Date().toISOString()}`,
    brochureSent: false,
    tags: [],
  }).returning();

  logger.info({ contactId: contact.id, source: body.source }, "Lead intake received");
  res.status(201).json({ ok: true, id: contact.id });
});

router.get("/website-bridge/status", async (_req, res): Promise<void> => {
  const rows = await db
    .select({ source: contactsTable.source, createdAt: contactsTable.createdAt })
    .from(contactsTable)
    .where(
      or(
        eq(contactsTable.source, "website_form"),
        eq(contactsTable.source, "website"),
        eq(contactsTable.source, "bridge_test"),
        ilike(contactsTable.source, "website%"),
      )
    )
    .orderBy(desc(contactsTable.createdAt))
    .limit(200);

  const realLeads = rows.filter(r => r.source !== "bridge_test");
  const testLeads = rows.filter(r => r.source === "bridge_test");
  const lastLeadAt = realLeads[0]?.createdAt ?? testLeads[0]?.createdAt ?? null;
  const status = realLeads.length > 0 ? "connected" : rows.length > 0 ? "endpoint_ready" : "endpoint_ready";

  res.json({
    endpointHealthy: true,
    endpointUrl: "/api/leads/intake",
    leadsReceived: realLeads.length,
    testLeadsReceived: testLeads.length,
    lastLeadAt,
    status,
  });
});

router.get("/contacts/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [c] = await db.select().from(contactsTable).where(eq(contactsTable.id, id));
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  res.json(c);
});

router.patch("/contacts/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = ContactBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const d = parsed.data;
  const upd: Record<string, unknown> = { updatedAt: new Date() };
  if (d.company !== undefined) upd.company = d.company;
  if (d.contactName !== undefined) upd.contactName = d.contactName;
  if (d.role !== undefined) upd.role = d.role;
  if (d.email !== undefined) upd.email = d.email;
  if (d.phone !== undefined) upd.phone = d.phone;
  if (d.website !== undefined) upd.website = d.website;
  if (d.source !== undefined) upd.source = d.source;
  if (d.area !== undefined) upd.area = d.area;
  if (d.consentStatus !== undefined) upd.consentStatus = d.consentStatus;
  if (d.consentNotes !== undefined) upd.consentNotes = d.consentNotes;
  if (d.tags !== undefined) upd.tags = d.tags;
  if (d.lastContacted !== undefined) upd.lastContacted = d.lastContacted ? new Date(d.lastContacted) : null;
  if (d.followUpDate !== undefined) upd.followUpDate = d.followUpDate ? new Date(d.followUpDate) : null;
  if (d.campaignStatus !== undefined) upd.campaignStatus = d.campaignStatus;
  if (d.relationshipStatus !== undefined) upd.relationshipStatus = d.relationshipStatus;
  if (d.brochureSent !== undefined) upd.brochureSent = d.brochureSent;
  if (d.brochureSentAt !== undefined) upd.brochureSentAt = d.brochureSentAt ? new Date(d.brochureSentAt) : null;
  if (d.callbackDate !== undefined) upd.callbackDate = d.callbackDate ? new Date(d.callbackDate) : null;
  if (d.dealValue !== undefined) upd.dealValue = d.dealValue;
  if (d.notes !== undefined) upd.notes = d.notes;

  const [updated] = await db.update(contactsTable).set(upd).where(eq(contactsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/contacts/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(contactsTable).where(eq(contactsTable.id, id));
  res.status(204).end();
});

export default router;
