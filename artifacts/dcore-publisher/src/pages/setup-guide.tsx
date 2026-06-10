import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen, Copy, Check, ExternalLink, ChevronDown, ChevronUp,
  AlertCircle, Info, ShieldCheck,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PUBLISHER_URL = "https://content-automation-hub.replit.app";
const DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1wNlXtRIkh9c8Vq2jtwMlXGkytiv_vT-U";
const REDIRECT_GOOGLE = `${PUBLISHER_URL}/api/auth/google/callback`;
const REDIRECT_LINKEDIN = `${PUBLISHER_URL}/api/auth/linkedin/callback`;
const REDIRECT_PINTEREST = `${PUBLISHER_URL}/api/auth/pinterest/callback`;

function readStatus(id: string): "connected" | "pending" | "not_connected" {
  try {
    const s = JSON.parse(localStorage.getItem("dcore_integration_states") ?? "{}");
    return s[id]?.status ?? "not_connected";
  } catch { return "not_connected"; }
}

function readDriveFolder(): string {
  try {
    const d = JSON.parse(localStorage.getItem("dcore_gdrive_config") ?? "{}");
    return d.folderUrl ?? d.sharedFolderUrl ?? "";
  } catch { return ""; }
}

function saveDriveFolder(url: string) {
  try {
    const d = JSON.parse(localStorage.getItem("dcore_gdrive_config") ?? "{}");
    localStorage.setItem("dcore_gdrive_config", JSON.stringify({ ...d, folderUrl: url }));
  } catch { /* ignore */ }
}

const STATUS_CONF = {
  connected:     { label: "Podłączone ✓",       dot: "bg-green-400",  badge: "bg-green-900/40 text-green-400 border-green-700/40" },
  pending:       { label: "W trakcie",           dot: "bg-amber-400",  badge: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  not_connected: { label: "Nie podłączone",      dot: "bg-slate-600",  badge: "bg-slate-800/60 text-slate-400 border-slate-600/40" },
};

const SERVICES_META = [
  { id: "smtp_gmail",       label: "SMTP / Email",               emoji: "📧" },
  { id: "drive_folder",     label: "Google Drive — URL folderu", emoji: "📁" },
  { id: "123reg_button",    label: "Przycisk na stronie 123 Reg",emoji: "🌐" },
  { id: "google_drive",     label: "Google Drive OAuth",         emoji: "🔑" },
  { id: "facebook",         label: "Facebook / Instagram",       emoji: "👥" },
  { id: "linkedin",         label: "LinkedIn",                   emoji: "💼" },
  { id: "pinterest",        label: "Pinterest",                  emoji: "📌" },
  { id: "youtube",          label: "YouTube",                    emoji: "▶️" },
  { id: "google_business",  label: "Google Business Profile",    emoji: "📍" },
];

function CopyButton({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button onClick={copy} className="shrink-0 text-slate-500 hover:text-slate-200 transition-colors flex items-center gap-1">
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
      {label && <span className="text-[10px]">{copied ? "Skopiowano!" : label}</span>}
    </button>
  );
}

function EnvRow({ name, value, secret }: { name: string; value?: string; secret?: boolean }) {
  return (
    <div className="flex items-center gap-2 bg-[#071018] rounded px-3 py-1.5">
      <code className="text-[10px] text-[#c9a84c] font-mono w-48 shrink-0">{name}</code>
      <span className="text-[10px] text-slate-600">=</span>
      <code className={`text-[10px] flex-1 truncate font-mono ${secret ? "text-slate-500 italic" : "text-slate-300"}`}>
        {secret ? "[tajny — nie udostępniaj]" : (value ?? "—")}
      </code>
      <CopyButton value={name} />
      {value && !secret && <CopyButton value={value} label="kopiuj wartość" />}
    </div>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <div className="flex items-start gap-2.5 text-sm text-slate-300">
      <span className="w-5 h-5 rounded-full bg-[#0f1f3d] border border-[#1e293b] text-[9px] font-bold text-slate-500 flex items-center justify-center shrink-0 mt-0.5">{n}</span>
      <span className="leading-relaxed">{text}</span>
    </div>
  );
}

function OpenBtn({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      <Button size="sm" variant="outline" className="border-[#1e293b] text-slate-300 hover:text-white text-xs h-7">
        <ExternalLink className="w-3 h-3 mr-1.5" /> {label}
      </Button>
    </a>
  );
}

function NotConnectedNote() {
  return (
    <div className="flex items-start gap-2 bg-amber-900/10 border border-amber-700/20 rounded-lg p-3">
      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
      <p className="text-[10px] text-amber-300">
        Status zmienia się na <strong>Podłączone ✓</strong> dopiero gdy klucze są zapisane w Replit Secrets <em>i</em> serwer zostanie zrestartowany.
        Nie zaznaczaj jako podłączone zanim nie sprawdzisz że działa.
      </p>
    </div>
  );
}

function SecretHint() {
  return (
    <div className="flex items-start gap-2 bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
      <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
      <p className="text-[10px] text-blue-300">
        <strong>Gdzie wpisać w Replit:</strong> Lewa szyna → ikona kłódki 🔒 → <em>Secrets</em> → <em>+ New Secret</em> → Key: [nazwa], Value: [wartość] → Save.
        Sekrety nie są widoczne w kodzie — tylko w środowisku serwera.
      </p>
    </div>
  );
}

export default function SetupGuidePage() {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState<string | null>("smtp_gmail");
  const [driveUrl, setDriveUrl] = useState(readDriveFolder);
  const [driveEditing, setDriveEditing] = useState(false);
  const [driveDraft, setDriveDraft] = useState("");
  const [copiedBlock, setCopiedBlock] = useState<string | null>(null);

  const copyBlock = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedBlock(id);
    setTimeout(() => setCopiedBlock(null), 2000);
    toast({ title: "Skopiowano do schowka" });
  };

  const saveDrive = () => {
    saveDriveFolder(driveDraft);
    setDriveUrl(driveDraft);
    setDriveEditing(false);
    toast({ title: "URL folderu zapisany" });
  };

  const toggle = (id: string) => setExpanded(prev => prev === id ? null : id);

  const smtpGmailBlock = `SMTP_HOST=smtp.gmail.com\nSMTP_PORT=587\nSMTP_USER=info@dcoreconstruction.co.uk\nSMTP_PASS=[16-znakowe hasło App Password z Google]`;
  const smtpBrevoBlock = `SMTP_HOST=smtp-relay.brevo.com\nSMTP_PORT=587\nSMTP_USER=[twój email Brevo]\nSMTP_PASS=[klucz SMTP z Brevo]`;
  const smtpMailgunBlock = `SMTP_HOST=smtp.mailgun.org\nSMTP_PORT=587\nSMTP_USER=postmaster@dcoreconstruction.co.uk\nSMTP_PASS=[hasło z Mailgun Credentials]`;
  const btnHtml = `<a href="${PUBLISHER_URL}/estimator" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#f97316;color:#fff;padding:12px 24px;border-radius:6px;font-weight:bold;text-decoration:none;font-size:15px;">Get Instant Estimate</a>`;
  const iframeHtml = `<iframe src="${PUBLISHER_URL}/estimator" width="100%" height="700" style="border:none;border-radius:8px;" title="D-Core Instant Estimate"></iframe>`;

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white mb-0.5 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-[#c9a84c]" />
          Jak podłączyć wszystko
        </h1>
        <p className="text-slate-400 text-sm">
          Pełne instrukcje krok po kroku dla każdej integracji. Kliknij sekcję, żeby rozwinąć.
        </p>
      </div>

      {/* Quick status bar */}
      <div className="flex flex-wrap gap-2">
        {SERVICES_META.map(s => {
          const st = s.id === "drive_folder"
            ? (driveUrl ? "connected" : "not_connected")
            : s.id === "123reg_button"
            ? (readStatus("website_bridge") as "connected" | "pending" | "not_connected")
            : readStatus(s.id);
          const conf = STATUS_CONF[st];
          return (
            <button key={s.id} onClick={() => toggle(s.id)}
              className="flex items-center gap-1.5 bg-[#0f1f3d] border border-[#1e293b] rounded-full px-2.5 py-1 text-[11px] text-slate-400 hover:text-white hover:border-[#c9a84c]/30 transition-colors">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${conf.dot}`} />
              {s.emoji} {s.label}
            </button>
          );
        })}
      </div>

      {/* ── SMTP / EMAIL ─────────────────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("smtp_gmail")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">📧</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">SMTP / Email</p>
                <p className="text-[10px] text-slate-500">Wysyłanie emaili kampanii i outreach</p>
              </div>
              <Badge className={`text-[10px] border ${STATUS_CONF[readStatus("smtp_gmail")].badge}`}>{STATUS_CONF[readStatus("smtp_gmail")].label}</Badge>
            </div>
            {expanded === "smtp_gmail" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "smtp_gmail" && (
          <CardContent className="pt-4 space-y-4">
            <SecretHint />
            <Tabs defaultValue="gmail">
              <TabsList className="w-full bg-[#0a1628] border border-[#1e293b]">
                <TabsTrigger value="gmail" className="flex-1 text-xs">Gmail App Password <span className="ml-1.5 text-[9px] bg-[#c9a84c]/20 text-[#c9a84c] px-1 rounded">Najłatwiejsze</span></TabsTrigger>
                <TabsTrigger value="brevo" className="flex-1 text-xs">Brevo (darmowe)</TabsTrigger>
                <TabsTrigger value="mailgun" className="flex-1 text-xs">Mailgun</TabsTrigger>
              </TabsList>

              <TabsContent value="gmail" className="mt-3 space-y-3">
                <p className="text-xs text-slate-400">Używa istniejącego konta Gmail info@dcoreconstruction.co.uk. Wymaga włączonej weryfikacji dwuetapowej (2FA).</p>
                <div className="space-y-2">
                  <Step n={1} text="Otwórz myaccount.google.com → zaloguj się jako info@dcoreconstruction.co.uk" />
                  <Step n={2} text='Security → How you sign in → 2-Step Verification → włącz (wymagane przed App Passwords)' />
                  <Step n={3} text='Po włączeniu 2FA: Security → App Passwords (znajdź w wyszukiwarce strony)' />
                  <Step n={4} text='Wybierz "Mail" lub wpisz własną nazwę np. "Replit" → Generate' />
                  <Step n={5} text='Skopiuj 16-znakowy kod (bez spacji) — pojawia się tylko raz, zanotuj od razu' />
                  <Step n={6} text='W Replit → 🔒 Secrets → dodaj cztery wartości poniżej' />
                </div>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold pt-1">Wartości do Replit Secrets:</p>
                <div className="space-y-1">
                  <EnvRow name="SMTP_HOST" value="smtp.gmail.com" />
                  <EnvRow name="SMTP_PORT" value="587" />
                  <EnvRow name="SMTP_USER" value="info@dcoreconstruction.co.uk" />
                  <EnvRow name="SMTP_PASS" secret />
                </div>
                <button onClick={() => copyBlock("gmail", smtpGmailBlock)}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-[#c9a84c]/30 text-[#c9a84c] text-xs hover:bg-[#c9a84c]/10 transition-colors">
                  {copiedBlock === "gmail" ? <><Check className="w-3 h-3" /> Skopiowano!</> : <><Copy className="w-3 h-3" /> Kopiuj wszystkie 4 wartości jako blok</>}
                </button>
                <div className="flex gap-2 flex-wrap">
                  <OpenBtn href="https://myaccount.google.com/apppasswords" label="App Passwords → Google" />
                  <OpenBtn href="https://myaccount.google.com/security" label="Google Security" />
                </div>
                <NotConnectedNote />
              </TabsContent>

              <TabsContent value="brevo" className="mt-3 space-y-3">
                <p className="text-xs text-slate-400">Brevo (dawniej Sendinblue) oferuje darmowy plan do 300 emaili dziennie. Nie wymaga weryfikacji domeny na start.</p>
                <div className="space-y-2">
                  <Step n={1} text="Otwórz brevo.com → Sign up (darmowe konto, nie wymagana karta kredytowa)" />
                  <Step n={2} text="Zaloguj → prawy górny róg → kliknij swoją nazwę → SMTP & API" />
                  <Step n={3} text='Zakładka SMTP → Generate a new SMTP Key → skopiuj klucz (długi ciąg znaków)' />
                  <Step n={4} text="W Replit → 🔒 Secrets → dodaj cztery wartości poniżej" />
                </div>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold pt-1">Wartości do Replit Secrets:</p>
                <div className="space-y-1">
                  <EnvRow name="SMTP_HOST" value="smtp-relay.brevo.com" />
                  <EnvRow name="SMTP_PORT" value="587" />
                  <EnvRow name="SMTP_USER" value="[twój email rejestracji Brevo]" />
                  <EnvRow name="SMTP_PASS" secret />
                </div>
                <button onClick={() => copyBlock("brevo", smtpBrevoBlock)}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-[#c9a84c]/30 text-[#c9a84c] text-xs hover:bg-[#c9a84c]/10 transition-colors">
                  {copiedBlock === "brevo" ? <><Check className="w-3 h-3" /> Skopiowano!</> : <><Copy className="w-3 h-3" /> Kopiuj wszystkie 4 wartości jako blok</>}
                </button>
                <div className="flex gap-2 flex-wrap">
                  <OpenBtn href="https://app.brevo.com/settings/keys/smtp" label="Brevo → SMTP Keys" />
                </div>
                <NotConnectedNote />
              </TabsContent>

              <TabsContent value="mailgun" className="mt-3 space-y-3">
                <p className="text-xs text-slate-400">Mailgun wymaga weryfikacji domeny dcoreconstruction.co.uk przez dodanie rekordów DNS w 123 Reg. Bardziej zaawansowane niż Gmail.</p>
                <div className="space-y-2">
                  <Step n={1} text="mailgun.com → Sign up → zaloguj" />
                  <Step n={2} text="Sending → Domains → Add New Domain: dcoreconstruction.co.uk" />
                  <Step n={3} text="Skopiuj rekordy DNS (TXT i MX) podane przez Mailgun → wpisz je w 123 Reg → Manage → DNS" />
                  <Step n={4} text="Poczekaj do 48h na propagację → Verify DNS w Mailgun" />
                  <Step n={5} text="Sending → Domains → dcoreconstruction.co.uk → SMTP Credentials → skopiuj login i hasło" />
                  <Step n={6} text="W Replit → 🔒 Secrets → dodaj cztery wartości poniżej" />
                </div>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold pt-1">Wartości do Replit Secrets:</p>
                <div className="space-y-1">
                  <EnvRow name="SMTP_HOST" value="smtp.mailgun.org" />
                  <EnvRow name="SMTP_PORT" value="587" />
                  <EnvRow name="SMTP_USER" value="postmaster@dcoreconstruction.co.uk" />
                  <EnvRow name="SMTP_PASS" secret />
                </div>
                <button onClick={() => copyBlock("mailgun", smtpMailgunBlock)}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-[#c9a84c]/30 text-[#c9a84c] text-xs hover:bg-[#c9a84c]/10 transition-colors">
                  {copiedBlock === "mailgun" ? <><Check className="w-3 h-3" /> Skopiowano!</> : <><Copy className="w-3 h-3" /> Kopiuj wszystkie 4 wartości jako blok</>}
                </button>
                <div className="flex gap-2 flex-wrap">
                  <OpenBtn href="https://app.mailgun.com" label="Mailgun Dashboard" />
                </div>
                <NotConnectedNote />
              </TabsContent>
            </Tabs>
          </CardContent>
        )}
      </Card>

      {/* ── GOOGLE DRIVE — URL ───────────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("drive_folder")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">📁</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">Google Drive — URL folderu</p>
                <p className="text-[10px] text-slate-500">Główny folder D-Core Content widoczny w Command Centre</p>
              </div>
              <Badge className={`text-[10px] border ${driveUrl ? STATUS_CONF.connected.badge : STATUS_CONF.not_connected.badge}`}>
                {driveUrl ? "URL zapisany ✓" : "URL nie wpisany"}
              </Badge>
            </div>
            {expanded === "drive_folder" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "drive_folder" && (
          <CardContent className="pt-4 space-y-4">
            <div className="bg-[#0a1628] border border-[#1e293b] rounded-lg p-3 space-y-2">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Znany folder D-Core Content</p>
              <div className="flex items-center gap-2">
                <code className="text-[10px] text-[#c9a84c] flex-1 bg-[#071018] rounded px-2 py-1.5 truncate">{DRIVE_FOLDER_URL}</code>
                <CopyButton value={DRIVE_FOLDER_URL} />
                <a href={DRIVE_FOLDER_URL} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-3.5 h-3.5 text-slate-500 hover:text-white" />
                </a>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-slate-400">Jak skopiować link do dowolnego folderu Drive:</p>
              <div className="space-y-1.5">
                <Step n={1} text="Otwórz drive.google.com → znajdź folder D-Core Content" />
                <Step n={2} text="Kliknij prawym przyciskiem na folder → Share → Copy link" />
                <Step n={3} text="Zmień uprawnienia na Viewer (lub zachowaj dla swojego konta)" />
                <Step n={4} text="Wklej link w polu poniżej → Save" />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Twój URL folderu</p>
              {driveEditing ? (
                <div className="flex gap-2">
                  <Input value={driveDraft} onChange={e => setDriveDraft(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="bg-[#0a1628] border-[#1e293b] text-white text-xs h-8 flex-1"
                    autoFocus
                    onKeyDown={e => { if (e.key === "Enter") saveDrive(); if (e.key === "Escape") setDriveEditing(false); }} />
                  <Button size="sm" onClick={saveDrive} className="bg-[#c9a84c] text-[#071018] hover:bg-[#a07830] h-8 text-xs font-bold">Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDriveEditing(false)} className="h-8 text-slate-400">Anuluj</Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  {driveUrl ? (
                    <code className="text-[10px] text-[#c9a84c] flex-1 bg-[#071018] rounded px-2 py-1.5 truncate">{driveUrl}</code>
                  ) : (
                    <span className="text-[10px] text-amber-400 flex-1 italic">Brak — wklej URL folderu</span>
                  )}
                  <Button size="sm" variant="outline" onClick={() => { setDriveDraft(driveUrl); setDriveEditing(true); }}
                    className="border-[#1e293b] text-slate-400 hover:text-white h-7 text-xs">
                    {driveUrl ? "Zmień" : "Wpisz"}
                  </Button>
                </div>
              )}
            </div>

            <div className="flex gap-2 flex-wrap">
              <OpenBtn href="https://drive.google.com" label="Otwórz Google Drive" />
              <OpenBtn href={DRIVE_FOLDER_URL} label="Otwórz folder D-Core Content" />
            </div>
            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
              <p className="text-[10px] text-blue-300"><Info className="w-3 h-3 inline mr-1" />Ten URL służy tylko do szybkiego dostępu z Command Centre. Automatyczna synchronizacja plików wymaga osobnego Google Drive OAuth (sekcja poniżej).</p>
            </div>
          </CardContent>
        )}
      </Card>

      {/* ── 123 REG BUTTON ───────────────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("123reg_button")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">🌐</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">Przycisk na stronie 123 Reg</p>
                <p className="text-[10px] text-slate-500">Dodaj Get Instant Estimate lub Request a Quote na dcoreconstruction.co.uk</p>
              </div>
            </div>
            {expanded === "123reg_button" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "123reg_button" && (
          <CardContent className="pt-4 space-y-4">
            <div className="bg-[#0a1628] border border-[#1e293b] rounded-lg p-3 space-y-1.5">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">URL Estimatora — wklej do ustawień przycisku 123 Reg</p>
              <div className="flex items-center gap-2">
                <code className="text-[10px] text-[#c9a84c] flex-1 bg-[#071018] rounded px-2 py-1.5">{PUBLISHER_URL}/estimator</code>
                <CopyButton value={`${PUBLISHER_URL}/estimator`} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Step n={1} text="Otwórz 123-reg.co.uk → zaloguj się na swoje konto" />
              <Step n={2} text="Manage → Website → Website Builder → Edit Website" />
              <Step n={3} text="W edytorze: wybierz stronę Home, Services lub Contact (górne menu stron)" />
              <Step n={4} text='Kliknij "+" (Dodaj element) → z listy wybierz "Button" (lub "HTML" dla zaawansowanego)' />
              <Step n={5} text='Dla Button: wpisz tekst "Get Instant Estimate" (lub "Request a Quote") → w polu Link wklej URL powyżej → Target: New Window' />
              <Step n={6} text="Dla HTML Widget: wklej jeden z bloków kodu poniżej bezpośrednio w pole edytora HTML" />
              <Step n={7} text='Kliknij Save (dyskietka) → następnie Publish (górny prawy róg) żeby zmiany były widoczne na żywo' />
              <Step n={8} text="Sprawdź stronę dcoreconstruction.co.uk — przycisk powinien być widoczny i otwierać formularz" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Opcja A — przycisk HTML (wklej w HTML Widget)</p>
                <div className="bg-[#071018] rounded px-3 py-2 text-[10px] text-slate-400 font-mono leading-relaxed break-all">{btnHtml}</div>
                <button onClick={() => copyBlock("btn", btnHtml)}
                  className="w-full flex items-center justify-center gap-2 py-1.5 rounded border border-[#c9a84c]/30 text-[#c9a84c] text-[10px] hover:bg-[#c9a84c]/10 transition-colors">
                  {copiedBlock === "btn" ? <><Check className="w-3 h-3" /> Skopiowano!</> : <><Copy className="w-3 h-3" /> Kopiuj HTML przycisku</>}
                </button>
              </div>
              <div className="space-y-1.5">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Opcja B — formularz iFrame (wbudowany na stronie)</p>
                <div className="bg-[#071018] rounded px-3 py-2 text-[10px] text-slate-400 font-mono leading-relaxed break-all">{iframeHtml}</div>
                <button onClick={() => copyBlock("iframe", iframeHtml)}
                  className="w-full flex items-center justify-center gap-2 py-1.5 rounded border border-[#c9a84c]/30 text-[#c9a84c] text-[10px] hover:bg-[#c9a84c]/10 transition-colors">
                  {copiedBlock === "iframe" ? <><Check className="w-3 h-3" /> Skopiowano!</> : <><Copy className="w-3 h-3" /> Kopiuj iFrame HTML</>}
                </button>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <OpenBtn href="https://www.123-reg.co.uk/control-panel/" label="Otwórz panel 123 Reg" />
              <OpenBtn href="https://dcoreconstruction.co.uk" label="Otwórz stronę" />
            </div>
            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
              <p className="text-[10px] text-blue-300"><Info className="w-3 h-3 inline mr-1" />123 Reg nie obsługuje webhooków — leady z formularzy 123 Reg trafiają tylko na email. Wpisz je ręcznie do CRM do czasu migracji na platformę z API.</p>
            </div>
          </CardContent>
        )}
      </Card>

      {/* ── GOOGLE DRIVE OAUTH ───────────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("google_drive")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">🔑</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">Google Drive OAuth</p>
                <p className="text-[10px] text-slate-500">Automatyczny import zdjęć z Drive. Używany też przez YouTube i Google Business.</p>
              </div>
              <Badge className={`text-[10px] border ${STATUS_CONF[readStatus("google_drive")].badge}`}>{STATUS_CONF[readStatus("google_drive")].label}</Badge>
            </div>
            {expanded === "google_drive" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "google_drive" && (
          <CardContent className="pt-4 space-y-4">
            <SecretHint />
            <div className="space-y-2">
              <p className="text-xs text-slate-400 font-medium">Część 1 — Utwórz projekt Google Cloud (jednorazowe)</p>
              <Step n={1} text="Otwórz console.cloud.google.com → zaloguj się na konto Google D-Core" />
              <Step n={2} text='Górny pasek → "Select a project" → New Project → Nazwa: "D-Core Command Centre" → Create' />
              <Step n={3} text='Navigation Menu (☰) → APIs & Services → Library → wyszukaj "Google Drive API" → Enable' />
              <Step n={4} text='APIs & Services → OAuth consent screen → External → wypełnij: App name: "D-Core Command Centre", email: info@dcoreconstruction.co.uk → Save and Continue → Save and Continue → Back to Dashboard' />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-slate-400 font-medium">Część 2 — Utwórz OAuth Client ID</p>
              <Step n={5} text='APIs & Services → Credentials → + Create Credentials → OAuth 2.0 Client ID → Application type: Web application → Name: "D-Core App"' />
              <Step n={6} text="Authorized redirect URIs → + Add URI → wklej adres poniżej → Create" />
              <div className="flex items-center gap-2 bg-[#071018] rounded px-3 py-1.5">
                <code className="text-[10px] text-[#c9a84c] flex-1">{REDIRECT_GOOGLE}</code>
                <CopyButton value={REDIRECT_GOOGLE} />
              </div>
              <Step n={7} text="Po utworzeniu: skopiuj Client ID i Client Secret → dodaj do Replit Secrets poniżej" />
            </div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Wartości do Replit Secrets:</p>
            <div className="space-y-1">
              <EnvRow name="GOOGLE_CLIENT_ID" />
              <EnvRow name="GOOGLE_CLIENT_SECRET" secret />
              <EnvRow name="GOOGLE_REFRESH_TOKEN" secret />
            </div>
            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
              <p className="text-[10px] text-blue-300"><Info className="w-3 h-3 inline mr-1" /><strong>GOOGLE_REFRESH_TOKEN</strong> uzyskasz po pierwszym zalogowaniu się przez OAuth flow w zakładce Google Drive w Command Centre. Po dodaniu Client ID i Client Secret zrestartuj serwer i otwórz Google Drive → Autoryzuj.</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <OpenBtn href="https://console.cloud.google.com" label="Google Cloud Console" />
              <OpenBtn href="https://console.cloud.google.com/apis/credentials" label="OAuth Credentials" />
            </div>
            <NotConnectedNote />
          </CardContent>
        )}
      </Card>

      {/* ── FACEBOOK / INSTAGRAM ─────────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("facebook")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">👥</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">Facebook / Instagram</p>
                <p className="text-[10px] text-slate-500">Automatyczne posty na stronę FB i konto IG D-Core Construction</p>
              </div>
              <Badge className={`text-[10px] border ${STATUS_CONF[readStatus("facebook")].badge}`}>{STATUS_CONF[readStatus("facebook")].label}</Badge>
            </div>
            {expanded === "facebook" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "facebook" && (
          <CardContent className="pt-4 space-y-4">
            <SecretHint />
            <div className="bg-amber-900/10 border border-amber-700/20 rounded-lg p-3">
              <p className="text-[10px] text-amber-300"><AlertCircle className="w-3 h-3 inline mr-1" /><strong>Wymagania wstępne:</strong> Konto Facebook z rolą Admin lub Editor na stronie D-Core Construction Ltd. Instagram Business account podpięte pod tę stronę Facebook (Instagram → Settings → Account → Linked Accounts).</p>
            </div>
            <div className="space-y-2">
              <Step n={1} text="Otwórz developers.facebook.com → My Apps → Create App → typ: Business → dalej" />
              <Step n={2} text='W panelu aplikacji: Add Product → "Facebook Login" → Set Up → Web → wpisz URL aplikacji' />
              <Step n={3} text="Tools → Graph API Explorer → wybierz swoją aplikację → Get User Access Token" />
              <Step n={4} text="Zaznacz uprawnienia: pages_manage_posts, pages_read_engagement, instagram_basic, instagram_content_publish → Generate" />
              <Step n={5} text="Po zalogowaniu kliknij Get Page Access Token → wybierz stronę D-Core Construction → skopiuj token" />
              <Step n={6} text="Pobierz Page ID: GET /me/accounts?access_token=[token] → skopiuj id strony D-Core" />
              <Step n={7} text="Pobierz Instagram ID: GET /[page-id]?fields=instagram_business_account&access_token=[token] → skopiuj id" />
              <Step n={8} text="Dodaj tokeny i ID do Replit Secrets poniżej" />
            </div>
            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
              <p className="text-[10px] text-blue-300"><Info className="w-3 h-3 inline mr-1" />User Access Token jest krótkotrwały (1h). Zamień go na długotrwały Page Access Token (60 dni): GET graph.facebook.com/oauth/access_token?grant_type=fb_exchange_token&client_id=[app_id]&client_secret=[secret]&fb_exchange_token=[token]</p>
            </div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Wartości do Replit Secrets:</p>
            <div className="space-y-1">
              <EnvRow name="FACEBOOK_PAGE_ID" />
              <EnvRow name="FACEBOOK_PAGE_ACCESS_TOKEN" secret />
              <EnvRow name="INSTAGRAM_BUSINESS_ACCOUNT_ID" />
            </div>
            <div className="flex gap-2 flex-wrap">
              <OpenBtn href="https://developers.facebook.com" label="Meta Developer Console" />
              <OpenBtn href="https://developers.facebook.com/tools/explorer" label="Graph API Explorer" />
              <OpenBtn href="https://business.facebook.com" label="Meta Business Suite" />
            </div>
            <NotConnectedNote />
          </CardContent>
        )}
      </Card>

      {/* ── LINKEDIN ─────────────────────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("linkedin")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">💼</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">LinkedIn Company Page</p>
                <p className="text-[10px] text-slate-500">Posty firmowe na stronę LinkedIn D-Core Construction</p>
              </div>
              <Badge className={`text-[10px] border ${STATUS_CONF[readStatus("linkedin")].badge}`}>{STATUS_CONF[readStatus("linkedin")].label}</Badge>
            </div>
            {expanded === "linkedin" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "linkedin" && (
          <CardContent className="pt-4 space-y-4">
            <SecretHint />
            <div className="space-y-2">
              <Step n={1} text="linkedin.com/developers → Create App → nazwa: D-Core Publisher → Company: D-Core Construction Ltd" />
              <Step n={2} text='Products zakładka → "Share on LinkedIn" → Request access. Poczekaj na zatwierdzenie (zazwyczaj natychmiastowe).' />
              <Step n={3} text="Auth zakładka → OAuth 2.0 settings → Authorized redirect URLs → + Add URL → wklej adres poniżej" />
              <div className="flex items-center gap-2 bg-[#071018] rounded px-3 py-1.5">
                <code className="text-[10px] text-[#c9a84c] flex-1">{REDIRECT_LINKEDIN}</code>
                <CopyButton value={REDIRECT_LINKEDIN} />
              </div>
              <Step n={4} text="Auth zakładka → skopiuj Application credentials: Client ID i Client Secret → Replit Secrets" />
              <Step n={5} text="OAuth 2.0 flow: wygeneruj access token przez zewnętrzne narzędzie (np. LinkedIn OAuth Tool) lub przez Integrations & Auth w Command Centre po dodaniu Client ID/Secret" />
              <Step n={6} text="Company URN: GET api.linkedin.com/v2/organizations?q=vanityName&vanityName=[slug-firmy] → skopiuj urn:li:organization:XXXXX" />
            </div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Wartości do Replit Secrets:</p>
            <div className="space-y-1">
              <EnvRow name="LINKEDIN_CLIENT_ID" />
              <EnvRow name="LINKEDIN_CLIENT_SECRET" secret />
              <EnvRow name="LINKEDIN_ACCESS_TOKEN" secret />
              <EnvRow name="LINKEDIN_COMPANY_URN" value="urn:li:organization:XXXXXXXX" />
            </div>
            <div className="bg-amber-900/10 border border-amber-700/20 rounded-lg p-3">
              <p className="text-[10px] text-amber-300"><AlertCircle className="w-3 h-3 inline mr-1" />LinkedIn Access Token wygasa po 60 dniach. Trzeba odnawiać — przechowuj też refresh token jeśli dostępny dla wybranego scope.</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <OpenBtn href="https://www.linkedin.com/developers/apps" label="LinkedIn Developer Apps" />
            </div>
            <NotConnectedNote />
          </CardContent>
        )}
      </Card>

      {/* ── PINTEREST ─────────────────────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("pinterest")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">📌</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">Pinterest Business</p>
                <p className="text-[10px] text-slate-500">Automatyczne piny zdjęć projektów D-Core</p>
              </div>
              <Badge className={`text-[10px] border ${STATUS_CONF[readStatus("pinterest")].badge}`}>{STATUS_CONF[readStatus("pinterest")].label}</Badge>
            </div>
            {expanded === "pinterest" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "pinterest" && (
          <CardContent className="pt-4 space-y-4">
            <SecretHint />
            <div className="space-y-2">
              <Step n={1} text="Załóż lub konwertuj konto Pinterest na Business: business.pinterest.com" />
              <Step n={2} text="developers.pinterest.com → My Apps → Connect App" />
              <Step n={3} text="Wypełnij dane aplikacji → Redirect URIs → wklej adres poniżej" />
              <div className="flex items-center gap-2 bg-[#071018] rounded px-3 py-1.5">
                <code className="text-[10px] text-[#c9a84c] flex-1">{REDIRECT_PINTEREST}</code>
                <CopyButton value={REDIRECT_PINTEREST} />
              </div>
              <Step n={4} text="Permissions: boards:write, pins:write, user_accounts:read → Save" />
              <Step n={5} text="Skopiuj App ID i App Secret → Replit Secrets" />
              <Step n={6} text="OAuth 2.0 flow → uzyskaj Access Token → Replit Secrets" />
              <Step n={7} text="GET api.pinterest.com/v5/boards → znajdź id tablicy D-Core → PINTEREST_BOARD_ID" />
            </div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Wartości do Replit Secrets:</p>
            <div className="space-y-1">
              <EnvRow name="PINTEREST_APP_ID" />
              <EnvRow name="PINTEREST_APP_SECRET" secret />
              <EnvRow name="PINTEREST_ACCESS_TOKEN" secret />
              <EnvRow name="PINTEREST_BOARD_ID" />
            </div>
            <div className="flex gap-2 flex-wrap">
              <OpenBtn href="https://developers.pinterest.com/apps/" label="Pinterest Developer Apps" />
              <OpenBtn href="https://business.pinterest.com" label="Pinterest Business Hub" />
            </div>
            <NotConnectedNote />
          </CardContent>
        )}
      </Card>

      {/* ── YOUTUBE ─────────────────────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("youtube")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">▶️</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">YouTube Channel</p>
                <p className="text-[10px] text-slate-500">Upload YouTube Shorts i filmów projektowych. Wymaga pliku video MP4.</p>
              </div>
              <Badge className={`text-[10px] border ${STATUS_CONF[readStatus("youtube")].badge}`}>{STATUS_CONF[readStatus("youtube")].label}</Badge>
            </div>
            {expanded === "youtube" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "youtube" && (
          <CardContent className="pt-4 space-y-4">
            <SecretHint />
            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
              <p className="text-[10px] text-blue-300"><Info className="w-3 h-3 inline mr-1" />YouTube korzysta z tego samego projektu Google Cloud co Google Drive. Jeśli już skonfigurowałeś Drive OAuth (sekcja powyżej), wykonaj tylko kroki 1–3 poniżej.</p>
            </div>
            <div className="space-y-2">
              <Step n={1} text="Ten sam projekt Google Cloud → APIs & Services → Library → YouTube Data API v3 → Enable" />
              <Step n={2} text="Te same OAuth 2.0 Credentials (lub utwórz nowe) z typem Web Application" />
              <Step n={3} text="W OAuth Consent Screen → Add or Remove Scopes → dodaj: https://www.googleapis.com/auth/youtube.upload" />
              <Step n={4} text="OAuth flow → uzyskaj Refresh Token z scope youtube.upload → Replit Secrets" />
              <Step n={5} text="YouTube Studio → Settings → Channel → Advanced settings → skopiuj Channel ID" />
            </div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Wartości do Replit Secrets:</p>
            <div className="space-y-1">
              <EnvRow name="YOUTUBE_CLIENT_ID" value="(ten sam co GOOGLE_CLIENT_ID)" />
              <EnvRow name="YOUTUBE_CLIENT_SECRET" secret />
              <EnvRow name="YOUTUBE_REFRESH_TOKEN" secret />
              <EnvRow name="YOUTUBE_CHANNEL_ID" />
            </div>
            <div className="bg-amber-900/10 border border-amber-700/20 rounded-lg p-3">
              <p className="text-[10px] text-amber-300"><AlertCircle className="w-3 h-3 inline mr-1" />YouTube wymaga faktycznego pliku video (MP4). Posty tekstowe ani zdjęcia nie mogą być uploadowane — kanał musi mieć wcześniej nagrany film.</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <OpenBtn href="https://console.cloud.google.com" label="Google Cloud Console" />
              <OpenBtn href="https://studio.youtube.com" label="YouTube Studio" />
            </div>
            <NotConnectedNote />
          </CardContent>
        )}
      </Card>

      {/* ── GOOGLE BUSINESS PROFILE ──────────────────────────────── */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0">
          <button className="w-full flex items-center justify-between py-1" onClick={() => toggle("google_business")}>
            <div className="flex items-center gap-3">
              <span className="text-xl">📍</span>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">Google Business Profile</p>
                <p className="text-[10px] text-slate-500">Posty i aktualizacje bezpośrednio na profil Google D-Core Construction</p>
              </div>
              <Badge className={`text-[10px] border ${STATUS_CONF[readStatus("google_business")].badge}`}>{STATUS_CONF[readStatus("google_business")].label}</Badge>
            </div>
            {expanded === "google_business" ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>
        </CardHeader>
        {expanded === "google_business" && (
          <CardContent className="pt-4 space-y-4">
            <SecretHint />
            <div className="bg-amber-900/10 border border-amber-700/20 rounded-lg p-3">
              <p className="text-[10px] text-amber-300"><AlertCircle className="w-3 h-3 inline mr-1" /><strong>Wymaganie wstępne:</strong> Profil D-Core Construction Ltd w Google Business musi być zweryfikowany przez Google (przesłana pocztą kartka z kodem lub weryfikacja telefoniczna). Bez weryfikacji API nie działa.</p>
            </div>
            <div className="space-y-2">
              <Step n={1} text="Ten sam projekt Google Cloud → APIs & Services → Library → wyszukaj Business Profile API → Enable (może wymagać aplikowania o dostęp)" />
              <Step n={2} text="Te same OAuth 2.0 Credentials co Drive — Business Profile API korzysta z tego samego Google OAuth" />
              <Step n={3} text="W OAuth Consent Screen → Add Scopes → dodaj: https://www.googleapis.com/auth/business.manage" />
              <Step n={4} text="OAuth flow z tym scope → uzyskaj Access i Refresh Token" />
              <Step n={5} text="Pobierz GBP Account ID: GET mybusinessaccountmanagement.googleapis.com/v1/accounts → skopiuj name (np. accounts/123456)" />
              <Step n={6} text="Pobierz Location ID: GET mybusinessbusinessinformation.googleapis.com/v1/accounts/[id]/locations → skopiuj name (np. locations/987654)" />
              <Step n={7} text="Wpisz Account ID i Location ID do Replit Secrets poniżej" />
            </div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Wartości do Replit Secrets:</p>
            <div className="space-y-1">
              <EnvRow name="GBP_ACCOUNT_ID" value="accounts/XXXXXXXXX" />
              <EnvRow name="GBP_LOCATION_ID" value="locations/XXXXXXXXX" />
            </div>
            <div className="flex gap-2 flex-wrap">
              <OpenBtn href="https://business.google.com" label="Google Business Profile" />
              <OpenBtn href="https://console.cloud.google.com" label="Google Cloud Console" />
            </div>
            <NotConnectedNote />
          </CardContent>
        )}
      </Card>

    </div>
  );
}
