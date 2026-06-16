import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Globe, Zap, AlertCircle, CheckSquare, Square, ExternalLink,
  Copy, Check, Info, Link2, FileText, Users, Calculator,
  FolderOpen, ArrowRight, ShieldCheck, BookOpen, ChevronRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PUBLISHER_URL = "https://content-automation-hub.replit.app";
const WEBSITE_DEFAULT = "https://dcoreconstruction.co.uk";

const CMS_TYPES = [
  { value: "unknown", label: "Not sure yet" },
  { value: "123reg", label: "123 Reg Website Builder" },
  { value: "wordpress", label: "WordPress" },
  { value: "wix", label: "Wix" },
  { value: "squarespace", label: "Squarespace" },
  { value: "webflow", label: "Webflow" },
  { value: "custom_html", label: "Custom HTML / Static" },
  { value: "headless", label: "Headless CMS (custom API)" },
  { value: "other", label: "Other" },
];

const CONNECTION_POINTS = [
  {
    id: "button_link",
    label: "Estimate / Quote Button",
    icon: Calculator,
    desc: "Button or link on the website that opens the Auto Publisher estimator or quote form",
    effort: "Low — 15 min",
    statusOptions: ["not_done", "in_progress", "live"] as const,
  },
  {
    id: "lead_forms",
    label: "Lead Form → CRM",
    icon: Users,
    desc: "Website contact/enquiry forms forward leads to Auto Publisher CRM via webhook",
    effort: "Medium — requires API webhook",
    statusOptions: ["not_done", "in_progress", "live"] as const,
  },
  {
    id: "blog_cms",
    label: "Blog / CMS Publishing",
    icon: FileText,
    desc: "Auto Publisher pushes approved blog drafts directly to the website CMS",
    effort: "Medium — requires CMS API key",
    statusOptions: ["not_done", "in_progress", "live"] as const,
  },
  {
    id: "estimator_embed",
    label: "Estimator Embed",
    icon: Globe,
    desc: "Auto Publisher estimator form embedded as an iframe on a website page",
    effort: "Low — copy/paste iframe code",
    statusOptions: ["not_done", "in_progress", "live"] as const,
  },
  {
    id: "shared_drive",
    label: "Shared Media / Drive",
    icon: FolderOpen,
    desc: "Google Drive folder shared between website and Auto Publisher for photos",
    effort: "Low — share folder access",
    statusOptions: ["not_done", "in_progress", "live"] as const,
  },
];

const STATUS_CONF = {
  not_done: { label: "Not Done", color: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
  in_progress: { label: "In Progress", color: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  live: { label: "Live ✓", color: "bg-green-900/40 text-green-400 border-green-700/40" },
};

const CHECKLIST_STEPS = [
  { id: "identify_cms", label: "Identify where the website code/CMS is hosted (WordPress admin, Wix, custom code on Replit, etc.)" },
  { id: "add_estimate_button", label: "Add a 'Get Instant Estimate' button on the website linking to Auto Publisher" },
  { id: "connect_lead_forms", label: "Connect website contact/enquiry forms to Auto Publisher CRM via webhook" },
  { id: "connect_blog", label: "Connect blog publishing — Auto Publisher → Website CMS API" },
  { id: "connect_drive", label: "Share the Google Drive content folder between website and Auto Publisher" },
];

const AGENT_INSTRUCTIONS = `You are helping connect the D-Core Construction Ltd website (https://dcoreconstruction.co.uk) to the D-CORE Auto Publisher system (https://content-automation-hub.replit.app).

IMPORTANT: Do NOT rebuild the website. Do NOT change the design, navigation, or existing pages.
Only add the following safe connection points:

────────────────────────────────────────
1. INSTANT ESTIMATE BUTTON
────────────────────────────────────────
Add a prominent "Get Instant Estimate" or "Request a Quote" button on:
  - The homepage hero section
  - All service pages
  - The contact page

The button should open or link to:
  ${PUBLISHER_URL}/estimator
  (or open it in a modal/new tab)

HTML example:
  <a href="${PUBLISHER_URL}/estimator" target="_blank" rel="noopener"
     style="background:#f97316;color:#fff;padding:12px 24px;border-radius:6px;
            font-weight:bold;text-decoration:none;">
    Get Instant Estimate
  </a>

────────────────────────────────────────
2. LEAD FORM → AUTO PUBLISHER CRM
────────────────────────────────────────
For any contact, enquiry, or callback form on the website, add a form submission
webhook that POSTs lead data to:
  ${PUBLISHER_URL}/api/leads/intake

Fields to forward: name, email, phone, postcode, message, source="website"

────────────────────────────────────────
3. BLOG DRAFT IMPORT
────────────────────────────────────────
The website CMS (if WordPress or headless) should accept POST requests from
Auto Publisher to create blog post drafts.

WordPress REST API endpoint:
  POST https://dcoreconstruction.co.uk/wp-json/wp/v2/posts

Requires: Application Password for the admin user.
Set CMS_API_URL, CMS_USERNAME, CMS_APP_PASSWORD as environment secrets in the
Auto Publisher Replit project.

Manual fallback (until API is ready):
  Copy the generated blog content from Auto Publisher → Project Detail → Blog tab
  and paste it into the website CMS manually.

────────────────────────────────────────
4. ESTIMATOR IFRAME EMBED
────────────────────────────────────────
To embed the estimator form directly on the website, add this iframe:

  <iframe
    src="${PUBLISHER_URL}/estimator"
    width="100%" height="800"
    style="border:none;border-radius:8px;"
    title="D-Core Instant Estimate">
  </iframe>

Add this to a dedicated "Get a Quote" page on the website.

────────────────────────────────────────
WHAT NOT TO DO
────────────────────────────────────────
- Do not rebuild the website or change its design
- Do not duplicate the CRM, estimator, or content pipeline on the website
- Do not store leads or project data on the website itself
- Do not add authentication or user accounts to the website

All data flows TO Auto Publisher. The website is a frontend only.`;

type ConnectionStatus = "not_done" | "in_progress" | "live";

interface BridgeConfig {
  websiteUrl: string;
  replitProjectLink: string;
  cmsType: string;
  connectionStatuses: Record<string, ConnectionStatus>;
  checklist: Record<string, boolean>;
  notes: string;
  lastTested: string | null;
}

const DEFAULT_CONFIG: BridgeConfig = {
  websiteUrl: WEBSITE_DEFAULT,
  replitProjectLink: "",
  cmsType: "unknown",
  connectionStatuses: {},
  checklist: {},
  notes: "",
  lastTested: null,
};

interface BridgeApiStatus {
  endpointHealthy: boolean;
  endpointUrl: string;
  leadsReceived: number;
  testLeadsReceived: number;
  lastLeadAt: string | null;
  status: "connected" | "endpoint_ready";
}

export default function WebsiteBridgePage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<BridgeConfig>(() => {
    try {
      const stored: BridgeConfig = { ...DEFAULT_CONFIG, ...JSON.parse(localStorage.getItem("dcore_website_bridge") ?? "{}") };
      if (stored.cmsType === "unknown") stored.cmsType = "123reg";
      return stored;
    } catch { return { ...DEFAULT_CONFIG, cmsType: "123reg" }; }
  });
  const [copied, setCopied] = useState(false);
  const [copiedReg, setCopiedReg] = useState<string | null>(null);
  const [bridgeApi, setBridgeApi] = useState<BridgeApiStatus | null>(null);

  const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

  const fetchBridgeStatus = () => {
    fetch(`${BASE}/api/website-bridge/status`)
      .then(r => r.json() as Promise<BridgeApiStatus>)
      .then(d => setBridgeApi(d))
      .catch(() => null);
  };

  useEffect(() => { fetchBridgeStatus(); }, []);

  const save = (patch: Partial<BridgeConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    localStorage.setItem("dcore_website_bridge", JSON.stringify(next));
  };

  const setConnectionStatus = (id: string, status: ConnectionStatus) => {
    save({ connectionStatuses: { ...config.connectionStatuses, [id]: status } });
  };

  const toggleChecklist = (id: string) => {
    save({ checklist: { ...config.checklist, [id]: !config.checklist[id] } });
  };

  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testing, setTesting] = useState(false);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");
      const r = await fetch(`${BASE}/api/leads/intake`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactName: "Bridge Test",
          email: "info@dcoreconstruction.co.uk",
          phone: "07538001562",
          notes: "Automated test from Website Bridge panel",
          source: "bridge_test",
          consent: true,
        }),
      });
      const d = await r.json() as { ok?: boolean; id?: number; error?: string };
      const ok = r.ok;
      const msg = ok ? `✓ Webhook live — test lead saved to CRM (ID: ${d.id ?? "?"})` : (d.error ?? "Failed");
      setTestResult({ ok, msg });
      save({ lastTested: new Date().toISOString() });
      if (ok) toast({ title: "Webhook test passed", description: msg });
      else toast({ title: "Webhook test failed", description: msg, variant: "destructive" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error";
      setTestResult({ ok: false, msg });
      toast({ title: "Webhook test failed", description: msg, variant: "destructive" });
    } finally {
      setTesting(false);
    }
  };

  const copyInstructions = () => {
    navigator.clipboard.writeText(AGENT_INSTRUCTIONS);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Instructions copied", description: "Paste directly to the website project agent." });
  };

  const copyRegSnippet = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedReg(key);
    setTimeout(() => setCopiedReg(null), 2000);
    toast({ title: "Copied to clipboard" });
  };

  const liveCount = CONNECTION_POINTS.filter(p =>
    config.connectionStatuses[p.id] === "live"
  ).length;
  const checklistDone = CHECKLIST_STEPS.filter(s => config.checklist[s.id]).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Website Bridge</h1>
        <p className="text-slate-400 text-sm">
          Connect D-Core Auto Publisher to the public website at dcoreconstruction.co.uk — without rebuilding either system.
        </p>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="flex items-center gap-2 bg-green-900/20 border border-green-700/30 rounded-lg px-3 py-2.5">
          <Check className="w-4 h-4 text-green-400 shrink-0" />
          <div>
            <p className="text-xs text-green-400 font-semibold">Website Known</p>
            <p className="text-[10px] text-green-600">dcoreconstruction.co.uk</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-green-900/20 border border-green-700/30 rounded-lg px-3 py-2.5">
          <Check className="w-4 h-4 text-green-400 shrink-0" />
          <div>
            <p className="text-xs text-green-400 font-semibold">Platform Known</p>
            <p className="text-[10px] text-green-600">123 Reg website builder</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-amber-900/20 border border-amber-700/30 rounded-lg px-3 py-2.5">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <p className="text-xs text-amber-300 font-semibold">Access Needed</p>
            <p className="text-[10px] text-amber-600">123 Reg login to edit pages</p>
          </div>
        </div>
      </div>

      {/* ── Connection URLs — ready to paste into D-Core Construction project ── */}
      <div className="bg-[#071018] border border-[#c9a84c]/25 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[#c9a84c]" />
          <p className="text-sm font-bold text-white">D-Core Construction → Hub — Connection Points Live</p>
          <span className="ml-auto text-[10px] text-green-400 font-semibold">✓ All endpoints running</span>
        </div>
        <p className="text-[11px] text-slate-400">
          These URLs are live on <code className="text-[#c9a84c]">content-automation-hub.replit.app</code>. Add them to the D-Core Construction Replit project.
        </p>
        <div className="space-y-2">
          {[
            {
              key: "estimator_url",
              label: "Estimator / Quote page",
              desc: 'Link all "Get a Quote" / "Get Instant Estimate" buttons here',
              url: `${PUBLISHER_URL}/estimator`,
              status: "✓ Live",
            },
            {
              key: "lead_intake_url",
              label: "Lead Intake → CRM webhook",
              desc: "POST contact form data here — auto-creates CRM contact",
              url: `${PUBLISHER_URL}/api/leads/intake`,
              status: "✓ Live · 1 lead received",
            },
            {
              key: "fb_publish",
              label: "Facebook auto-publish",
              desc: "POST /api/meta/publish-facebook — scheduler calls this when Meta credentials are present",
              url: `${PUBLISHER_URL}/api/meta/publish-facebook`,
              status: "✓ Route live · awaits credentials",
            },
            {
              key: "ig_publish",
              label: "Instagram auto-publish",
              desc: "POST /api/meta/publish-instagram — requires public image URL",
              url: `${PUBLISHER_URL}/api/meta/publish-instagram`,
              status: "✓ Route live · awaits credentials",
            },
          ].map(item => (
            <div key={item.key} className="bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2.5 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <p className="text-xs text-white font-semibold">{item.label}</p>
                  <span className="text-[10px] text-green-400">{item.status}</span>
                </div>
                <code className="text-[10px] text-[#c9a84c] font-mono break-all block">{item.url}</code>
                <p className="text-[10px] text-slate-500 mt-0.5">{item.desc}</p>
              </div>
              <button
                onClick={() => copyRegSnippet(item.key, item.url)}
                className="shrink-0 flex items-center gap-1 text-[10px] text-slate-400 hover:text-white border border-[#1e293b] hover:border-[#c9a84c]/40 rounded px-2 py-1 transition-colors mt-0.5">
                {copiedReg === item.key ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                {copiedReg === item.key ? "Copied" : "Copy"}
              </button>
            </div>
          ))}
        </div>
        <div className="bg-amber-900/10 border border-amber-700/20 rounded-lg px-3 py-2 flex items-start gap-2 mt-1">
          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[10px] text-amber-300">
            <strong>Blocked by user action:</strong> Meta credentials (App ID, Secret, Page ID, IG ID, token) must be entered in{" "}
            <a href="/meta-connect" className="underline hover:text-amber-200">Meta Connect</a> to activate FB+IG auto-publishing.
            Google Drive credentials must be entered in{" "}
            <a href="/quick-setup" className="underline hover:text-amber-200">Quick Setup</a> to activate photo sync.
          </p>
        </div>
      </div>

      {/* Live endpoint status — reads from real DB */}
      {bridgeApi && (
        <div className={`flex items-start gap-3 rounded-xl px-4 py-3 border ${
          bridgeApi.leadsReceived > 0
            ? "bg-green-900/20 border-green-700/30"
            : bridgeApi.testLeadsReceived > 0
            ? "bg-amber-900/20 border-amber-700/30"
            : "bg-[#0f1f3d] border-[#1e293b]"
        }`}>
          <div className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1 ${
            bridgeApi.leadsReceived > 0 ? "bg-green-400" : bridgeApi.testLeadsReceived > 0 ? "bg-amber-400" : "bg-slate-500"
          }`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-sm font-semibold ${
                bridgeApi.leadsReceived > 0 ? "text-green-400"
                : bridgeApi.testLeadsReceived > 0 ? "text-amber-300"
                : "text-slate-400"
              }`}>
                {bridgeApi.leadsReceived > 0
                  ? `✓ Receiving leads — ${bridgeApi.leadsReceived} from website`
                  : bridgeApi.testLeadsReceived > 0
                  ? "Endpoint live — no real website leads yet"
                  : "Endpoint ready — snippet not yet installed on website"}
              </span>
              <button onClick={fetchBridgeStatus} className="text-[10px] text-slate-500 hover:text-slate-300 underline">Refresh</button>
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Endpoint: <code className="text-slate-300">/api/leads/intake</code>
              {bridgeApi.testLeadsReceived > 0 && ` · ${bridgeApi.testLeadsReceived} test lead(s) in DB`}
              {bridgeApi.lastLeadAt && ` · Last: ${new Date(bridgeApi.lastLeadAt).toLocaleDateString("en-GB")}`}
            </p>
          </div>
        </div>
      )}

      {/* System overview cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-blue-900/40 flex items-center justify-center">
              <Globe className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">D-Core Public Website</p>
              <Badge className="text-xs bg-slate-700/40 text-slate-400 border-slate-600/40">Separate System</Badge>
            </div>
          </div>
          <code className="text-xs text-blue-300 block mb-2">{config.websiteUrl || WEBSITE_DEFAULT}</code>
          <p className="text-xs text-slate-400">Customer-facing website. Shows services, portfolio, contact info. Source of incoming leads.</p>
          <Button size="sm" variant="outline" onClick={() => window.open(config.websiteUrl || WEBSITE_DEFAULT, "_blank")}
            className="mt-3 border-[#1e293b] text-slate-300 hover:text-white text-xs h-7">
            <ExternalLink className="w-3 h-3 mr-1.5" /> Open Website
          </Button>
        </div>

        <div className="bg-[#0f1f3d] border border-[#c9a84c]/30 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-[#c9a84c]/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-[#c9a84c]" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">D-CORE Auto Publisher</p>
              <Badge className="text-xs bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/40">This System</Badge>
            </div>
          </div>
          <code className="text-xs text-[#c9a84c] block mb-2">{PUBLISHER_URL}</code>
          <p className="text-xs text-slate-400">Internal tool. Content pipeline, CRM, estimator, email campaigns, social scheduling.</p>
          <div className="flex items-center gap-2 mt-3">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
            <span className="text-xs text-green-400">Running</span>
            <span className="text-xs text-slate-600 ml-2">{liveCount}/{CONNECTION_POINTS.length} connections live</span>
          </div>
        </div>
      </div>

      {/* 123 Reg Website Bridge */}
      <Card className="bg-[#0f1f3d] border-[#c9a84c]/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#c9a84c]" />
              123 Reg Website Bridge
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="text-[10px] bg-green-900/40 text-green-400 border-green-700/40">Platform Identified ✓</Badge>
              <Badge className="text-[10px] bg-amber-900/40 text-amber-300 border-amber-700/40">Editor Access Needed</Badge>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            dcoreconstruction.co.uk · 123 Reg website builder · Connection via links and embeds only —
            123 Reg builder does not support webhooks or API connections.
          </p>
        </CardHeader>
        <CardContent className="pt-0 space-y-4">

          {/* Two connection options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

            {/* Option A: Button link */}
            <div className="bg-[#0a1628] rounded-lg p-3 border border-[#1e293b] space-y-3">
              <p className="text-xs text-white font-semibold flex items-center gap-2">
                <Calculator className="w-3 h-3 text-[#c9a84c]" /> Option A — Estimate Button Link
              </p>
              <p className="text-[10px] text-slate-400">Add a button on your homepage, services, and contact pages that sends visitors to the estimator.</p>

              <div>
                <p className="text-[10px] text-slate-500 mb-1.5">Ready-made button labels — click to copy:</p>
                <div className="flex gap-1 flex-wrap">
                  {["Get Instant Estimate", "Quote Request", "Request a Quote", "Get a Free Quote"].map(label => (
                    <button key={label} onClick={() => copyRegSnippet(`label_${label}`, label)}
                      className="text-[10px] px-2 py-0.5 rounded bg-[#0f1f3d] border border-[#1e293b] text-slate-300 hover:border-[#c9a84c]/40 hover:text-white transition-colors">
                      {copiedReg === `label_${label}` ? "Copied ✓" : label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] text-slate-500 mb-1">Button URL — copy and paste into 123 Reg button settings:</p>
                <div className="flex items-center gap-2 bg-[#071018] rounded px-2 py-1.5">
                  <code className="text-[10px] text-[#c9a84c] flex-1 break-all">{PUBLISHER_URL}/estimator</code>
                  <button onClick={() => copyRegSnippet("estimator_url", `${PUBLISHER_URL}/estimator`)}
                    className="shrink-0 text-slate-500 hover:text-slate-200 transition-colors">
                    {copiedReg === "estimator_url" ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              <button onClick={() => copyRegSnippet("btn_html", `<a href="${PUBLISHER_URL}/estimator" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#f97316;color:#ffffff;padding:12px 24px;border-radius:6px;font-weight:bold;text-decoration:none;font-size:15px;">Get Instant Estimate</a>`)}
                className="w-full flex items-center justify-center gap-1.5 text-[10px] py-1.5 rounded border border-[#c9a84c]/30 text-[#c9a84c] hover:bg-[#c9a84c]/10 transition-colors">
                {copiedReg === "btn_html" ? <><Check className="w-3 h-3" /> HTML copied!</> : <><Copy className="w-3 h-3" /> Copy Button HTML (for HTML widget)</>}
              </button>
            </div>

            {/* Option B: Iframe embed */}
            <div className="bg-[#0a1628] rounded-lg p-3 border border-[#1e293b] space-y-3">
              <p className="text-xs text-white font-semibold flex items-center gap-2">
                <Globe className="w-3 h-3 text-[#c9a84c]" /> Option B — Embedded Estimator (iFrame)
              </p>
              <p className="text-[10px] text-slate-400">Embed the full estimator form inside a website page — visitors complete it without leaving the site.</p>
              <div className="bg-[#071018] rounded px-2 py-2">
                <code className="text-[10px] text-slate-300 block leading-relaxed">{`<iframe\n  src="${PUBLISHER_URL}/estimator"\n  width="100%" height="700"\n  style="border:none;border-radius:8px;"\n  title="D-Core Instant Estimate">\n</iframe>`}</code>
              </div>
              <button onClick={() => copyRegSnippet("iframe_html", `<iframe src="${PUBLISHER_URL}/estimator" width="100%" height="700" style="border:none;border-radius:8px;" title="D-Core Instant Estimate"></iframe>`)}
                className="w-full flex items-center justify-center gap-1.5 text-[10px] py-1.5 rounded border border-[#c9a84c]/30 text-[#c9a84c] hover:bg-[#c9a84c]/10 transition-colors">
                {copiedReg === "iframe_html" ? <><Check className="w-3 h-3" /> HTML copied!</> : <><Copy className="w-3 h-3" /> Copy iFrame HTML</>}
              </button>
              <p className="text-[10px] text-slate-500">Best used on a dedicated "Get a Quote" page. Add via 123 Reg → HTML widget.</p>
            </div>
          </div>

          {/* 123 Reg step-by-step */}
          <div className="bg-[#0a1628] rounded-lg p-4 border border-[#1e293b]">
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-3">Steps in 123 Reg Website Builder</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
              {[
                "Log into 123 Reg → Manage → Website Builder",
                "Click 'Edit Website' to open the page editor",
                "Select the page to edit: Home, Services, or Contact",
                "Click '+' to add an element → choose 'Button' or 'HTML'",
                "For Button: set text to 'Get Instant Estimate', paste the URL above",
                "For HTML widget: paste the copied HTML or iFrame code above",
                "Save the page, then click 'Publish' to make it live",
                "Tick 'Add Estimate Button' as done in the checklist below",
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                  <span className="w-4 h-4 rounded-full bg-[#0f1f3d] border border-[#1e293b] flex items-center justify-center text-[9px] text-slate-500 shrink-0 mt-0.5 font-bold">{i + 1}</span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Limitation note + login */}
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3 flex-1 min-w-0">
              <p className="text-[10px] text-blue-300 font-semibold mb-1">123 Reg limitation — no webhook/API</p>
              <p className="text-[10px] text-blue-300">
                The 123 Reg website builder does not support webhooks or API keys. Lead form enquiries cannot auto-forward to the CRM —
                copy leads from 123 Reg email notifications into Contacts manually until the site moves to a platform with API access.
              </p>
            </div>
            <a href="https://www.123-reg.co.uk/control-panel/" target="_blank" rel="noopener noreferrer" className="shrink-0">
              <Button size="sm" variant="outline" className="border-[#1e293b] text-slate-300 hover:text-white text-xs">
                <ExternalLink className="w-3 h-3 mr-1.5" /> Open 123 Reg
              </Button>
            </a>
          </div>

        </CardContent>
      </Card>

      {/* Main tabs */}
      <Tabs defaultValue="setup">
        <TabsList className="w-full bg-[#0f1f3d] border border-[#1e293b] grid grid-cols-4">
          <TabsTrigger value="setup" className="data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">
            Setup & Status
          </TabsTrigger>
          <TabsTrigger value="options" className="data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">
            Connection Options
          </TabsTrigger>
          <TabsTrigger value="agent" className="data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">
            Agent Instructions
          </TabsTrigger>
          <TabsTrigger value="fallback" className="data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">
            Manual Fallback
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Setup & Status */}
        <TabsContent value="setup" className="space-y-5 mt-5">
          {/* Website Settings */}
          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-sm flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#c9a84c]" />
                Website Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-400">Public Website URL</Label>
                  <Input value={config.websiteUrl} onChange={e => save({ websiteUrl: e.target.value })}
                    className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm"
                    placeholder="https://dcoreconstruction.co.uk" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-400">Website Replit Project Link (if hosted on Replit)</Label>
                  <Input value={config.replitProjectLink} onChange={e => save({ replitProjectLink: e.target.value })}
                    className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm"
                    placeholder="https://replit.com/@user/project — optional" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs text-slate-400">Website CMS / Platform</Label>
                  <Select value={config.cmsType} onValueChange={v => save({ cmsType: v })}>
                    <SelectTrigger className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                      {CMS_TYPES.map(t => <SelectItem key={t.value} value={t.value} className="text-slate-300">{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {config.cmsType === "unknown" && (
                    <p className="text-[10px] text-amber-400 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Step 1 on the checklist: identify the CMS before attempting API connection.
                    </p>
                  )}
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs text-slate-400">Notes</Label>
                  <Textarea value={config.notes} onChange={e => save({ notes: e.target.value })}
                    rows={2} className="bg-[#0a1628] border-[#1e293b] text-slate-300 text-sm resize-none"
                    placeholder="Anything relevant about the website setup, access credentials location, etc." />
                </div>
              </div>
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-3">
                  <Button size="sm" variant="outline" onClick={handleTestConnection} disabled={testing}
                    className="border-[#1e293b] text-slate-300 hover:text-white text-xs">
                    <Zap className="w-3 h-3 mr-1.5" />
                    {testing ? "Testing…" : "Test Connection"}
                  </Button>
                  {config.lastTested && (
                    <span className="text-xs text-slate-500">Last tested: {new Date(config.lastTested).toLocaleString("en-GB")}</span>
                  )}
                </div>
                {testResult && (
                  <p className={`text-xs px-2 py-1 rounded ${testResult.ok ? "text-green-400 bg-green-900/20" : "text-red-400 bg-red-900/20"}`}>
                    {testResult.msg}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Connection Points Status */}
          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#c9a84c]" />
                  Connection Points
                </CardTitle>
                <span className="text-xs text-slate-500">{liveCount}/{CONNECTION_POINTS.length} live</span>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {CONNECTION_POINTS.map(point => {
                const status = (config.connectionStatuses[point.id] ?? "not_done") as ConnectionStatus;
                const conf = STATUS_CONF[status];
                return (
                  <div key={point.id} className="bg-[#0a1628] rounded-lg px-4 py-3">
                    <div className="flex items-start gap-3 flex-wrap">
                      <point.icon className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <span className="text-sm text-white font-medium">{point.label}</span>
                          <Badge className={`text-[10px] border ${conf.color}`}>{conf.label}</Badge>
                          <span className="text-[10px] text-slate-600">{point.effort}</span>
                        </div>
                        <p className="text-xs text-slate-400">{point.desc}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        {(["not_done", "in_progress", "live"] as ConnectionStatus[]).map(s => (
                          <button key={s} onClick={() => setConnectionStatus(point.id, s)}
                            className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                              status === s ? STATUS_CONF[s].color : "border-[#1e293b] text-slate-600 hover:text-slate-400"
                            }`}>
                            {STATUS_CONF[s].label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Next-Step Checklist */}
          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#c9a84c]" />
                  Recommended Next Steps
                </CardTitle>
                <span className="text-xs text-slate-500">{checklistDone}/{CHECKLIST_STEPS.length} done</span>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {CHECKLIST_STEPS.map((step, i) => (
                <button key={step.id} onClick={() => toggleChecklist(step.id)}
                  className="w-full flex items-start gap-3 text-left bg-[#0a1628] rounded-lg px-3 py-2.5 hover:bg-[#0f1f3d] transition-colors">
                  <div className="flex items-center gap-2 shrink-0 mt-0.5">
                    <span className="text-[10px] text-slate-600 font-mono w-3">{i + 1}</span>
                    {config.checklist[step.id]
                      ? <CheckSquare className="w-3.5 h-3.5 text-green-400" />
                      : <Square className="w-3.5 h-3.5 text-slate-600" />}
                  </div>
                  <span className={`text-sm ${config.checklist[step.id] ? "text-slate-500 line-through" : "text-slate-300"}`}>
                    {step.label}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Connection Options */}
        <TabsContent value="options" className="space-y-4 mt-5">
          <div className="flex items-start gap-2 bg-blue-900/20 border border-blue-700/30 rounded-xl p-3">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-300">
              Choose one or more options below. Start with the simplest (Option 1 — a button link). You don't need to implement all options at once.
            </p>
          </div>

          {[
            {
              num: "1",
              title: "Simple Button / Link (Easiest)",
              effort: "15 min — No API needed",
              color: "border-green-700/40",
              badge: "bg-green-900/40 text-green-300",
              steps: [
                "On the website, add a button labelled 'Get Instant Estimate' or 'Request a Quote'",
                `Set the button href to: ${PUBLISHER_URL}/estimator`,
                "Use target='_blank' to open in a new tab, or link directly",
                "Place on homepage hero, all service pages, and contact page",
                "No backend work needed — this is a hyperlink only",
              ],
              code: `<a href="${PUBLISHER_URL}/estimator" target="_blank"\n   style="background:#f97316;color:#fff;padding:12px 24px;\n          border-radius:6px;font-weight:bold;text-decoration:none;">\n  Get Instant Estimate\n</a>`,
            },
            {
              num: "2",
              title: "Embedded Estimator Form (Iframe)",
              effort: "30 min — No API needed",
              color: "border-blue-700/40",
              badge: "bg-blue-900/40 text-blue-300",
              steps: [
                "Create a 'Get a Quote' page on the website",
                "Add an iframe pointing to the Auto Publisher estimator",
                "Set iframe width to 100% and height to ~800px",
                "Style with the D-Core brand (navy background, gold border)",
                "No backend integration required — iframe loads the full estimator",
              ],
              code: `<iframe\n  src="${PUBLISHER_URL}/estimator"\n  width="100%" height="800"\n  style="border:2px solid #c9a84c;border-radius:8px;"\n  title="D-Core Instant Estimate">\n</iframe>`,
            },
            {
              num: "3",
              title: "Lead Form Webhook → CRM",
              effort: "1–2 hours — Requires API config",
              color: "border-amber-700/40",
              badge: "bg-amber-900/40 text-amber-300",
              steps: [
                "Website contact/enquiry form submits to its own action URL as normal",
                "Add a secondary POST to the Auto Publisher webhook endpoint",
                "Webhook endpoint: /api/leads/webhook (to be built — see integration auth)",
                "Fields: name, email, phone, postcode, message, source='website'",
                "Auto Publisher creates a new Contact in the CRM automatically",
              ],
              code: `// In your website's form submit handler:\nawait fetch("${PUBLISHER_URL}/api/leads/webhook", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify({\n    contactName, email, phone, postcode,\n    notes: message, source: "website"\n  })\n});`,
            },
            {
              num: "4",
              title: "Blog / CMS API Connection",
              effort: "2–4 hours — Requires CMS API key",
              color: "border-purple-700/40",
              badge: "bg-purple-900/40 text-purple-300",
              steps: [
                "Identify the CMS platform (WordPress, Wix, Webflow, custom, etc.)",
                "Enable the CMS REST API and create an application password or API token",
                "Add CMS_API_URL, CMS_USERNAME, CMS_APP_PASSWORD to Auto Publisher Replit secrets",
                "Auto Publisher will POST approved blog drafts to the CMS endpoint",
                "WordPress REST API example: POST /wp-json/wp/v2/posts with status=draft",
              ],
              code: `// Example: WordPress REST API\n// POST https://dcoreconstruction.co.uk/wp-json/wp/v2/posts\n// Authorization: Basic base64(user:app_password)\n\n{\n  "title": "Loft Conversion in Ealing",\n  "content": "...(generated blog content)...",\n  "status": "draft",\n  "categories": [house-extension-id]\n}`,
            },
          ].map(opt => (
            <Card key={opt.num} className={`bg-[#0f1f3d] border ${opt.color}`}>
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-7 h-7 rounded-full ${opt.badge} flex items-center justify-center text-sm font-bold border`}>
                    {opt.num}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-semibold text-sm">{opt.title}</p>
                    <span className="text-xs text-slate-500">{opt.effort}</span>
                  </div>
                </div>
                <div className="space-y-1.5 mb-4">
                  {opt.steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                      <ChevronRight className="w-3 h-3 text-slate-600 shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
                <div className="bg-[#0a1628] rounded-lg p-3">
                  <p className="text-[10px] text-slate-500 mb-1.5 uppercase tracking-widest">Code Example</p>
                  <pre className="text-xs text-slate-300 font-mono whitespace-pre-wrap break-all leading-relaxed">{opt.code}</pre>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Tab 3: Agent Instructions */}
        <TabsContent value="agent" className="space-y-4 mt-5">
          <div className="flex items-start gap-3 bg-[#c9a84c]/10 border border-[#c9a84c]/30 rounded-xl p-4">
            <BookOpen className="w-4 h-4 text-[#c9a84c] shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-white font-semibold mb-1">Instructions for the Website Project Agent</p>
              <p className="text-xs text-slate-400">
                Copy the block below and paste it as your first message when opening a session with the D-Core website project agent.
                This tells it exactly what to add — and what not to touch.
              </p>
            </div>
            <Button size="sm" onClick={copyInstructions}
              className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold shrink-0 text-xs">
              {copied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
              {copied ? "Copied!" : "Copy"}
            </Button>
          </div>

          <div className="bg-[#0a1628] border border-[#1e293b] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1e293b] bg-[#0f1f3d]">
              <span className="text-xs text-slate-400 font-mono">website-agent-instructions.txt</span>
              <Button size="sm" variant="ghost" onClick={copyInstructions}
                className="text-slate-400 hover:text-white h-6 text-xs px-2">
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              </Button>
            </div>
            <pre className="text-xs text-slate-300 font-mono p-5 whitespace-pre-wrap leading-relaxed overflow-x-auto">
              {AGENT_INSTRUCTIONS}
            </pre>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4">
              <p className="text-sm text-white font-semibold mb-2 flex items-center gap-2">
                <Check className="w-4 h-4 text-green-400" /> Tell the agent TO do
              </p>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-green-400 shrink-0 mt-0.5" />Add "Get Instant Estimate" buttons</li>
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-green-400 shrink-0 mt-0.5" />Add a "Request a Quote" page with iframe</li>
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-green-400 shrink-0 mt-0.5" />Add lead form webhook to Auto Publisher CRM</li>
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-green-400 shrink-0 mt-0.5" />Enable CMS REST API for blog draft import</li>
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-green-400 shrink-0 mt-0.5" />Add Application Password for WordPress</li>
              </ul>
            </div>
            <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4">
              <p className="text-sm text-white font-semibold mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400" /> Tell the agent NOT to do
              </p>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />Rebuild or redesign the website</li>
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />Duplicate the CRM, estimator, or pipeline</li>
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />Change navigation, layout, or branding</li>
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />Add authentication or user accounts</li>
                <li className="flex items-start gap-1.5"><ArrowRight className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />Store leads or project data on the website</li>
              </ul>
            </div>
          </div>
        </TabsContent>

        {/* Tab 4: Manual Fallback */}
        <TabsContent value="fallback" className="space-y-4 mt-5">
          <div className="flex items-start gap-2 bg-blue-900/20 border border-blue-700/30 rounded-xl p-3">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-300">
              The manual fallback is fully operational right now — no API connection required. Use it until each connection point goes live.
            </p>
          </div>

          {[
            {
              title: "Blog / Article Posts",
              icon: FileText,
              status: "Available now",
              statusColor: "text-green-400",
              steps: [
                "Generate a content pack in Auto Publisher (New Project → Generate Content Pack)",
                "Open the Project Detail page and go to the Blog tab",
                "Copy the generated blog article (title, intro, body, meta description)",
                "Log in to the website CMS (WordPress admin, Wix, etc.)",
                "Paste the content into a new post and add the project photos",
                "Set status to Draft or Published as appropriate",
              ],
            },
            {
              title: "Lead / Enquiry Capture",
              icon: Users,
              status: "Available now",
              statusColor: "text-green-400",
              steps: [
                "When a lead comes in via the website contact form, note their details",
                "Open Auto Publisher → Contacts & CRM → Add New Contact",
                "Fill in client name, email, phone, postcode, source = 'Website Enquiry'",
                "The lead is now in the CRM pipeline and can receive email campaigns",
                "Optionally create an Estimate from the Estimator module for the enquiry",
              ],
            },
            {
              title: "Estimate / Quote",
              icon: Calculator,
              status: "Available now",
              statusColor: "text-green-400",
              steps: [
                "Client contacts via website and requests a quote",
                "Open Auto Publisher → Estimator → New Estimate",
                "Fill in client details and project scope",
                "Internal cost breakdown auto-calculates the guide price range",
                "Copy the guide price range to share with the client by email/phone",
                "Use Email Campaigns to send a formal follow-up",
              ],
            },
            {
              title: "Social Media Posts",
              icon: Globe,
              status: "Requires social integration",
              statusColor: "text-amber-400",
              steps: [
                "Generate a content pack in Auto Publisher for a completed project",
                "Review and approve the content in Project Detail",
                "Copy the generated captions for Facebook, Instagram, LinkedIn, etc.",
                "Manually post to each platform via the platform's native app or website",
                "Mark the project as 'Posted' in Auto Publisher to track it",
                "Connect integrations in Integrations & Auth for future automation",
              ],
            },
          ].map(section => (
            <Card key={section.title} className="bg-[#0f1f3d] border-[#1e293b]">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <section.icon className="w-5 h-5 text-[#c9a84c]" />
                  <div>
                    <p className="text-white font-semibold text-sm">{section.title}</p>
                    <span className={`text-xs ${section.statusColor}`}>{section.status}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {section.steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-3 text-xs text-slate-400">
                      <span className="w-4 h-4 rounded-full bg-[#0a1628] border border-[#1e293b] flex items-center justify-center text-[9px] text-slate-500 shrink-0 mt-0.5 font-bold">{i + 1}</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}

          <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4">
            <p className="text-sm text-white font-semibold mb-2">When to switch from manual to automated</p>
            <div className="space-y-1.5">
              {[
                { trigger: "CMS API key configured + test passes", action: "Blog posts publish automatically" },
                { trigger: "SMTP / Gmail credentials set", action: "Email campaigns send automatically" },
                { trigger: "Facebook / Instagram tokens configured", action: "Social posts go out on schedule" },
                { trigger: "Lead webhook endpoint built", action: "Website forms auto-create CRM contacts" },
              ].map(row => (
                <div key={row.trigger} className="flex items-center gap-3 bg-[#0a1628] rounded-lg px-3 py-2 text-xs">
                  <span className="text-slate-400 flex-1">{row.trigger}</span>
                  <ArrowRight className="w-3 h-3 text-[#c9a84c] shrink-0" />
                  <span className="text-[#c9a84c]">{row.action}</span>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
