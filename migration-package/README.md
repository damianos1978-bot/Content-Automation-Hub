# D-Core Content Automation Hub — Migration Package

**Status:** EXTRACTED_AND_ARCHIVED
**Role of this project:** ARCHIVE SOURCE ONLY — no further development.

This package contains everything reusable, extracted and organised by destination.
Each file notes its original source location in the Hub.

## Destination map

| Folder | Destination | Contents |
|---|---|---|
| `brand-assets/` | **Brand Assets** | Company profile, colour palette, 4 logo SVGs (favicon, square, compact, full) |
| `website/` | **D-Core Construction Website** | Service types, local SEO keywords, hashtag library |
| `os/` | **DCORE Operating System** | Jobs/supplier/tender directory, ad campaign templates, DB schema reference, estimator cost logic |
| `files-vault/` | **Files Vault** | 14-bucket Google Drive classification system |
| `documents/` | **Documents** | RAMS / Quotes / Invoices / Letters / Site document template catalogue |
| `gallery/` | **Gallery** | (empty — no real project media stored in the Hub; see owner-review notes) |
| `archive/` | **Archive** | (empty — items below are flagged for archival/retirement, not migrated) |

## What goes where (item-level)

### → Brand Assets
- `brand-profile.json` — name, website, email, phone, 7 service areas, DS Brothers endorsement strip
- `brand-colours.json` — 8-colour palette with usage labels
- `logo-favicon.svg`, `logo-square.svg`, `logo-compact.svg`, `logo-full.svg` — vector logos

### → Website
- `content-library.json` — 12 service types, 8 local SEO keywords, 6 base + 60 service hashtags

### → OS
- `jobs-directory.json` — 49 UK construction resources (7 tenders, 9 registrations, 8 planning, 9 specialists, 10 suppliers, 9 ad channels)
- `ads-campaigns.json` — 5 seed paid-ad campaigns
- `db-schema-reference.md` — 12 Drizzle tables + estimator cost formula
- (code) `contentGenerator.ts` — 12-type × 8-platform template engine (copy file directly)

### → Files Vault
- `drive-buckets.json` — 14 buckets with keywords + classification lifecycle

### → Documents
- `document-templates.json` — 20 template specs across 5 categories

## Items requiring owner review
- **Project media / Gallery** — the Hub stores uploaded files by name only (UI-state); no actual binaries exist to migrate. Owner must supply real before/during/after photos.
- **localStorage seed data** — jobs notes, starred items, scheduler config, uploaded logos live in browser localStorage, not the DB. Owner must export from their own browser if needed.
- **DS Brothers endorsement** — confirm whether to keep on new-brand logos.

## Items technically blocked (require owner credentials — out of scope for extraction)
- Gmail App Password (SMTP send)
- Meta App ID / Secret / Page ID / Token / IG ID (FB + IG publishing)
- GCP OAuth Client ID + Secret (Google Drive sync)
- LinkedIn / Pinterest / YouTube / GBP — require approved API access

## Source project
D-Core Content Automation Hub (`content-automation-hub.replit.app`). See `EXTRACTED_AND_ARCHIVED.md` at project root.
