import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  conversations,
  messages,
  aiContextItems,
} from "@workspace/db";
import { logger } from "../lib/logger";
import OpenAI from "openai";

const router: IRouter = Router();

function getOpenAIClient(): OpenAI | null {
  const baseURL = process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"];
  const apiKey  = process.env["AI_INTEGRATIONS_OPENAI_API_KEY"];
  if (!baseURL || !apiKey) return null;
  return new OpenAI({ apiKey, baseURL });
}

const DCORE_SYSTEM = `You are a professional copywriter for D-Core Construction Ltd, a construction company based in West London (Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge).
Website: https://dcoreconstruction.co.uk | Email: info@dcoreconstruction.co.uk | Phone: 07538 001562
Brand tone: professional, confident, local, trustworthy — never generic or salesy.
Always reference local West London areas when relevant. Highlight quality craftsmanship and reliability.
Write in British English. Use clear, direct language. Keep social posts concise and punchy.`;

const CONTENT_TYPE_PROMPTS: Record<string, string> = {
  facebook_post:   "Write a Facebook post (max 280 characters + 3-5 hashtags) for D-Core Construction Ltd about",
  instagram_post:  "Write an Instagram caption (engaging hook + body + 10-12 hashtags, British English) for D-Core Construction about",
  linkedin_post:   "Write a professional LinkedIn post (2-3 paragraphs, no buzzwords) for D-Core Construction Ltd about",
  google_business: "Write a Google Business post (max 300 characters, include a clear CTA) for D-Core Construction about",
  blog_outline:    "Write a detailed blog outline (intro, 5 titled sections each with 3 sub-points, conclusion + CTA) for D-Core Construction about",
  email_draft:     "Write a professional email from D-Core Construction Ltd to a potential client about",
  quote_followup:  "Write a friendly follow-up message to send 3 days after sending a construction quote to a homeowner for",
  seo_description: "Write an SEO meta description (max 155 characters, include 'D-Core Construction' and 'West London') for a page about",
  hashtags:        "Generate 20 relevant hashtags (mix of broad construction, local London, and specific project type) for D-Core Construction content about",
  rewrite:         "Rewrite the following in D-Core Construction's brand voice (professional, local West London, British English). Original text:",
};

const MODEL_META: Record<string, { label: string; speed: string }> = {
  "gpt-5.4":    { label: "GPT-5 Pro",   speed: "high quality" },
  "gpt-5-mini": { label: "GPT-5 Mini",  speed: "fast" },
  "mock":       { label: "Template",    speed: "instant" },
};

function mockResponse(contentType: string, prompt: string): string {
  const p = prompt.slice(0, 80);
  const variants: Record<string, string> = {
    facebook_post:   `🏗️ D-Core Construction — quality you can see across West London.\n\n${p}...\n\nGet your free quote today: dcoreconstruction.co.uk\n📞 07538 001562\n\n#DCore #Construction #WestLondon`,
    instagram_post:  `✨ ${p}...\n\nD-Core Construction Ltd — craftsmanship that speaks for itself.\n📍 West London | 📞 07538 001562\n\n#DCore #Construction #WestLondon #London #Renovation #Refurbishment #Northolt #Ealing #Harrow #HomeImprovement #BuildingWork #Quality`,
    linkedin_post:   `At D-Core Construction Ltd, every project is an opportunity to demonstrate what quality craftsmanship really means.\n\n${p}...\n\nOur team brings deep local expertise across West London — Northolt, Ealing, Harrow, Greenford, Wembley and Uxbridge.\n\nReach us at info@dcoreconstruction.co.uk or call 07538 001562.`,
    google_business: `D-Core Construction — professional ${p.slice(0, 40)} across West London. Quality guaranteed. 📞 07538 001562 | Free quotes available.`,
    blog_outline:    `# ${p}\n\n## Introduction\n- The challenge homeowners face with ${p.slice(0, 30)}\n- Why choosing the right contractor matters\n- What D-Core Construction brings to every job\n\n## 1. Planning Your Project\n- Setting a realistic budget\n- Timeline expectations\n- Getting the right planning permissions\n\n## 2. Choosing Quality Materials\n- Why material quality defines long-term results\n- D-Core's supplier relationships\n- Balancing cost and quality\n\n## 3. The Build Process\n- Site preparation and safety\n- Key milestones and what to expect\n- Communication throughout the project\n\n## 4. Local Expertise (West London)\n- Working in Northolt, Greenford, Ealing, Harrow\n- Knowledge of local building regulations\n- Community reputation matters\n\n## 5. Quality Assurance & Aftercare\n- Snagging and final inspections\n- Post-completion support\n- Warranty and guarantees\n\n## Conclusion & CTA\n- Summary of key points\n- Why D-Core Construction is the right choice\n- Get your free quote: dcoreconstruction.co.uk`,
    email_draft:     `Subject: Your Project Enquiry — D-Core Construction Ltd\n\nDear [Name],\n\nThank you for getting in touch with D-Core Construction Ltd regarding ${p}.\n\nWe would be delighted to discuss your requirements in detail and provide a comprehensive quotation tailored to your project.\n\nOur team has extensive experience delivering high-quality construction work across West London, and we pride ourselves on clear communication and exceptional results.\n\nPlease call us on 07538 001562 or reply to this email to arrange a convenient time for a free consultation.\n\nKind regards,\nD-Core Construction Ltd\ninfo@dcoreconstruction.co.uk | 07538 001562`,
    quote_followup:  `Hi [Name],\n\nI hope you're well. I'm following up on the quote we sent across for ${p}.\n\nWe'd love the opportunity to work with you and can confirm we have availability around your preferred start date.\n\nIf you have any questions about the quote or would like to discuss any aspect of the project, please give us a ring on 07538 001562 — we're happy to chat through the details.\n\nLooking forward to hearing from you.\n\nBest regards,\nD-Core Construction Ltd`,
    seo_description: `D-Core Construction Ltd offers professional ${p.slice(0, 50)} services across West London. Trusted local contractors in Northolt, Ealing & Harrow. Free quote available.`,
    hashtags:        `#DCore #DCoreConstruction #WestLondon #London #Construction #Renovation #Refurbishment #BuildingContractor #HomeImprovement #LondonConstruction #Northolt #Greenford #Ealing #Harrow #Wembley #Uxbridge #QualityCraftsmanship #BuildingWork #PropertyRenovation #LondonBuilder`,
    rewrite:         `[D-Core brand rewrite]\n\nAt D-Core Construction Ltd, we deliver ${p.slice(0, 60)}... with the precision and professionalism that West London homeowners trust.\n\nQuality craftsmanship. Local expertise. Exceptional results.\n\n📞 07538 001562 | dcoreconstruction.co.uk`,
  };
  return variants[contentType] ?? `[Mock content for: "${p}..."]\n\nD-Core Construction Ltd — West London's trusted construction partner.\n📞 07538 001562 | dcoreconstruction.co.uk`;
}

async function runModel(
  modelId: string,
  systemPrompt: string,
  userPrompt: string,
  contentType: string,
): Promise<{ text: string; model: string; label: string; provider: string; latencyMs: number; isMock: boolean }> {
  const start = Date.now();
  const meta = MODEL_META[modelId] ?? { label: modelId, speed: "unknown" };

  if (modelId === "mock") {
    await new Promise(r => setTimeout(r, 80));
    return { text: mockResponse(contentType, userPrompt), model: modelId, label: meta.label, provider: "mock", latencyMs: Date.now() - start, isMock: true };
  }

  const client = getOpenAIClient();
  if (!client) {
    return { text: mockResponse(contentType, userPrompt), model: modelId, label: `${meta.label} (no credentials)`, provider: "mock_fallback", latencyMs: Date.now() - start, isMock: true };
  }

  const completion = await client.chat.completions.create({
    model: modelId,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user",   content: userPrompt },
    ],
    max_completion_tokens: 700,
    temperature: 0.82,
  });

  return {
    text:      completion.choices[0]?.message?.content?.trim() ?? "",
    model:     modelId,
    label:     meta.label,
    provider:  "openai",
    latencyMs: Date.now() - start,
    isMock:    false,
  };
}

function buildUserPrompt(contentType: string, prompt: string, extraContext?: string): string {
  const base = CONTENT_TYPE_PROMPTS[contentType] ?? "Write content about";
  return extraContext
    ? `${base}: ${prompt}\n\nAdditional project context:\n${extraContext}`
    : `${base}: ${prompt}`;
}

router.get("/ai/status", (_req, res): void => {
  const openaiOk = !!(
    process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"] &&
    process.env["AI_INTEGRATIONS_OPENAI_API_KEY"]
  );
  res.json({
    providers: {
      openai: {
        configured: openaiOk,
        label: "OpenAI via Replit AI Integration",
        models: [
          { id: "gpt-5.4",    label: "GPT-5 Pro",  note: "highest quality" },
          { id: "gpt-5-mini", label: "GPT-5 Mini", note: "fast" },
        ],
      },
      mock: {
        configured: true,
        label: "Template Fallback (always available)",
        models: [{ id: "mock", label: "Template", note: "instant, no AI" }],
      },
    },
    defaultModel: openaiOk ? "gpt-5.4" : "mock",
    contentTypes: Object.keys(CONTENT_TYPE_PROMPTS),
  });
});

router.get("/ai/context", async (_req, res): Promise<void> => {
  try {
    const rows = await db
      .select()
      .from(aiContextItems)
      .orderBy(desc(aiContextItems.createdAt))
      .limit(30);
    res.json(rows);
  } catch (err) {
    logger.error({ err }, "ai/context GET failed");
    res.status(500).json({ error: "Failed to load context items" });
  }
});

router.post("/ai/context", async (req, res): Promise<void> => {
  const { label, content, type } = req.body as {
    label: string; content: string; type?: string;
  };
  if (!label?.trim() || !content?.trim()) {
    res.status(400).json({ error: "label and content are required" });
    return;
  }
  try {
    const [item] = await db
      .insert(aiContextItems)
      .values({ label: label.trim(), content: content.trim(), type: type ?? "general" })
      .returning();
    res.status(201).json(item);
  } catch (err) {
    logger.error({ err }, "ai/context POST failed");
    res.status(500).json({ error: "Failed to save context item" });
  }
});

router.delete("/ai/context/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params["id"] ?? "", 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    await db.delete(aiContextItems).where(eq(aiContextItems.id, id));
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "ai/context DELETE failed");
    res.status(500).json({ error: "Failed to delete context item" });
  }
});

router.get("/ai/conversations", async (_req, res): Promise<void> => {
  try {
    const rows = await db
      .select()
      .from(conversations)
      .orderBy(desc(conversations.createdAt))
      .limit(60);
    res.json(rows);
  } catch (err) {
    logger.error({ err }, "ai/conversations GET failed");
    res.status(500).json({ error: "Failed to load conversations" });
  }
});

router.post("/ai/conversations", async (req, res): Promise<void> => {
  const { title } = req.body as { title?: string };
  try {
    const [conv] = await db
      .insert(conversations)
      .values({ title: title?.trim() || "Untitled Draft" })
      .returning();
    res.status(201).json(conv);
  } catch (err) {
    logger.error({ err }, "ai/conversations POST failed");
    res.status(500).json({ error: "Failed to create conversation" });
  }
});

router.delete("/ai/conversations/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params["id"] ?? "", 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    await db.delete(messages).where(eq(messages.conversationId, id));
    await db.delete(conversations).where(eq(conversations.id, id));
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "ai/conversations DELETE failed");
    res.status(500).json({ error: "Failed to delete conversation" });
  }
});

router.get("/ai/conversations/:id/messages", async (req, res): Promise<void> => {
  const id = parseInt(req.params["id"] ?? "", 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    const msgs = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(messages.createdAt);
    res.json(msgs);
  } catch (err) {
    logger.error({ err }, "ai/conversations messages GET failed");
    res.status(500).json({ error: "Failed to load messages" });
  }
});

router.post("/ai/generate", async (req, res): Promise<void> => {
  const {
    contentType,
    prompt,
    model = "gpt-5.4",
    conversationId,
    injectBrandContext = true,
    extraContext,
  } = req.body as {
    contentType: string;
    prompt: string;
    model?: string;
    conversationId?: number;
    injectBrandContext?: boolean;
    extraContext?: string;
  };

  if (!contentType || !prompt?.trim()) {
    res.status(400).json({ error: "contentType and prompt are required" });
    return;
  }

  const systemPrompt = injectBrandContext ? DCORE_SYSTEM : "You are a helpful content writer.";
  const userPrompt = buildUserPrompt(contentType, prompt.trim(), extraContext);

  try {
    const result = await runModel(model, systemPrompt, userPrompt, contentType);

    if (conversationId) {
      await db.insert(messages).values([
        { conversationId, role: "user",      content: `[${contentType}] ${prompt.trim()}` },
        { conversationId, role: "assistant", content: `[${result.model}] ${result.text}` },
      ]);
    }

    res.json({ ...result, contentType, prompt: prompt.trim() });
  } catch (err) {
    logger.error({ err, model, contentType }, "ai/generate failed");
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: "Generation failed", detail: msg });
  }
});

router.post("/ai/compare", async (req, res): Promise<void> => {
  const {
    contentType,
    prompt,
    models = ["gpt-5.4", "gpt-5-mini", "mock"],
    injectBrandContext = true,
    extraContext,
    conversationId,
  } = req.body as {
    contentType: string;
    prompt: string;
    models?: string[];
    injectBrandContext?: boolean;
    extraContext?: string;
    conversationId?: number;
  };

  if (!contentType || !prompt?.trim()) {
    res.status(400).json({ error: "contentType and prompt are required" });
    return;
  }

  const systemPrompt = injectBrandContext ? DCORE_SYSTEM : "You are a helpful content writer.";
  const userPrompt   = buildUserPrompt(contentType, prompt.trim(), extraContext);

  try {
    const settled = await Promise.allSettled(
      models.map(m => runModel(m, systemPrompt, userPrompt, contentType))
    );

    const outputs = settled.map((r, i) => {
      const modelId = models[i] ?? "unknown";
      const meta = MODEL_META[modelId] ?? { label: modelId, speed: "unknown" };
      if (r.status === "fulfilled") return r.value;
      return {
        text: `Error: ${String(r.reason)}`,
        model: modelId,
        label: meta.label,
        provider: "error",
        latencyMs: 0,
        isMock: true,
      };
    });

    if (conversationId) {
      await db.insert(messages).values([
        { conversationId, role: "user", content: `[compare:${models.join(",")}] [${contentType}] ${prompt.trim()}` },
        ...outputs.map(o => ({
          conversationId: conversationId as number,
          role: "assistant",
          content: `[${o.model}] ${o.text}`,
        })),
      ]);
    }

    res.json({ outputs, contentType, prompt: prompt.trim(), modelsUsed: models });
  } catch (err) {
    logger.error({ err }, "ai/compare failed");
    res.status(500).json({ error: "Comparison failed" });
  }
});

export default router;
