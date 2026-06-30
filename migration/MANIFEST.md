# Migration Manifest — D-Core Content Automation Hub

**Status:** MIGRATION_COMPLETED · **Date:** 29 June 2026

Two ready-to-import target packages plus the organised source extraction.

## Package contents

| Entry | Purpose |
|---|---|
| `d-core-construction-website/` | Ready-to-import package for the **D-Core Construction Website** (brand assets, SEO content, gallery placeholder) — see its `MANIFEST.md` |
| `dcore-os/` | Ready-to-import package for the **DCORE Operating System** (brand assets, directory data, business + automation logic, files vault, documents) — see its `MANIFEST.md` |
| `migration-package/` | Source extraction organised by category (brand-assets, website, os, files-vault, documents) plus both `_TARGET-*` folders |
| `EXTRACTION_REPORT.md` | Full found / extracted / review / blocked report |
| `MIGRATION_COMPLETED` | Completion marker |
| `ARCHIVE_STATUS.txt` | Plain-text archive status |

## Transferred to Website
Brand profile, colour palette, 4 logo SVGs, service types, local SEO keywords, hashtags. Code pointers: logo component, shadcn/ui.

## Transferred to DCORE OS
Brand assets, 49-entry directory, 5 ad campaigns, 12-table schema reference, estimator formula, `contentGenerator.ts`, 14-bucket Drive system, 20 document templates. Code pointers: API routes, DB schemas, page modules, estimator PDF/UI, layout, ui library.

## Blocked
Gmail App Password · Meta credentials · GCP OAuth · LinkedIn/Pinterest/YouTube/GBP API access · localStorage runtime state · real gallery media.
