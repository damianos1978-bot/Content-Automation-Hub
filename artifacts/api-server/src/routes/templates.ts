import { Router, type IRouter } from "express";
import { db, templatesTable } from "@workspace/db";
import { TEMPLATE_LIBRARY } from "../lib/contentGenerator";

const router: IRouter = Router();

router.get("/templates", async (_req, res): Promise<void> => {
  const existing = await db.select().from(templatesTable);
  if (existing.length === 0) {
    const inserted = await db
      .insert(templatesTable)
      .values(TEMPLATE_LIBRARY)
      .returning();
    res.json(inserted);
    return;
  }
  res.json(existing);
});

export default router;
