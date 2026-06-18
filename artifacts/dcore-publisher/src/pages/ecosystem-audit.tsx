import { useState } from "react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CheckCircle2, Clock, XCircle, Archive, Lock, BookOpen,
  ExternalLink, ChevronDown, ChevronUp, AlertCircle, Info,
  Zap, Globe, BrainCircuit, FolderOpen, Layers, Cpu,
  Database, MessageSquare, ClipboardCheck, ArrowRight, User,
  FileText, Share2, Mail, Star,
} from "lucide-react";

const BADGE = {
  ZROBIONE:          { cls: "bg-green-900/50 text-green-400 border-green-700/40",    icon: CheckCircle2 },
  CZESCIOWO:         { cls: "bg-amber-900/50 text-amber-300 border-amber-700/40",    icon: Clock },
  NIE_ZROBIONE:      { cls: "bg-red-900/50 text-red-400 border-red-700/40",          icon: XCircle },
  DO_ARCHIWUM:       { cls: "bg-slate-700/50 text-slate-400 border-slate-600/40",    icon: Archive },
  BLOKADA:           { cls: "bg-orange-900/50 text-orange-300 border-orange-700/40", icon: Lock },
  TYLKO_REFERENCJA:  { cls: "bg-blue-900/50 text-blue-300 border-blue-700/40",       icon: BookOpen },
};

type BadgeKey = keyof typeof BADGE;

function StatusBadge({ status, label }: { status: BadgeKey; label?: string }) {
  const conf = BADGE[status];
  const Icon = conf.icon;
  return (
    <Badge className={`text-[10px] border flex items-center gap-1 shrink-0 ${conf.cls}`}>
      <Icon className="w-2.5 h-2.5" />
      {label ?? status.replace(/_/g, " ")}
    </Badge>
  );
}

interface ProjectAuditEntry {
  name: string;
  replSlug?: string;
  status: BadgeKey;
  statusLabel: string;
  icon: React.ElementType;
  sourceType: string;
  integrated: string[];
  notUseful: string[];
  reference: string[];
  userBlocked: string[];
  canArchive: boolean;
  archiveNote?: string;
  decision: string;
}

const PROJECTS: ProjectAuditEntry[] = [
  {
    name: "Content Automation Hub",
    replSlug: "Content-Automation-Hub",
    status: "ZROBIONE",
    statusLabel: "ZROBIONE",
    icon: Zap,
    sourceType: "MASTER SYSTEM — ta aplikacja",
    integrated: [
      "Content pipeline — 12 typów budowlanych, 8 platform",
      "Project Library + Status Board (kanban)",
      "CRM + Contacts + Planning Leads",
      "Email Campaigns (SMTP scaffold)",
      "Estimator + PDF export",
      "Brand Assets",
      "Lead Intake webhook (CORS)",
      "Facebook + Instagram publish routes + Scheduler",
      "Google Drive OAuth scaffold",
      "Website Bridge (snippet + lead counter)",
      "AI Content Hub (GPT-5.4/Mini + Template fallback)",
      "Ecosystem Registry (8+ projektów)",
    ],
    notUseful: [],
    reference: [],
    userBlocked: ["Meta credentials (App ID, Secret, Page ID, Token, IG ID)", "Gmail App Password", "GCP Client ID + Secret"],
    canArchive: false,
    decision: "Centrum ekosystemu — nie archiwizuj. Wszystkie funkcje aktywne.",
  },
  {
    name: "D-Core Construction (website)",
    replSlug: "D-Core-Construction",
    status: "CZESCIOWO",
    statusLabel: "CZĘŚCIOWO",
    icon: Globe,
    sourceType: "CONNECTED SATELLITE — dcoreconstruction.co.uk",
    integrated: [
      "Lead Intake webhook — strona może wysyłać leady do Hub",
      "Website Bridge snippet — gotowy do wklejenia na 123 Reg",
      "Przycisk 'Get Instant Quote' — podpięty do Hub /estimator",
      "Status połączenia — live dashboard w Hub /website-bridge",
    ],
    notUseful: ["Kod strony — hostowany na 123 Reg, nie w Hub"],
    reference: [],
    userBlocked: ["Wklejenie Website Bridge snippet na żywej stronie (123 Reg admin)"],
    canArchive: false,
    decision: "Satelita połączony. Brakuje: snippet na żywej stronie. Replit URL do archiwizacji — strona działa niezależnie na 123 Reg.",
  },
  {
    name: "AI Hub (standalone)",
    replSlug: "AI-Hub",
    status: "ZROBIONE",
    statusLabel: "ZINTEGROWANY ✓",
    icon: BrainCircuit,
    sourceType: "ZINTEGROWANY → GOTOWY DO ARCHIWIZACJI",
    integrated: [
      "Multi-model AI: GPT-5.4 (best), GPT-5-mini (fast), Template (no API)",
      "10 typów treści: Google Business, Facebook, Instagram, LinkedIn, Pinterest, YouTube, Blog, Email Campaign, Site Survey, Project Report",
      "Historia konwersacji (sesja)",
      "Brand context injection (D-Core Construction Ltd — hardcoded)",
      "max_completion_tokens fix (zamiast max_tokens)",
      "Cały moduł live: /ai-hub w Hub",
    ],
    notUseful: ["Standalone Replit — duplikat, funkcja przeniesiona"],
    reference: [],
    userBlocked: [],
    canArchive: true,
    archiveNote: "Rename w Replit: 'ARCHIVED_AI-Hub'. Funkcja w pełni w Hub /ai-hub.",
    decision: "W pełni zintegrowany. Standalone projekt gotowy do archiwizacji.",
  },
  {
    name: "D-CORE Auto Publisher",
    replSlug: "Content-Automation-Hub",
    status: "ZROBIONE",
    statusLabel: "TO JEST HUB",
    icon: Share2,
    sourceType: "AUDYT: Ten projekt = Content Automation Hub",
    integrated: [
      "6-platformowy content pack: Google Business, Facebook, Instagram, LinkedIn, Pinterest, YouTube",
      "3-krokowy generator: Upload → Generate → Review/Publish",
      "Kanban statusów: Draft → Needs Review → Approved → Scheduled → Posted → Failed → Pending Connection",
      "Scheduler auto-publish loop (60s)",
      "Publish log (DB audit trail)",
    ],
    notUseful: [],
    reference: [],
    userBlocked: [],
    canArchive: false,
    decision: "D-CORE Auto Publisher = Content Automation Hub. Nie jest osobnym projektem — to ta sama aplikacja.",
  },
  {
    name: "D-Core Shadow Admin Drive MVP",
    replSlug: "Shadow-Drive-Manager",
    status: "CZESCIOWO",
    statusLabel: "CZĘŚCIOWO",
    icon: FolderOpen,
    sourceType: "Drive file manager / photo importer",
    integrated: [
      "Google Drive OAuth flow scaffold — /google-drive",
      "14-bucket classification system — dodane do strony /google-drive",
      "Keyword auto-classification per bucket — referencja na stronie Drive",
      "Duplicate detection concept — udokumentowany jako wzorzec",
      "Migration status flow (4 statusy: Unclassified → Classified → Duplicate → Migrated)",
    ],
    notUseful: ["Pełny UI przeglądarki Drive — Hub ma inny flow (folder ID zamiast full browser)"],
    reference: ["Bulk import UI pattern — do implementacji w przyszłości"],
    userBlocked: ["GCP Client ID + Secret — bez tego Drive OAuth nie działa"],
    canArchive: true,
    archiveNote: "Bucket classification wyekstrahowana. Pełny plik manager do archiwizacji lub pozostaw jako narzędzie pomocnicze.",
    decision: "Kluczowe koncepty (14 buckets, keywords, migration flow) zintegrowane. Oryginał można archiwizować.",
  },
  {
    name: "D-Core Shadow Admin OS",
    replSlug: "Shadow-Core-OS",
    status: "CZESCIOWO",
    statusLabel: "CZĘŚCIOWO",
    icon: Layers,
    sourceType: "Admin OS / audit dashboard",
    integrated: [
      "Transfer blocks concept → Project Context panel (project-detail)",
      "Automation audit log model → publish_log tabela w DB",
      "Reliability/Completeness labels → Project context panel",
      "Chat/knowledge entry scoring concept → udokumentowany wzorzec",
    ],
    notUseful: ["Główny admin dashboard — zastąpiony przez Hub Command Centre", "Stary routing — zastąpiony przez Hub"],
    reference: ["Scoring model dla wpisów wiedzy — można rozwinąć w AI Hub"],
    userBlocked: [],
    canArchive: true,
    archiveNote: "Kluczowe koncepty zintegrowane. Główna aplikacja zastąpiona przez Hub. Archiwizuj.",
    decision: "Koncepty audytu i transfer blocks wyekstrahowane. Projekt zastąpiony przez Hub — archiwizuj.",
  },
  {
    name: "Shadow Manager",
    replSlug: "Command-Center",
    status: "CZESCIOWO",
    statusLabel: "CZĘŚCIOWO",
    icon: Database,
    sourceType: "Project context / knowledge manager",
    integrated: [
      "Learning notes per project → Project Context panel (project-detail)",
      "Improvement backlog per project → Project Context panel",
      "Project context source field → Project Context panel",
      "Project phase/status registry → Status labels w project-detail",
      "Shadow project tracking → udokumentowany wzorzec w Ecosystem Audit",
    ],
    notUseful: ["SEO builder — nakładka na Hub content pipeline", "Server builder — zakres poza D-Core"],
    reference: ["SEO keyword tracking — można zintegrować w przyszłości"],
    userBlocked: [],
    canArchive: true,
    archiveNote: "Context i notes koncepty zintegrowane. Oryginał gotowy do archiwizacji.",
    decision: "Kluczowe koncepty (learning notes, backlog, context) zintegrowane. Archiwizuj oryginał.",
  },
  {
    name: "D-Core Construction OS",
    replSlug: "Command-Center",
    status: "TYLKO_REFERENCJA",
    statusLabel: "TYLKO REFERENCJA",
    icon: Cpu,
    sourceType: "Operational dashboard / command OS",
    integrated: [],
    notUseful: ["Główny dashboard — zastąpiony przez Hub", "Routing — zastąpiony"],
    reference: [
      "Kanban board patterns → Hub Status Board używa tych samych wzorców",
      "Inbox/priority queue → Hub Planning Leads używa podobnego flow",
      "Command queue pattern → Hub Scheduler używa tej koncepcji",
    ],
    userBlocked: [],
    canArchive: true,
    archiveNote: "Brak unikalnych features. Wzorce kanban/inbox/command-queue są w Hub. Archiwizuj.",
    decision: "Tylko wzorce referencyjne — nie zintegrowano kodu. Archiwizuj oryginał.",
  },
  {
    name: "Shadow Admin Core",
    replSlug: "Shadow-Core-OS",
    status: "TYLKO_REFERENCJA",
    statusLabel: "TYLKO REFERENCJA",
    icon: Layers,
    sourceType: "Admin panel / core settings framework",
    integrated: [],
    notUseful: ["Admin panel — zastąpiony przez Hub Settings + Brand Assets + Quick Setup"],
    reference: [
      "Admin panel structure → Hub Settings section używa podobnej organizacji",
      "Core settings patterns → Hub Quick Setup realizuje ten sam cel",
    ],
    userBlocked: [],
    canArchive: true,
    archiveNote: "Brak unikalnych features. Hub ma pełny settings panel. Archiwizuj.",
    decision: "Tylko wzorce referencyjne — nie zintegrowano kodu. Archiwizuj oryginał.",
  },
  {
    name: "D-Core Communicator",
    replSlug: "D-Core-Communicator",
    status: "NIE_ZROBIONE",
    statusLabel: "NIE ZAUDYTOWANY",
    icon: MessageSquare,
    sourceType: "Nieznana — prawdopodobnie messaging / CRM notifications",
    integrated: [],
    notUseful: [],
    reference: [],
    userBlocked: ["Dev URL lub replId — wymagane do inspekcji kodu"],
    canArchive: false,
    decision: "Brak audytu kodu. Dostarcz dev URL lub replId z Replit Settings aby odblokować.",
  },
  {
    name: "Core Track",
    replSlug: "Core-Track",
    status: "NIE_ZROBIONE",
    statusLabel: "NIE ZAUDYTOWANY",
    icon: Database,
    sourceType: "Prawdopodobnie tracker projektów budowlanych",
    integrated: [],
    notUseful: [],
    reference: [],
    userBlocked: ["Dev URL lub replId — wymagane do inspekcji kodu"],
    canArchive: false,
    decision: "Brak audytu kodu. Prawdopodobnie duplikat Hub Project Library — archiwizuj po potwierdzeniu.",
  },
];

const INTEGRATION_INVENTORY = [
  {
    source: "AI Hub",
    items: [
      "GPT-5.4 + GPT-5-mini multi-model routing → /ai-hub",
      "10 typów treści (GBP, FB, IG, LI, Pinterest, YouTube, Blog, Email, Survey, Report)",
      "max_completion_tokens fix, brand context injection, historia konwersacji",
    ],
    where: "/ai-hub",
  },
  {
    source: "D-CORE Auto Publisher",
    items: [
      "6-platform content pack generator (Hub IS the auto publisher)",
      "3-krokowy flow: Upload → Generate → Review/Publish",
      "Kanban 7 statusów + Scheduler 60s loop + Publish log DB",
    ],
    where: "/upload, /projects, /scheduler",
  },
  {
    source: "D-Core Shadow Admin Drive MVP",
    items: [
      "14-bucket classification system + keyword auto-classifier",
      "Duplicate detection + Migration status flow (4 stany)",
    ],
    where: "/google-drive",
  },
  {
    source: "D-Core Shadow Admin OS",
    items: [
      "Transfer blocks concept + reliability/completeness labels",
      "Automation audit log model → publish_log (DB)",
    ],
    where: "/projects/:id (Context panel)",
  },
  {
    source: "Shadow Manager",
    items: [
      "Learning notes per project + improvement backlog",
      "Project context source + phase/status registry",
    ],
    where: "/projects/:id (Context panel)",
  },
  {
    source: "D-Core Construction OS + Shadow Admin Core",
    items: [
      "Kanban/inbox/command-queue patterns (referencja — nie code-copied)",
    ],
    where: "Dokumentacja wzorców (ta strona)",
  },
];

const USER_TASKS = [
  { n: 1, label: "Meta credentials",             detail: "App ID, App Secret, Page ID, Access Token, Instagram Account ID",        href: "/meta-connect",         who: "User",   urgency: "HIGH" },
  { n: 2, label: "Gmail App Password",            detail: "16-znakowe hasło aplikacji Gmail (nie zwykłe hasło konta)",               href: "/quick-setup",          who: "User",   urgency: "HIGH" },
  { n: 3, label: "Google Drive GCP credentials", detail: "Client ID + Client Secret z Google Cloud Console",                       href: "/quick-setup",          who: "User",   urgency: "HIGH" },
  { n: 4, label: "Archiwizuj AI Hub",             detail: "W Replit: rename projektu AI-Hub → 'ARCHIVED_AI-Hub' lub usuń",         href: null,                     who: "User",   urgency: "MED" },
  { n: 5, label: "Website Bridge snippet",        detail: "Wklej snippet JS na dcoreconstruction.co.uk (123 Reg admin panel)",     href: "/website-bridge",       who: "User",   urgency: "MED" },
  { n: 6, label: "Zweryfikuj logo i profil",      detail: "Sprawdź logo D-Core w Brand Assets — użyte w generowanych treściach",  href: "/brand-assets",         who: "User",   urgency: "LOW" },
  { n: 7, label: "Archiwizuj 5+ projektów",       detail: "Shadow Admin Drive, Shadow Admin OS, Shadow Manager, Construction OS, Shadow Admin Core",  href: null,  who: "User",   urgency: "LOW" },
  { n: 8, label: "Dev URL dla Communicator",      detail: "Z Replit Settings projektu D-Core-Communicator — replId lub dev URL",   href: null,                    who: "User",   urgency: "LOW" },
  { n: 9, label: "Dev URL dla Core Track",        detail: "Z Replit Settings projektu Core-Track — replId lub dev URL",            href: null,                    who: "User",   urgency: "LOW" },
];

const URGENCY_CLS: Record<string, string> = {
  HIGH: "bg-red-900/40 text-red-400 border-red-700/40",
  MED:  "bg-amber-900/40 text-amber-300 border-amber-700/40",
  LOW:  "bg-slate-700/40 text-slate-400 border-slate-600/40",
};

export default function EcosystemAuditPage() {
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [showInventory, setShowInventory] = useState(true);

  const done    = PROJECTS.filter(p => p.status === "ZROBIONE").length;
  const partial = PROJECTS.filter(p => p.status === "CZESCIOWO").length;
  const archive = PROJECTS.filter(p => p.status === "DO_ARCHIWUM" || p.status === "TYLKO_REFERENCJA").length;
  const pending = PROJECTS.filter(p => p.status === "NIE_ZROBIONE").length;
  const blocked = PROJECTS.filter(p => p.userBlocked.length > 0).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-[#c9a84c]" />
            Ecosystem Audit
          </h1>
          <p className="text-sm text-slate-400 mt-1">Pełny status konsolidacji D-Core — co zintegrowane, co do archiwum, co blokuje użytkownik</p>
        </div>
        <Link href="/ecosystem">
          <Button variant="outline" size="sm" className="border-[#1e293b] text-slate-300 hover:text-white text-xs">
            <Layers className="w-3.5 h-3.5 mr-1.5" /> Ecosystem Hub
          </Button>
        </Link>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {[
          { label: "Zrobione",     count: done,    cls: "text-green-400",  border: "border-green-800/30" },
          { label: "Częściowo",    count: partial,  cls: "text-amber-300",  border: "border-amber-800/30" },
          { label: "Do archiwum",  count: archive,  cls: "text-slate-400",  border: "border-slate-600/30" },
          { label: "Nie zrobione", count: pending,  cls: "text-red-400",    border: "border-red-800/30" },
          { label: "Blokada user", count: blocked,  cls: "text-orange-300", border: "border-orange-800/30" },
        ].map(s => (
          <Card key={s.label} className={`bg-[#0f1f3d] border ${s.border}`}>
            <CardContent className="p-3 text-center">
              <p className={`text-2xl font-bold ${s.cls}`}>{s.count}</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-0.5">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Badge legend */}
      <Card className="bg-[#071018] border-[#c9a84c]/20">
        <CardContent className="p-3">
          <p className="text-[9px] text-slate-600 uppercase tracking-widest font-semibold mb-2">Legenda statusów</p>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status="ZROBIONE"         label="ZROBIONE" />
            <StatusBadge status="CZESCIOWO"        label="CZĘŚCIOWO" />
            <StatusBadge status="NIE_ZROBIONE"     label="NIE ZROBIONE / NIE ZAUDYTOWANY" />
            <StatusBadge status="DO_ARCHIWUM"      label="DO ARCHIWUM" />
            <StatusBadge status="TYLKO_REFERENCJA" label="TYLKO REFERENCJA" />
            <StatusBadge status="BLOKADA"          label="BLOKADA UŻYTKOWNIKA" />
          </div>
        </CardContent>
      </Card>

      {/* All projects */}
      <div>
        <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-3">
          Wszystkie projekty — pełny audyt ({PROJECTS.length} projektów)
        </h2>
        <div className="space-y-2">
          {PROJECTS.map(proj => {
            const expanded = expandedProject === proj.name;
            return (
              <Card key={proj.name} className={`bg-[#0f1f3d] border ${proj.status === "ZROBIONE" ? "border-green-800/20" : proj.status === "CZESCIOWO" ? "border-amber-800/20" : proj.status === "NIE_ZROBIONE" ? "border-red-800/20" : "border-[#1e293b]"}`}>
                <div
                  className="w-full text-left cursor-pointer select-none"
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpandedProject(expanded ? null : proj.name)}
                  onKeyDown={e => e.key === "Enter" && setExpandedProject(expanded ? null : proj.name)}
                >
                  <CardHeader className="pb-2 pt-3 px-4">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${proj.status === "ZROBIONE" ? "bg-green-900/40" : proj.status === "CZESCIOWO" ? "bg-amber-900/30" : proj.status === "NIE_ZROBIONE" ? "bg-red-900/30" : "bg-slate-700/30"}`}>
                        <proj.icon className={`w-3.5 h-3.5 ${proj.status === "ZROBIONE" ? "text-green-400" : proj.status === "CZESCIOWO" ? "text-amber-400" : proj.status === "NIE_ZROBIONE" ? "text-red-400" : "text-slate-400"}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-white font-semibold text-sm">{proj.name}</span>
                          <StatusBadge status={proj.status} label={proj.statusLabel} />
                          {proj.userBlocked.length > 0 && <StatusBadge status="BLOKADA" label="BLOKADA" />}
                          {proj.canArchive && <StatusBadge status="DO_ARCHIWUM" label="ARCHIWIZUJ" />}
                        </div>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">{proj.sourceType}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {proj.replSlug && (
                          <a href={`https://replit.com/@damianos1978/${proj.replSlug}`} target="_blank" rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}>
                            <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] text-slate-500 hover:text-white">
                              <ExternalLink className="w-3 h-3" />
                            </Button>
                          </a>
                        )}
                        {expanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                      </div>
                    </div>
                  </CardHeader>
                </div>

                {expanded && (
                  <CardContent className="px-4 pb-4 pt-0 space-y-3 border-t border-[#1e293b] mt-2">
                    {/* Decision */}
                    <div className="bg-[#0a1628] rounded-lg px-3 py-2">
                      <p className="text-[9px] text-slate-600 uppercase font-semibold tracking-wider mb-0.5">Decyzja</p>
                      <p className="text-xs text-white">{proj.decision}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Integrated */}
                      {proj.integrated.length > 0 && (
                        <div>
                          <p className="text-[9px] text-green-500 uppercase font-semibold tracking-wider mb-1.5 flex items-center gap-1">
                            <CheckCircle2 className="w-2.5 h-2.5" /> Zintegrowane z Hub
                          </p>
                          <ul className="space-y-1">
                            {proj.integrated.map(item => (
                              <li key={item} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                                <span className="text-green-500 mt-0.5 shrink-0">✓</span> {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Not useful / Reference */}
                      <div className="space-y-3">
                        {proj.notUseful.length > 0 && (
                          <div>
                            <p className="text-[9px] text-red-500 uppercase font-semibold tracking-wider mb-1.5 flex items-center gap-1">
                              <XCircle className="w-2.5 h-2.5" /> Nie zintegrowano (nieprzydatne)
                            </p>
                            <ul className="space-y-1">
                              {proj.notUseful.map(item => (
                                <li key={item} className="text-[11px] text-slate-400 flex items-start gap-1.5">
                                  <span className="text-red-500 mt-0.5 shrink-0">✗</span> {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {proj.reference.length > 0 && (
                          <div>
                            <p className="text-[9px] text-blue-400 uppercase font-semibold tracking-wider mb-1.5 flex items-center gap-1">
                              <BookOpen className="w-2.5 h-2.5" /> Tylko referencja / wzorzec
                            </p>
                            <ul className="space-y-1">
                              {proj.reference.map(item => (
                                <li key={item} className="text-[11px] text-slate-400 flex items-start gap-1.5">
                                  <span className="text-blue-400 mt-0.5 shrink-0">◦</span> {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {proj.userBlocked.length > 0 && (
                          <div>
                            <p className="text-[9px] text-orange-400 uppercase font-semibold tracking-wider mb-1.5 flex items-center gap-1">
                              <Lock className="w-2.5 h-2.5" /> Blokada użytkownika
                            </p>
                            <ul className="space-y-1">
                              {proj.userBlocked.map(item => (
                                <li key={item} className="text-[11px] text-orange-300/80 flex items-start gap-1.5">
                                  <span className="text-orange-400 mt-0.5 shrink-0">⚠</span> {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>

                    {proj.canArchive && proj.archiveNote && (
                      <div className="flex items-start gap-2 bg-slate-800/30 border border-slate-700/30 rounded-lg px-3 py-2">
                        <Archive className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-slate-400"><strong className="text-slate-300">Archiwizacja:</strong> {proj.archiveNote}</p>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Integration Inventory */}
      <div>
        <button
          className="w-full flex items-center justify-between mb-3"
          onClick={() => setShowInventory(!showInventory)}
        >
          <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
            Co jest teraz w Hub — inventory zintegrowanych elementów
          </h2>
          {showInventory ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
        </button>
        {showInventory && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {INTEGRATION_INVENTORY.map(inv => (
              <div key={inv.source} className="bg-[#0f1f3d] border border-[#1e293b] rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-white text-xs font-semibold">{inv.source}</p>
                  <Badge className="text-[9px] bg-[#c9a84c]/10 text-[#c9a84c] border-[#c9a84c]/20">{inv.where}</Badge>
                </div>
                <ul className="space-y-1">
                  {inv.items.map(item => (
                    <li key={item} className="text-[10px] text-slate-400 flex items-start gap-1.5">
                      <span className="text-green-500 shrink-0 mt-0.5">✓</span> {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* User Tasks */}
      <Card className="bg-[#071018] border-[#c9a84c]/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base flex items-center gap-2">
            <User className="w-4 h-4 text-[#c9a84c]" /> Lista zadań użytkownika
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {USER_TASKS.map(task => (
            <div key={task.n} className="flex items-start gap-3 p-3 rounded-lg bg-[#0f1f3d] border border-[#1e293b]">
              <span className="w-5 h-5 rounded-full bg-[#c9a84c]/20 text-[#c9a84c] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {task.n}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <p className="text-white text-xs font-semibold">{task.label}</p>
                  <Badge className={`text-[9px] border ${URGENCY_CLS[task.urgency]}`}>{task.urgency}</Badge>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">{task.detail}</p>
              </div>
              {task.href && (
                <Link href={task.href}>
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] text-[#c9a84c] hover:text-[#e8c05c] shrink-0">
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </Link>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Reference Patterns */}
      <div>
        <h2 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-3">
          Wzorce referencyjne — D-Core Construction OS &amp; Shadow Admin Core
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { title: "Kanban Board Pattern",     desc: "Projekt → Kolumna statusu → Akcja → Następna kolumna. Hub Status Board realizuje ten wzorzec dla 7 statusów content pipeline.",        source: "D-Core Construction OS" },
            { title: "Inbox / Priority Queue",   desc: "Nowe elementy → Inbox → Ocena priorytetu → Kolejka pracy. Hub Planning Leads używa tego flow dla nowych leadów budowlanych.",         source: "D-Core Construction OS" },
            { title: "Command Queue Pattern",    desc: "Zadanie → Scheduler → Execute → Log. Hub Scheduler (60s loop) + Publish log realizuje ten wzorzec dla auto-publishingu.",             source: "D-Core Construction OS" },
            { title: "Admin Settings Structure", desc: "Grupowanie ustawień: Connections → Integrations → Brand → System. Hub Quick Setup + Brand Assets + SMTP Settings realizuje ten układ.", source: "Shadow Admin Core" },
            { title: "Core Settings Panel",      desc: "Jeden ekran z wszystkimi kluczowymi credentials i statusami. Hub Quick Setup łączy Meta + SMTP + Drive + Deployment w jednym miejscu.", source: "Shadow Admin Core" },
            { title: "Knowledge Entry Scoring",  desc: "Każdy wpis wiedzy ma completeness score + reliability label. Wzorzec do rozwinięcia w AI Hub jako 'quality of brand context'.",       source: "Shadow Admin OS" },
          ].map(ref => (
            <div key={ref.title} className="bg-[#0f1f3d] border border-blue-900/20 rounded-lg p-3 space-y-1.5">
              <div className="flex items-start gap-2">
                <BookOpen className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <p className="text-white text-xs font-semibold leading-tight">{ref.title}</p>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">{ref.desc}</p>
              <p className="text-[9px] text-blue-400/60 uppercase tracking-wider">Źródło: {ref.source}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Archive note */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-2">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <Info className="w-4 h-4 text-slate-400" /> Ograniczenia archiwizacji — ważna uwaga
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs text-slate-400 leading-relaxed">
          <p>
            <strong className="text-white">Replit nie może fizycznie przenosić, ukrywać ani usuwać projektów z pulpitu użytkownika</strong> przez aktualizację tej aplikacji.
            Hub może jedynie oznaczyć projekty jako zarchiwizowane w swoim wewnętrznym rejestrze.
          </p>
          <p>
            <strong className="text-slate-300">Aby fizycznie zarchiwizować projekt w Replit:</strong> Otwórz projekt w Replit → kliknij ⋯ (trzy kropki) obok nazwy → wybierz <em>Rename</em> i dodaj prefiks <code className="text-[#c9a84c] bg-[#0a1628] px-1 rounded">ARCHIVED_</code> → lub wybierz <em>Delete</em> jeśli jesteś pewien. Alternatywnie dodaj plik <code className="text-[#c9a84c] bg-[#0a1628] px-1 rounded">ARCHIVED.md</code> jako baner w projektach które chcesz oznaczyć ale nie usunąć.
          </p>
          <div className="flex items-start gap-2 bg-amber-900/10 border border-amber-700/20 rounded-lg px-3 py-2 mt-1">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-300/80">
              Projekty oznaczone w Hub jako DO ARCHIWUM mogą być bezpiecznie usunięte lub przemianowane. Upewnij się że wyekstrahowano wszystkie credentials/tokeny przed usunięciem (szczególnie z Account Connect jeśli istnieje).
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
