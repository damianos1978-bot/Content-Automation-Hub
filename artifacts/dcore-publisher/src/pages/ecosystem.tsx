import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Layers, Globe, Zap, FolderOpen, Check, AlertCircle,
  ExternalLink, Info, ArrowRight, ChevronRight, X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PUBLISHER_URL = "https://content-automation-hub.replit.app";
const WEBSITE_URL   = "https://dcoreconstruction.co.uk";

interface ProjectConfig { url: string }
interface EcoProjects {
  content_hub:   ProjectConfig;
  shadow_drive:  ProjectConfig;
  dcore_website: ProjectConfig;
}

const DEFAULT_PROJECTS: EcoProjects = {
  content_hub:   { url: PUBLISHER_URL },
  shadow_drive:  { url: "" },
  dcore_website: { url: WEBSITE_URL },
};

function readEcoState() {
  try {
    const stored = JSON.parse(localStorage.getItem("dcore_ecosystem_projects") ?? "{}");
    const projects: EcoProjects = {
      content_hub:   { ...DEFAULT_PROJECTS.content_hub,   ...(stored.content_hub   ?? {}) },
      shadow_drive:  { ...DEFAULT_PROJECTS.shadow_drive,  ...(stored.shadow_drive  ?? {}) },
      dcore_website: { ...DEFAULT_PROJECTS.dcore_website, ...(stored.dcore_website ?? {}) },
    };
    const bridge           = JSON.parse(localStorage.getItem("dcore_website_bridge")     ?? "{}");
    const drive            = JSON.parse(localStorage.getItem("dcore_gdrive_config")      ?? "{}");
    const intStates        = JSON.parse(localStorage.getItem("dcore_integration_states") ?? "{}");
    const masterLogo       = localStorage.getItem("dcore_master_logo");
    const masterLogoSupplied = localStorage.getItem("dcore_master_logo_supplied") === "true";
    return { projects, bridge, drive, intStates, masterLogo, masterLogoSupplied };
  } catch {
    return { projects: DEFAULT_PROJECTS, bridge: {}, drive: {}, intStates: {}, masterLogo: null, masterLogoSupplied: false };
  }
}

type ModuleStatus = "ready" | "partial" | "missing";

const STATUS_CONF: Record<ModuleStatus, { label: string; dot: string; badge: string }> = {
  ready:   { label: "READY",   dot: "bg-green-400", badge: "bg-green-900/40 text-green-400 border-green-700/40" },
  partial: { label: "PARTIAL", dot: "bg-amber-400", badge: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  missing: { label: "MISSING", dot: "bg-red-500",   badge: "bg-red-900/40 text-red-400 border-red-700/40" },
};

const PROJECTS_META = [
  {
    id: "content_hub" as const,
    name: "Content Automation Hub",
    subtitle: "Główna aplikacja — ta strona",
    role: "Content pipeline · CRM · Estimator · Email · Social scheduling · Planning Leads",
    Icon: Zap,
    accent: "border-[#c9a84c]/30",
    iconBg: "bg-[#c9a84c]/20",
    iconColor: "text-[#c9a84c]",
    isThisApp: true,
  },
  {
    id: "shadow_drive" as const,
    name: "Shadow Drive Manager",
    subtitle: "Zarządzanie plikami Google Drive",
    role: "Import zdjęć · Przeglądarka plików Drive · Zarządzanie zasobami medialnymi",
    Icon: FolderOpen,
    accent: "border-blue-700/30",
    iconBg: "bg-blue-900/30",
    iconColor: "text-blue-400",
    isThisApp: false,
  },
  {
    id: "dcore_website" as const,
    name: "D-Core Construction",
    subtitle: "Publiczna strona internetowa",
    role: "Strona klientów · Źródło leadów · Portfolio · Usługi · 123 Reg website builder",
    Icon: Globe,
    accent: "border-slate-700/30",
    iconBg: "bg-slate-800/50",
    iconColor: "text-slate-400",
    isThisApp: false,
  },
];

const MODULES = [
  { id: "website",     label: "Website",           project: "D-Core Construction",   desc: "dcoreconstruction.co.uk",        href: "/website-bridge" },
  { id: "crm",         label: "CRM",               project: "Content Automation Hub", desc: "Contacts & pipeline",            href: "/contacts" },
  { id: "estimator",   label: "Estimator",         project: "Content Automation Hub", desc: "Quotes & cost breakdowns",       href: "/estimator" },
  { id: "content_gen", label: "Content Generator", project: "Content Automation Hub", desc: "Content packs per project",      href: "/upload" },
  { id: "lead_gen",    label: "Lead Generator",    project: "Content Automation Hub", desc: "Planning leads & sourcing",      href: "/planning-leads" },
  { id: "drive",       label: "Drive Manager",     project: "Shadow Drive Manager",   desc: "Photo import & storage",         href: "/google-drive" },
  { id: "library",     label: "Project Library",   project: "Content Automation Hub", desc: "All content projects",           href: "/projects" },
  { id: "social",      label: "Social Publishing", project: "Content Automation Hub", desc: "FB · IG · LinkedIn · Pinterest", href: "/integration-auth" },
  { id: "gbp",         label: "Google Business",   project: "Content Automation Hub", desc: "GBP posts & reviews",            href: "/integration-auth" },
  { id: "smtp",        label: "SMTP Email",        project: "Content Automation Hub", desc: "Campaigns & outreach",           href: "/integration-auth" },
];

const CHECKLIST = [
  { id: "project_links",  icon: "1", label: "Linki do projektów",         desc: "URL każdego projektu Replit wpisany poniżej" },
  { id: "module_roles",   icon: "2", label: "Role modułów",               desc: "Każdy moduł przypisany do projektu — ✓ gotowe z góry" },
  { id: "master_logo",    icon: "3", label: "Wspólne logo D-Core",        desc: "Master logo dostarczone i aktywne w Brand Assets" },
  { id: "drive_folder",   icon: "4", label: "Folder Google Drive",        desc: "URL głównego folderu D-Core wpisany w Google Drive" },
  { id: "website_bridge", icon: "5", label: "Website Bridge 123 Reg",     desc: "Przycisk Estimate dodany na dcoreconstruction.co.uk" },
  { id: "estimator_link", icon: "6", label: "Estimator link",             desc: "Link do kalkulatora widoczny na stronie D-Core" },
  { id: "lead_crm",       icon: "7", label: "Lead CRM",                   desc: "Formularze ze strony → Contacts & CRM w Command Centre" },
  { id: "api_tokens",     icon: "8", label: "API i tokeny (etap 2)",      desc: "Social media tokens, Google OAuth, GBP — wymaga kont zewnętrznych" },
];

export default function EcosystemPage() {
  const { toast } = useToast();
  const [eco, setEco] = useState(readEcoState);
  const [editingUrl, setEditingUrl] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState("");

  const saveProjectUrl = (id: keyof EcoProjects, url: string) => {
    const stored = JSON.parse(localStorage.getItem("dcore_ecosystem_projects") ?? "{}");
    const next = { ...stored, [id]: { url } };
    localStorage.setItem("dcore_ecosystem_projects", JSON.stringify(next));
    setEco(prev => ({ ...prev, projects: { ...prev.projects, [id]: { url } } }));
    setEditingUrl(null);
    toast({ title: "URL zapisany" });
  };

  const { bridge, drive, intStates, masterLogo, masterLogoSupplied } = eco;
  const hasLogo          = !!(masterLogo || masterLogoSupplied);
  const hasDriveFolder   = !!(drive.folderUrl || drive.sharedFolderUrl);
  const sdmUrl           = eco.projects.shadow_drive.url;
  const smtpOk           = intStates.smtp_gmail?.status === "connected";
  const socialCount      = ["facebook","instagram","linkedin","pinterest","youtube"].filter(id => intStates[id]?.status === "connected").length;
  const gbpOk            = intStates.google_business?.status === "connected";
  const buttonLive       = bridge.connectionStatuses?.button_link === "live" || bridge.connectionStatuses?.estimator_embed === "live";
  const iframeLive       = bridge.connectionStatuses?.estimator_embed === "live";
  const leadLive         = bridge.connectionStatuses?.lead_forms === "live";
  const websiteLive      = Object.values(bridge.connectionStatuses ?? {}).filter(s => s === "live").length;

  const moduleStatuses: Record<string, ModuleStatus> = {
    website:     websiteLive >= 2 ? "ready" : "partial",
    crm:         "ready",
    estimator:   "ready",
    content_gen: "ready",
    lead_gen:    "ready",
    drive:       sdmUrl ? (drive.oauthStatus === "authorized" ? "ready" : "partial") : "missing",
    library:     "ready",
    social:      socialCount === 5 ? "ready" : socialCount > 0 ? "partial" : "missing",
    gbp:         gbpOk ? "ready" : "missing",
    smtp:        smtpOk ? "ready" : "missing",
  };

  const readyCount     = Object.values(moduleStatuses).filter(s => s === "ready").length;
  const missingModules = MODULES.filter(m => moduleStatuses[m.id] === "missing");

  const checklistStatus: Record<string, boolean> = {
    project_links:  !!sdmUrl,
    module_roles:   true,
    master_logo:    hasLogo,
    drive_folder:   hasDriveFolder,
    website_bridge: buttonLive,
    estimator_link: iframeLive,
    lead_crm:       leadLive,
    api_tokens:     smtpOk && gbpOk && socialCount >= 3,
  };
  const checklistDone = Object.values(checklistStatus).filter(Boolean).length;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white mb-0.5 flex items-center gap-2">
            <Layers className="w-6 h-6 text-[#c9a84c]" />
            D-Core Ecosystem Hub
          </h1>
          <p className="text-slate-400 text-sm">
            Wszystkie projekty D-Core w jednym widoku — role, statusy i mosty bez scalania kodu.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2">
          <span className={`w-2 h-2 rounded-full ${readyCount >= 7 ? "bg-green-400" : "bg-amber-400"}`} />
          <span className="text-slate-400">{readyCount}/{MODULES.length} modułów aktywnych</span>
        </div>
      </div>

      {/* Bridge note */}
      <div className="flex items-start gap-3 bg-blue-900/20 border border-blue-700/30 rounded-xl p-4">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-blue-300 font-semibold mb-1">Łączenie przez linki i mosty — nie przez scalanie kodu</p>
          <p className="text-xs text-blue-300">
            Projekty Replit (Shadow Drive Manager, D-Core Construction) to osobne środowiska — ich kod nie może być automatycznie scalony
            bez otwarcia każdego projektu osobno i osobnych działań.
            Command Centre łączy je przez linki URL, mosty danych i wspólny folder Drive.
            Wpisz URL każdego projektu poniżej, żeby otworzyć go jednym kliknięciem z tego dashboardu.
          </p>
        </div>
      </div>

      {/* Replit Project Tiles */}
      <div>
        <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-3">Projekty Replit w ekosystemie D-Core</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PROJECTS_META.map(proj => {
            const savedUrl = eco.projects[proj.id].url;
            const isEditing = editingUrl === proj.id;
            return (
              <div key={proj.id} className={`bg-[#0f1f3d] border ${proj.accent} rounded-xl p-4 space-y-3`}>
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-lg ${proj.iconBg} flex items-center justify-center shrink-0`}>
                    <proj.Icon className={`w-5 h-5 ${proj.iconColor}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm leading-tight">{proj.name}</p>
                    <p className="text-[10px] text-slate-500">{proj.subtitle}</p>
                  </div>
                  {proj.isThisApp && (
                    <Badge className="text-[9px] bg-green-900/40 text-green-400 border-green-700/40 shrink-0">Running ✓</Badge>
                  )}
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{proj.role}</p>

                <div className="space-y-1.5">
                  <p className="text-[10px] text-slate-600 uppercase tracking-wider font-semibold">
                    {proj.isThisApp ? "URL projektu (znany)" : proj.id === "dcore_website" ? "URL strony (znany)" : "URL projektu"}
                  </p>
                  {isEditing ? (
                    <div className="flex gap-1.5">
                      <Input
                        value={urlDraft}
                        onChange={e => setUrlDraft(e.target.value)}
                        placeholder="https://..."
                        className="bg-[#0a1628] border-[#1e293b] text-white h-7 text-xs flex-1"
                        autoFocus
                        onKeyDown={e => {
                          if (e.key === "Enter") saveProjectUrl(proj.id, urlDraft);
                          if (e.key === "Escape") setEditingUrl(null);
                        }}
                      />
                      <button onClick={() => saveProjectUrl(proj.id, urlDraft)}
                        className="px-2 py-1 rounded bg-[#c9a84c] text-[#071018] text-[10px] font-bold hover:bg-[#a07830] transition-colors">
                        Save
                      </button>
                      <button onClick={() => setEditingUrl(null)}
                        className="text-slate-500 hover:text-slate-300 transition-colors">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      {savedUrl ? (
                        <code className="text-[10px] text-[#c9a84c] flex-1 bg-[#071018] rounded px-2 py-1 truncate">{savedUrl}</code>
                      ) : (
                        <span className="text-[10px] text-amber-400 flex-1 italic">Wpisz URL projektu →</span>
                      )}
                      <button
                        onClick={() => { setUrlDraft(savedUrl); setEditingUrl(proj.id); }}
                        className="text-[10px] text-slate-500 hover:text-slate-300 shrink-0 underline transition-colors">
                        {savedUrl ? "Edit" : "Wpisz"}
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  {savedUrl && (
                    <a href={savedUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                      <Button size="sm" variant="outline" className="w-full border-[#1e293b] text-slate-300 hover:text-white text-xs h-7">
                        <ExternalLink className="w-3 h-3 mr-1.5" /> Open project
                      </Button>
                    </a>
                  )}
                  {proj.isThisApp && (
                    <Link href="/" className="flex-1">
                      <Button size="sm" className="w-full bg-[#c9a84c]/20 border border-[#c9a84c]/30 text-[#c9a84c] hover:bg-[#c9a84c]/30 text-xs h-7">
                        Dashboard <ArrowRight className="w-3 h-3 ml-1.5" />
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Module Status Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Status modułów D-Core</h2>
          <span className="text-xs text-slate-600">{readyCount}/{MODULES.length} READY</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {MODULES.map(m => {
            const status = moduleStatuses[m.id];
            const conf = STATUS_CONF[status];
            return (
              <Link key={m.id} href={m.href}>
                <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-lg p-3 hover:border-[#c9a84c]/30 transition-colors cursor-pointer h-full">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${conf.dot}`} />
                    <span className="text-white text-xs font-semibold truncate">{m.label}</span>
                  </div>
                  <p className="text-[9px] text-slate-500 mb-1.5 leading-tight truncate">{m.project}</p>
                  <Badge className={`text-[9px] border ${conf.badge}`}>{conf.label}</Badge>
                </div>
              </Link>
            );
          })}
        </div>

        {missingModules.length > 0 && (
          <div className="mt-3 bg-red-900/10 border border-red-800/30 rounded-lg p-3">
            <p className="text-xs text-red-400 font-semibold mb-2 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" /> Brakujące połączenia ({missingModules.length})
            </p>
            <div className="space-y-1">
              {missingModules.map(m => (
                <Link key={m.id} href={m.href}>
                  <div className="flex items-center gap-2 text-xs text-red-300 hover:text-red-200 cursor-pointer">
                    <ChevronRight className="w-3 h-3 shrink-0" />
                    <span className="font-medium">{m.label}</span>
                    <span className="text-red-500">— {m.desc}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Known configuration */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <Check className="w-4 h-4 text-green-400" />
            Znane dane — wstępnie skonfigurowane
          </CardTitle>
          <p className="text-[10px] text-slate-500">Nie wymaga ponownego wpisywania przez użytkownika</p>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { label: "Strona",             value: "https://dcoreconstruction.co.uk",                     ok: true },
              { label: "Platforma/Domena",   value: "123 Reg website builder",                             ok: true },
              { label: "Master Logo",        value: hasLogo ? "Dostarczone ✓ — gotowe do użycia" : "Oczekuje na upload → Brand Assets", ok: hasLogo },
              { label: "Folder Google Drive",value: hasDriveFolder ? "URL znany ✓" : "URL potrzebny → Google Drive", ok: hasDriveFolder },
              { label: "Auto Publisher URL", value: PUBLISHER_URL,                                         ok: true },
              { label: "D-Core Website URL", value: WEBSITE_URL,                                          ok: true },
            ].map(item => (
              <div key={item.label} className={`flex items-start gap-2 rounded px-3 py-2 ${item.ok ? "bg-green-900/10 border border-green-700/20" : "bg-[#0a1628] border border-[#1e293b]"}`}>
                <div className="shrink-0 mt-0.5">
                  {item.ok ? <Check className="w-3 h-3 text-green-400" /> : <AlertCircle className="w-3 h-3 text-amber-400" />}
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-medium">{item.label}: </span>
                  <span className={`text-[10px] ${item.ok ? "text-white" : "text-amber-300"}`}>{item.value}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Scalenie bez chaosu checklist */}
      <Card className="bg-[#0f1f3d] border-[#c9a84c]/20">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#c9a84c]" />
              Scalenie bez chaosu — checklista
            </CardTitle>
            <Badge className={`text-[10px] border ${checklistDone >= CHECKLIST.length ? "bg-green-900/40 text-green-400 border-green-700/40" : "bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/30"}`}>
              {checklistDone}/{CHECKLIST.length} done
            </Badge>
          </div>
          <p className="text-[10px] text-slate-500">Łącz ekosystem krok po kroku — bez ryzyka nadpisania czegokolwiek</p>
        </CardHeader>
        <CardContent className="pt-0 space-y-2">
          {CHECKLIST.map(item => {
            const done = checklistStatus[item.id];
            return (
              <div key={item.id} className={`flex items-start gap-3 rounded-lg px-3 py-2.5 border ${done ? "bg-green-900/10 border-green-700/20" : "bg-[#0a1628] border-transparent"}`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${done ? "bg-green-900/50 text-green-400" : "bg-[#0f1f3d] border border-[#1e293b] text-slate-500"}`}>
                  {done ? <Check className="w-3 h-3" /> : <span className="text-[9px] font-bold">{item.icon}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium leading-tight ${done ? "text-slate-500 line-through" : "text-white"}`}>{item.label}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                {done && <Check className="w-3.5 h-3.5 text-green-400 shrink-0 mt-1" />}
              </div>
            );
          })}
          <div className="pt-2 border-t border-[#1e293b]">
            <p className="text-[10px] text-slate-600 leading-relaxed">
              Pozycje 1–7 oznaczane automatycznie na podstawie konfiguracji w: Brand Assets, Website Bridge, Google Drive, Integrations & Auth.
              Pozycja 8 (API i tokeny) zawsze wymaga zewnętrznych kont — nie może być wykonana automatycznie.
            </p>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
