import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Layers, Globe, Zap, FolderOpen, Check, AlertCircle,
  ExternalLink, Info, ArrowRight, ChevronRight, X,
  RefreshCw, Key, Archive, ListChecks, Building2, Database,
  Lock, Share2, Mail, Cloud, MessageSquare, BrainCircuit, Cpu,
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
  shadow_drive:  { url: "https://replit.com/@damianos1978/Shadow-Drive-Manager" },
  dcore_website: { url: WEBSITE_URL },
};

interface HubLiveStatus {
  email: boolean;
  drive: boolean;
  meta: boolean;
  scheduler: boolean;
  websiteLeads: number;
  branding: boolean;
  loaded: boolean;
}

const REVIEW_PROJECTS = [
  {
    id: "d_core_communicator",
    name: "D-Core Communicator",
    replUrl: "https://replit.com/@damianos1978/D-Core-Communicator",
    subtitle: "Pending Audit — funkcja nieznana",
    expectedRole: "Komunikator / messaging / powiadomienia CRM. Prawdopodobnie interfejs do kampanii email, alertów lub kontaktu z klientami.",
    role: "Nazwa sugeruje komunikację z klientami. Hub ma email campaigns + CRM — może mieć unikalne features (chat, alerts, SMS bridge) warte integracji, lub jest nakładką którą można zastąpić istniejącymi modułami.",
    usefulness: "MEDIUM" as const,
    usefulnessCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",
    recommendation: "INTEGRATE or ARCHIVE",
    recCls: "bg-blue-900/40 text-blue-300 border-blue-700/40",
    verdict: "PENDING AUDIT",
    verdictCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",
    action: "Otwórz projekt → sprawdź screens/routes → jeśli unikalne: zintegruj; jeśli nakładka: archiwizuj",
    nextStep: "Dev URL lub replId — do sprawdzenia routes, screens i unikalnych features kodu",
    Icon: MessageSquare,
    iconBg: "bg-amber-900/20",
    iconColor: "text-amber-400",
  },
  {
    id: "core_track",
    name: "Core Track",
    replUrl: "https://replit.com/@damianos1978/Core-Track",
    subtitle: "Pending Audit — tracker projektów lub stary backend",
    expectedRole: "Tracker budowlany / progress management. Prawdopodobnie śledził etapy projektów budowlanych — funkcja zastąpiona przez Hub Project Library + Status Board.",
    role: "Hub ma Project Library (statuses: draft → posted), Status Board (kanban) i CRM. Core Track prawdopodobnie pokrywa ten sam zakres — jest bardzo małe prawdopodobieństwo unikalnych features.",
    usefulness: "LOW" as const,
    usefulnessCls: "bg-red-900/40 text-red-400 border-red-700/40",
    recommendation: "ARCHIVE",
    recCls: "bg-red-900/40 text-red-400 border-red-700/40",
    verdict: "LIKELY DUPLICATE",
    verdictCls: "bg-red-900/40 text-red-400 border-red-700/40",
    action: "Otwórz → porównaj project statuses z Hub Project Library → jeśli duplikat: archiwizuj",
    nextStep: "Dev URL lub replId — do porównania struktury danych i routes z Hub",
    Icon: Database,
    iconBg: "bg-red-900/20",
    iconColor: "text-red-400",
  },
  {
    id: "shadow_drive_manager",
    name: "Shadow Drive Manager",
    replUrl: "https://replit.com/@damianos1978/Shadow-Drive-Manager",
    subtitle: "Pending Audit — Drive import / przeglądarka",
    expectedRole: "Google Drive file manager / photo importer. Zarządzanie zdjęciami projektów budowlanych z Google Drive do content pipeline.",
    role: "Hub ma gdrive.ts z OAuth flow, ale prawdopodobnie bez przeglądarki plików i bulk import UI. SDM może mieć lepszy UI do importu zdjęć — jeśli tak, warto zintegrować te screen do /google-drive.",
    usefulness: "MEDIUM-HIGH" as const,
    usefulnessCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",
    recommendation: "COMPARE THEN DECIDE",
    recCls: "bg-blue-900/40 text-blue-300 border-blue-700/40",
    verdict: "COMPARE WITH HUB",
    verdictCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",
    action: "Porównaj UI z /google-drive w Hub → jeśli SDM ma lepszy file browser: zintegruj ten screen; jeśli nie: archiwizuj",
    nextStep: "Dev URL lub replId — do porównania UI screen i Drive API calls z Hub gdrive.ts",
    Icon: FolderOpen,
    iconBg: "bg-amber-900/20",
    iconColor: "text-amber-400",
  },
  {
    id: "shadow_core_os",
    name: "Shadow Core OS",
    replUrl: "https://replit.com/@damianos1978/Shadow-Core-OS",
    subtitle: "Pending Audit — prawdopodobnie zastąpiony przez Hub",
    expectedRole: "Admin dashboard / OS shell dla D-Core operacji. Poprzedni system zarządzania przed budową Content Automation Hub.",
    role: "Hub ma: Command Centre (layout), Status Board, Scheduler, Brand Assets, Deployment Status — prawdopodobnie pokrywa cały zakres Shadow Core OS. Bardzo małe prawdopodobieństwo unikalnych features.",
    usefulness: "LOW" as const,
    usefulnessCls: "bg-red-900/40 text-red-400 border-red-700/40",
    recommendation: "ARCHIVE",
    recCls: "bg-red-900/40 text-red-400 border-red-700/40",
    verdict: "LIKELY SUPERSEDED",
    verdictCls: "bg-red-900/40 text-red-400 border-red-700/40",
    action: "Otwórz projekt → sprawdź datę ostatniej edycji → jeśli stary: rename na ARCHIVED_ i archiwizuj",
    nextStep: "Nie wymaga dev URL — sprawdź tylko datę i screenshot. Archiwizacja bez inspekcji kodu.",
    Icon: Layers,
    iconBg: "bg-red-900/20",
    iconColor: "text-red-400",
  },
  {
    id: "command_center",
    name: "Command Center",
    replUrl: "https://replit.com/@damianos1978/Command-Center",
    subtitle: "Pending Audit — może być bezpośredni poprzednik Hub",
    expectedRole: "Centrum dowodzenia D-Core — bardzo prawdopodobnie jest to poprzednia wersja Content Automation Hub lub prototyp który przekształcił się w obecny system.",
    role: "Ta aplikacja nosi podtytuł 'D-CORE COMMAND CENTRE'. Jeśli Command Center był poprzednikiem — jest bezpośrednio zastąpiony. Możliwe że ma features (np. stare dane, konfiguracje) które warto sprawdzić przed archiwizacją.",
    usefulness: "LOW" as const,
    usefulnessCls: "bg-red-900/40 text-red-400 border-red-700/40",
    recommendation: "ARCHIVE",
    recCls: "bg-red-900/40 text-red-400 border-red-700/40",
    verdict: "LIKELY OLD VERSION",
    verdictCls: "bg-red-900/40 text-red-400 border-red-700/40",
    action: "Otwórz → sprawdź czy to stara wersja Hub → jeśli tak: archiwizuj bez integracji",
    nextStep: "Dev URL lub replId — żeby potwierdzić czy to bezpośredni poprzednik Hub (sprawdź datę + features)",
    Icon: Cpu,
    iconBg: "bg-red-900/20",
    iconColor: "text-red-400",
  },
];

const ACTION_MATRIX = {
  done: [
    { label: "Content pipeline (12 typów budowlanych)", href: "/upload" },
    { label: "Estimator + PDF wyceny", href: "/estimator" },
    { label: "CRM + Contacts + Lead Intake webhook", href: "/contacts" },
    { label: "Facebook publish route (POST /api/meta/publish-facebook)", href: "/meta-connect" },
    { label: "Instagram publish route (POST /api/meta/publish-instagram)", href: "/meta-connect" },
    { label: "Scheduler — 60s auto-publish loop", href: "/scheduler" },
    { label: "Planning Leads — scraping & pipeline", href: "/planning-leads" },
    { label: "Email campaign scaffold (SMTP logic)", href: "/smtp-settings" },
    { label: "Google Drive OAuth scaffold (flow + token DB)", href: "/google-drive" },
    { label: "Brand Assets — logo + palette", href: "/brand-assets" },
    { label: "Website Bridge — 123 Reg snippets ready", href: "/website-bridge" },
    { label: "Publish audit log (/api/meta/publish-log)", href: "/project-log" },
    { label: "Deployment na content-automation-hub.replit.app", href: "/deployment-status" },
    { label: "AI Content Hub — multi-model AI (GPT-5/Mini + Template fallback) integrated", href: "/ai-hub" },
    { label: "AI conversation & draft history (PostgreSQL), brand context injection", href: "/ai-hub" },
    { label: "Content types: FB, IG, LinkedIn, GBP, Blog, Email, SEO, Hashtags, Rewrite", href: "/ai-hub" },
  ],
  credentials: [
    { label: "Meta App ID + Secret + Page ID + IG ID + Token", href: "/meta-connect", detail: "→ FB+IG auto-publish aktywny" },
    { label: "Gmail App Password (lub Brevo/SendGrid key)", href: "/quick-setup", detail: "→ email kampanie aktywne" },
    { label: "Google Drive GCP Client ID + Client Secret", href: "/quick-setup", detail: "→ OAuth flow + sync zdjęć" },
  ],
  dcore_construction: [
    { label: "Dodaj przycisk \"Get Instant Quote\" na stronę", detail: "Link → https://content-automation-hub.replit.app/estimator" },
    { label: "Podłącz formularz kontaktowy → webhook", detail: "POST → https://content-automation-hub.replit.app/api/leads/intake" },
    { label: "Opcjonalnie: iframe kalkulatora na stronie", detail: "<iframe src=\"https://content-automation-hub.replit.app/estimator\" />" },
    { label: "Opcjonalnie: iframe Blog/Portfolio feed", detail: "Wymaga dodatkowego buildu endpointu /api/blog/feed" },
  ],
  review: [
    { label: "AI Hub ✓ ZINTEGROWANY — gotowy do archiwizacji", detail: "replit.com/@damianos1978/AI-Hub → all features live at /ai-hub. Archiwizuj." },
    { label: "D-Core Communicator — PENDING AUDIT", detail: "replit.com/@damianos1978/D-Core-Communicator → dostarcz dev URL/replId do audytu kodu" },
    { label: "Core Track — LIKELY DUPLICATE", detail: "replit.com/@damianos1978/Core-Track → porównaj z Hub Project Library → archiwizuj" },
    { label: "Shadow Drive Manager — COMPARE WITH HUB", detail: "replit.com/@damianos1978/Shadow-Drive-Manager → porównaj z gdrive.ts → ewentualnie archiwizuj" },
    { label: "Shadow Core OS — LIKELY SUPERSEDED", detail: "replit.com/@damianos1978/Shadow-Core-OS → sprawdź datę → prawdopodobnie archiwizuj" },
    { label: "Command Center — LIKELY OLD VERSION", detail: "replit.com/@damianos1978/Command-Center → sprawdź features → prawdopodobnie archiwizuj" },
  ],
};

const USER_TASKS = [
  {
    priority: "high" as const,
    number: "1",
    label: "Wpisz Meta credentials",
    detail: "App ID, App Secret, Page ID, IG Account ID, User Access Token",
    href: "/meta-connect",
    result: "FB + IG auto-publish aktywny w ciągu 60s",
    inHub: true,
  },
  {
    priority: "high" as const,
    number: "2",
    label: "Wpisz Gmail App Password (SMTP)",
    detail: "Google Account → App Passwords → generate → wklej",
    href: "/quick-setup",
    result: "Email kampanie + powiadomienia aktywne",
    inHub: true,
  },
  {
    priority: "high" as const,
    number: "3",
    label: "Dodaj przycisk \"Get Instant Quote\" na dcoreconstruction.co.uk",
    detail: "123 Reg login → edytor → dodaj button → link do estimatora",
    href: "/website-bridge",
    result: "Ruch z website → Hub estimator",
    inHub: false,
  },
  {
    priority: "medium" as const,
    number: "4",
    label: "Wpisz Google Drive Client ID + Secret",
    detail: "Google Cloud Console → OAuth 2.0 → credentials",
    href: "/quick-setup",
    result: "Google Drive OAuth + sync zdjęć aktywny",
    inHub: true,
  },
  {
    priority: "medium" as const,
    number: "5",
    label: "Podłącz formularz kontaktowy na website",
    detail: "123 Reg → dodaj webhook POST → /api/leads/intake",
    href: "/website-bridge",
    result: "Leady z website → CRM automatycznie",
    inHub: false,
  },
  {
    priority: "medium" as const,
    number: "6",
    label: "Otwórz Account Connect → wyciągnij tokeny OAuth",
    detail: "Jeśli ma Meta/Google credentials — skopiuj do Hub",
    href: "/meta-connect",
    result: "Może aktywować FB+IG bez szukania tokenów od zera",
    inHub: false,
  },
  {
    priority: "low" as const,
    number: "7",
    label: "Zweryfikuj i archiwizuj Content Automator",
    detail: "Otwórz w Replit → sprawdź datę → jeśli stary: rename na ARCHIVED_",
    href: "/deployment-status",
    result: "Czyste środowisko Replit bez zduplikowanych projektów",
    inHub: false,
  },
  {
    priority: "low" as const,
    number: "8",
    label: "Zweryfikuj i archiwizuj Shadow Core OS",
    detail: "Otwórz w Replit → porównaj z Hub → prawie na pewno: archiwizuj",
    href: "/deployment-status",
    result: "Czyste środowisko",
    inHub: false,
  },
  {
    priority: "low" as const,
    number: "9",
    label: "Zweryfikuj i archiwizuj Core Stack",
    detail: "Otwórz w Replit → porównaj z Hub API → prawie na pewno: archiwizuj",
    href: "/deployment-status",
    result: "Czyste środowisko",
    inHub: false,
  },
  {
    priority: "low" as const,
    number: "10",
    label: "Wpisz URL Shadow Drive Manager w Ecosystem Hub",
    detail: "Wpisz URL projektu poniżej (jeśli zachowujesz) → otwieraj jednym kliknięciem",
    href: "/ecosystem",
    result: "Szybki dostęp do SDM z Hub",
    inHub: true,
  },
];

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
    subtitle: "MASTER SYSTEM — ta aplikacja",
    role: "Content pipeline · CRM · Estimator · Email · Social scheduling · Planning Leads",
    Icon: Zap,
    accent: "border-[#c9a84c]/40",
    iconBg: "bg-[#c9a84c]/20",
    iconColor: "text-[#c9a84c]",
    isThisApp: true,
    masterBadge: true,
  },
  {
    id: "shadow_drive" as const,
    name: "Shadow Drive Manager",
    subtitle: "Helper / Possible Duplicate",
    role: "Import zdjęć · Przeglądarka Drive · Hub ma własny gdrive.ts — sprawdź czy SDM ma unikalne features",
    Icon: FolderOpen,
    accent: "border-amber-700/30",
    iconBg: "bg-amber-900/20",
    iconColor: "text-amber-400",
    isThisApp: false,
    masterBadge: false,
  },
  {
    id: "dcore_website" as const,
    name: "D-Core Construction",
    subtitle: "PUBLIC WEBSITE SATELLITE",
    role: "Strona klientów · Źródło leadów · Portfolio · 123 Reg → wysyła ruch do Hub",
    Icon: Globe,
    accent: "border-blue-700/30",
    iconBg: "bg-blue-900/20",
    iconColor: "text-blue-400",
    isThisApp: false,
    masterBadge: false,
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
  { id: "project_links",  icon: "1", label: "Linki do projektów",         desc: "URL Shadow Drive Manager wpisany poniżej" },
  { id: "module_roles",   icon: "2", label: "Role modułów",               desc: "Każdy moduł przypisany do projektu — ✓ gotowe z góry" },
  { id: "master_logo",    icon: "3", label: "Wspólne logo D-Core",        desc: "Master logo dostarczone i aktywne w Brand Assets" },
  { id: "drive_folder",   icon: "4", label: "Folder Google Drive",        desc: "URL głównego folderu D-Core wpisany w Google Drive" },
  { id: "website_bridge", icon: "5", label: "Website Bridge 123 Reg",     desc: "Przycisk Estimate dodany na dcoreconstruction.co.uk" },
  { id: "estimator_link", icon: "6", label: "Estimator link",             desc: "Link do kalkulatora widoczny na stronie D-Core" },
  { id: "lead_crm",       icon: "7", label: "Lead CRM",                   desc: "Formularze ze strony → Contacts & CRM w Command Centre" },
  { id: "api_tokens",     icon: "8", label: "API i tokeny (etap 2)",      desc: "Social media tokens, Google OAuth, GBP — wymaga kont zewnętrznych" },
];

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

export default function EcosystemPage() {
  const { toast } = useToast();
  const [eco, setEco] = useState(readEcoState);
  const [editingUrl, setEditingUrl] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState("");
  const [hubStatus, setHubStatus] = useState<HubLiveStatus>({
    email: false, drive: false, meta: false,
    scheduler: false, websiteLeads: 0, branding: false, loaded: false,
  });
  const [refreshing, setRefreshing] = useState(false);

  const fetchHubStatus = async () => {
    setRefreshing(true);
    try {
      const [email, drive, meta, sched, bridge, brand] = await Promise.all([
        fetch(`${BASE}/api/email/status`).then(r => r.json()).catch(() => null),
        fetch(`${BASE}/api/gdrive/status`).then(r => r.json()).catch(() => null),
        fetch(`${BASE}/api/meta/status`).then(r => r.json()).catch(() => null),
        fetch(`${BASE}/api/scheduler/status`).then(r => r.json()).catch(() => null),
        fetch(`${BASE}/api/website-bridge/status`).then(r => r.json()).catch(() => null),
        fetch(`${BASE}/api/brand-assets`).then(r => r.json()).catch(() => null),
      ]);
      setHubStatus({
        email: email?.configured === true,
        drive: drive?.authorized === true,
        meta: meta?.configured === true,
        scheduler: sched?.running === true,
        websiteLeads: bridge?.leadsReceived ?? 0,
        branding: !!(brand?.masterLogo || brand?.masterLogoSupplied || (brand?.slots && Object.keys(brand.slots).length > 0)),
        loaded: true,
      });
    } catch {
      /* ignore */
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { void fetchHubStatus(); }, []);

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

  const PRIORITY_LABEL: Record<"high" | "medium" | "low", string> = {
    high:   "text-red-400",
    medium: "text-amber-400",
    low:    "text-slate-500",
  };
  const PRIORITY_DOT: Record<"high" | "medium" | "low", string> = {
    high:   "bg-red-400",
    medium: "bg-amber-400",
    low:    "bg-slate-600",
  };
  const PRIORITY_BADGE: Record<"high" | "medium" | "low", string> = {
    high:   "bg-red-900/40 text-red-400 border-red-700/40",
    medium: "bg-amber-900/40 text-amber-300 border-amber-700/40",
    low:    "bg-slate-700/40 text-slate-400 border-slate-600/40",
  };

  const HUB_LIVE = [
    { label: "Scheduler",     ok: hubStatus.scheduler, partial: false, href: "/scheduler",   icon: Zap },
    { label: "Website Bridge",ok: hubStatus.websiteLeads > 0, partial: false, href: "/website-bridge", icon: Globe },
    { label: "Brand Assets",  ok: hubStatus.branding,  partial: false, href: "/brand-assets", icon: Building2 },
    { label: "Meta / Social", ok: hubStatus.meta,      partial: true,  href: "/meta-connect", icon: Share2 },
    { label: "SMTP Email",    ok: hubStatus.email,     partial: false, href: "/quick-setup",  icon: Mail },
    { label: "Google Drive",  ok: hubStatus.drive,     partial: false, href: "/quick-setup",  icon: Cloud },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* ── Header ── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white mb-0.5 flex items-center gap-2">
            <Layers className="w-6 h-6 text-[#c9a84c]" />
            D-Core Ecosystem Hub
          </h1>
          <p className="text-slate-400 text-sm">
            Wszystkie projekty Replit D-Core — role, statusy, action matrix i lista zadań.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2">
          <span className={`w-2 h-2 rounded-full ${readyCount >= 7 ? "bg-green-400" : "bg-amber-400"}`} />
          <span className="text-slate-400">{readyCount}/{MODULES.length} modułów aktywnych</span>
        </div>
      </div>

      {/* ── Architecture note ── */}
      <div className="flex items-start gap-3 bg-blue-900/20 border border-blue-700/30 rounded-xl p-4">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-blue-300 font-semibold mb-1">Content Automation Hub = MASTER SYSTEM — 8 projektów w ekosystemie</p>
          <p className="text-xs text-blue-300">
            Hub jest centrum dowodzenia (8 projektów w ekosystemie). D-Core Construction — strona-satelita, podłączona. AI Hub — zintegrowany do /ai-hub, gotowy do archiwizacji.
            D-Core Communicator, Core Track, Shadow Drive Manager, Shadow Core OS, Command Center — pending audit (linki Replit znane, dev URL/replId potrzebne do inspekcji kodu).
          </p>
        </div>
      </div>

      {/* ── Ecosystem Audit Progress ── */}
      <div className="bg-[#071018] border border-[#c9a84c]/20 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#c9a84c]" />
            Audit Progress — ekosystem D-Core
          </h2>
          <div className="flex items-center gap-3 text-[10px]">
            <span className="flex items-center gap-1 text-green-400"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" /> Zakończone (3)</span>
            <span className="flex items-center gap-1 text-amber-400"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Pending (5)</span>
          </div>
        </div>
        <div className="w-full bg-[#0a1628] rounded-full h-2 mb-4">
          <div className="bg-gradient-to-r from-green-500 to-[#c9a84c] h-2 rounded-full" style={{ width: "37.5%" }} />
        </div>
        <div className="space-y-1.5">
          {[
            { name: "Content Automation Hub",  status: "done",    label: "MASTER SYSTEM — Running",             detail: "Content pipeline · CRM · Estimator · AI Hub · Meta · Email · Drive",                      replUrl: "https://replit.com/@damianos1978/Content-Automation-Hub", Icon: Zap },
            { name: "D-Core Construction",     status: "done",    label: "CONNECTED SATELLITE",                 detail: "dcoreconstruction.co.uk · lead intake zintegrowany · website bridge aktywny",             replUrl: "https://replit.com/@damianos1978/D-Core-Construction",    Icon: Globe },
            { name: "AI Hub",                  status: "done",    label: "ZINTEGROWANY ✓ — Ready to archive",   detail: "Multi-model AI (GPT-5.4/Mini) zintegrowany do /ai-hub. Archiwizuj oryginał.",              replUrl: "https://replit.com/@damianos1978/AI-Hub",                 Icon: BrainCircuit },
            { name: "D-Core Communicator",     status: "pending", label: "PENDING AUDIT",                       detail: "Funkcja nieznana — prawdopodobnie messaging/CRM tool. Potrzeba dev URL do inspekcji.",     replUrl: "https://replit.com/@damianos1978/D-Core-Communicator",    Icon: MessageSquare },
            { name: "Core Track",              status: "pending", label: "LIKELY DUPLICATE",                    detail: "Prawdopodobnie tracker projektów — zastąpiony przez Hub Project Library + Status Board.",  replUrl: "https://replit.com/@damianos1978/Core-Track",             Icon: Database },
            { name: "Shadow Drive Manager",    status: "pending", label: "COMPARE WITH HUB",                    detail: "Drive file browser — Hub ma gdrive.ts. Sprawdź czy SDM ma lepszy UI do importu zdjęć.",   replUrl: "https://replit.com/@damianos1978/Shadow-Drive-Manager",   Icon: FolderOpen },
            { name: "Shadow Core OS",          status: "pending", label: "LIKELY SUPERSEDED",                   detail: "Poprzedni admin OS — zastąpiony przez Hub Command Centre + Status Board + Scheduler.",     replUrl: "https://replit.com/@damianos1978/Shadow-Core-OS",         Icon: Layers },
            { name: "Command Center",          status: "pending", label: "LIKELY OLD VERSION",                  detail: "Prawdopodobnie bezpośredni poprzednik tego Hub. Sprawdź datę i archiwizuj.",               replUrl: "https://replit.com/@damianos1978/Command-Center",          Icon: Cpu },
          ].map((p, i) => {
            const done = p.status === "done";
            return (
              <div key={p.name} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${done ? "bg-green-900/10 border border-green-800/20" : "bg-[#0f1f3d] border border-[#1e293b]"}`}>
                <span className="text-[10px] font-bold text-slate-600 w-4 shrink-0">{i + 1}</span>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${done ? "bg-green-900/50" : "bg-amber-900/30"}`}>
                  {done
                    ? <Check className="w-3 h-3 text-green-400" />
                    : <AlertCircle className="w-3 h-3 text-amber-400" />}
                </div>
                <p.Icon className={`w-4 h-4 shrink-0 ${done ? "text-green-400" : "text-slate-500"}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-semibold ${done ? "text-white" : "text-slate-300"}`}>{p.name}</span>
                    <Badge className={`text-[9px] border shrink-0 ${done ? "bg-green-900/40 text-green-400 border-green-700/40" : "bg-amber-900/40 text-amber-300 border-amber-700/40"}`}>{p.label}</Badge>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate">{p.detail}</p>
                </div>
                <a href={p.replUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px] text-slate-500 hover:text-white">
                    <ExternalLink className="w-3 h-3" />
                  </Button>
                </a>
              </div>
            );
          })}
        </div>
        <p className="text-[10px] text-slate-600 mt-3">
          3/8 projektów zaudytowanych · 5 pending — dostarczenie dev URL lub replId dla każdego z 5 odblokuje pełny audyt kodu.
        </p>
      </div>

      {/* ── Hub Live Status ── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Hub — Live Status (API)</h2>
          <button
            onClick={() => void fetchHubStatus()}
            disabled={refreshing}
            className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 transition-colors disabled:opacity-50">
            <RefreshCw className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          {HUB_LIVE.map(item => {
            const dot = item.ok ? "bg-green-400" : item.partial ? "bg-amber-400" : "bg-red-500";
            const badge = item.ok
              ? "bg-green-900/40 text-green-400 border-green-700/40"
              : item.partial
              ? "bg-amber-900/40 text-amber-300 border-amber-700/40"
              : "bg-red-900/30 text-red-400 border-red-700/40";
            const statusLabel = item.ok ? "Connected" : item.partial ? "Partial" : "Not Connected";
            return (
              <Link key={item.label} href={item.href}>
                <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-lg p-2.5 hover:border-[#c9a84c]/30 cursor-pointer h-full">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                    <span className="text-white text-[11px] font-semibold truncate">{item.label}</span>
                  </div>
                  {!hubStatus.loaded ? (
                    <span className="text-[9px] text-slate-600">Loading…</span>
                  ) : (
                    <Badge className={`text-[9px] border ${badge}`}>{statusLabel}</Badge>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── Replit Projects — 3 core (editable) ── */}
      <div>
        <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-3">Projekty Replit — core (3 aktywne)</h2>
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
                  {proj.masterBadge && (
                    <Badge className="text-[9px] bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/40 shrink-0">MASTER</Badge>
                  )}
                  {proj.isThisApp && (
                    <Badge className="text-[9px] bg-green-900/40 text-green-400 border-green-700/40 shrink-0 mt-4">Running ✓</Badge>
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

      {/* ── Central Project Registry ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Centralny rejestr projektów Replit (8 projektów)</h2>
          <Badge className="text-[9px] bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/30">Pełna mapa ekosystemu</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
          {[
            { name: "Content Automation Hub", replUrl: "https://replit.com/@damianos1978/Content-Automation-Hub", status: "MASTER — ta aplikacja", statusCls: "bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/40", dot: "bg-[#c9a84c]", Icon: Zap, isThis: true },
            { name: "D-Core Construction",    replUrl: "https://replit.com/@damianos1978/D-Core-Construction",    status: "CONNECTED",          statusCls: "bg-green-900/40 text-green-400 border-green-700/40",   dot: "bg-green-400",    Icon: Globe, isThis: false },
            { name: "AI Hub",                 replUrl: "https://replit.com/@damianos1978/AI-Hub",                 status: "ZINTEGROWANY ✓",    statusCls: "bg-green-900/40 text-green-400 border-green-700/40",   dot: "bg-green-400",    Icon: BrainCircuit, isThis: false },
            { name: "D-Core Communicator",    replUrl: "https://replit.com/@damianos1978/D-Core-Communicator",    status: "PENDING AUDIT",      statusCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",   dot: "bg-amber-400",    Icon: MessageSquare, isThis: false },
            { name: "Core Track",             replUrl: "https://replit.com/@damianos1978/Core-Track",             status: "PENDING AUDIT",      statusCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",   dot: "bg-amber-400",    Icon: Database, isThis: false },
            { name: "Shadow Drive Manager",   replUrl: "https://replit.com/@damianos1978/Shadow-Drive-Manager",   status: "PENDING AUDIT",      statusCls: "bg-amber-900/40 text-amber-300 border-amber-700/40",   dot: "bg-amber-400",    Icon: FolderOpen, isThis: false },
            { name: "Shadow Core OS",         replUrl: "https://replit.com/@damianos1978/Shadow-Core-OS",         status: "PENDING AUDIT",      statusCls: "bg-red-900/40 text-red-400 border-red-700/40",         dot: "bg-red-500",      Icon: Layers, isThis: false },
            { name: "Command Center",         replUrl: "https://replit.com/@damianos1978/Command-Center",         status: "PENDING AUDIT",      statusCls: "bg-red-900/40 text-red-400 border-red-700/40",         dot: "bg-red-500",      Icon: Cpu, isThis: false },
          ].map(p => (
            <div key={p.name} className={`bg-[#0f1f3d] border ${p.isThis ? "border-[#c9a84c]/30" : "border-[#1e293b]"} rounded-lg p-3 space-y-2`}>
              <div className="flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${p.dot}`} />
                <p className="text-white text-xs font-semibold leading-tight flex-1 min-w-0 truncate">{p.name}</p>
              </div>
              <Badge className={`text-[9px] border w-full justify-center ${p.statusCls}`}>{p.status}</Badge>
              <a href={p.replUrl} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" className="w-full border-[#1e293b] text-slate-400 hover:text-white text-[10px] h-6 mt-1">
                  <ExternalLink className="w-2.5 h-2.5 mr-1" /> Otwórz w Replit
                </Button>
              </a>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-start gap-2 bg-slate-800/30 border border-slate-700/30 rounded-lg px-3 py-2">
          <Info className="w-3 h-3 text-slate-500 shrink-0 mt-0.5" />
          <p className="text-[10px] text-slate-500 leading-relaxed">
            <strong className="text-slate-400">Uwaga:</strong> Linki prowadzą do stron projektów Replit (nawigacja). Do inspekcji i modyfikacji kodu wymagany <strong className="text-slate-400">dev URL</strong> (np. <code className="text-slate-400">xxx.replit.dev</code>) lub <strong className="text-slate-400">replId</strong> z ustawień projektu.
          </p>
        </div>
      </div>

      {/* ── Replit Projects — 5 pending audit ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Pending Audit — 5 projektów do weryfikacji</h2>
          <Badge className="text-[9px] bg-amber-900/30 text-amber-400 border-amber-700/30">Wymaga dev URL / replId</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {REVIEW_PROJECTS.map(proj => (
            <div key={proj.id} className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4 space-y-3">
              {/* Header */}
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg ${proj.iconBg} flex items-center justify-center shrink-0`}>
                  <proj.Icon className={`w-4 h-4 ${proj.iconColor}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-white font-semibold text-sm leading-tight">{proj.name}</p>
                    <Badge className={`text-[9px] border ${proj.verdictCls}`}>{proj.verdict}</Badge>
                  </div>
                  <p className="text-[10px] text-slate-500">{proj.subtitle}</p>
                </div>
              </div>
              {/* Expected role */}
              <div className="bg-[#0a1628] rounded-lg px-3 py-2 space-y-0.5">
                <p className="text-[9px] text-slate-600 uppercase tracking-widest font-semibold">Prawdopodobna rola</p>
                <p className="text-[11px] text-slate-300 leading-relaxed">{proj.expectedRole}</p>
              </div>
              {/* Assessment */}
              <div>
                <p className="text-[9px] text-slate-600 uppercase tracking-widest font-semibold mb-1.5">Ocena</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">{proj.role}</p>
              </div>
              {/* Usefulness + Recommendation */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-slate-600 uppercase font-semibold tracking-wider">Przydatność:</span>
                  <Badge className={`text-[9px] border ${proj.usefulnessCls}`}>{proj.usefulness}</Badge>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-slate-600 uppercase font-semibold tracking-wider">Decyzja:</span>
                  <Badge className={`text-[9px] border ${proj.recCls}`}>{proj.recommendation}</Badge>
                </div>
              </div>
              {/* Action */}
              <div className="flex items-start gap-2 bg-[#0a1628] rounded-lg px-3 py-2">
                <ChevronRight className="w-3 h-3 text-slate-600 shrink-0 mt-0.5" />
                <p className="text-[10px] text-slate-400"><strong className="text-slate-300">Akcja:</strong> {proj.action}</p>
              </div>
              {/* Open button */}
              <a href={proj.replUrl} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" className="w-full border-[#1e293b] text-slate-400 hover:text-white text-[10px] h-7">
                  <ExternalLink className="w-3 h-3 mr-1.5" /> Otwórz w Replit — {proj.replUrl.replace("https://replit.com/@damianos1978/", "@damianos1978/")}
                </Button>
              </a>
              {/* Next step required */}
              <div className="flex items-start gap-1.5 bg-amber-900/10 border border-amber-700/20 rounded px-2.5 py-2">
                <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[9px] text-amber-400 uppercase font-semibold tracking-wider mb-0.5">Wymagane do audytu kodu</p>
                  <p className="text-[10px] text-amber-300/80 leading-relaxed">{proj.nextStep}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-start gap-2 bg-slate-800/20 border border-slate-700/30 rounded-lg px-3 py-2">
          <Info className="w-3 h-3 text-slate-500 shrink-0 mt-0.5" />
          <p className="text-[10px] text-slate-500 leading-relaxed">
            Linki otwierają strony projektów w Replit (nawigacja). Pełna inspekcja kodu · modyfikacje · integracje wymagają <strong className="text-slate-400">dev URL</strong> (np. <code className="text-slate-400">abc123.replit.dev</code>) lub <strong className="text-slate-400">replId</strong> z Settings projektu.
          </p>
        </div>
      </div>

      {/* ── Module Status Grid ── */}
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

      {/* ── Action Matrix ── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#c9a84c]" />
            Action Matrix — co jest gotowe, co brakuje, gdzie to zrobić
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

            {/* Column 1 — Done */}
            <div>
              <p className="text-[10px] font-bold text-green-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Check className="w-3 h-3" /> Gotowe w Hub ({ACTION_MATRIX.done.length})
              </p>
              <div className="space-y-1">
                {ACTION_MATRIX.done.map((item, i) => (
                  <Link key={i} href={item.href}>
                    <div className="flex items-start gap-1.5 text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer py-0.5">
                      <Check className="w-2.5 h-2.5 text-green-500 shrink-0 mt-0.5" />
                      <span>{item.label}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Column 2 — Needs Credentials */}
            <div>
              <p className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Key className="w-3 h-3" /> Wymaga credentials ({ACTION_MATRIX.credentials.length})
              </p>
              <div className="space-y-2">
                {ACTION_MATRIX.credentials.map((item, i) => (
                  <Link key={i} href={item.href}>
                    <div className="bg-amber-900/10 border border-amber-700/20 rounded-lg px-2.5 py-2 cursor-pointer hover:border-amber-600/30 transition-colors">
                      <p className="text-[10px] text-amber-300 font-medium">{item.label}</p>
                      <p className="text-[9px] text-amber-600 mt-0.5">{item.detail}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Column 3 — D-Core Construction */}
            <div>
              <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Globe className="w-3 h-3" /> Wymaga edycji D-Core Construction ({ACTION_MATRIX.dcore_construction.length})
              </p>
              <div className="space-y-2">
                {ACTION_MATRIX.dcore_construction.map((item, i) => (
                  <Link key={i} href="/website-bridge">
                    <div className="bg-blue-900/10 border border-blue-700/20 rounded-lg px-2.5 py-2 cursor-pointer hover:border-blue-600/30 transition-colors">
                      <p className="text-[10px] text-blue-300 font-medium">{item.label}</p>
                      <p className="text-[9px] text-blue-600 mt-0.5 font-mono break-all">{item.detail}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Column 4 — Review Other Projects */}
            <div>
              <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Archive className="w-3 h-3" /> Wymaga weryfikacji innych projektów ({ACTION_MATRIX.review.length})
              </p>
              <div className="space-y-2">
                {ACTION_MATRIX.review.map((item, i) => (
                  <div key={i} className="bg-red-900/10 border border-red-800/20 rounded-lg px-2.5 py-2">
                    <p className="text-[10px] text-red-300 font-medium">{item.label}</p>
                    <p className="text-[9px] text-red-700 mt-0.5">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </CardContent>
      </Card>

      {/* ── User Task List ── */}
      <Card className="bg-[#071018] border-[#c9a84c]/25">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-[#c9a84c]" />
              Twoja lista zadań — {USER_TASKS.length} działań żeby spiąć ekosystem
            </CardTitle>
            <div className="flex items-center gap-3 text-[10px]">
              <span className={PRIORITY_LABEL.high}>● Wysoki</span>
              <span className={PRIORITY_LABEL.medium}>● Średni</span>
              <span className={PRIORITY_LABEL.low}>● Niski</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-2">
          {USER_TASKS.map(task => (
            <Link key={task.number} href={task.href}>
              <div className="flex items-start gap-3 bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2.5 hover:border-[#c9a84c]/30 transition-colors cursor-pointer">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  task.priority === "high" ? "bg-red-900/40 border border-red-700/40" :
                  task.priority === "medium" ? "bg-amber-900/40 border border-amber-700/40" :
                  "bg-slate-700/40 border border-slate-600/40"
                }`}>
                  <span className={`text-[9px] font-bold ${PRIORITY_LABEL[task.priority]}`}>{task.number}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm text-white font-medium leading-tight">{task.label}</p>
                    <Badge className={`text-[9px] border ${task.inHub ? "bg-green-900/30 text-green-400 border-green-700/30" : "bg-blue-900/30 text-blue-400 border-blue-700/30"}`}>
                      {task.inHub ? "W tym Hub" : "Osobny projekt"}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">{task.detail}</p>
                  <p className="text-[10px] text-[#c9a84c] mt-0.5">→ {task.result}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>

      {/* ── Known configuration ── */}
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

      {/* ── Checklist ── */}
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
