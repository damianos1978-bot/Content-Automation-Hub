import { useState, useEffect, useCallback } from "react";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Globe, AlertCircle, Check, ArrowRight, ChevronRight,
  Cloud, Mail, Share2, Calculator, Palette, Zap,
  FolderKanban, RefreshCw, Lock, ExternalLink, Layers, FolderOpen,
  Briefcase, TrendingUp, Files, BrainCircuit, Users, MapPin,
  LayoutTemplate, CalendarDays, FileText, Megaphone,
} from "lucide-react";

type SysStatus = "connected" | "partial" | "not_connected" | "operational" | "not_configured";

const STATUS_CONF: Record<SysStatus, { label: string; dot: string; badge: string }> = {
  connected:     { label: "Connected",     dot: "bg-green-400",  badge: "bg-green-900/40 text-green-400 border-green-700/40" },
  partial:       { label: "Partial",       dot: "bg-amber-400",  badge: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  not_connected: { label: "Not Connected", dot: "bg-slate-600",  badge: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
  operational:   { label: "Operational",   dot: "bg-green-400",  badge: "bg-green-900/40 text-green-400 border-green-700/40" },
  not_configured:{ label: "Not Configured",dot: "bg-slate-600",  badge: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
};

const PRIORITY_DOT: Record<string, string> = {
  high: "bg-red-400", medium: "bg-amber-400", low: "bg-slate-500",
};
const PRIORITY_LABEL: Record<string, string> = {
  high: "text-red-400", medium: "text-amber-400", low: "text-slate-500",
};

const SOCIAL_IDS = ["facebook", "instagram", "linkedin", "pinterest", "youtube"];

function readSystemStatus() {
  try {
    const bridge           = JSON.parse(localStorage.getItem("dcore_website_bridge")       ?? "{}");
    const drive            = JSON.parse(localStorage.getItem("dcore_gdrive_config")        ?? "{}");
    const intStates        = JSON.parse(localStorage.getItem("dcore_integration_states")   ?? "{}");
    const logos            = JSON.parse(localStorage.getItem("dcore_uploaded_logos")       ?? "{}");
    const masterLogo       = localStorage.getItem("dcore_master_logo");
    const masterLogoSupplied = localStorage.getItem("dcore_master_logo_supplied") === "true";
    const liveConnections  = Object.values(bridge.connectionStatuses ?? {}).filter(s => s === "live").length;
    return { bridge, drive, intStates, logos, masterLogo, masterLogoSupplied, liveConnections };
  } catch {
    return { bridge: {}, drive: {}, intStates: {}, logos: {}, masterLogo: null, masterLogoSupplied: false, liveConnections: 0 };
  }
}

const WIZARD_STEPS = [
  { id: "identify_cms",        label: "Identify website CMS / hosting",        desc: "Platform known: 123 Reg website builder" },
  { id: "add_estimate_button", label: "Add 'Get Instant Estimate' button",      desc: "Link visitors → Auto Publisher estimator" },
  { id: "connect_lead_forms",  label: "Connect lead forms → CRM",              desc: "Website enquiries auto-create CRM contacts" },
  { id: "connect_blog",        label: "Connect blog / CMS publishing",         desc: "Auto Publisher pushes drafts to website" },
  { id: "connect_drive",       label: "Link shared Google Drive folder",       desc: "Shared media between website and Auto Publisher" },
];

const KNOWN_FACTS = [
  { label: "Website",           value: "https://dcoreconstruction.co.uk", status: "known" as const },
  { label: "Platform",          value: "123 Reg website builder",          status: "known" as const },
  { label: "Google Drive",      value: "D-Core Content folder URL on file", status: "known" as const },
  { label: "Auto Publisher URL",value: "content-automation-hub.replit.app",status: "known" as const },
];

const EXTERNAL_REQUIRED = [
  { label: "SMTP password",          desc: "Gmail App Password or Brevo key — 10 min setup" },
  { label: "Google Drive OAuth",     desc: "Google Cloud project with OAuth 2.0 credentials" },
  { label: "Website editor access",  desc: "123 Reg login to add buttons to website pages" },
  { label: "Social media tokens",    desc: "Facebook, Instagram, LinkedIn, Pinterest API keys" },
  { label: "Google Business Profile",desc: "GBP posting requires verified account connection" },
];

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats({
    query: { queryKey: ["dashboardStats"], enabled: true },
  });

  const [sys, setSys] = useState(readSystemStatus);
  const [refreshedAt, setRefreshedAt] = useState(() => new Date());

  const refresh = useCallback(() => {
    setSys(readSystemStatus());
    setRefreshedAt(new Date());
  }, []);

  useEffect(() => {
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);

  const [apiStatus, setApiStatus] = useState<{ email: boolean; drive: boolean; branding: boolean; metaConfigured: boolean; websiteLeads: number; websiteTested: boolean; aiConfigured: boolean } | null>(null);

  useEffect(() => {
    const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");
    Promise.all([
      fetch(`${BASE}/api/email/status`).then(r => r.json() as Promise<{ configured: boolean }>).catch(() => null),
      fetch(`${BASE}/api/gdrive/status`).then(r => r.json() as Promise<{ authorized: boolean }>).catch(() => null),
      fetch(`${BASE}/api/brand-assets`).then(r => r.json() as Promise<{ masterLogo: string | null; masterLogoSupplied: boolean; slots: Record<string, string> }>).catch(() => null),
      fetch(`${BASE}/api/meta/status`).then(r => r.json() as Promise<{ configured: boolean }>).catch(() => null),
      fetch(`${BASE}/api/website-bridge/status`).then(r => r.json() as Promise<{ leadsReceived: number; testLeadsReceived: number; endpointHealthy: boolean }>).catch(() => null),
      fetch(`${BASE}/api/ai/status`).then(r => r.json() as Promise<{ providers: { openai: { configured: boolean } } }>).catch(() => null),
    ]).then(([email, drive, brand, meta, bridge, ai]) => {
      const brandingOk = !!(brand?.masterLogo || brand?.masterLogoSupplied || (brand?.slots && Object.keys(brand.slots).length > 0));
      if (brandingOk && brand) {
        if (brand.masterLogo) localStorage.setItem("dcore_master_logo", brand.masterLogo);
        if (brand.masterLogoSupplied) localStorage.setItem("dcore_master_logo_supplied", "true");
        if (brand.slots && Object.keys(brand.slots).length > 0) localStorage.setItem("dcore_uploaded_logos", JSON.stringify(brand.slots));
      }
      setApiStatus({
        email: email?.configured === true,
        drive: drive?.authorized === true,
        branding: brandingOk,
        metaConfigured: meta?.configured === true,
        websiteLeads: bridge?.leadsReceived ?? 0,
        websiteTested: (bridge?.testLeadsReceived ?? 0) > 0 || (bridge?.leadsReceived ?? 0) > 0,
        aiConfigured: ai?.providers?.openai?.configured === true,
      });
    });
  }, []);

  const driveStatus: SysStatus =
    apiStatus !== null
      ? (apiStatus.drive ? "connected" : sys.drive.oauthStatus === "in_progress" ? "partial" : "not_connected")
      : sys.drive.oauthStatus === "authorized" && sys.drive.lastTestResult === "pass" ? "connected"
      : sys.drive.oauthStatus === "in_progress" ? "partial"
      : "not_connected";

  const emailStatus: SysStatus =
    apiStatus !== null
      ? (apiStatus.email ? "connected" : "not_connected")
      : sys.intStates.smtp_gmail?.status === "connected" ? "connected"
      : sys.intStates.smtp_gmail?.status === "pending" ? "partial"
      : "not_connected";

  // Social: only backend (Meta API test) is authoritative.
  // Facebook + Instagram publish routes ARE implemented and live:
  //   POST /api/meta/publish-facebook  → Page feed
  //   POST /api/meta/publish-instagram → container → media_publish
  //   Scheduler calls both every 60s when credentials are present.
  // LinkedIn/Pinterest/YouTube/GBP are placeholder-UI only — no backend routes exist yet.
  // localStorage dcore_integration_states is UI-preference only, never reflects real API state.
  const metaFromApi = apiStatus?.metaConfigured === true;
  // partial  = Meta credentials saved — scheduler calling Graph API automatically
  // not_connected = no credentials yet — add in /meta-connect to activate FB+IG auto-publish
  const socialStatus: SysStatus = metaFromApi ? "partial" : "not_connected";

  // GBP: no backend routes exist. Placeholder UI only. Always not_connected until built.
  const gbpStatus: SysStatus = "not_connected";

  const websiteStatus: SysStatus =
    apiStatus !== null
      ? (apiStatus.websiteLeads > 0 ? "connected" : apiStatus.websiteTested ? "partial" : "not_connected")
      : sys.liveConnections >= 2 ? "connected"
      : sys.liveConnections >= 1 ? "partial"
      : "not_connected";

  const brandingStatus: SysStatus =
    apiStatus !== null
      ? (apiStatus.branding ? "connected" : "not_configured")
      : sys.masterLogo || sys.masterLogoSupplied || Object.keys(sys.logos).length > 0
        ? "connected" : "not_configured";

  const aiStatus: SysStatus =
    apiStatus !== null
      ? (apiStatus.aiConfigured ? "operational" : "not_configured")
      : "not_configured";

  const SYSTEMS: { id: string; label: string; desc: string; status: SysStatus; href: string }[] = [
    { id: "publisher",  label: "Auto Publisher",       desc: "Content pipeline",               status: "operational",  href: "/upload" },
    { id: "website",    label: "D-Core Website",       desc: "dcoreconstruction.co.uk",        status: websiteStatus,  href: "/website-bridge" },
    { id: "estimator",  label: "Estimator",            desc: "Quotes & cost breakdowns",       status: "operational",  href: "/estimator" },
    { id: "drive",      label: "Google Drive",         desc: "Photo import pipeline",          status: driveStatus,    href: "/google-drive" },
    { id: "email",      label: "Email / SMTP",         desc: "Campaigns & outreach",           status: emailStatus,    href: "/quick-setup" },
    { id: "social",     label: "Social Media",         desc: metaFromApi ? "Meta active · FB+IG scheduler live" : "FB+IG routes live · add credentials", status: socialStatus,   href: "/meta-connect" },
    { id: "gbp",        label: "Google Business",      desc: "GBP posts & reviews",            status: gbpStatus,      href: "/deployment-status" },
    { id: "branding",   label: "Brand Assets",         desc: "Logo & colour palette",          status: brandingStatus, href: "/brand-assets" },
    { id: "ai",         label: "AI Content Hub",       desc: aiStatus === "operational" ? "GPT-5 ready · multi-model" : "Template mode — configure AI", status: aiStatus, href: "/ai-hub" },
  ];

  const activeCount = SYSTEMS.filter(s => s.status === "connected" || s.status === "operational").length;

  type Priority = "high" | "medium" | "low";
  const nextActions: { priority: Priority; label: string; action: string; href: string }[] = [];

  if (emailStatus !== "connected")
    nextActions.push({ priority: "high",   label: "Configure email sending (SMTP)",          action: "Open Quick Setup → wklej Gmail App Password — 5 min",      href: "/quick-setup" });
  if (websiteStatus === "not_connected")
    nextActions.push({ priority: "high",   label: "Add Estimate button to website",          action: "Log into 123 Reg editor → add button → link to estimator", href: "/website-bridge" });
  if (driveStatus === "not_connected")
    nextActions.push({ priority: "medium", label: "Connect Google Drive",                    action: "Open Quick Setup → wklej Client ID + Client Secret z GCP",  href: "/quick-setup" });
  if (brandingStatus === "not_configured")
    nextActions.push({ priority: "medium", label: "Upload master logo",                      action: "One file upload — auto-fills all formats",                 href: "/brand-assets" });
  if (gbpStatus === "not_connected")
    nextActions.push({ priority: "medium", label: "Google Business Profile",                 action: "Wymaga GBP API access + zweryfikowanego konta — brak kodu", href: "/deployment-status" });
  if (socialStatus === "not_connected")
    nextActions.push({ priority: "low",    label: "Social media — FB + IG auto-publish",     action: "Wpisz credentials Meta w /meta-connect → scheduler aktywuje się automatycznie", href: "/meta-connect" });

  const wizardDone = WIZARD_STEPS.filter(s => sys.bridge.checklist?.[s.id]).length;

  const displayStats = stats ?? {
    totalProjects: 0, pendingReview: 0, thisWeekPosted: 0,
    byStatus: { scheduled: 0 }, recentActivity: [],
  };

  const refreshedLabel = refreshedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white mb-0.5">D-Core Mega Command Platform</h1>
          <p className="text-slate-400 text-sm">Website · Leads · Quotes · SEO/Content · Jobs · Ads · Documents · Drive · AI — jeden kombajn</p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2">
          <span className="text-slate-400">dcoreconstruction.co.uk</span>
          <ArrowRight className="w-3 h-3 text-slate-600" />
          <span className="text-[#c9a84c] font-medium">content-automation-hub.replit.app</span>
        </div>
      </div>

      {/* Platform Modules Grid */}
      <div>
        <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-3">Platform Modules</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
          {[
            { href: "/upload",       label: "Publishing",        icon: Zap,          active: true,  color: "text-[#f97316]" },
            { href: "/lead-intake",  label: "Lead Engine",       icon: MapPin,       active: true,  color: "text-green-400" },
            { href: "/estimator",    label: "Quotes & Docs",     icon: Calculator,   active: true,  color: "text-amber-400" },
            { href: "/campaigns",    label: "Campaigns & Ads",   icon: Megaphone,    active: true,  color: "text-blue-400"  },
            { href: "/jobs",         label: "Opportunities",     icon: Briefcase,    active: true,  color: "text-purple-400"},
            { href: "/contacts",     label: "CRM / Contacts",    icon: Users,        active: true,  color: "text-cyan-400"  },
            { href: "/ai-hub",       label: "AI Content Hub",    icon: BrainCircuit, active: true,  color: "text-pink-400"  },
            { href: "/google-drive", label: "Drive & Files",     icon: FolderOpen,   active: true,  color: "text-[#c9a84c]" },
          ].map(m => (
            <Link key={m.href} href={m.href}>
              <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-3 text-center hover:border-[#c9a84c]/30 transition-all cursor-pointer group">
                <m.icon className={`w-5 h-5 mx-auto mb-1.5 ${m.color} group-hover:scale-110 transition-transform`} />
                <p className="text-[9px] text-slate-400 leading-tight font-medium">{m.label}</p>
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 mx-auto mt-1.5" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* System Health Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">System Health</h2>
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-slate-600">Updated {refreshedLabel}</span>
            <button onClick={refresh} className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 transition-colors">
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
            <span className="text-xs text-slate-600">{activeCount}/{SYSTEMS.length} active</span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SYSTEMS.map(s => {
            const conf = STATUS_CONF[s.status];
            return (
              <Link key={s.id} href={s.href}>
                <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-3 hover:border-[#c9a84c]/40 transition-colors cursor-pointer h-full">
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${conf.dot}`} />
                    <span className="text-white text-xs font-semibold truncate">{s.label}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mb-2 leading-tight">{s.desc}</p>
                  <Badge className={`text-[10px] border ${conf.badge}`}>{conf.label}</Badge>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Next Actions + Website Wizard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Next Actions */}
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-white text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#f97316]" />
                Priority Next Actions
              </CardTitle>
              <span className="text-xs text-slate-500">{nextActions.length} open</span>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {nextActions.length === 0 ? (
              <div className="bg-green-900/20 border border-green-700/30 rounded-lg p-4 text-center">
                <Check className="w-5 h-5 text-green-400 mx-auto mb-1.5" />
                <p className="text-sm text-green-400 font-medium">All systems connected!</p>
                <p className="text-xs text-slate-500 mt-0.5">D-Core is fully automated.</p>
              </div>
            ) : (
              nextActions.map((a, i) => (
                <Link key={i} href={a.href}>
                  <div className="flex items-start gap-3 bg-[#0a1628] rounded-lg px-3 py-2.5 hover:bg-[#1e293b]/40 transition-colors cursor-pointer">
                    <div className={`w-2 h-2 rounded-full ${PRIORITY_DOT[a.priority]} shrink-0 mt-1.5`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium leading-tight">{a.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{a.action}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  </div>
                </Link>
              ))
            )}
            {nextActions.length > 0 && (
              <p className="text-[10px] text-slate-600 pt-1 leading-relaxed">
                <span className={PRIORITY_LABEL.high}>● High</span> = blocks key features &nbsp;
                <span className={PRIORITY_LABEL.medium}>● Med</span> = needed soon &nbsp;
                <span className={PRIORITY_LABEL.low}>● Low</span> = optional
              </p>
            )}
          </CardContent>
        </Card>

        {/* Website Connection Wizard */}
        <Card className="bg-[#0f1f3d] border-[#c9a84c]/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-white text-sm flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#c9a84c]" />
                Website Connection Wizard
              </CardTitle>
              <span className="text-xs text-slate-500">{wizardDone}/{WIZARD_STEPS.length} done</span>
            </div>
            <p className="text-[10px] text-slate-500">dcoreconstruction.co.uk · 123 Reg — step by step</p>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {WIZARD_STEPS.map((step, i) => {
              const done = !!sys.bridge.checklist?.[step.id];
              return (
                <div key={step.id} className={`flex items-start gap-3 rounded-lg px-3 py-2 ${done ? "bg-green-900/10 border border-green-700/20" : "bg-[#0a1628]"}`}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${done ? "bg-green-900/50 text-green-400" : "bg-[#0f1f3d] border border-[#1e293b] text-slate-500"}`}>
                    {done ? <Check className="w-3 h-3" /> : <span className="text-[9px] font-bold">{i + 1}</span>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium leading-tight ${done ? "text-slate-500 line-through" : "text-white"}`}>{step.label}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{step.desc}</p>
                  </div>
                </div>
              );
            })}
            <Link href="/website-bridge">
              <Button className="w-full mt-1 bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-8">
                Open 123 Reg Website Bridge <ArrowRight className="w-3 h-3 ml-1.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Content Pipeline Stats */}
      <div>
        <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-3">Content Pipeline</h2>
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-20 bg-slate-700 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total Projects",  value: displayStats.totalProjects,              color: "text-[#f97316]", href: "/projects" },
              { label: "Pending Review",  value: displayStats.pendingReview,              color: "text-amber-400",  href: "/status-board" },
              { label: "Scheduled",       value: displayStats.byStatus?.scheduled ?? 0,   color: "text-purple-400", href: "/calendar" },
              { label: "Posted This Week",value: displayStats.thisWeekPosted,             color: "text-green-400",  href: "/projects" },
            ].map(s => (
              <Link key={s.label} href={s.href}>
                <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4 hover:border-[#f97316]/30 transition-colors cursor-pointer">
                  <div className={`text-2xl font-bold ${s.color} mb-0.5`}>{s.value}</div>
                  <p className="text-xs text-slate-400">{s.label}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* What is Known + Still Requires */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* What is Known */}
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Check className="w-4 h-4 text-green-400" />
              What Is Already Known
            </CardTitle>
            <p className="text-[10px] text-slate-500">These facts are pre-configured — no input needed</p>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {KNOWN_FACTS.map(f => (
              <div key={f.label} className="flex items-center gap-3 bg-green-900/10 border border-green-700/20 rounded-lg px-3 py-2">
                <Check className="w-3.5 h-3.5 text-green-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-xs text-slate-400 font-medium">{f.label}: </span>
                  <span className="text-xs text-white">{f.value}</span>
                </div>
              </div>
            ))}
            <div className="flex items-center gap-3 bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2">
              <div className={`w-3.5 h-3.5 rounded-full shrink-0 flex items-center justify-center ${brandingStatus === "connected" ? "" : ""}`}>
                {brandingStatus === "connected"
                  ? <Check className="w-3.5 h-3.5 text-green-400" />
                  : <div className="w-2 h-2 rounded-full bg-amber-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-400 font-medium">Master Logo: </span>
                <span className={`text-xs ${brandingStatus === "connected" ? "text-green-400" : "text-amber-300"}`}>
                  {brandingStatus === "connected" ? "Supplied ✓ — ready to apply" : "Upload in Brand Assets"}
                </span>
              </div>
              <Link href="/brand-assets">
                <span className="text-[10px] text-[#c9a84c] hover:underline">→</span>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Still Requires External Access */}
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400" />
              Still Requires External Access
            </CardTitle>
            <p className="text-[10px] text-slate-500">These require credentials or external logins</p>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {EXTERNAL_REQUIRED.map(e => (
              <div key={e.label} className="flex items-start gap-3 bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-white font-medium">{e.label}</p>
                  <p className="text-[10px] text-slate-500">{e.desc}</p>
                </div>
              </div>
            ))}
            <p className="text-[10px] text-slate-600 pt-1">
              No API calls are made without real credentials. Everything marked above requires manual setup.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Ecosystem Hub card */}
      <Card className="bg-[#0f1f3d] border-[#c9a84c]/20">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#c9a84c]" />
              D-Core Ecosystem Hub
            </CardTitle>
            <Link href="/ecosystem">
              <span className="text-xs text-[#c9a84c] hover:underline cursor-pointer">Pełny widok →</span>
            </Link>
          </div>
          <p className="text-[10px] text-slate-500">Trzy projekty Replit — jedna mapa ekosystemu</p>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              {
                name: "Content Automation Hub",
                role: "Content · CRM · Estimator",
                url: "content-automation-hub.replit.app",
                Icon: Zap,
                dot: "bg-green-400",
                iconBg: "bg-[#c9a84c]/20",
                iconColor: "text-[#c9a84c]",
                badge: "Running",
                badgeCss: "bg-green-900/40 text-green-400 border-green-700/40",
              },
              {
                name: "Shadow Drive Manager",
                role: "Google Drive · Import zdjęć",
                url: "",
                Icon: FolderOpen,
                dot: "bg-amber-400",
                iconBg: "bg-blue-900/30",
                iconColor: "text-blue-400",
                badge: "URL needed",
                badgeCss: "bg-amber-900/40 text-amber-300 border-amber-700/40",
              },
              {
                name: "D-Core Construction",
                role: "Publiczna strona · 123 Reg",
                url: "dcoreconstruction.co.uk",
                Icon: Globe,
                dot: "bg-amber-400",
                iconBg: "bg-slate-800/50",
                iconColor: "text-slate-400",
                badge: "Partial",
                badgeCss: "bg-amber-900/40 text-amber-300 border-amber-700/40",
              },
            ].map(p => (
              <div key={p.name} className="bg-[#0a1628] border border-[#1e293b] rounded-lg p-3 flex items-start gap-2.5">
                <div className={`w-7 h-7 rounded-lg ${p.iconBg} flex items-center justify-center shrink-0 mt-0.5`}>
                  <p.Icon className={`w-4 h-4 ${p.iconColor}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${p.dot}`} />
                    <span className="text-white text-xs font-semibold truncate">{p.name}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mb-1.5">{p.role}</p>
                  {p.url ? (
                    <code className="text-[10px] text-slate-600 block truncate">{p.url}</code>
                  ) : (
                    <Link href="/ecosystem"><span className="text-[10px] text-amber-400 hover:underline cursor-pointer">Wpisz URL →</span></Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Projects */}
      {(displayStats.recentActivity?.length ?? 0) > 0 && (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-white text-sm flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-[#f97316]" />
                Recent Projects
              </CardTitle>
              <Link href="/projects">
                <span className="text-xs text-[#c9a84c] hover:underline cursor-pointer">View all</span>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {displayStats.recentActivity!.slice(0, 4).map((project: any) => (
              <div key={project.id} className="flex items-center justify-between bg-[#0a1628] rounded-lg px-3 py-2.5">
                <div>
                  <p className="text-sm text-white font-medium">{project.title}</p>
                  <p className="text-xs text-slate-500 capitalize">{project.projectType?.replace(/_/g, " ")}</p>
                </div>
                <Link href={`/projects/${project.id}`}>
                  <Button variant="outline" size="sm" className="border-[#1e293b] text-slate-300 hover:text-white text-xs h-7">View</Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Quick links bar */}
      <div className="flex flex-wrap gap-2 pt-1">
        {[
          { label: "New Project",       href: "/upload"          },
          { label: "Contacts & CRM",    href: "/contacts"        },
          { label: "Email Campaigns",   href: "/campaigns"       },
          { label: "Paid Ads Planner",  href: "/ads-planner"     },
          { label: "Jobs & Opps",       href: "/jobs"            },
          { label: "Documents",         href: "/documents"       },
          { label: "Planning Leads",    href: "/planning-leads"  },
          { label: "Status Board",      href: "/status-board"    },
          { label: "Website Bridge",    href: "/website-bridge"  },
          { label: "Ecosystem Audit",   href: "/ecosystem-audit" },
        ].map(l => (
          <Link key={l.href} href={l.href}>
            <Button variant="outline" size="sm" className="border-[#1e293b] text-slate-400 hover:text-white hover:border-[#c9a84c]/40 text-xs">
              {l.label}
            </Button>
          </Link>
        ))}
      </div>
    </div>
  );
}
