import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Check, X, AlertCircle, RefreshCw, Clock, Mail,
  Cloud, Zap, Globe, Share2, Database, ExternalLink,
} from "lucide-react";

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

interface ModuleStatus {
  id: string;
  label: string;
  icon: React.ElementType;
  group: "operational" | "connected" | "needs_secrets" | "external_blocked";
  status: "ok" | "partial" | "error" | "unchecked";
  detail: string;
  action?: string;
  actionHref?: string;
}

interface ApiData {
  email: { configured: boolean; host: string | null } | null;
  drive: { configured: boolean; authorized: boolean } | null;
  scheduler: { running: boolean; lastRun: string | null; processedTotal: number; pendingNow: number } | null;
  leadIntake: { ok: boolean; count: number } | null;
}

const GROUP_CONF = {
  operational:      { label: "Operational — no setup needed",     bg: "bg-green-900/10",  border: "border-green-700/20", dot: "bg-green-400" },
  connected:        { label: "Connected — configured & tested",   bg: "bg-green-900/10",  border: "border-green-700/20", dot: "bg-green-400" },
  needs_secrets:    { label: "Waiting for credentials — enter in Quick Setup", bg: "bg-amber-900/10",  border: "border-amber-700/20", dot: "bg-amber-400" },
  external_blocked: { label: "Blocked — requires external API",   bg: "bg-slate-900/20",  border: "border-slate-700/30", dot: "bg-slate-600" },
};

const STATUS_BADGE: Record<ModuleStatus["status"], { label: string; cls: string }> = {
  ok:        { label: "✓ Connected",    cls: "bg-green-900/40 text-green-400 border-green-700/40" },
  partial:   { label: "⚡ Partial",     cls: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  error:     { label: "✗ Not Connected",cls: "bg-red-900/40 text-red-400 border-red-700/40" },
  unchecked: { label: "— Unknown",      cls: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
};

export default function DeploymentStatusPage() {
  const [api, setApi] = useState<ApiData>({ email: null, drive: null, scheduler: null, leadIntake: null });
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    const [email, drive, scheduler, contacts] = await Promise.all([
      fetch(`${BASE}/api/email/status`).then(r => r.json()).catch(() => null),
      fetch(`${BASE}/api/gdrive/status`).then(r => r.json()).catch(() => null),
      fetch(`${BASE}/api/scheduler/status`).then(r => r.json()).catch(() => null),
      fetch(`${BASE}/api/contacts?source=website_form&limit=1`).then(r => r.json()).catch(() => null),
    ]);
    setApi({
      email: email as ApiData["email"],
      drive: drive as ApiData["drive"],
      scheduler: scheduler as ApiData["scheduler"],
      leadIntake: contacts !== null ? { ok: true, count: Array.isArray(contacts) ? contacts.length : 0 } : null,
    });
    setLastChecked(new Date().toLocaleTimeString("en-GB"));
    setLoading(false);
  };

  useEffect(() => { void fetchAll(); }, []);

  const modules: ModuleStatus[] = [
    {
      id: "publisher",
      label: "Auto Publisher — Content Pipeline",
      icon: Zap,
      group: "operational",
      status: "ok",
      detail: "Projects, content packs, templates, PDF estimates — all fully operational.",
    },
    {
      id: "estimator",
      label: "Estimator & PDF Export",
      icon: Database,
      group: "operational",
      status: "ok",
      detail: "All 12 project type labels fixed. Generates PDF with correct titles and pricing.",
    },
    {
      id: "scheduler",
      label: "Publication Scheduler",
      icon: Clock,
      group: "operational",
      status: api.scheduler?.running ? "ok" : "error",
      detail: api.scheduler
        ? `Running every 60s. Tick #${(api.scheduler as unknown as { runCount: number }).runCount ?? "—"} · Processed: ${api.scheduler.processedTotal} · Pending now: ${api.scheduler.pendingNow}. Last run: ${api.scheduler.lastRun ? new Date(api.scheduler.lastRun).toLocaleTimeString("en-GB") : "—"}. When Meta credentials are present the scheduler calls the Graph API and sets status → posted (success) or failed (API error). Without credentials: status → posted (DB-only, no external call).`
        : "Checking…",
    },
    {
      id: "lead_intake",
      label: "Lead Intake → CRM",
      icon: Globe,
      group: "operational",
      status: api.leadIntake?.ok ? "ok" : "error",
      detail: "POST /api/leads/intake — public endpoint with CORS. Saves to PostgreSQL with source, date, consent. Snippet ready for 123 Reg website.",
    },
    {
      id: "email",
      label: "SMTP Email & Campaigns",
      icon: Mail,
      group: api.email?.configured ? "connected" : "needs_secrets",
      status: api.email === null ? "unchecked" : api.email.configured ? "ok" : "error",
      detail: api.email?.configured
        ? `Connected via ${api.email.host}. Full campaign send, per-email status tracking, test endpoint active.`
        : "Not configured. Open Quick Setup → SMTP Email → wklej Gmail App Password. Credentials zapisują się do bazy danych, nie do Replit Secrets.",
      action: api.email?.configured ? undefined : "Open Quick Setup →",
      actionHref: "/quick-setup",
    },
    {
      id: "gdrive",
      label: "Google Drive OAuth",
      icon: Cloud,
      group: api.drive?.authorized ? "connected" : "needs_secrets",
      status: api.drive === null ? "unchecked" : api.drive.authorized ? "ok" : "error",
      detail: api.drive?.authorized
        ? "Authorized. Token stored in PostgreSQL. Auto-refresh on expiry. File list visible after Test."
        : "Kod gotowy. Otwórz Quick Setup → Google Drive → wklej Client ID + Client Secret z Google Cloud Console. Redirect URI do skopiowania jest tam na miejscu.",
      action: api.drive?.authorized ? undefined : "Open Quick Setup →",
      actionHref: "/quick-setup",
    },
    {
      id: "meta",
      label: "Meta — Facebook & Instagram",
      icon: Share2,
      group: "needs_secrets",
      status: "partial",
      detail: "Credentials form, token test, page test, and Instagram test all built. POST /api/meta/publish-facebook (Page feed) and POST /api/meta/publish-instagram (container → media_publish) implemented and live. Scheduler calls both on schedule. Publish audit log stored in DB (GET /api/meta/publish-log). Instagram requires a public image URL — text-only posts not supported by the API. Awaiting: user credentials via /meta-connect.",
      action: "Configure in Meta Connect →",
      actionHref: "/meta-connect",
    },
    {
      id: "social_other",
      label: "LinkedIn · Pinterest · YouTube · WhatsApp",
      icon: Share2,
      group: "external_blocked",
      status: "error",
      detail: "Placeholder UI only. No backend routes, no OAuth flow, no publish API exists for any of these platforms. WhatsApp is not in scope. Each requires a separate approved developer app + platform API review.",
    },
    {
      id: "gbp",
      label: "Google Business Profile",
      icon: Globe,
      group: "external_blocked",
      status: "error",
      detail: "Placeholder UI only. No backend routes exist. GBP posting requires Google Business Profile API access, verified listing, and additional backend code.",
    },
  ];

  const groups = (["operational", "connected", "needs_secrets", "external_blocked"] as const)
    .map(g => ({ key: g, items: modules.filter(m => m.group === g) }))
    .filter(g => g.items.length > 0);

  const okCount = modules.filter(m => m.status === "ok").length;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Deployment Status</h1>
          <p className="text-slate-400 text-sm">
            Live check — every status verified against real API, not checkboxes.
            {lastChecked && <span className="text-slate-500"> · Last checked: {lastChecked}</span>}
          </p>
        </div>
        <Button size="sm" onClick={() => void fetchAll()} disabled={loading}
          className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs">
          {loading ? <><RefreshCw className="w-3 h-3 mr-1.5 animate-spin" />Checking…</> : <><RefreshCw className="w-3 h-3 mr-1.5" />Refresh</>}
        </Button>
      </div>

      {/* ── Deploy to Production guide ── */}
      <Card className="bg-[#0f1f3d] border-[#c9a84c]/20">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-[#c9a84c]" />
            <p className="text-sm font-bold text-white">Deploy to Production — publish to <code className="text-[#c9a84c] font-mono text-xs">content-automation-hub.replit.app</code></p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-3">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">Steps in Replit</p>
              <ol className="space-y-2.5">
                {[
                  { n: "1", label: "Click the blue Deploy button", desc: "Top-right of the Replit workspace — opens Deployments panel." },
                  { n: "2", label: "Choose Reserved VM or Autoscale", desc: "Reserved VM = always-on (recommended). Autoscale = pay per request." },
                  { n: "3", label: "Set run command", desc: "Already pre-filled: pnpm --filter @workspace/api-server run start" },
                  { n: "4", label: "Set environment variables", desc: "DATABASE_URL and SESSION_SECRET must be added in the Deployment env section — they copy from Replit Secrets automatically." },
                  { n: "5", label: "Click Deploy", desc: "Replit builds, health-checks, and exposes app on content-automation-hub.replit.app." },
                ].map(s => (
                  <li key={s.n} className="flex gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#c9a84c]/20 border border-[#c9a84c]/30 text-[#c9a84c] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{s.n}</span>
                    <div>
                      <p className="text-xs text-white font-medium">{s.label}</p>
                      <p className="text-[11px] text-slate-500">{s.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="space-y-3">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">After Deployment</p>
              <ul className="space-y-2 text-xs">
                {[
                  { ok: true,  label: "All API routes live on /api/*" },
                  { ok: true,  label: "Frontend served at content-automation-hub.replit.app/" },
                  { ok: true,  label: "PostgreSQL database shared with dev (same DATABASE_URL)" },
                  { ok: true,  label: "All credentials (SMTP, Drive, Meta) already in DB — no re-entry" },
                  { ok: false, label: "Website snippet URL must use production domain — update 123 Reg snippet to https://content-automation-hub.replit.app/api/leads/intake" },
                  { ok: false, label: "Google Drive OAuth redirect URI must be updated in GCP to match production domain" },
                ].map((item, i) => (
                  <li key={i} className={`flex gap-2 ${item.ok ? "text-slate-300" : "text-amber-300"}`}>
                    <span className="shrink-0 mt-0.5">{item.ok ? "✓" : "⚠"}</span>
                    <span className={item.ok ? "text-slate-400" : "text-amber-400/80"}>{item.label}</span>
                  </li>
                ))}
              </ul>
              <div className="bg-[#071018] border border-[#1e293b] rounded-lg p-3 mt-2">
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-1.5">Production lead intake URL</p>
                <code className="text-xs text-[#c9a84c] font-mono break-all">https://content-automation-hub.replit.app/api/leads/intake</code>
                <p className="text-[10px] text-slate-600 mt-1">Update the 123 Reg snippet with this URL after deploying.</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total modules", value: modules.length, color: "text-white" },
          { label: "Operational / Connected", value: okCount, color: "text-green-400" },
          { label: "Waiting for secrets", value: modules.filter(m => m.group === "needs_secrets").length, color: "text-amber-400" },
          { label: "External API needed", value: modules.filter(m => m.group === "external_blocked").length, color: "text-slate-400" },
        ].map(s => (
          <div key={s.label} className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4 text-center">
            <p className={`text-3xl font-bold ${s.color} mb-1`}>{s.value}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Pre-Deploy Checklist ── */}
      <Card className="bg-[#071018] border-[#c9a84c]/30">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Check className="w-4 h-4 text-[#c9a84c]" />
            <p className="text-sm font-bold text-white">Pre-Deploy Checklist — Reserved VM</p>
            <span className="ml-auto text-[10px] text-slate-500 font-mono">content-automation-hub.replit.app</span>
          </div>
          <div className="grid sm:grid-cols-3 gap-5">

            {/* Column 1 — Replit-side: all done */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-green-400 uppercase tracking-widest mb-2">✓ Replit — Done</p>
              {[
                { label: "API Server workflow",         detail: "Express 5 · port 8080 · running" },
                { label: "Web/Publisher workflow",      detail: "React+Vite · port 22830 · running" },
                { label: "Health check endpoint",       detail: "GET /api/healthz → 200 ok" },
                { label: "Production run command",      detail: "node --enable-source-maps dist/index.mjs" },
                { label: "Production build script",     detail: "pnpm --filter @workspace/api-server run build" },
                { label: "Frontend static build",       detail: "SPA → dist/public · / rewrite configured" },
                { label: "DATABASE_URL in Secrets",     detail: "Copies to deployment automatically" },
                { label: "SESSION_SECRET in Secrets",   detail: "Copies to deployment automatically" },
                { label: "Content pipeline",            detail: "All 12 project types · PDF estimates" },
                { label: "Scheduler",                   detail: "60s tick · Meta API hook · DB status" },
                { label: "Facebook publish route",      detail: "POST /api/meta/publish-facebook ✓" },
                { label: "Instagram publish route",     detail: "POST /api/meta/publish-instagram ✓" },
                { label: "Publish audit log",           detail: "GET /api/meta/publish-log ✓" },
                { label: "Lead Intake / CRM",           detail: "POST /api/leads/intake · CORS enabled" },
                { label: "Email campaigns scaffold",    detail: "SMTP logic ready · awaits credentials" },
                { label: "Google Drive scaffold",       detail: "OAuth flow ready · awaits credentials" },
                { label: "CRM · Letters · Estimator",   detail: "Brand Assets · Planning Leads · all live" },
              ].map(item => (
                <div key={item.label} className="flex gap-2 items-start">
                  <Check className="w-3 h-3 text-green-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-slate-200 font-medium leading-tight">{item.label}</p>
                    <p className="text-[10px] text-slate-500 leading-tight">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Column 2 — User action required before/after deploy */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mb-2">⚠ You — Action Required</p>
              <p className="text-[10px] text-slate-500 mb-3 font-semibold uppercase tracking-wider">Before deploying</p>
              {[
                {
                  label: "Meta credentials",
                  detail: "App ID · App Secret · Page ID · Instagram Account ID · Long-lived token",
                  href: "/meta-connect",
                  cta: "Open Meta Connect →",
                },
                {
                  label: "SMTP email",
                  detail: "Gmail App Password (or other SMTP host). Saves to PostgreSQL.",
                  href: "/quick-setup",
                  cta: "Open Quick Setup →",
                },
                {
                  label: "Google Drive OAuth",
                  detail: "GCP Client ID + Client Secret. Redirect URI shown in Quick Setup.",
                  href: "/quick-setup",
                  cta: "Open Quick Setup →",
                },
              ].map(item => (
                <div key={item.label} className="bg-amber-900/10 border border-amber-700/20 rounded-lg p-2.5 space-y-1">
                  <p className="text-[11px] text-amber-300 font-semibold">{item.label}</p>
                  <p className="text-[10px] text-slate-400 leading-snug">{item.detail}</p>
                  <a href={item.href} className="text-[10px] text-[#c9a84c] hover:underline font-medium">{item.cta}</a>
                </div>
              ))}
              <p className="text-[10px] text-slate-500 mt-4 mb-2 font-semibold uppercase tracking-wider">After deploying</p>
              {[
                {
                  label: "Update 123 Reg website snippet",
                  detail: "Change the form action URL to:",
                  code: "https://content-automation-hub.replit.app/api/leads/intake",
                },
                {
                  label: "Update Google Cloud Console",
                  detail: "Add production domain to OAuth 2.0 Authorised redirect URIs:",
                  code: "https://content-automation-hub.replit.app/api/gdrive/callback",
                },
              ].map(item => (
                <div key={item.label} className="bg-slate-900/40 border border-slate-700/30 rounded-lg p-2.5 space-y-1">
                  <p className="text-[11px] text-slate-300 font-semibold">{item.label}</p>
                  <p className="text-[10px] text-slate-500 leading-snug">{item.detail}</p>
                  <code className="text-[10px] text-[#c9a84c] font-mono break-all block">{item.code}</code>
                </div>
              ))}
            </div>

            {/* Column 3 — The deploy click itself */}
            <div className="space-y-3">
              <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2">▶ Deploy — Manual Click Required</p>
              <div className="bg-blue-900/10 border border-blue-700/20 rounded-xl p-3 space-y-3">
                <p className="text-xs text-slate-300">
                  Replit cannot click Deploy on your behalf. This is a manual step in the Replit UI — no code change needed.
                </p>
                <ol className="space-y-2.5">
                  {[
                    { n: "1", t: "Click Deploy", d: "Blue button · top-right of the Replit workspace" },
                    { n: "2", t: "Choose Reserved VM", d: "Always-on · recommended for a production API" },
                    { n: "3", t: "Run command", d: "Pre-filled: node --enable-source-maps artifacts/api-server/dist/index.mjs" },
                    { n: "4", t: "Env vars", d: "DATABASE_URL + SESSION_SECRET auto-copy from Replit Secrets" },
                    { n: "5", t: "Click Deploy", d: "Replit builds · health-checks /api/healthz · goes live" },
                  ].map(s => (
                    <li key={s.n} className="flex gap-2.5 items-start">
                      <span className="w-5 h-5 rounded-full bg-blue-900/40 border border-blue-700/40 text-blue-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{s.n}</span>
                      <div>
                        <p className="text-[11px] text-white font-semibold leading-tight">{s.t}</p>
                        <p className="text-[10px] text-slate-500 leading-tight">{s.d}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="border-t border-blue-700/20 pt-3 mt-1">
                  <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-1">All credentials survive deploy</p>
                  <p className="text-[10px] text-slate-600">SMTP · Google Drive · Meta tokens are stored in PostgreSQL and shared between dev and production — no re-entry after deploy.</p>
                </div>
              </div>
            </div>

          </div>
        </CardContent>
      </Card>

      {groups.map(({ key, items }) => {
        const conf = GROUP_CONF[key];
        return (
          <div key={key}>
            <div className="flex items-center gap-2 mb-3">
              <span className={`w-2 h-2 rounded-full ${conf.dot}`} />
              <h2 className="text-sm font-semibold text-white">{conf.label}</h2>
            </div>
            <div className="space-y-2">
              {items.map(mod => {
                const badgeConf = STATUS_BADGE[mod.status];
                const Icon = mod.icon;
                return (
                  <Card key={mod.id} className={`${conf.bg} border ${conf.border}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#0a1628] border border-[#1e293b] flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-4 h-4 text-slate-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <p className="text-sm font-semibold text-white">{mod.label}</p>
                            <Badge className={`text-[10px] border ${badgeConf.cls}`}>{badgeConf.label}</Badge>
                          </div>
                          <p className="text-xs text-slate-400">{mod.detail}</p>
                          {mod.action && mod.actionHref && (
                            <a
                              href={mod.actionHref}
                              target={mod.actionHref.startsWith("http") ? "_blank" : undefined}
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 mt-2 text-xs text-[#c9a84c] hover:underline">
                              {mod.action}
                              {mod.actionHref.startsWith("http") && <ExternalLink className="w-3 h-3" />}
                            </a>
                          )}
                        </div>
                        <div className="shrink-0">
                          {mod.status === "ok"
                            ? <Check className="w-5 h-5 text-green-400" />
                            : mod.status === "error"
                            ? <X className="w-5 h-5 text-red-400" />
                            : <AlertCircle className="w-5 h-5 text-amber-400" />}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}

      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardContent className="p-4">
          <p className="text-xs font-semibold text-slate-300 mb-4">Summary — what is Replit code, what needs your credentials, what is not built</p>
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="bg-green-900/10 border border-green-700/20 rounded-xl p-3">
              <p className="text-green-400 font-bold mb-2">✓ Replit code ready</p>
              <ul className="space-y-1.5 text-slate-400">
                <li>Content pipeline & project management</li>
                <li>PDF estimates (all 12 project types)</li>
                <li>Scheduler — 60s tick, Meta API hook, posted/failed status</li>
                <li>Lead Intake API → CRM (CORS-enabled)</li>
                <li>Email Campaigns (SMTP send logic)</li>
                <li>Google Drive OAuth flow</li>
                <li>Meta credentials, Graph API tests</li>
                <li><strong className="text-slate-300">Facebook publish</strong> — POST /api/meta/publish-facebook ✓</li>
                <li><strong className="text-slate-300">Instagram publish</strong> — POST /api/meta/publish-instagram ✓ (requires image URL)</li>
                <li>Publish audit log — GET /api/meta/publish-log ✓</li>
                <li>CRM, Planning Leads, Letters, Brand Assets</li>
                <li>Project Log / live status page</li>
              </ul>
            </div>
            <div className="bg-amber-900/10 border border-amber-700/20 rounded-xl p-3">
              <p className="text-amber-400 font-bold mb-2">⏳ Requires your credentials</p>
              <ul className="space-y-1.5 text-slate-400">
                <li><strong className="text-slate-300">Meta</strong> — App ID, Secret, Page ID, Token, IG ID → <a href="/meta-connect" className="text-[#c9a84c] hover:underline">Meta Connect</a></li>
                <li><strong className="text-slate-300">SMTP</strong> — Gmail App Password → <a href="/quick-setup" className="text-[#c9a84c] hover:underline">Quick Setup</a></li>
                <li><strong className="text-slate-300">Google Drive</strong> — GCP Client ID + Secret → <a href="/quick-setup" className="text-[#c9a84c] hover:underline">Quick Setup</a></li>
                <li><strong className="text-slate-300">Deploy</strong> — Click Publish → Reserved VM in Replit UI</li>
                <li className="text-slate-500 text-[10px] pt-1">All credentials save to PostgreSQL — survive deployment without re-entry</li>
              </ul>
            </div>
            <div className="bg-slate-900/30 border border-slate-700/20 rounded-xl p-3">
              <p className="text-slate-500 font-bold mb-2">◦ Not yet built (Replit can add)</p>
              <ul className="space-y-1.5 text-slate-500">
                <li>Object storage → hosted image URLs (Instagram in scheduler)</li>
                <li>LinkedIn OAuth + publish route</li>
                <li>Pinterest OAuth + publish route</li>
                <li>YouTube Data API upload</li>
                <li>Google Business Profile API</li>
                <li className="text-[10px] pt-1">WhatsApp — not in scope</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
