import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  BrainCircuit, Copy, Check, ChevronDown, Trash2, Plus,
  RefreshCw, Zap, Clock, AlertCircle, CheckCircle, BookOpen,
  MessageSquare, Sparkles, Info, X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

interface AIStatus {
  providers: {
    openai: { configured: boolean; label: string; models: { id: string; label: string; note: string }[] };
    mock:   { configured: boolean; label: string; models: { id: string; label: string; note: string }[] };
  };
  defaultModel: string;
  contentTypes: string[];
}

interface AIResult {
  text: string;
  model: string;
  label: string;
  provider: string;
  latencyMs: number;
  isMock: boolean;
}

interface CompareResponse {
  outputs: AIResult[];
  contentType: string;
  prompt: string;
  modelsUsed: string[];
}

interface Conversation {
  id: number;
  title: string;
  createdAt: string;
}

interface Message {
  id: number;
  conversationId: number;
  role: string;
  content: string;
  createdAt: string;
}

interface ContextItem {
  id: number;
  label: string;
  content: string;
  type: string;
  createdAt: string;
}

const CONTENT_TYPE_LABELS: Record<string, string> = {
  facebook_post:   "Facebook Post",
  instagram_post:  "Instagram Caption",
  linkedin_post:   "LinkedIn Post",
  google_business: "Google Business Post",
  blog_outline:    "Blog Outline",
  email_draft:     "Email Draft",
  quote_followup:  "Quote Follow-Up",
  seo_description: "SEO Description",
  hashtags:        "Hashtag Set",
  rewrite:         "Rewrite in D-Core Tone",
};

const CONTENT_TYPE_HINTS: Record<string, string> = {
  facebook_post:   "e.g. kitchen extension completed in Ealing, before/after photos",
  instagram_post:  "e.g. bathroom renovation project in Harrow, modern finish",
  linkedin_post:   "e.g. completed commercial fit-out in West London, 6-week project",
  google_business: "e.g. new loft conversion service available across West London",
  blog_outline:    "e.g. how to plan a full house refurbishment in London",
  email_draft:     "e.g. following up on enquiry about basement conversion",
  quote_followup:  "e.g. kitchen and dining room extension, 3-bed semi in Northolt",
  seo_description: "e.g. bathroom renovation services in West London",
  hashtags:        "e.g. loft conversion project in Greenford",
  rewrite:         "Paste the original text you want rewritten in D-Core tone",
};

const DEFAULT_MODELS = ["gpt-5.4", "gpt-5-mini", "mock"];

const MODEL_COLORS: Record<string, string> = {
  "gpt-5.4":    "bg-purple-900/40 text-purple-300 border-purple-700/40",
  "gpt-5-mini": "bg-blue-900/40 text-blue-300 border-blue-700/40",
  "mock":       "bg-slate-700/40 text-slate-400 border-slate-600/40",
};

const DCORE_CONTEXT_ITEMS: ContextItem[] = [
  { id: -1, label: "Company Name",    content: "D-Core Construction Ltd",                           type: "brand", createdAt: "" },
  { id: -2, label: "Website",         content: "https://dcoreconstruction.co.uk",                   type: "brand", createdAt: "" },
  { id: -3, label: "Phone",           content: "07538 001562",                                       type: "brand", createdAt: "" },
  { id: -4, label: "Email",           content: "info@dcoreconstruction.co.uk",                       type: "brand", createdAt: "" },
  { id: -5, label: "Service Areas",   content: "Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge, West London", type: "brand", createdAt: "" },
  { id: -6, label: "Brand Tone",      content: "Professional, confident, local, trustworthy. British English. Never salesy.", type: "brand", createdAt: "" },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button onClick={copy} className="text-slate-500 hover:text-[#c9a84c] transition-colors">
      {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function ts(iso: string) {
  try { return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); }
  catch { return iso; }
}

export default function AIHubPage() {
  const { toast } = useToast();

  const [status, setStatus]               = useState<AIStatus | null>(null);
  const [contentType, setContentType]     = useState("facebook_post");
  const [prompt, setPrompt]               = useState("");
  const [extraContext, setExtraContext]    = useState("");
  const [showExtra, setShowExtra]         = useState(false);
  const [selectedModels, setSelectedModels] = useState<string[]>(DEFAULT_MODELS);
  const [injectBrand, setInjectBrand]     = useState(true);
  const [loading, setLoading]             = useState(false);
  const [results, setResults]             = useState<AIResult[] | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId]   = useState<number | null>(null);
  const [convMessages, setConvMessages]   = useState<Map<number, Message[]>>(new Map());
  const [contextItems, setContextItems]   = useState<ContextItem[]>([]);
  const [newCtxLabel, setNewCtxLabel]     = useState("");
  const [newCtxContent, setNewCtxContent] = useState("");
  const [showCtxForm, setShowCtxForm]     = useState(false);
  const [activeTab, setActiveTab]         = useState<"generate" | "history" | "context">("generate");
  const [expandedConv, setExpandedConv]   = useState<number | null>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  const loadStatus = useCallback(async () => {
    try {
      const r = await fetch(`${BASE}/api/ai/status`);
      if (r.ok) setStatus(await r.json() as AIStatus);
    } catch { /* backend not yet up */ }
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const r = await fetch(`${BASE}/api/ai/conversations`);
      if (r.ok) setConversations(await r.json() as Conversation[]);
    } catch { /* ignore */ }
  }, []);

  const loadContextItems = useCallback(async () => {
    try {
      const r = await fetch(`${BASE}/api/ai/context`);
      if (r.ok) setContextItems(await r.json() as ContextItem[]);
    } catch { /* ignore */ }
  }, []);

  const loadMessages = useCallback(async (convId: number) => {
    try {
      const r = await fetch(`${BASE}/api/ai/conversations/${convId}/messages`);
      if (r.ok) {
        const msgs = await r.json() as Message[];
        setConvMessages(prev => new Map(prev).set(convId, msgs));
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    void loadStatus();
    void loadConversations();
    void loadContextItems();
  }, [loadStatus, loadConversations, loadContextItems]);

  const toggleModel = (id: string) => {
    setSelectedModels(prev =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter(m => m !== id) : prev) : [...prev, id]
    );
  };

  const getOrCreateConversation = async (): Promise<number | null> => {
    if (activeConvId) return activeConvId;
    try {
      const r = await fetch(`${BASE}/api/ai/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `${CONTENT_TYPE_LABELS[contentType] ?? contentType}: ${prompt.slice(0, 40)}` }),
      });
      if (r.ok) {
        const conv = await r.json() as Conversation;
        setActiveConvId(conv.id);
        setConversations(prev => [conv, ...prev]);
        return conv.id;
      }
    } catch { /* ignore */ }
    return null;
  };

  const handleCompare = async () => {
    if (!prompt.trim()) {
      toast({ title: "Enter a prompt first", variant: "destructive" });
      return;
    }
    setLoading(true);
    setResults(null);
    try {
      const convId = await getOrCreateConversation();
      const body: Record<string, unknown> = {
        contentType,
        prompt: prompt.trim(),
        models: selectedModels,
        injectBrandContext: injectBrand,
        ...(extraContext.trim() ? { extraContext: extraContext.trim() } : {}),
        ...(convId ? { conversationId: convId } : {}),
      };
      const r = await fetch(`${BASE}/api/ai/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error(await r.text());
      const data = await r.json() as CompareResponse;
      setResults(data.outputs);
      await loadConversations();
    } catch (err) {
      toast({ title: "Generation failed", description: String(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSingleGenerate = async (modelId: string) => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const convId = await getOrCreateConversation();
      const body: Record<string, unknown> = {
        contentType,
        prompt: prompt.trim(),
        model: modelId,
        injectBrandContext: injectBrand,
        ...(extraContext.trim() ? { extraContext: extraContext.trim() } : {}),
        ...(convId ? { conversationId: convId } : {}),
      };
      const r = await fetch(`${BASE}/api/ai/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error(await r.text());
      const result = await r.json() as AIResult;
      setResults([result]);
    } catch (err) {
      toast({ title: "Generation failed", description: String(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConversation = async (id: number) => {
    try {
      await fetch(`${BASE}/api/ai/conversations/${id}`, { method: "DELETE" });
      setConversations(prev => prev.filter(c => c.id !== id));
      if (activeConvId === id) setActiveConvId(null);
    } catch { /* ignore */ }
  };

  const handleAddContext = async () => {
    if (!newCtxLabel.trim() || !newCtxContent.trim()) return;
    try {
      const r = await fetch(`${BASE}/api/ai/context`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newCtxLabel.trim(), content: newCtxContent.trim(), type: "project" }),
      });
      if (r.ok) {
        const item = await r.json() as ContextItem;
        setContextItems(prev => [item, ...prev]);
        setNewCtxLabel("");
        setNewCtxContent("");
        setShowCtxForm(false);
        toast({ title: "Context item saved" });
      }
    } catch { /* ignore */ }
  };

  const handleDeleteContext = async (id: number) => {
    try {
      await fetch(`${BASE}/api/ai/context/${id}`, { method: "DELETE" });
      setContextItems(prev => prev.filter(i => i.id !== id));
    } catch { /* ignore */ }
  };

  const openaiOk  = status?.providers.openai.configured ?? false;
  const hasResults = results && results.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BrainCircuit className="w-6 h-6 text-[#c9a84c]" />
            <h1 className="text-2xl font-bold text-white">AI Content Hub</h1>
            <span className="text-xs px-2 py-0.5 rounded-full bg-green-900/40 text-green-400 border border-green-700/40 font-medium ml-1">
              Integrated
            </span>
          </div>
          <p className="text-slate-400 text-sm">
            Multi-model AI content generation for D-Core Construction Ltd — social, blog, email, SEO, and more.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border ${openaiOk ? "bg-green-900/30 text-green-400 border-green-700/40" : "bg-slate-700/40 text-slate-400 border-slate-600/40"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${openaiOk ? "bg-green-400" : "bg-slate-500"}`} />
            {openaiOk ? "GPT-5 Ready" : "GPT-5 Not Configured"}
          </div>
          <div className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border bg-slate-700/40 text-slate-300 border-slate-600/40">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Template Always Available
          </div>
        </div>
      </div>

      {!openaiOk && (
        <div className="bg-amber-900/20 border border-amber-700/30 rounded-lg p-4 flex gap-3">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-300 text-sm font-medium">OpenAI not yet provisioned</p>
            <p className="text-amber-400/70 text-xs mt-0.5">
              The GPT-5 and GPT-5 Mini models are not available. All results below are generated from
              D-Core templates — labelled <span className="font-medium text-amber-300">TEMPLATE</span>.
              To enable real AI, activate the OpenAI Replit integration from the workspace Integrations tab.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#0f1f3d]">
        {(["generate", "history", "context"] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-colors capitalize border-b-2 -mb-px ${
              activeTab === tab
                ? "border-[#c9a84c] text-[#c9a84c]"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            {tab === "generate" ? "Generate & Compare" : tab === "history" ? `History (${conversations.length})` : `Brand Context (${contextItems.length + DCORE_CONTEXT_ITEMS.length})`}
          </button>
        ))}
      </div>

      {/* ── GENERATE TAB ─────────────────────────────────────────────────────── */}
      {activeTab === "generate" && (
        <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6">
          {/* Left: Controls */}
          <div className="space-y-4">
            <Card className="bg-[#0f1f3d] border-[#1e3a5f]">
              <CardHeader className="pb-3 pt-4 px-4">
                <CardTitle className="text-sm text-slate-300 font-medium">Content Type</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.entries(CONTENT_TYPE_LABELS).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setContentType(id)}
                      className={`text-left text-xs px-2.5 py-2 rounded-md transition-all ${
                        contentType === id
                          ? "bg-[#c9a84c]/20 text-[#c9a84c] border border-[#c9a84c]/40"
                          : "bg-[#071018] text-slate-400 border border-[#1e3a5f] hover:text-white hover:bg-[#0a1628]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0f1f3d] border-[#1e3a5f]">
              <CardContent className="px-4 pt-4 pb-4 space-y-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block font-medium">Prompt</label>
                  <Textarea
                    ref={promptRef}
                    value={prompt}
                    onChange={e => setPrompt(e.target.value)}
                    placeholder={CONTENT_TYPE_HINTS[contentType] ?? "Describe your project or topic..."}
                    className="bg-[#071018] border-[#1e3a5f] text-white text-sm min-h-[90px] resize-none placeholder:text-slate-600"
                    onKeyDown={e => { if (e.key === "Enter" && e.metaKey) void handleCompare(); }}
                  />
                  <p className="text-[10px] text-slate-600 mt-1">⌘+Enter to compare all models</p>
                </div>

                <button
                  onClick={() => setShowExtra(!showExtra)}
                  className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1"
                >
                  <ChevronDown className={`w-3 h-3 transition-transform ${showExtra ? "rotate-180" : ""}`} />
                  {showExtra ? "Hide" : "Add"} extra project context
                </button>

                {showExtra && (
                  <Textarea
                    value={extraContext}
                    onChange={e => setExtraContext(e.target.value)}
                    placeholder="Paste any extra details: project spec, client brief, site notes..."
                    className="bg-[#071018] border-[#1e3a5f] text-white text-sm min-h-[70px] resize-none placeholder:text-slate-600"
                  />
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setInjectBrand(!injectBrand)}
                    className={`w-8 h-4 rounded-full transition-colors relative ${injectBrand ? "bg-[#c9a84c]" : "bg-slate-600"}`}
                  >
                    <span className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-transform ${injectBrand ? "left-4.5 translate-x-0.5" : "left-0.5"}`} style={{ left: injectBrand ? "17px" : "2px" }} />
                  </button>
                  <span className="text-xs text-slate-400">Inject D-Core brand context</span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0f1f3d] border-[#1e3a5f]">
              <CardHeader className="pb-2 pt-3 px-4">
                <CardTitle className="text-xs text-slate-400 font-medium uppercase tracking-wider">Model Selection</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-2">
                {[
                  { id: "gpt-5.4",    label: "GPT-5 Pro",  note: "Highest quality",       available: openaiOk },
                  { id: "gpt-5-mini", label: "GPT-5 Mini", note: "Fast",                  available: openaiOk },
                  { id: "mock",       label: "Template",   note: "Instant, always works", available: true },
                ].map(m => (
                  <label key={m.id} className={`flex items-center gap-3 cursor-pointer py-1.5 px-2 rounded-md transition-colors ${selectedModels.includes(m.id) ? "bg-[#071018]" : "opacity-60"}`}>
                    <input
                      type="checkbox"
                      checked={selectedModels.includes(m.id)}
                      onChange={() => toggleModel(m.id)}
                      disabled={!m.available && m.id !== "mock"}
                      className="accent-[#c9a84c]"
                    />
                    <div className="flex-1">
                      <p className="text-xs text-white font-medium">{m.label}</p>
                      <p className="text-[10px] text-slate-500">{m.note}</p>
                    </div>
                    {!m.available && <span className="text-[10px] text-slate-600">Not configured</span>}
                  </label>
                ))}
              </CardContent>
            </Card>

            <div className="flex gap-2">
              <Button
                onClick={handleCompare}
                disabled={loading || !prompt.trim()}
                className="flex-1 bg-[#c9a84c] hover:bg-[#b8963e] text-[#0a1628] font-semibold"
              >
                {loading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                Compare All
              </Button>
              <Button
                onClick={() => void handleSingleGenerate(openaiOk ? "gpt-5.4" : "mock")}
                disabled={loading || !prompt.trim()}
                variant="outline"
                className="border-[#1e3a5f] text-slate-300 hover:bg-[#0f1f3d] hover:text-white"
              >
                <Zap className="w-4 h-4" />
              </Button>
            </div>

            {activeConvId && (
              <p className="text-[11px] text-slate-600 text-center">
                Saving to conversation #{activeConvId} ·{" "}
                <button className="text-[#c9a84c]/70 hover:text-[#c9a84c]" onClick={() => setActiveConvId(null)}>
                  Start new
                </button>
              </p>
            )}
          </div>

          {/* Right: Results */}
          <div>
            {!hasResults && !loading && (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center gap-4 border border-dashed border-[#1e3a5f] rounded-xl bg-[#0f1f3d]/30">
                <BrainCircuit className="w-10 h-10 text-[#c9a84c]/30" />
                <div>
                  <p className="text-slate-400 text-sm font-medium">Select a content type and enter a prompt</p>
                  <p className="text-slate-600 text-xs mt-1">Hit "Compare All" to see results from all selected models side by side</p>
                </div>
              </div>
            )}

            {loading && (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center gap-4">
                <RefreshCw className="w-8 h-8 text-[#c9a84c] animate-spin" />
                <p className="text-slate-400 text-sm">Generating across {selectedModels.length} model{selectedModels.length > 1 ? "s" : ""}...</p>
              </div>
            )}

            {hasResults && !loading && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    {results!.length} result{results!.length > 1 ? "s" : ""} ·{" "}
                    <span className="text-[#c9a84c]">{CONTENT_TYPE_LABELS[contentType]}</span>
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-slate-500 hover:text-white h-7"
                    onClick={() => { setResults(null); setPrompt(""); }}
                  >
                    Clear
                  </Button>
                </div>
                <div className={`grid gap-4 ${results!.length >= 2 ? "grid-cols-1 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2" : ""}`}>
                  {results!.map((r, i) => (
                    <Card key={i} className="bg-[#0f1f3d] border-[#1e3a5f]">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge className={`text-[10px] px-2 py-0.5 border ${MODEL_COLORS[r.model] ?? "bg-slate-700/40 text-slate-400 border-slate-600/40"}`}>
                              {r.label}
                            </Badge>
                            {r.isMock && (
                              <Badge className="text-[10px] px-2 py-0.5 border bg-amber-900/30 text-amber-400 border-amber-700/40">
                                TEMPLATE
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-600 flex items-center gap-1">
                              <Clock className="w-3 h-3" />{r.latencyMs}ms
                            </span>
                            <CopyButton text={r.text} />
                          </div>
                        </div>
                        <div className="bg-[#071018] rounded-md p-3">
                          <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed font-mono text-xs">
                            {r.text}
                          </p>
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => { void navigator.clipboard.writeText(r.text); toast({ title: "Copied to clipboard" }); }}
                            className="text-xs text-slate-500 hover:text-white flex items-center gap-1 transition-colors"
                          >
                            <Copy className="w-3 h-3" /> Copy
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── HISTORY TAB ──────────────────────────────────────────────────────── */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">{conversations.length} saved draft session{conversations.length !== 1 ? "s" : ""}</p>
            <Button
              variant="outline"
              size="sm"
              className="border-[#1e3a5f] text-slate-400 hover:text-white hover:bg-[#0f1f3d] text-xs"
              onClick={() => { setActiveConvId(null); setActiveTab("generate"); }}
            >
              <Plus className="w-3 h-3 mr-1" /> New Session
            </Button>
          </div>

          {conversations.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
              <MessageSquare className="w-8 h-8 text-slate-700" />
              <p className="text-slate-500 text-sm">No draft history yet</p>
              <p className="text-slate-600 text-xs">Drafts are saved automatically as you generate content</p>
            </div>
          )}

          <div className="space-y-2">
            {conversations.map(conv => {
              const msgs = convMessages.get(conv.id);
              const isExpanded = expandedConv === conv.id;
              return (
                <Card key={conv.id} className="bg-[#0f1f3d] border-[#1e3a5f]">
                  <CardContent className="p-0">
                    <div
                      className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-[#071018]/50 transition-colors"
                      onClick={() => {
                        if (!isExpanded && !msgs) void loadMessages(conv.id);
                        setExpandedConv(isExpanded ? null : conv.id);
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MessageSquare className="w-4 h-4 text-slate-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm text-white truncate">{conv.title}</p>
                          <p className="text-[10px] text-slate-600">{ts(conv.createdAt)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            setActiveConvId(conv.id);
                            setActiveTab("generate");
                            toast({ title: `Continuing session: ${conv.title.slice(0, 30)}` });
                          }}
                          className="text-xs text-[#c9a84c]/70 hover:text-[#c9a84c] transition-colors px-2 py-1"
                        >
                          Continue
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); void handleDeleteConversation(conv.id); }}
                          className="text-slate-600 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-[#1e3a5f] px-4 py-3 space-y-2">
                        {!msgs && (
                          <p className="text-xs text-slate-600 text-center py-4">Loading messages...</p>
                        )}
                        {msgs && msgs.length === 0 && (
                          <p className="text-xs text-slate-600 text-center py-4">No messages in this session</p>
                        )}
                        {msgs?.map(msg => (
                          <div key={msg.id} className={`flex gap-2 ${msg.role === "user" ? "flex-row" : "flex-row-reverse"}`}>
                            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-xs ${
                              msg.role === "user"
                                ? "bg-[#071018] text-slate-400"
                                : "bg-[#c9a84c]/10 text-slate-200 border border-[#c9a84c]/20"
                            }`}>
                              <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ── CONTEXT TAB ──────────────────────────────────────────────────────── */}
      {activeTab === "context" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Brand context injected into every AI request when enabled</p>
            <Button
              variant="outline"
              size="sm"
              className="border-[#1e3a5f] text-slate-400 hover:text-white hover:bg-[#0f1f3d] text-xs"
              onClick={() => setShowCtxForm(!showCtxForm)}
            >
              <Plus className="w-3 h-3 mr-1" /> Add Context
            </Button>
          </div>

          {showCtxForm && (
            <Card className="bg-[#0f1f3d] border-[#c9a84c]/30">
              <CardContent className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 mb-1 block">Label</label>
                    <Input
                      value={newCtxLabel}
                      onChange={e => setNewCtxLabel(e.target.value)}
                      placeholder="e.g. Loft Conversion Spec"
                      className="bg-[#071018] border-[#1e3a5f] text-white text-sm h-8"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <Button onClick={handleAddContext} size="sm" className="bg-[#c9a84c] hover:bg-[#b8963e] text-[#0a1628] font-semibold h-8">
                      Save
                    </Button>
                    <Button onClick={() => setShowCtxForm(false)} variant="ghost" size="sm" className="text-slate-500 h-8">
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Content</label>
                  <Textarea
                    value={newCtxContent}
                    onChange={e => setNewCtxContent(e.target.value)}
                    placeholder="Paste the context text, spec, or details here..."
                    className="bg-[#071018] border-[#1e3a5f] text-white text-sm min-h-[80px] resize-none"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          <div>
            <p className="text-xs text-slate-600 uppercase tracking-widest mb-3 px-1 font-semibold">D-Core Brand (built-in)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DCORE_CONTEXT_ITEMS.map(item => (
                <div key={item.id} className="flex items-start gap-3 bg-[#0f1f3d] border border-[#1e3a5f] rounded-lg px-3 py-2.5">
                  <CheckCircle className="w-3.5 h-3.5 text-green-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400 font-medium">{item.label}</p>
                    <p className="text-xs text-slate-300 truncate">{item.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {contextItems.length > 0 && (
            <div>
              <p className="text-xs text-slate-600 uppercase tracking-widest mb-3 px-1 font-semibold">Project Context (saved)</p>
              <div className="space-y-2">
                {contextItems.map(item => (
                  <div key={item.id} className="flex items-start gap-3 bg-[#0f1f3d] border border-[#1e3a5f] rounded-lg px-3 py-3">
                    <BookOpen className="w-3.5 h-3.5 text-[#c9a84c]/60 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-300 font-medium">{item.label}</p>
                        <div className="flex items-center gap-1.5">
                          <CopyButton text={item.content} />
                          <button
                            onClick={() => void handleDeleteContext(item.id)}
                            className="text-slate-600 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-[#071018] border border-[#1e3a5f] rounded-lg p-4">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-[#c9a84c]/60 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-500 space-y-1">
                <p>Brand context is automatically injected into every AI request when the toggle is on.</p>
                <p>Add project-specific context (briefs, specs, client notes) to get more targeted copy.</p>
                <p>Custom context items are stored in the database and available across sessions.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
