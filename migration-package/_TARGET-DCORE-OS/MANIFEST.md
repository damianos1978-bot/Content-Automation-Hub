# Migration Target: DCORE Operating System

**Status:** MIGRATION_COMPLETED
**Source:** D-Core Content Automation Hub (archived)

All reusable operational/business items, transferred and ready to import.

## Items transferred (physical files in this folder)

| Category | Item | Path |
|---|---|---|
| Brand assets | Company profile | `brand-assets/brand-profile.json` |
| Brand assets | Colour palette | `brand-assets/brand-colours.json` |
| Brand assets / Images | 4 logo SVGs | `brand-assets/logo-*.svg` |
| Data / Workflows | 49-entry UK construction directory (tenders, registration, planning, specialists, suppliers, ad channels) | `data/jobs-directory.json` |
| Data / Automation | 5 paid-ad campaign templates | `data/ads-campaigns.json` |
| Business logic | 12-table Drizzle DB schema reference | `business-logic/db-schema-reference.md` |
| Business logic | Estimator cost formula (labour/materials/prelims/O&P/VAT/guide range) | `business-logic/db-schema-reference.md` |
| Automation logic | Content-pack engine — 12 types × 8 platforms (full source) | `business-logic/contentGenerator.ts` |
| Files vault | 14-bucket Drive classification + keywords + lifecycle | `files-vault/drive-buckets.json` |
| Documents / Templates | 20 template specs (RAMS, Quotes, Invoices, Letters, Site) | `documents/document-templates.json` |

## Code pointers (copy from source repo — modules / components / workflows)

| Item | Source path |
|---|---|
| API route handlers (projects, estimates, contacts, campaigns, letters, gdrive, ai, brand-assets, templates) | `artifacts/api-server/src/routes/` |
| DB schemas (Drizzle) | `lib/db/src/schema/` |
| Estimator PDF generator | `artifacts/dcore-publisher/src/lib/generateEstimatePdf.ts` |
| Estimator UI + cost logic | `artifacts/dcore-publisher/src/pages/estimator.tsx` |
| Dashboard / sidebar layout | `artifacts/dcore-publisher/src/components/layout.tsx` |
| shadcn/ui component library | `artifacts/dcore-publisher/src/components/ui/` |
| Page modules (CRM, planning leads, jobs, ads, documents, drive, calendar, status board) | `artifacts/dcore-publisher/src/pages/` |

## Blocked items (require owner credentials — out of scope)
- Gmail App Password (SMTP send)
- Meta App ID / Secret / Page ID / Token / IG ID (FB + IG publishing)
- GCP OAuth Client ID + Secret (Google Drive sync)
- LinkedIn / Pinterest / YouTube / GBP — require approved API access
- localStorage runtime state (jobs notes/starred, scheduler config, uploaded logos) — owner must export from browser
