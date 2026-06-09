import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, lettersTable } from "@workspace/db";
import { z } from "zod";
import { generateLetterBody } from "../lib/campaignEmailGenerator";

const router: IRouter = Router();

const GenerateBody = z.object({
  type: z.enum(["postal", "email"]).optional(),
  recipientType: z.enum(["homeowner", "architect", "applicant"]).optional(),
  linkedLeadId: z.number().int().optional(),
  linkedContactId: z.number().int().optional(),
  recipientName: z.string().min(1),
  recipientCompany: z.string().optional(),
  recipientAddress: z.string().optional(),
  recipientEmail: z.string().optional(),
  projectType: z.string().optional(),
  projectAddress: z.string().optional(),
  applicationRef: z.string().optional(),
  council: z.string().optional(),
});

router.get("/letters", async (req, res): Promise<void> => {
  const { status, type, recipientType } = req.query as Record<string, string>;
  let letters = await db.select().from(lettersTable).orderBy(desc(lettersTable.createdAt));

  if (status) letters = letters.filter(l => l.status === status);
  if (type) letters = letters.filter(l => l.type === type);
  if (recipientType) letters = letters.filter(l => l.recipientType === recipientType);

  res.json(letters);
});

router.post("/letters/generate", async (req, res): Promise<void> => {
  const parsed = GenerateBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const d = parsed.data;
  const { salutation, subject, body } = generateLetterBody({
    recipientType: (d.recipientType ?? "homeowner") as "homeowner" | "architect" | "applicant",
    recipientName: d.recipientName,
    projectType: d.projectType,
    projectAddress: d.projectAddress,
    applicationRef: d.applicationRef,
    council: d.council,
  });

  const [letter] = await db.insert(lettersTable).values({
    type: d.type ?? "postal",
    recipientType: d.recipientType ?? "homeowner",
    linkedLeadId: d.linkedLeadId ?? null,
    linkedContactId: d.linkedContactId ?? null,
    recipientName: d.recipientName,
    recipientCompany: d.recipientCompany ?? null,
    recipientAddress: d.recipientAddress ?? null,
    recipientEmail: d.recipientEmail ?? null,
    projectType: d.projectType ?? null,
    projectAddress: d.projectAddress ?? null,
    applicationRef: d.applicationRef ?? null,
    salutation,
    subject,
    body,
    status: "draft",
  }).returning();

  res.status(201).json(letter);
});

router.get("/letters/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [l] = await db.select().from(lettersTable).where(eq(lettersTable.id, id));
  if (!l) { res.status(404).json({ error: "Not found" }); return; }
  res.json(l);
});

router.patch("/letters/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const body = req.body as Record<string, unknown>;
  const upd: Record<string, unknown> = { updatedAt: new Date() };
  const allowed = ["body", "subject", "salutation", "status", "recipientName", "recipientAddress", "recipientEmail", "notes"];
  allowed.forEach(k => { if (k in body) upd[k] = body[k]; });

  const [updated] = await db.update(lettersTable).set(upd).where(eq(lettersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.post("/letters/:id/approve", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [updated] = await db.update(lettersTable).set({ status: "approved", approvedAt: new Date(), updatedAt: new Date() }).where(eq(lettersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/letters/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(lettersTable).where(eq(lettersTable.id, id));
  res.status(204).end();
});

router.get("/letters/:id/export", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [l] = await db.select().from(lettersTable).where(eq(lettersTable.id, id));
  if (!l) { res.status(404).json({ error: "Not found" }); return; }
  res.setHeader("Content-Type", "text/plain");
  res.setHeader("Content-Disposition", `attachment; filename=letter-${l.id}.txt`);
  res.send(l.body);
});

export default router;
