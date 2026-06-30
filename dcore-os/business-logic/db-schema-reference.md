# DCORE OS — Reusable Data Model (Drizzle / PostgreSQL)

Source: `lib/db/src/schema/`. These table definitions are directly portable to the DCORE Operating System.

| Schema file | Purpose |
|---|---|
| `projects.ts` | Construction projects: title, type, description, status, media files, scheduling |
| `content_packs.ts` | Generated marketing content per project across 8 platforms |
| `templates.ts` | Reusable content templates per project type |
| `contacts.ts` | CRM: name, company, role, email, phone, website, area, tags, relationship status, deal value |
| `planning_leads.ts` | Planning applications: council, ref, address, applicant/architect, project type, quality, letter/email status |
| `campaigns.ts` | Outreach campaigns: name, type, brochure, target audience, email drafts, performance stats |
| `estimates.ts` | Estimation: client info, project specs, cost breakdown (labour, materials, prelims, waste, O&P, contingency, VAT) |
| `letters.ts` | Correspondence: type, recipient, project link, subject, body, approval status |
| `system_tokens.ts` | Generic key-value store (Google Drive OAuth token, brand assets, SMTP settings) |
| `conversations.ts` / `messages.ts` | AI-assisted content generation history |
| `ai_context_items.ts` | Grounding snippets for AI generation (case studies, brand guidelines) |

## Estimator cost logic (portable)

Source: `estimator.tsx` `calcTotals` + `generateEstimatePdf.ts`.

```
subtotal      = (labourDays × dayRate) + materials + prelims + waste + access
withContingency = subtotal × (1 + contingency%)
withOAndP     = withContingency × (1 + overheadsProfit%)
totalExVat    = withOAndP
totalIncVat   = totalExVat × 1.20
guidePriceLow  = round(totalExVat × 0.90 to nearest £500)
guidePriceHigh = round(totalExVat × 1.15 to nearest £500)
```
