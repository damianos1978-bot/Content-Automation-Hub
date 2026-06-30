# Migration Target: D-Core Construction Website

**Status:** MIGRATION_COMPLETED
**Source:** D-Core Content Automation Hub (archived)

All reusable items destined for the public-facing website, transferred and ready to import.

## Items transferred (physical files in this folder)

| Category | Item | Path |
|---|---|---|
| Brand assets | Company profile (name, website, email, phone, areas) | `brand-assets/brand-profile.json` |
| Brand assets | 8-colour palette + usage | `brand-assets/brand-colours.json` |
| Brand assets / Images | Logo — full | `brand-assets/logo-full.svg` |
| Brand assets / Images | Logo — compact (header) | `brand-assets/logo-compact.svg` |
| Brand assets / Images | Logo — square (social) | `brand-assets/logo-square.svg` |
| Brand assets / Images | Logo — favicon | `brand-assets/logo-favicon.svg` |
| SEO content | 12 service types + labels | `seo-content/content-library.json` |
| SEO content | 8 local SEO keywords | `seo-content/content-library.json` |
| SEO content | 6 base + 60 service hashtags | `seo-content/content-library.json` |

## Code pointers (copy from source repo — reusable UI/components)

| Item | Source path |
|---|---|
| Logo React component (variant-aware) | `artifacts/dcore-publisher/src/components/dcore-logo.tsx` |
| shadcn/ui component library (buttons, cards, forms, etc.) | `artifacts/dcore-publisher/src/components/ui/` |

## Blocked / owner-supplied
- **Gallery images** — no real project media exists in the Hub (filenames only). Owner must supply before/during/after photos.
