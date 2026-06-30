# D-CORE Auto Publisher

> **STATUS: MIGRATION_COMPLETED — PERMANENTLY ARCHIVED & HIDDEN (29 June 2026)** — Do not continue development. All reusable items transferred to two target packages: `migration-package/_TARGET-WEBSITE/` (D-Core Construction Website) and `migration-package/_TARGET-DCORE-OS/` (DCORE Operating System), each with a `MANIFEST.md`. See `MIGRATION_COMPLETED.md` and `EXTRACTED_AND_ARCHIVED.md`.

Maximum-automation content publishing dashboard for D-Core Construction Ltd. Upload project photos, select service type, and generate a full content pack for Google Business, Facebook, Instagram, LinkedIn, Pinterest, YouTube Shorts, Blog, and SEO in one click.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/dcore-publisher run dev` — run the frontend (port 22830)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter routing, shadcn/ui, lucide-react, react-icons/si, framer-motion, TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → `lib/api-client-react`)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/routes/` — Express route handlers (projects, dashboard, templates)
- `artifacts/api-server/src/lib/contentGenerator.ts` — Template-based content generation (all 12 project types, no AI needed)
- `artifacts/dcore-publisher/src/pages/` — All 8 frontend pages
- `artifacts/dcore-publisher/src/components/layout.tsx` — Sidebar + top nav layout
- `lib/db/src/schema/` — Drizzle ORM schemas (projects, content_packs, templates)
- `lib/api-client-react/src/generated/` — Auto-generated React Query hooks and Zod schemas (do not edit)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)

## Architecture decisions

- **Template-based content generation** — No AI/OpenAI dependency. Smart template library in `contentGenerator.ts` generates personalised, platform-optimised copy for all 12 construction service types. Content is immediately editable.
- **Contract-first API** — OpenAPI spec drives Orval codegen; frontend uses only generated hooks, never raw fetch.
- **File upload is UI-state only** — Files are listed by name in the project record; no actual file storage needed for the MVP. Attach object storage when ready.
- **Publishing integrations are placeholders** — The integrations page shows all 10 platform cards as "Not Connected". Content pack generation works fully; actual posting APIs are not wired up.
- **react-icons/si v5 note** — `SiLinkedin` does not exist in v5. Use `Linkedin` from `lucide-react` instead.

## Product

- **Dashboard** — Live stats (total, pending review, scheduled, posted this week), recent activity, quick actions
- **New Project / Upload** — Drag-and-drop media upload, project type selector with auto-detect, one-click content pack generation, inline preview of all 8 platform outputs
- **Project Library** — Searchable/filterable list with status badges and inline actions (Generate, Approve, Regenerate, Mark Posted, Delete)
- **Project Detail** — Full tabbed content pack editor for all platforms, editable text areas, hashtag/keyword display, action buttons, JSON export
- **Content Calendar** — Weekly grid (Mon–Sun) with colour-coded project entries by status, navigation arrows, Today button
- **Templates Library** — 12 service-type template cards with tabbed platform previews
- **Integrations** — 10 platform cards (placeholder) with company profile grid and placeholder banner
- **Status Board** — Kanban columns for all 7 statuses (Draft, Needs Review, Approved, Scheduled, Posted, Failed, Pending Connection)

## Company profile (hardcoded)

- **Name:** D-Core Construction Ltd
- **Website:** https://dcoreconstruction.co.uk
- **Email:** info@dcoreconstruction.co.uk
- **Phone:** 07538 001562
- **Areas:** Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge, West London

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `react-icons/si` v5 does not export `SiLinkedin` — use `Linkedin` from `lucide-react` instead
- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec changes before touching frontend code
- Run `pnpm --filter @workspace/db run push` after schema changes in `lib/db/src/schema/`
- Do not run `pnpm dev` at workspace root — use workflow restart or `pnpm --filter @workspace/<name> run dev`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
