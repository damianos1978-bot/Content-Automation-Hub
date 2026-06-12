import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { systemTokensTable } from "@workspace/db";

const router: IRouter = Router();
const BRAND_KEY = "brand_assets";

interface BrandAssets {
  masterLogo: string | null;
  masterLogoSupplied: boolean;
  slots: Record<string, string>;
}

async function getBrandAssets(): Promise<BrandAssets> {
  try {
    const rows = await db.select().from(systemTokensTable).where(eq(systemTokensTable.key, BRAND_KEY)).limit(1);
    if (!rows.length) return { masterLogo: null, masterLogoSupplied: false, slots: {} };
    const v = rows[0].value as BrandAssets;
    return { masterLogo: v.masterLogo ?? null, masterLogoSupplied: v.masterLogoSupplied ?? false, slots: v.slots ?? {} };
  } catch { return { masterLogo: null, masterLogoSupplied: false, slots: {} }; }
}

router.get("/brand-assets", async (req, res): Promise<void> => {
  const data = await getBrandAssets();
  res.json(data);
});

router.post("/brand-assets", async (req, res): Promise<void> => {
  const body = req.body as Partial<BrandAssets>;
  const current = await getBrandAssets();
  const next: BrandAssets = {
    masterLogo: body.masterLogo !== undefined ? body.masterLogo : current.masterLogo,
    masterLogoSupplied: body.masterLogoSupplied !== undefined ? body.masterLogoSupplied : current.masterLogoSupplied,
    slots: body.slots !== undefined ? body.slots : current.slots,
  };
  await db.insert(systemTokensTable)
    .values({ key: BRAND_KEY, value: next as unknown as Record<string, unknown> })
    .onConflictDoUpdate({ target: systemTokensTable.key, set: { value: next as unknown as Record<string, unknown>, updatedAt: new Date() } });
  res.json({ ok: true });
});

router.delete("/brand-assets", async (req, res): Promise<void> => {
  await db.delete(systemTokensTable).where(eq(systemTokensTable.key, BRAND_KEY));
  res.json({ ok: true });
});

export { getBrandAssets };
export default router;
