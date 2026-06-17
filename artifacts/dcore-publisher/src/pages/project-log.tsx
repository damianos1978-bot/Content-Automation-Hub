import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  RefreshCw, CheckCircle, XCircle, Clock, AlertCircle,
  ArrowRight, Cpu, Share2, Mail, FolderOpen, Globe,
  Rocket, Zap, Activity, ListChecks, User, Settings,
} from "lucide-react";

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

interface SchedulerStatus {
  running: boolean;
  lastRun: string | null;
  runCount: number;
  processedTotal: number;
  intervalSeconds: number;
  pendingNow: number;
  log: Array<{ ts: string; message: string; projectId?: number; status: "ok" | "error" | "info" }>;
}

interface PublishLogEntry {
  ts: string;
  projectId: number | null;
  platform: "facebook" | "instagram";
  status: "ok" | "error" | "no_credentials" | "no_content" | "no_image";
  postId?: string;
  error?: string;
  messagePreview?: string;
}

interface LiveData {
  scheduler: SchedulerStatus | null;
  publishLog: PublishLogEntry[];
  meta: { status: string; pageId?: string; instagramAccountId?: string } | null;
  email: { configured: boolean; host: string | null } | null;
  drive: { configured: boolean; authorized: boolean } | null;
  bridge: { status: string; connected: boolean } | null;
  stats: { total: number; pending: number; scheduled: number; postedThisWeek: number } | null;
}

function ts(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch { return iso; }
}

function StatusDot({ ok, partial }: { ok: boolean; partial?: boolean }) {
  if (ok) return <span className="inline-block w-2 h-2 rounded-full bg-green-400 shrink-0" />;
  if (partial) return <span className="inline-block w-2 h-2 rounded-full bg-amber-400 shrink-0" />;
  return <span className="inline-block w-2 h-2 rounded-full bg-red-500 shrink-0" />;
}

const PUBLISH_STATUS_LABELS: Record<PublishLogEntry["status"], { label: string; cls: string }> = {
  ok:             { label: "Published",      cls: "bg-green-900/40 text-green-400 border-green-700/40" },
  error:          { label: "Failed",         cls: "bg-red-900/40 text-red-400 border-red-700/40" },
  no_credentials: { label: "No Credentials", cls: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  no_content:     { label: "No Content",     cls: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
  no_image:       { label: "No Image",       cls: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
};

const SCHED_STATUS_CLS = {
  ok:    "text-green-400",
  error: "text-red-400",
  info:  "text-slate-400",
};

export default function ProjectLogPage() {
  const [data, setData] = useState<LiveData>({
    scheduler: null, publishLog: [], meta: null,
    email: null, drive: null, bridge: null, stats: null,
  });
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [scheduler, publishLog, meta, email, drive, bridge, stats] = await Promise.all([
      fetch(`${BASE}/api/scheduler/status`).then(r => r.json()).catch(() => null),
      fetch(`${BASE}/api/meta/publish-log`).then(r => r.json()).catch(() => ({ items: [] })),
      fetch(`${BASE}/api/meta/status`).then(r => r.json()).catch(() => null),
      fetch(`${BASE}/api/email/status`).then(r => r.json()).catch(() => null),
      fetch(`${BASE}/api/gdrive/status`).then(r => r.json()).catch(() => null),
      fetch(`${BASE}/api/website-bridge/status`).then(r => r.json()).catch(() => null),
      fetch(`${BASE}/api/dashboard/stats`).then(r => r.json()).catch(() => null),
    ]);
    setData({
      scheduler: scheduler as LiveData["scheduler"],
      publishLog: (publishLog?.items ?? []) as PublishLogEntry[],
      meta: meta as LiveData["meta"],
      email: email as LiveData["email"],
      drive: drive as LiveData["drive"],
      bridge: bridge as LiveData["bridge"],
      stats: stats as LiveData["stats"],
    });
    setLastChecked(new Date().toLocaleTimeString("en-GB"));
    setLoading(false);
  }, []);

  useEffect(() => { void fetchAll(); }, [fetchAll]);

  const metaOk = data.meta?.status && ["token_valid", "page_accessible", "instagram_accessible", "ready_for_publishing"].includes(data.meta.status);
  const metaPartial = data.meta?.status && ["credentials_saved"].includes(data.meta.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Project Log</h1>
          <p className="text-sm text-slate-400 mt-1">Live system state, publish history and next actions</p>
        </div>
        <div className="flex items-center gap-3">
          {lastChecked && <span className="text-xs text-slate-500">Updated {lastChecked}</span>}
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAll}
            disabled={loading}
            className="border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats row */}
      {data.stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Total Projects",   value: data.stats.total,          color: "text-white" },
            { label: "Pending Review",   value: data.stats.pending,         color: "text-amber-300" },
            { label: "Scheduled",        value: data.stats.scheduled,       color: "text-blue-300" },
            { label: "Posted This Week", value: data.stats.postedThisWeek,  color: "text-green-400" },
          ].map(s => (
            <Card key={s.label} className="bg-[#0f1f3d] border-[#1a2f50]">
              <CardContent className="p-4">
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── Ecosystem Overview ── */}
      <Card className="bg-[#071018] border-[#c9a84c]/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Rocket className="w-4 h-4 text-[#c9a84c]" /> D-Core Ecosystem — 6 projektów Replit
            </CardTitle>
            <Link href="/ecosystem">
              <span className="text-xs text-[#c9a84c] hover:underline cursor-pointer">Pełny Ecosystem Hub →</span>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
            {[
              { name: "Content Automation Hub",  role: "MASTER SYSTEM",            verdict: "Running ✓",           vCls: "bg-green-900/40 text-green-400 border-green-700/40",  desc: "Content · CRM · Estimator · Meta · Email · Drive" },
              { name: "D-Core Construction",     role: "PUBLIC WEBSITE SATELLITE", verdict: "Partial",             vCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",  desc: "dcoreconstruction.co.uk · 123 Reg · 1 lead received" },
              { name: "Shadow Drive Manager",    role: "Helper / Possible Dup",    verdict: "URL Needed",          vCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",  desc: "Hub ma własny gdrive.ts — sprawdź unikalne features" },
              { name: "Core Stack",              role: "Pending Review",           verdict: "Likely Duplicate",    vCls: "bg-red-900/40 text-red-400 border-red-700/40",        desc: "0 wzmianek w Hub — prawdopodobny duplikat API → archiwizuj" },
              { name: "Shadow Core OS",          role: "Pending Review",           verdict: "Likely Superseded",   vCls: "bg-red-900/40 text-red-400 border-red-700/40",        desc: "0 wzmianek w Hub — prawdopodobnie zastąpiony → archiwizuj" },
              { name: "Account Connect",         role: "Pending Review",           verdict: "Extract Credentials", vCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",  desc: "0 wzmianek w Hub — wyciągnij tokeny OAuth → archiwizuj" },
              { name: "Content Automator",       role: "Pending Review",           verdict: "Likely Old Version",  vCls: "bg-red-900/40 text-red-400 border-red-700/40",        desc: "0 wzmianek w Hub — sprawdź datę edycji → archiwizuj" },
            ].map(p => (
              <div key={p.name} className="bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2.5 flex items-start gap-2.5">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                    <span className="text-white text-xs font-semibold">{p.name}</span>
                    <Badge className={`text-[9px] border ${p.vCls}`}>{p.verdict}</Badge>
                  </div>
                  <p className="text-[9px] text-slate-600 uppercase tracking-wider font-semibold mb-0.5">{p.role}</p>
                  <p className="text-[10px] text-slate-500 leading-relaxed">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-slate-600 mt-3 leading-relaxed">
            Hub nie ma integracji z Core Stack, Shadow Core OS, Account Connect ani Content Automator — są całkowicie nieznane temu systemowi.
            Otwórz każdy w Replit, sprawdź features i datę edycji, wyciągnij credentials z Account Connect, a pozostałe archiwizuj.
          </p>
        </CardContent>
      </Card>

      {/* Live System Status */}
      <Card className="bg-[#0f1f3d] border-[#1a2f50]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#c9a84c]" /> Live System Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {[
            {
              label: "API Server",
              icon: Cpu,
              ok: true,
              detail: "Running — Express 5 on port 8080",
              href: null,
            },
            {
              label: "Scheduler",
              icon: Clock,
              ok: !!data.scheduler?.running,
              detail: data.scheduler
                ? `${data.scheduler.running ? "Running" : "Stopped"} · Tick #${data.scheduler.runCount} · ${data.scheduler.processedTotal} processed · ${data.scheduler.pendingNow ?? 0} pending now`
                : "Loading…",
              href: "/scheduler",
            },
            {
              label: "Meta Connect (Facebook / Instagram)",
              icon: Share2,
              ok: !!metaOk,
              partial: !!metaPartial,
              detail: data.meta
                ? `Status: ${data.meta.status ?? "not_configured"}${data.meta.pageId ? ` · Page ID: ${data.meta.pageId}` : " — no credentials"}`
                : "Loading…",
              href: "/meta-connect",
            },
            {
              label: "Email (SMTP)",
              icon: Mail,
              ok: !!(data.email?.configured),
              detail: data.email
                ? data.email.configured ? `Configured — ${data.email.host}` : "Not configured — add Gmail App Password"
                : "Loading…",
              href: "/quick-setup",
            },
            {
              label: "Google Drive",
              icon: FolderOpen,
              ok: !!(data.drive?.authorized),
              partial: !!(data.drive?.configured && !data.drive?.authorized),
              detail: data.drive
                ? data.drive.authorized ? "Authorised ✓" : data.drive.configured ? "Credentials saved — needs OAuth" : "Not configured"
                : "Loading…",
              href: "/google-drive",
            },
            {
              label: "Website Bridge (Lead Intake)",
              icon: Globe,
              ok: !!(data.bridge?.connected),
              detail: data.bridge
                ? `${data.bridge.status}${data.bridge.connected ? " — snippet installed" : " — snippet not detected on site"}`
                : "Loading…",
              href: "/website-bridge",
            },
          ].map(item => (
            <div key={item.label} className="flex items-start gap-3 p-2.5 rounded-lg bg-[#0a1628]/60">
              <StatusDot ok={item.ok} partial={item.partial} />
              <item.icon className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-medium">{item.label}</p>
                <p className="text-xs text-slate-500 truncate">{item.detail}</p>
              </div>
              {item.href && (
                <Link href={item.href}>
                  <Button variant="ghost" size="sm" className="text-[#c9a84c] hover:text-[#e8c05c] hover:bg-[#c9a84c]/10 h-7 px-2 text-xs shrink-0">
                    Configure <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                </Link>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Meta Publish Log */}
        <Card className="bg-[#0f1f3d] border-[#1a2f50]">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#c9a84c]" /> Meta Publish Log
              <Badge className="ml-auto text-xs bg-slate-700/50 text-slate-400 border-slate-600/40">
                {data.publishLog.length} entries
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.publishLog.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No publish attempts yet — add Meta credentials to start publishing</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {data.publishLog.slice(0, 20).map((entry, i) => {
                  const badge = PUBLISH_STATUS_LABELS[entry.status];
                  return (
                    <div key={i} className="flex items-start gap-2 text-xs p-2 rounded bg-[#0a1628]/60">
                      <span className="text-slate-600 shrink-0 w-24">{ts(entry.ts)}</span>
                      <span className="capitalize text-slate-400 shrink-0 w-12">{entry.platform}</span>
                      <Badge className={`text-[10px] px-1.5 py-0 shrink-0 border ${badge.cls}`}>{badge.label}</Badge>
                      <span className="text-slate-500 truncate flex-1">
                        {entry.postId ? `Post ${entry.postId}` : entry.error ?? entry.messagePreview ?? ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Scheduler Event Log */}
        <Card className="bg-[#0f1f3d] border-[#1a2f50]">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#c9a84c]" /> Scheduler Log
              {data.scheduler && (
                <Badge className={`ml-auto text-xs border ${data.scheduler.running ? "bg-green-900/40 text-green-400 border-green-700/40" : "bg-red-900/40 text-red-400 border-red-700/40"}`}>
                  {data.scheduler.running ? "Running" : "Stopped"}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!data.scheduler?.log?.length ? (
              <p className="text-xs text-slate-500 py-4 text-center">No scheduler events yet</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {data.scheduler.log.slice(0, 20).map((ev, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs p-2 rounded bg-[#0a1628]/60">
                    <span className="text-slate-600 shrink-0 w-24">{ts(ev.ts)}</span>
                    <span className={`flex-1 ${SCHED_STATUS_CLS[ev.status]}`}>{ev.message}</span>
                    {ev.projectId && <span className="text-slate-600 shrink-0">#{ev.projectId}</span>}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Module Status Matrix */}
      <Card className="bg-[#0f1f3d] border-[#1a2f50]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#c9a84c]" /> Module Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

            {/* Done */}
            <div>
              <p className="text-xs font-semibold text-green-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" /> Complete & Working
              </p>
              <ul className="space-y-1 text-xs text-slate-300">
                {[
                  "Dashboard — 8 live API cards",
                  "Content pipeline — 12 project types",
                  "Project Library & Status Board",
                  "Content Calendar",
                  "Templates Library",
                  "CRM & Contacts",
                  "Planning Leads",
                  "Letter Generator",
                  "Email Campaigns (send logic)",
                  "Estimator + PDF export",
                  "Brand Assets (DB)",
                  "Lead Intake endpoint (CORS)",
                  "Google Drive scaffold (OAuth)",
                  "SMTP scaffold (send logic)",
                  "Meta credentials + tests",
                  "Facebook publish route",
                  "Instagram publish route",
                  "Publish log (DB audit trail)",
                  "Scheduler → Meta API hook",
                  "Scheduler → status: failed on API error",
                  "Website Bridge live status",
                  "Quick Setup page",
                  "Deployment Guide",
                ].map(m => (
                  <li key={m} className="flex items-start gap-1.5 py-0.5">
                    <span className="text-green-500 shrink-0 mt-0.5">✓</span> {m}
                  </li>
                ))}
              </ul>
            </div>

            {/* User blocked */}
            <div>
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Waiting for User
              </p>
              <ul className="space-y-2 text-xs">
                {[
                  { label: "Meta credentials (App ID, Secret, Page ID, Token, IG ID)", href: "/meta-connect" },
                  { label: "Run Token Test after adding credentials", href: "/meta-connect" },
                  { label: "Gmail App Password (SMTP)", href: "/quick-setup" },
                  { label: "GCP Client ID + Secret (Drive OAuth)", href: "/quick-setup" },
                  { label: "Deploy → Reserved VM (Publish button in Replit)", href: "/deployment-status" },
                  { label: "LinkedIn Developer App approval", href: null },
                  { label: "Pinterest Developer App approval", href: null },
                  { label: "YouTube Data API v3 approval", href: null },
                  { label: "GBP API access approval", href: null },
                ].map(item => (
                  <li key={item.label} className="flex items-start gap-1.5">
                    <span className="text-amber-500 shrink-0 mt-0.5">⏳</span>
                    <span className="text-slate-300">{item.label}</span>
                    {item.href && (
                      <Link href={item.href}>
                        <span className="text-[#c9a84c] hover:underline shrink-0 ml-auto">→</span>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Replit pending */}
            <div>
              <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5" /> Replit Can Build Next
              </p>
              <ul className="space-y-1 text-xs text-slate-300">
                {[
                  { label: "Object storage → hosted image URLs (Instagram scheduler)", priority: "Medium" },
                  { label: "LinkedIn OAuth + publish route scaffold", priority: "Medium" },
                  { label: "Pinterest OAuth + publish route scaffold", priority: "Medium" },
                  { label: "YouTube Data API upload scaffold", priority: "Low" },
                  { label: "GBP API scaffold", priority: "Low" },
                ].map(item => (
                  <li key={item.label} className="flex items-start gap-1.5 py-0.5">
                    <span className="text-blue-400 shrink-0 mt-0.5">◦</span>
                    <span>{item.label}</span>
                    <Badge className="ml-auto text-[10px] px-1.5 shrink-0 bg-slate-700/50 text-slate-500 border-slate-600/40">
                      {item.priority}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Next Actions */}
      <Card className="bg-[#0f1f3d] border-[#1a2f50]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base flex items-center gap-2">
            <Rocket className="w-4 h-4 text-[#c9a84c]" /> Next Actions (Priority Order)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { n: 1, label: "Add Meta credentials",         who: "User",   detail: "App ID, Secret, Page ID, Token, IG Account ID",   href: "/meta-connect",        icon: Share2 },
              { n: 2, label: "Run Token Test",               who: "User",   detail: "Validates credentials before any publish attempt", href: "/meta-connect",        icon: Zap },
              { n: 3, label: "Add SMTP credentials",         who: "User",   detail: "Gmail App Password in Quick Setup",                href: "/quick-setup",         icon: Mail },
              { n: 4, label: "Add GCP OAuth credentials",   who: "User",   detail: "Client ID + Secret for Google Drive",             href: "/quick-setup",         icon: FolderOpen },
              { n: 5, label: "Deploy to production",         who: "User",   detail: "Click Publish → Reserved VM in Replit",           href: "/deployment-status",   icon: Rocket },
              { n: 6, label: "Add object storage",           who: "Replit", detail: "Enables Instagram image publishing in scheduler",  href: null,                   icon: Settings },
              { n: 7, label: "LinkedIn/Pinterest scaffolds", who: "Replit", detail: "Backend OAuth + publish routes",                  href: null,                   icon: Settings },
            ].map(a => (
              <div key={a.n} className="flex items-center gap-3 p-3 rounded-lg bg-[#0a1628]/60">
                <span className="w-6 h-6 rounded-full bg-[#c9a84c]/20 text-[#c9a84c] text-xs font-bold flex items-center justify-center shrink-0">
                  {a.n}
                </span>
                <a.icon className="w-4 h-4 text-slate-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium">{a.label}</p>
                  <p className="text-xs text-slate-500">{a.detail}</p>
                </div>
                <Badge className={`text-xs shrink-0 border ${a.who === "User" ? "bg-amber-900/40 text-amber-300 border-amber-700/40" : "bg-blue-900/40 text-blue-300 border-blue-700/40"}`}>
                  {a.who}
                </Badge>
                {a.href && (
                  <Link href={a.href}>
                    <Button variant="ghost" size="sm" className="text-[#c9a84c] hover:bg-[#c9a84c]/10 h-7 px-2 text-xs shrink-0">
                      Open <ArrowRight className="w-3 h-3 ml-1" />
                    </Button>
                  </Link>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
