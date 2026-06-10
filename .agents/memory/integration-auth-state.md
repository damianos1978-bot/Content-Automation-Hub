---
name: Integration auth localStorage keys
description: Keys used by integration-auth, scheduler, brand-assets pages to persist state across sessions
---

All integration and scheduler state is stored in browser localStorage (no backend settings table). Keys:

- `dcore_global_settings` — `{ dryRun: boolean, manualApproval: boolean, blockIfDisconnected: boolean }`
- `dcore_integration_states` — keyed by integration id (`google_drive`, `smtp_gmail`, `website_blog`, `google_business`, `facebook`, `instagram`, `linkedin`, `pinterest`, `youtube`, `search_console`, `analytics`). Each: `{ status, accountUrl, notes, lastTested, lastConnected, checklistDone }`
- `dcore_scheduler_config` — `{ dryRun, manualApproval, blockUnconnected, activeDays[], startTime, endTime, maxPostsPerDay, defaultPlatforms[], emailApprovalNotify }`
- `dcore_uploaded_logos` — `{ full, compact, square, favicon, social_preview }` — base64 data URLs of uploaded logo image files
- `dcore_gdrive_checklist` — per-step boolean record for Google Drive OAuth checklist
- `dcore_gdrive_folder_url` — saved Google Drive folder URL

**Why:** No backend settings table was built in MVP. localStorage gives instant persistence without extra API routes. If a backend settings store is added later, migrate these keys to a `/api/settings` endpoint.
