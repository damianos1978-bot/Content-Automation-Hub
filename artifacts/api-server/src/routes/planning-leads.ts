import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, planningLeadsTable, lettersTable } from "@workspace/db";
import { z } from "zod";
import { generateLetterBody } from "../lib/campaignEmailGenerator";

const router: IRouter = Router();

const LeadBody = z.object({
  council: z.string().min(1),
  applicationRef: z.string().optional(),
  projectAddress: z.string().min(1),
  postcode: z.string().optional(),
  applicant: z.string().optional(),
  agent: z.string().optional(),
  architect: z.string().optional(),
  planningUrl: z.string().optional(),
  projectType: z.string().min(1),
  applicationStatus: z.string().optional(),
  decisionDate: z.string().optional(),
  leadQuality: z.enum(["hot", "warm", "cold"]).optional(),
  nextAction: z.string().optional(),
  postalLetterReady: z.boolean().optional(),
  emailReady: z.boolean().optional(),
  notes: z.string().optional(),
  leadStatus: z.string().optional(),
});

router.get("/planning-leads", async (req, res): Promise<void> => {
  const { council, projectType, leadQuality, leadStatus, applicationStatus } = req.query as Record<string, string>;
  let leads = await db.select().from(planningLeadsTable).orderBy(desc(planningLeadsTable.createdAt));

  if (council) leads = leads.filter(l => l.council.toLowerCase().includes(council.toLowerCase()));
  if (projectType) leads = leads.filter(l => l.projectType === projectType);
  if (leadQuality) leads = leads.filter(l => l.leadQuality === leadQuality);
  if (leadStatus) leads = leads.filter(l => l.leadStatus === leadStatus);
  if (applicationStatus) leads = leads.filter(l => l.applicationStatus === applicationStatus);

  res.json(leads);
});

router.post("/planning-leads", async (req, res): Promise<void> => {
  const parsed = LeadBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const d = parsed.data;
  const [lead] = await db.insert(planningLeadsTable).values({
    council: d.council,
    applicationRef: d.applicationRef ?? null,
    projectAddress: d.projectAddress,
    postcode: d.postcode ?? null,
    applicant: d.applicant ?? null,
    agent: d.agent ?? null,
    architect: d.architect ?? null,
    planningUrl: d.planningUrl ?? null,
    projectType: d.projectType,
    applicationStatus: d.applicationStatus ?? "pending",
    decisionDate: d.decisionDate ?? null,
    leadQuality: d.leadQuality ?? "warm",
    nextAction: d.nextAction ?? null,
    postalLetterReady: d.postalLetterReady ?? false,
    emailReady: d.emailReady ?? false,
    notes: d.notes ?? null,
    leadStatus: d.leadStatus ?? "new",
  }).returning();
  res.status(201).json(lead);
});

router.get("/planning-leads/export", async (req, res): Promise<void> => {
  const leads = await db.select().from(planningLeadsTable).orderBy(desc(planningLeadsTable.createdAt));
  const headers = ["id","council","applicationRef","projectAddress","postcode","applicant","agent","architect","planningUrl","projectType","applicationStatus","decisionDate","leadQuality","leadStatus","nextAction","postalLetterReady","emailReady","notes","createdAt"];
  const csv = [
    headers.join(","),
    ...leads.map(l => headers.map(h => {
      const val = (l as Record<string, unknown>)[h];
      if (val instanceof Date) return val.toISOString().split("T")[0];
      return val != null ? `"${String(val).replace(/"/g, '""')}"` : "";
    }).join(","))
  ].join("\n");
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=planning-leads.csv");
  res.send(csv);
});

router.get("/planning-leads/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [lead] = await db.select().from(planningLeadsTable).where(eq(planningLeadsTable.id, id));
  if (!lead) { res.status(404).json({ error: "Not found" }); return; }
  res.json(lead);
});

router.patch("/planning-leads/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = LeadBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const d = parsed.data;
  const upd: Record<string, unknown> = { updatedAt: new Date() };
  Object.entries(d).forEach(([k, v]) => { if (v !== undefined) upd[k] = v; });

  const [updated] = await db.update(planningLeadsTable).set(upd).where(eq(planningLeadsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/planning-leads/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(planningLeadsTable).where(eq(planningLeadsTable.id, id));
  res.status(204).end();
});

router.post("/planning-leads/:id/generate-letter", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [lead] = await db.select().from(planningLeadsTable).where(eq(planningLeadsTable.id, id));
  if (!lead) { res.status(404).json({ error: "Lead not found" }); return; }

  const { type = "postal", recipientType = "homeowner" } = req.body as Record<string, string>;
  const recipientName = recipientType === "architect" ? (lead.architect ?? lead.agent ?? "") : (lead.applicant ?? "");

  const { salutation, subject, body } = generateLetterBody({
    recipientType: recipientType as "homeowner" | "architect" | "applicant",
    recipientName,
    projectType: lead.projectType,
    projectAddress: lead.projectAddress,
    applicationRef: lead.applicationRef ?? undefined,
    council: lead.council,
  });

  const [letter] = await db.insert(lettersTable).values({
    type,
    recipientType,
    linkedLeadId: lead.id,
    recipientName: recipientName || "The Occupier",
    recipientAddress: `${lead.projectAddress}${lead.postcode ? `, ${lead.postcode}` : ""}`,
    projectType: lead.projectType,
    projectAddress: lead.projectAddress,
    applicationRef: lead.applicationRef ?? null,
    salutation,
    subject,
    body,
    status: "draft",
  }).returning();

  res.status(201).json(letter);
});

export default router;
