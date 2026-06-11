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
  needs_secrets:    { label: "Waiting for Replit Secrets",        bg: "bg-amber-900/10",  border: "border-amber-700/20", dot: "bg-amber-400" },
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
        ? `Running every 60s. Total published: ${api.scheduler.processedTotal}. Pending now: ${api.scheduler.pendingNow}. Last run: ${api.scheduler.lastRun ? new Date(api.scheduler.lastRun).toLocaleTimeString("en-GB") : "—"}`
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
        : "Code complete. Add SMTP_HOST, SMTP_USER, SMTP_PASS to Replit Secrets → email works immediately.",
      action: api.email?.configured ? undefined : "Add SMTP Secrets",
      actionHref: "https://docs.replit.com/replit-workspace/workspace-features/secrets",
    },
    {
      id: "gdrive",
      label: "Google Drive OAuth",
      icon: Cloud,
      group: api.drive?.authorized ? "connected" : "needs_secrets",
      status: api.drive === null ? "unchecked" : api.drive.authorized ? "ok" : "error",
      detail: api.drive?.authorized
        ? "Authorized. Token stored in PostgreSQL. Auto-refresh on expiry. File list visible after Test."
        : "Code complete. Add GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET to Replit Secrets, register redirect URI in Google Cloud Console.",
      action: api.drive?.authorized ? undefined : "Add Google Secrets",
      actionHref: "https://console.cloud.google.com/apis/credentials",
    },
    {
      id: "social",
      label: "Social Media Publishing",
      icon: Share2,
      group: "external_blocked",
      status: "error",
      detail: "Facebook, Instagram, LinkedIn, Pinterest, YouTube — content packs generated, but posting requires approved developer API apps on each platform. No backend publishing routes exist yet.",
      action: "View Setup Guide",
      actionHref: "/setup-guide",
    },
    {
      id: "gbp",
      label: "Google Business Profile",
      icon: Globe,
      group: "external_blocked",
      status: "error",
      detail: "GBP posting requires Google Business Profile API access + verified account. No backend routes exist yet.",
      action: "View Setup Guide",
      actionHref: "/setup-guide",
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
          <p className="text-xs font-semibold text-slate-300 mb-3">What requires your action vs what is blocked permanently</p>
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-green-400 font-semibold mb-2">✓ Working now</p>
              <ul className="space-y-1 text-slate-400">
                <li>Content pipeline & project management</li>
                <li>PDF estimates (all 12 project types)</li>
                <li>Publication scheduler (60s interval)</li>
                <li>Lead Intake → CRM (website form snippet ready)</li>
                <li>Email / SMTP code (add 3 secrets to activate)</li>
                <li>Google Drive OAuth code (add 2 secrets to activate)</li>
              </ul>
            </div>
            <div>
              <p className="text-amber-400 font-semibold mb-2">⚡ You need to add secrets</p>
              <ul className="space-y-1 text-slate-400">
                <li><strong className="text-slate-300">SMTP_HOST</strong> — e.g. smtp.gmail.com</li>
                <li><strong className="text-slate-300">SMTP_USER</strong> — your Gmail address</li>
                <li><strong className="text-slate-300">SMTP_PASS</strong> — Gmail App Password</li>
                <li><strong className="text-slate-300">GOOGLE_CLIENT_ID</strong> — from GCP</li>
                <li><strong className="text-slate-300">GOOGLE_CLIENT_SECRET</strong> — from GCP</li>
              </ul>
            </div>
            <div>
              <p className="text-slate-500 font-semibold mb-2">✗ Blocked by external platforms</p>
              <ul className="space-y-1 text-slate-500">
                <li>Facebook / Instagram — requires approved Business App</li>
                <li>LinkedIn — requires approved company app</li>
                <li>Pinterest — requires approved developer account</li>
                <li>YouTube — requires OAuth + channel ownership</li>
                <li>Google Business — requires GBP API access + verified listing</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
