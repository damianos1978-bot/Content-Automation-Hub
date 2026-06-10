import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, estimatesTable } from "@workspace/db";
import { z } from "zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const EstimateBody = z.object({
  clientName: z.string().min(1),
  clientEmail: z.string().optional(),
  clientPhone: z.string().optional(),
  postcode: z.string().optional(),
  address: z.string().optional(),
  projectType: z.string().min(1),
  propertyType: z.string().optional(),
  approximateSize: z.string().optional(),
  scope: z.string().optional(),
  standardLevel: z.string().optional(),
  materialsBy: z.string().optional(),
  attachments: z.array(z.string()).optional(),
  guidePriceLow: z.number().int().optional(),
  guidePriceHigh: z.number().int().optional(),
  labourDays: z.number().int().optional(),
  dayRate: z.number().int().optional(),
  materialAllowance: z.number().int().optional(),
  preliminaries: z.number().int().optional(),
  waste: z.number().int().optional(),
  accessParking: z.number().int().optional(),
  contingencyPct: z.number().int().optional(),
  ohpPct: z.number().int().optional(),
  vatIncluded: z.boolean().optional(),
  totalExVat: z.number().int().optional(),
  totalIncVat: z.number().int().optional(),
  assumptions: z.string().optional(),
  exclusions: z.string().optional(),
  siteVisitRequired: z.boolean().optional(),
  siteVisitDate: z.string().optional(),
  siteVisitNotes: z.string().optional(),
  status: z.string().optional(),
  notes: z.string().optional(),
  convertedToContactId: z.number().int().optional(),
});

router.get("/estimates", async (req, res): Promise<void> => {
  try {
    const estimates = await db.select().from(estimatesTable).orderBy(desc(estimatesTable.createdAt));
    res.json(estimates);
  } catch (err) {
    logger.error({ err }, "Failed to list estimates");
    res.status(500).json({ error: "Failed to list estimates" });
  }
});

router.post("/estimates", async (req, res): Promise<void> => {
  const parsed = EstimateBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  try {
    const d = parsed.data;
    const [estimate] = await db.insert(estimatesTable).values({
      clientName: d.clientName,
      clientEmail: d.clientEmail ?? null,
      clientPhone: d.clientPhone ?? null,
      postcode: d.postcode ?? null,
      address: d.address ?? null,
      projectType: d.projectType,
      propertyType: d.propertyType ?? null,
      approximateSize: d.approximateSize ?? null,
      scope: d.scope ?? null,
      standardLevel: d.standardLevel ?? "standard",
      materialsBy: d.materialsBy ?? "d_core",
      attachments: d.attachments ?? [],
      guidePriceLow: d.guidePriceLow ?? null,
      guidePriceHigh: d.guidePriceHigh ?? null,
      labourDays: d.labourDays ?? null,
      dayRate: d.dayRate ?? null,
      materialAllowance: d.materialAllowance ?? null,
      preliminaries: d.preliminaries ?? null,
      waste: d.waste ?? null,
      accessParking: d.accessParking ?? null,
      contingencyPct: d.contingencyPct ?? 10,
      ohpPct: d.ohpPct ?? 15,
      vatIncluded: d.vatIncluded ?? false,
      totalExVat: d.totalExVat ?? null,
      totalIncVat: d.totalIncVat ?? null,
      assumptions: d.assumptions ?? null,
      exclusions: d.exclusions ?? null,
      siteVisitRequired: d.siteVisitRequired ?? false,
      siteVisitDate: d.siteVisitDate ? new Date(d.siteVisitDate) : null,
      siteVisitNotes: d.siteVisitNotes ?? null,
      status: d.status ?? "new_estimate",
      notes: d.notes ?? null,
      convertedToContactId: d.convertedToContactId ?? null,
    }).returning();
    res.status(201).json(estimate);
  } catch (err) {
    logger.error({ err }, "Failed to create estimate");
    res.status(500).json({ error: "Failed to create estimate" });
  }
});

router.get("/estimates/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    const [estimate] = await db.select().from(estimatesTable).where(eq(estimatesTable.id, id));
    if (!estimate) { res.status(404).json({ error: "Not found" }); return; }
    res.json(estimate);
  } catch (err) {
    logger.error({ err }, "Failed to get estimate");
    res.status(500).json({ error: "Failed to get estimate" });
  }
});

router.patch("/estimates/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = EstimateBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  try {
    const d = parsed.data;
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (d.clientName !== undefined) updateData.clientName = d.clientName;
    if (d.clientEmail !== undefined) updateData.clientEmail = d.clientEmail;
    if (d.clientPhone !== undefined) updateData.clientPhone = d.clientPhone;
    if (d.postcode !== undefined) updateData.postcode = d.postcode;
    if (d.address !== undefined) updateData.address = d.address;
    if (d.projectType !== undefined) updateData.projectType = d.projectType;
    if (d.propertyType !== undefined) updateData.propertyType = d.propertyType;
    if (d.approximateSize !== undefined) updateData.approximateSize = d.approximateSize;
    if (d.scope !== undefined) updateData.scope = d.scope;
    if (d.standardLevel !== undefined) updateData.standardLevel = d.standardLevel;
    if (d.materialsBy !== undefined) updateData.materialsBy = d.materialsBy;
    if (d.attachments !== undefined) updateData.attachments = d.attachments;
    if (d.guidePriceLow !== undefined) updateData.guidePriceLow = d.guidePriceLow;
    if (d.guidePriceHigh !== undefined) updateData.guidePriceHigh = d.guidePriceHigh;
    if (d.labourDays !== undefined) updateData.labourDays = d.labourDays;
    if (d.dayRate !== undefined) updateData.dayRate = d.dayRate;
    if (d.materialAllowance !== undefined) updateData.materialAllowance = d.materialAllowance;
    if (d.preliminaries !== undefined) updateData.preliminaries = d.preliminaries;
    if (d.waste !== undefined) updateData.waste = d.waste;
    if (d.accessParking !== undefined) updateData.accessParking = d.accessParking;
    if (d.contingencyPct !== undefined) updateData.contingencyPct = d.contingencyPct;
    if (d.ohpPct !== undefined) updateData.ohpPct = d.ohpPct;
    if (d.vatIncluded !== undefined) updateData.vatIncluded = d.vatIncluded;
    if (d.totalExVat !== undefined) updateData.totalExVat = d.totalExVat;
    if (d.totalIncVat !== undefined) updateData.totalIncVat = d.totalIncVat;
    if (d.assumptions !== undefined) updateData.assumptions = d.assumptions;
    if (d.exclusions !== undefined) updateData.exclusions = d.exclusions;
    if (d.siteVisitRequired !== undefined) updateData.siteVisitRequired = d.siteVisitRequired;
    if (d.siteVisitDate !== undefined) updateData.siteVisitDate = d.siteVisitDate ? new Date(d.siteVisitDate) : null;
    if (d.siteVisitNotes !== undefined) updateData.siteVisitNotes = d.siteVisitNotes;
    if (d.status !== undefined) updateData.status = d.status;
    if (d.notes !== undefined) updateData.notes = d.notes;
    if (d.convertedToContactId !== undefined) updateData.convertedToContactId = d.convertedToContactId;

    const [updated] = await db.update(estimatesTable).set(updateData).where(eq(estimatesTable.id, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }
    res.json(updated);
  } catch (err) {
    logger.error({ err }, "Failed to update estimate");
    res.status(500).json({ error: "Failed to update estimate" });
  }
});

router.delete("/estimates/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    await db.delete(estimatesTable).where(eq(estimatesTable.id, id));
    res.status(204).end();
  } catch (err) {
    logger.error({ err }, "Failed to delete estimate");
    res.status(500).json({ error: "Failed to delete estimate" });
  }
});

export default router;
