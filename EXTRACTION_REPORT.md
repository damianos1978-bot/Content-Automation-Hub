# D-Core Content Automation Hub — Extraction Report

**Status:** MIGRATION_COMPLETED — permanently archived & hidden
**Date:** 29 June 2026
**Targets:** D-Core Construction Website · DCORE Operating System

## Reusable items found & extracted

| Category | Items | Destination |
|---|---|---|
| Brand assets | Company profile, 8-colour palette, 4 logo SVGs | Both |
| SEO content | 12 service types, 8 local keywords, 66 hashtags | Website |
| Directory data | 49 UK construction resources (tenders, registration, planning, specialists, suppliers, ad channels) | OS |
| Ad templates | 5 paid-ad campaign seeds | OS |
| Business logic | 12-table Drizzle schema reference, estimator cost formula | OS |
| Automation logic | `contentGenerator.ts` — 12 types × 8 platforms | OS |
| Files vault | 14-bucket Drive classification system | OS |
| Documents/templates | 20 template specs (RAMS, Quotes, Invoices, Letters, Site) | OS |
| Code pointers | API routes, DB schemas, UI components, page modules, PDF generator | OS / Website |

## Items requiring owner review
- Gallery project media — Hub stored filenames only; owner must supply real photos.
- localStorage runtime state (jobs notes/starred, scheduler config, uploaded logos) — owner exports from browser.
- DS Brothers endorsement strip — confirm keep/remove on new-brand logos.

## Items technically blocked (owner credentials)
- Gmail App Password (SMTP)
- Meta App ID / Secret / Page ID / Token / IG ID
- GCP OAuth Client ID + Secret (Drive sync)
- LinkedIn / Pinterest / YouTube / GBP — require approved API access

## Final archive status
EXTRACTED_AND_ARCHIVED → MIGRATION_COMPLETED. No further development.
