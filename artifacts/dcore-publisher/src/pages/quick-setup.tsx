import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import {
  Mail, Cloud, Globe, Share2, Building2, Eye, EyeOff,
  Copy, Check, Loader2, CheckCircle2, XCircle, AlertCircle,
  ChevronDown, ChevronUp, Zap, ExternalLink, Save, RefreshCw,
  LogOut, CheckCircle, Settings,
} from "lucide-react";
import { SiFacebook, SiInstagram } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");
const ORIGIN = typeof window !== "undefined" ? window.location.origin : "";
const WEBHOOK_URL = `${ORIGIN}${BASE}/api/leads/intake`;

const COMPANY = {
  email: "info@dcoreconstruction.co.uk",
  phone: "07538 001562",
  website: "https://dcoreconstruction.co.uk",
  name: "D-Core Construction Ltd",
};

type SectionKey = "smtp" | "drive" | "bridge" | "social" | "gbp";

interface MetaQuickStatus {
  status: string;
  configured: boolean;
  hasToken: boolean;
  hasPageId: boolean;
  hasInstagramId: boolean;
  appSecretSaved: boolean;
  tokenSaved: boolean;
  lastTested: string | null;
  tokenExpiry: string | null;
  pageInfo?: { name?: string };
  instagramInfo?: { username?: string };
  missingPermissions?: string[];
}

interface SmtpState {
  saved: boolean; connected: boolean; host: string | null;
  port: number; user: string | null; from: string | null; hasPass: boolean;
}
interface DriveState {
  saved: boolean; connected: boolean; authorized: boolean;
  clientId: string | null; hasSecret: boolean; folderId: string | null;
  redirectUri: string;
}

function statusBadge(connected: boolean, saved: boolean) {
  if (connected) return <Badge className="bg-green-900/40 text-green-400 border-green-700/40 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Connected</Badge>;
  if (saved) return <Badge className="bg-amber-900/40 text-amber-300 border-amber-700/40 flex items-center gap-1"><AlertCircle className="w-3 h-3" />Saved — test required</Badge>;
  return <Badge className="bg-red-900/40 text-red-400 border-red-700/40 flex items-center gap-1"><XCircle className="w-3 h-3" />Not configured</Badge>;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(text);
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  return (
    <Button size="sm" variant="outline" onClick={copy}
      className="border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/10 h-8 shrink-0 px-2">
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
    </Button>
  );
}

export default function QuickSetupPage() {
  const { toast } = useToast();

  const [open, setOpen] = useState<SectionKey>("smtp");
  const [smtp, setSmtp] = useState<SmtpState | null>(null);
  const [drive, setDrive] = useState<DriveState | null>(null);
  const [metaStatus, setMetaStatus] = useState<MetaQuickStatus | null>(null);
  const [bridgeStatus, setBridgeStatus] = useState<{ leadsReceived: number; testLeadsReceived: number; endpointHealthy: boolean; lastLeadAt: string | null } | null>(null);
  const [bridgeVerifying, setBridgeVerifying] = useState(false);
  const [loading, setLoading] = useState(true);

  // SMTP form
  const [sHost, setSHost] = useState("smtp.gmail.com");
  const [sPort, setSPort] = useState("587");
  const [sUser, setSUser] = useState(COMPANY.email);
  const [sPass, setSPass] = useState("");
  const [sFrom, setSFrom] = useState(COMPANY.email);
  const [sTestTo, setSTestTo] = useState(COMPANY.email);
  const [showPass, setShowPass] = useState(false);
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [smtpMsg, setSmtpMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Drive form
  const [dClientId, setDClientId] = useState("");
  const [dSecret, setDSecret] = useState("");
  const [dFolder, setDFolder] = useState("");
  const [showDSecret, setShowDSecret] = useState(false);
  const [driveSaving, setDriveSaving] = useState(false);
  const [driveTesting, setDriveTesting] = useState(false);
  const [driveMsg, setDriveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [driveFiles, setDriveFiles] = useState<{ id: string; name: string; mimeType: string }[]>([]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [smtpR, driveR, bridgeR, metaR] = await Promise.all([
        fetch(`${BASE}/api/smtp/config`).then(r => r.json()).catch(() => null),
        fetch(`${BASE}/api/gdrive/config`).then(r => r.json()).catch(() => null),
        fetch(`${BASE}/api/website-bridge/status`).then(r => r.json()).catch(() => null),
        fetch(`${BASE}/api/meta/status`).then(r => r.json()).catch(() => null),
      ]);
      if (metaR) setMetaStatus(metaR as MetaQuickStatus);
      if (smtpR) {
        setSmtp(smtpR as SmtpState);
        if ((smtpR as SmtpState).host) setSHost((smtpR as SmtpState).host!);
        if ((smtpR as SmtpState).port) setSPort(String((smtpR as SmtpState).port));
        if ((smtpR as SmtpState).user) { setSUser((smtpR as SmtpState).user!); setSTestTo((smtpR as SmtpState).user!); }
        if ((smtpR as SmtpState).from) setSFrom((smtpR as SmtpState).from!);
      }
      if (driveR) {
        setDrive(driveR as DriveState);
        if ((driveR as DriveState).clientId) setDClientId((driveR as DriveState).clientId!);
        if ((driveR as DriveState).folderId) setDFolder((driveR as DriveState).folderId!);
      }
      if (bridgeR) setBridgeStatus(bridgeR as typeof bridgeStatus);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Handle OAuth redirect return
    const params = new URLSearchParams(window.location.search);
    const oauthResult = params.get("oauth");
    const oauthMessage = params.get("message");
    if (oauthResult) {
      window.history.replaceState({}, "", window.location.pathname);
      if (oauthResult === "success") {
        toast({ title: "✓ Google authorized — run Test to confirm" });
        setOpen("drive");
      } else {
        toast({ title: "Google authorization failed", description: decodeURIComponent(oauthMessage ?? "Unknown error"), variant: "destructive" });
        setOpen("drive");
      }
    }
    void fetchAll();
  }, []);

  // ── SMTP ──
  const smtpSave = async () => {
    setSmtpSaving(true); setSmtpMsg(null);
    try {
      const body: Record<string, string | number> = { host: sHost, port: Number(sPort) || 587, user: sUser, from: sFrom || sUser };
      if (sPass.trim()) body.pass = sPass.trim();
      const r = await fetch(`${BASE}/api/smtp/config`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json() as { ok: boolean; message?: string; error?: string };
      setSmtpMsg({ ok: d.ok, text: d.ok ? (d.message ?? "Saved.") : (d.error ?? "Error.") });
      if (d.ok) { setSPass(""); await fetchAll(); }
    } catch { setSmtpMsg({ ok: false, text: "Network error." }); }
    finally { setSmtpSaving(false); }
  };

  const smtpTest = async () => {
    setSmtpTesting(true); setSmtpMsg(null);
    try {
      const r = await fetch(`${BASE}/api/smtp/test`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: sTestTo || sUser }) });
      const d = await r.json() as { ok: boolean; message?: string; error?: string };
      setSmtpMsg({ ok: d.ok, text: d.ok ? (d.message ?? "Test passed.") : (d.error ?? "Test failed.") });
      if (d.ok) await fetchAll();
    } catch { setSmtpMsg({ ok: false, text: "Network error." }); }
    finally { setSmtpTesting(false); }
  };

  // ── Drive ──
  const driveSave = async () => {
    setDriveSaving(true); setDriveMsg(null);
    try {
      const body: Record<string, string> = { clientId: dClientId };
      if (dSecret.trim()) body.clientSecret = dSecret.trim();
      if (dFolder.trim()) body.folderId = dFolder.trim();
      const r = await fetch(`${BASE}/api/gdrive/config`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json() as { ok: boolean; message?: string; error?: string };
      setDriveMsg({ ok: d.ok, text: d.ok ? (d.message ?? "Saved.") : (d.error ?? "Error.") });
      if (d.ok) { setDSecret(""); await fetchAll(); }
    } catch { setDriveMsg({ ok: false, text: "Network error." }); }
    finally { setDriveSaving(false); }
  };

  const driveTest = async () => {
    setDriveTesting(true); setDriveMsg(null);
    try {
      const r = await fetch(`${BASE}/api/gdrive/test`);
      const d = await r.json() as { ok: boolean; message?: string; error?: string; files?: typeof driveFiles; fileCount?: number; needsReauth?: boolean };
      if (d.ok) {
        setDriveFiles(d.files ?? []);
        setDriveMsg({ ok: true, text: `Connected — ${d.fileCount ?? 0} file(s) found` });
        await fetchAll();
      } else {
        setDriveMsg({ ok: false, text: d.message ?? d.error ?? "Test failed." });
        if (d.needsReauth) await fetchAll();
      }
    } catch { setDriveMsg({ ok: false, text: "Network error." }); }
    finally { setDriveTesting(false); }
  };

  const bridgeVerify = async () => {
    setBridgeVerifying(true);
    try {
      const r = await fetch(`${BASE}/api/website-bridge/status`);
      const d = await r.json() as typeof bridgeStatus;
      setBridgeStatus(d);
    } catch { /* silent */ }
    finally { setBridgeVerifying(false); }
  };

  const toggle = (key: SectionKey) => setOpen(prev => prev === key ? ("" as SectionKey) : key);

  const allConnected = smtp?.connected && drive?.connected;

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Quick Setup</h1>
          <p className="text-slate-400 text-sm">Connect all services in one place. Every field saves to the database — no Replit Secrets needed.</p>
        </div>
        {allConnected
          ? <Badge className="bg-green-900/40 text-green-400 border-green-700/40 px-3 py-1.5"><CheckCircle2 className="w-3.5 h-3.5 mr-1.5 inline" />All core services connected</Badge>
          : <Button size="sm" variant="ghost" onClick={() => void fetchAll()} disabled={loading} className="text-slate-400 hover:text-white text-xs">
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />Refresh all
            </Button>}
      </div>

      {/* ── SECTION 1: SMTP ── */}
      <Card className={`border ${smtp?.connected ? "border-green-700/30" : smtp?.saved ? "border-amber-700/30" : "border-[#1e293b]"} bg-[#0f1f3d]`}>
        <button className="w-full text-left" onClick={() => toggle("smtp")}>
          <div className="flex items-center gap-3 p-4">
            <div className="w-9 h-9 rounded-lg bg-[#0a1628] border border-[#1e293b] flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4 text-[#c9a84c]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">SMTP Email</p>
              <p className="text-xs text-slate-500">Send campaigns, notifications, test emails</p>
            </div>
            {loading ? <Loader2 className="w-4 h-4 animate-spin text-slate-600" /> : statusBadge(smtp?.connected ?? false, smtp?.saved ?? false)}
            {open === "smtp" ? <ChevronUp className="w-4 h-4 text-slate-500 ml-2 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 ml-2 shrink-0" />}
          </div>
        </button>

        {open === "smtp" && (
          <CardContent className="px-4 pb-5 pt-0 space-y-4 border-t border-[#1e293b]">
            <p className="text-[11px] text-slate-500 pt-3">
              Gmail: enable 2-Step Verification → App passwords → generate 16-char password → paste below.
              <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" className="text-[#c9a84c] hover:underline ml-1">Open App Passwords ↗</a>
            </p>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 space-y-1">
                <Label className="text-xs text-slate-400">SMTP Host</Label>
                <Input value={sHost} onChange={e => setSHost(e.target.value)} className="bg-[#0a1628] border-[#1e293b] text-white text-sm h-8" placeholder="smtp.gmail.com" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-slate-400">Port</Label>
                <Input value={sPort} onChange={e => setSPort(e.target.value)} type="number" className="bg-[#0a1628] border-[#1e293b] text-white text-sm h-8" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-slate-400">Email (username)</Label>
              <Input value={sUser} onChange={e => setSUser(e.target.value)} type="email" className="bg-[#0a1628] border-[#1e293b] text-white text-sm h-8" placeholder={COMPANY.email} />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-slate-400">
                App Password
                {smtp?.hasPass && !sPass && <span className="text-green-500 ml-2 font-normal">✓ saved — leave blank to keep</span>}
              </Label>
              <div className="relative">
                <Input value={sPass} onChange={e => setSPass(e.target.value)}
                  placeholder={smtp?.hasPass ? "•••••••••••••••• (keep existing)" : "16-character Gmail App Password"}
                  type={showPass ? "text" : "password"}
                  autoComplete="new-password"
                  className="bg-[#0a1628] border-[#1e293b] text-white text-sm h-8 pr-9" />
                <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300" tabIndex={-1}>
                  {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {smtpMsg && (
              <div className={`text-xs px-3 py-2 rounded-lg border flex items-center gap-1.5 ${smtpMsg.ok ? "bg-green-900/20 border-green-700/40 text-green-400" : "bg-red-900/20 border-red-700/40 text-red-400"}`}>
                {smtpMsg.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
                {smtpMsg.text}
              </div>
            )}

            <div className="flex gap-2 flex-wrap">
              <Button onClick={() => void smtpSave()} disabled={smtpSaving || (!sUser.trim() || (!sPass.trim() && !smtp?.hasPass))}
                className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-8">
                {smtpSaving ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />Saving…</> : <><Save className="w-3.5 h-3.5 mr-1" />Save</>}
              </Button>
              {smtp?.saved && (
                <div className="flex items-center gap-2 flex-1">
                  <Input value={sTestTo} onChange={e => setSTestTo(e.target.value)}
                    placeholder={`Send test to (default: ${COMPANY.email})`}
                    className="bg-[#0a1628] border-[#1e293b] text-white text-xs h-8 flex-1" />
                  <Button onClick={() => void smtpTest()} disabled={smtpTesting}
                    className="bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs h-8 shrink-0">
                    {smtpTesting ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />Testing…</> : <><Zap className="w-3.5 h-3.5 mr-1" />Test</>}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* ── SECTION 2: GOOGLE DRIVE ── */}
      <Card className={`border ${drive?.connected ? "border-green-700/30" : drive?.saved ? "border-amber-700/30" : "border-[#1e293b]"} bg-[#0f1f3d]`}>
        <button className="w-full text-left" onClick={() => toggle("drive")}>
          <div className="flex items-center gap-3 p-4">
            <div className="w-9 h-9 rounded-lg bg-[#0a1628] border border-[#1e293b] flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4 text-[#c9a84c]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">Google Drive</p>
              <p className="text-xs text-slate-500">Photo folder, content pipeline, file sync</p>
            </div>
            {loading ? <Loader2 className="w-4 h-4 animate-spin text-slate-600" /> : statusBadge(drive?.connected ?? false, drive?.saved ?? false)}
            {open === "drive" ? <ChevronUp className="w-4 h-4 text-slate-500 ml-2 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 ml-2 shrink-0" />}
          </div>
        </button>

        {open === "drive" && (
          <CardContent className="px-4 pb-5 pt-0 space-y-4 border-t border-[#1e293b]">
            {/* Redirect URI */}
            <div className="pt-3">
              <p className="text-xs font-semibold text-[#c9a84c] mb-1.5 flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5" /> Step 1 — copy this redirect URI into Google Cloud Console
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs text-white bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2 font-mono break-all">
                  {drive?.redirectUri ?? `${ORIGIN}${BASE}/api/gdrive/callback`}
                </code>
                <CopyButton text={drive?.redirectUri ?? `${ORIGIN}${BASE}/api/gdrive/callback`} />
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                GCP Console → APIs & Services → Credentials → your OAuth client → Authorised redirect URIs
                <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline ml-1">Open GCP ↗</a>
              </p>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-slate-400">Client ID</Label>
              <Input value={dClientId} onChange={e => setDClientId(e.target.value)}
                placeholder="123456789-abc.apps.googleusercontent.com"
                className="bg-[#0a1628] border-[#1e293b] text-white text-sm h-8 font-mono" />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-slate-400">
                Client Secret
                {drive?.hasSecret && !dSecret && <span className="text-green-500 ml-2 font-normal">✓ saved — leave blank to keep</span>}
              </Label>
              <div className="relative">
                <Input value={dSecret} onChange={e => setDSecret(e.target.value)}
                  placeholder={drive?.hasSecret ? "•••••••• (keep existing)" : "GOCSPX-…"}
                  type={showDSecret ? "text" : "password"}
                  autoComplete="new-password"
                  className="bg-[#0a1628] border-[#1e293b] text-white text-sm h-8 pr-9 font-mono" />
                <button type="button" onClick={() => setShowDSecret(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300" tabIndex={-1}>
                  {showDSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-slate-400">D-Core Content Folder ID <span className="text-slate-600">(optional — leave blank for Drive root)</span></Label>
              <div className="flex gap-2">
                <Input value={dFolder} onChange={e => setDFolder(e.target.value)}
                  placeholder="Paste folder ID from Drive URL: …/folders/THIS_PART"
                  className="bg-[#0a1628] border-[#1e293b] text-white text-sm h-8 font-mono flex-1" />
                {dFolder && <CopyButton text={dFolder} />}
              </div>
            </div>

            {driveMsg && (
              <div className={`text-xs px-3 py-2 rounded-lg border flex items-center gap-1.5 ${driveMsg.ok ? "bg-green-900/20 border-green-700/40 text-green-400" : "bg-red-900/20 border-red-700/40 text-red-400"}`}>
                {driveMsg.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
                {driveMsg.text}
              </div>
            )}

            <div className="flex gap-2 flex-wrap">
              <Button onClick={() => void driveSave()} disabled={driveSaving || (!dClientId.trim() && !drive?.saved) || (!dSecret.trim() && !drive?.hasSecret)}
                className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-8">
                {driveSaving ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />Saving…</> : <><Save className="w-3.5 h-3.5 mr-1" />Save Credentials</>}
              </Button>
              {drive?.saved && !drive.authorized && (
                <Button onClick={() => { window.location.href = `${BASE}/api/gdrive/auth`; }}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-8">
                  <ExternalLink className="w-3.5 h-3.5 mr-1" />Authorize Google Account
                </Button>
              )}
              {drive?.authorized && (
                <Button onClick={() => void driveTest()} disabled={driveTesting}
                  className="bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs h-8">
                  {driveTesting ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />Testing…</> : <><Zap className="w-3.5 h-3.5 mr-1" />Test Connection</>}
                </Button>
              )}
              {drive?.authorized && (
                <Button variant="ghost" size="sm" onClick={() => { window.location.href = `${BASE}/api/gdrive/auth`; }}
                  className="text-xs text-amber-400/70 hover:text-amber-400 h-8">
                  <LogOut className="w-3.5 h-3.5 mr-1" />Re-authorize
                </Button>
              )}
            </div>

            {driveFiles.length > 0 && (
              <div className="bg-[#0a1628] border border-[#1e293b] rounded-lg p-3 max-h-40 overflow-y-auto space-y-1">
                {driveFiles.slice(0, 12).map(f => (
                  <p key={f.id} className="text-xs text-slate-400 truncate">📄 {f.name}</p>
                ))}
                {driveFiles.length > 12 && <p className="text-xs text-slate-600">…and {driveFiles.length - 12} more</p>}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* ── SECTION 3: WEBSITE BRIDGE / LEAD INTAKE ── */}
      <Card className={`border ${
        (bridgeStatus?.leadsReceived ?? 0) > 0 ? "border-green-700/30"
        : (bridgeStatus?.testLeadsReceived ?? 0) > 0 ? "border-amber-700/30"
        : "border-[#1e293b]"
      } bg-[#0f1f3d]`}>
        <button className="w-full text-left" onClick={() => toggle("bridge")}>
          <div className="flex items-center gap-3 p-4">
            <div className="w-9 h-9 rounded-lg bg-[#0a1628] border border-[#1e293b] flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4 text-[#c9a84c]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">Website Bridge — 123 Reg Lead Intake</p>
              <p className="text-xs text-slate-500">Capture form leads from dcoreconstruction.co.uk into CRM</p>
            </div>
            {loading
              ? <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
              : (bridgeStatus?.leadsReceived ?? 0) > 0
                ? <Badge className="bg-green-900/40 text-green-400 border-green-700/40 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />{bridgeStatus!.leadsReceived} real lead(s) in CRM</Badge>
                : (bridgeStatus?.testLeadsReceived ?? 0) > 0
                  ? <Badge className="bg-amber-900/40 text-amber-300 border-amber-700/40 flex items-center gap-1"><AlertCircle className="w-3 h-3" />Endpoint live — no real leads yet</Badge>
                  : <Badge className="bg-blue-900/40 text-blue-300 border-blue-700/40 flex items-center gap-1"><AlertCircle className="w-3 h-3" />Snippet not on website yet</Badge>}
            {open === "bridge" ? <ChevronUp className="w-4 h-4 text-slate-500 ml-2 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 ml-2 shrink-0" />}
          </div>
        </button>

        {open === "bridge" && (
          <CardContent className="px-4 pb-5 pt-0 space-y-4 border-t border-[#1e293b]">
            <p className="text-xs text-slate-500 pt-3">
              The webhook endpoint is live. Add this one-line snippet to your 123 Reg website contact form to send leads directly to the CRM — no login, no plugin needed.
            </p>

            <div>
              <p className="text-xs font-semibold text-[#c9a84c] mb-1.5 flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5" /> Your webhook URL (live now)
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs text-white bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2 font-mono break-all">{WEBHOOK_URL}</code>
                <CopyButton text={WEBHOOK_URL} />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 mb-1.5">Paste this into your 123 Reg form's custom code / footer HTML:</p>
              <div className="relative">
                <pre className="text-[11px] text-blue-300 bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-3 overflow-x-auto whitespace-pre-wrap break-all font-mono leading-relaxed">
{`<script>
document.querySelector('form').addEventListener('submit', async function(e) {
  const fd = new FormData(e.target);
  await fetch("${WEBHOOK_URL}", {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({
      contactName: fd.get('name') || fd.get('full_name'),
      email: fd.get('email'),
      phone: fd.get('phone'),
      postcode: fd.get('postcode'),
      notes: fd.get('message'),
      source: "website",
      consent: true
    })
  });
});
</script>`}
                </pre>
                <div className="absolute top-2 right-2">
                  <CopyButton text={`<script>\ndocument.querySelector('form').addEventListener('submit', async function(e) {\n  const fd = new FormData(e.target);\n  await fetch("${WEBHOOK_URL}", {\n    method: "POST",\n    headers: {"Content-Type":"application/json"},\n    body: JSON.stringify({\n      contactName: fd.get('name') || fd.get('full_name'),\n      email: fd.get('email'),\n      phone: fd.get('phone'),\n      postcode: fd.get('postcode'),\n      notes: fd.get('message'),\n      source: "website",\n      consent: true\n    })\n  });\n});\n</script>`} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#071018] border border-[#1e293b] rounded-lg p-3">
                <p className="text-slate-400 font-semibold mb-1">What it does</p>
                <ul className="space-y-1 text-slate-500">
                  <li>✓ Captures name, email, phone, postcode</li>
                  <li>✓ Saves to CRM with date & consent flag</li>
                  <li>✓ Appears in Contacts & CRM instantly</li>
                  <li>✓ Triggers email campaigns if SMTP set</li>
                </ul>
              </div>
              <div className="bg-[#071018] border border-[#1e293b] rounded-lg p-3">
                <p className="text-slate-400 font-semibold mb-1">123 Reg — where to add</p>
                <ol className="space-y-1 text-slate-500 list-decimal list-inside">
                  <li>Login to 123 Reg → Website Builder</li>
                  <li>Edit page with contact form</li>
                  <li>Add HTML widget / custom code block</li>
                  <li>Paste the script above → Save & Publish</li>
                </ol>
              </div>
            </div>

            {/* Preflight check */}
            <div className="flex items-center gap-3 flex-wrap pt-1">
              <Button onClick={() => void bridgeVerify()} disabled={bridgeVerifying} size="sm"
                className="bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs h-8">
                {bridgeVerifying
                  ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />Checking…</>
                  : <><Zap className="w-3.5 h-3.5 mr-1" />Verify endpoint</>}
              </Button>
              {bridgeStatus && (
                <span className={`text-xs flex items-center gap-1.5 ${
                  bridgeStatus.leadsReceived > 0 ? "text-green-400"
                  : bridgeStatus.testLeadsReceived > 0 ? "text-amber-400"
                  : "text-slate-500"
                }`}>
                  {bridgeStatus.endpointHealthy
                    ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    : <XCircle className="w-3.5 h-3.5 shrink-0" />}
                  {bridgeStatus.leadsReceived > 0
                    ? `${bridgeStatus.leadsReceived} real website lead(s) in CRM`
                    : bridgeStatus.testLeadsReceived > 0
                    ? `${bridgeStatus.testLeadsReceived} test lead(s) in DB — endpoint is live, awaiting real website submit`
                    : "Endpoint healthy — no leads yet (snippet not installed on website)"}
                  {bridgeStatus.lastLeadAt && ` · Last: ${new Date(bridgeStatus.lastLeadAt).toLocaleDateString("en-GB")}`}
                </span>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* ── SECTION 4: SOCIAL MEDIA ── */}
      <Card className={`border bg-[#0f1f3d] ${
        metaStatus?.status === "ready_for_publishing" ? "border-green-700/30" :
        metaStatus?.configured ? "border-amber-700/30" : "border-[#1e293b]"
      }`}>
        <button className="w-full text-left" onClick={() => toggle("social")}>
          <div className="flex items-center gap-3 p-4">
            <div className="w-9 h-9 rounded-lg bg-[#0a1628] border border-[#1e293b] flex items-center justify-center shrink-0">
              <Share2 className={`w-4 h-4 ${metaStatus?.status === "ready_for_publishing" ? "text-green-400" : metaStatus?.configured ? "text-amber-400" : "text-slate-500"}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">Social Media Publishing</p>
              <p className="text-xs text-slate-500">Facebook · Instagram · LinkedIn · Pinterest · YouTube</p>
            </div>
            {loading ? <Loader2 className="w-4 h-4 animate-spin text-slate-600" /> : (
              metaStatus?.status === "ready_for_publishing"
                ? <Badge className="bg-amber-900/40 text-amber-300 border-amber-700/40 flex items-center gap-1"><AlertCircle className="w-3 h-3" />Credentials only — publish not built</Badge>
                : metaStatus?.status === "requires_api_approval"
                  ? <Badge className="bg-orange-900/40 text-orange-400 border-orange-700/40 flex items-center gap-1"><AlertCircle className="w-3 h-3" />Missing permissions</Badge>
                  : metaStatus?.configured
                    ? <Badge className="bg-amber-900/40 text-amber-300 border-amber-700/40 flex items-center gap-1"><AlertCircle className="w-3 h-3" />Saved — test required</Badge>
                    : <Badge className="bg-slate-700/40 text-slate-400 border-slate-600/40 text-[10px]">API credentials needed</Badge>
            )}
            {open === "social" ? <ChevronUp className="w-4 h-4 text-slate-500 ml-2 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 ml-2 shrink-0" />}
          </div>
        </button>

        {open === "social" && (
          <CardContent className="px-4 pb-5 pt-0 border-t border-[#1e293b]">

            {/* Meta / Facebook / Instagram — live status */}
            <div className="pt-3 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">Meta (Facebook + Instagram)</p>
                <Link href="/meta-connect">
                  <Button size="sm" className="bg-[#c9a84c]/10 border border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/20 h-7 text-xs">
                    <Settings className="w-3 h-3 mr-1.5" /> Configure Meta API
                  </Button>
                </Link>
              </div>

              {/* Account tiles */}
              <div className="grid grid-cols-2 gap-2">
                <div className={`flex items-center gap-2 rounded-lg px-2.5 py-2 border ${metaStatus?.pageInfo?.name ? "bg-green-900/10 border-green-800/30" : "bg-[#0a1628] border-[#1e293b]"}`}>
                  <SiFacebook className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-slate-300 text-xs truncate">{metaStatus?.pageInfo?.name ?? "DCore Construction"}</p>
                    <p className="text-slate-600 text-[10px]">{metaStatus?.pageInfo?.name ? "✓ Page verified" : "In Meta Business Suite"}</p>
                  </div>
                </div>
                <div className={`flex items-center gap-2 rounded-lg px-2.5 py-2 border ${metaStatus?.instagramInfo?.username ? "bg-green-900/10 border-green-800/30" : "bg-[#0a1628] border-[#1e293b]"}`}>
                  <SiInstagram className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-slate-300 text-xs truncate">
                      {metaStatus?.instagramInfo?.username ? `@${metaStatus.instagramInfo.username}` : "@dcoreconstructionltd"}
                    </p>
                    <p className="text-slate-600 text-[10px]">{metaStatus?.instagramInfo?.username ? "✓ Account verified" : "In Meta Business Suite"}</p>
                  </div>
                </div>
              </div>

              {/* Status row */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "App ID", ok: metaStatus?.configured, val: metaStatus?.configured ? "Saved" : "Missing" },
                  { label: "Access Token", ok: metaStatus?.tokenSaved, val: metaStatus?.tokenSaved ? "Saved" : "Missing" },
                  { label: "Last Test", ok: !!(metaStatus?.lastTested), val: metaStatus?.lastTested ? new Date(metaStatus.lastTested).toLocaleDateString("en-GB") : "Never" },
                ].map(({ label, ok, val }) => (
                  <div key={label} className="bg-[#0a1628] border border-[#1e293b] rounded-lg p-2 text-center">
                    <p className={`text-xs font-semibold ${ok ? "text-green-400" : "text-slate-500"}`}>{ok ? "✓" : "✗"} {val}</p>
                    <p className="text-[10px] text-slate-600">{label}</p>
                  </div>
                ))}
              </div>

              {/* Missing permissions list */}
              {metaStatus?.missingPermissions && metaStatus.missingPermissions.length > 0 && (
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-orange-900/15 border border-orange-700/30">
                  <AlertCircle className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-orange-300 text-[10px] font-semibold mb-0.5">Missing permissions — request in Meta App Review:</p>
                    {metaStatus.missingPermissions.map(p => (
                      <code key={p} className="block text-orange-400/80 text-[10px] font-mono">{p}</code>
                    ))}
                  </div>
                </div>
              )}

              {/* Ready state — credentials tested, but publish not wired up */}
              {metaStatus?.status === "ready_for_publishing" && (
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-900/15 border border-amber-700/30">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-amber-300 text-xs font-semibold">Credentials valid &amp; tested</p>
                    <p className="text-amber-400/70 text-[10px] mt-0.5">Token, page, and Instagram are accessible. However, posting to the Facebook feed or Instagram is <strong>not yet implemented</strong> — the publish API (POST /feed, POST /media_publish) has not been built. Use the draft queue for manual review.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Other platforms */}
            <div className="mt-4 pt-3 border-t border-[#1e293b]">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-2">Other platforms — placeholder only, no backend code built</p>
              <div className="space-y-1.5">
                {[
                  { name: "LinkedIn", note: "No backend code. Placeholder UI only. Requires separate LinkedIn Developer App + OAuth + API review." },
                  { name: "Pinterest", note: "No backend code. Placeholder UI only. Requires Pinterest Developer App + OAuth + API review." },
                  { name: "YouTube", note: "No backend code. Placeholder UI only. Requires Google Cloud OAuth app + youtube.upload scope." },
                  { name: "WhatsApp", note: "Not in scope. Not implemented. No UI or backend exists." },
                ].map(p => (
                  <div key={p.name} className="flex items-start gap-2 bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2">
                    <span className="text-slate-600 text-[10px] font-bold mt-0.5 shrink-0">✗</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-500">{p.name}</p>
                      <p className="text-[10px] text-slate-700 mt-0.5">{p.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* ── SECTION 5: GOOGLE BUSINESS ── */}
      <Card className="border border-[#1e293b] bg-[#0f1f3d]">
        <button className="w-full text-left" onClick={() => toggle("gbp")}>
          <div className="flex items-center gap-3 p-4">
            <div className="w-9 h-9 rounded-lg bg-[#0a1628] border border-[#1e293b] flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-slate-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">Google Business Profile</p>
              <p className="text-xs text-slate-500">Post project updates to your GBP listing</p>
            </div>
            <Badge className="bg-slate-700/40 text-slate-500 border-slate-700/40 text-[10px]">Not implemented — placeholder only</Badge>
            {open === "gbp" ? <ChevronUp className="w-4 h-4 text-slate-500 ml-2 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 ml-2 shrink-0" />}
          </div>
        </button>

        {open === "gbp" && (
          <CardContent className="px-4 pb-5 pt-0 border-t border-[#1e293b]">
            <div className="flex items-start gap-2 p-3 rounded-lg bg-slate-800/30 border border-slate-700/30 mt-3 mb-3">
              <AlertCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-400 text-xs font-semibold">Placeholder only — no backend code exists</p>
                <p className="text-slate-600 text-[10px] mt-0.5">GBP content is included in every generated content pack, but direct posting via API is not implemented. This section is a reference for when backend work is added.</p>
              </div>
            </div>
            <div className="space-y-2">
              {[
                { step: "1", text: "Verify your listing at business.google.com", url: "https://business.google.com" },
                { step: "2", text: "Enable My Business API in Google Cloud Console", url: "https://console.cloud.google.com/apis/library/mybusiness.googleapis.com" },
                { step: "3", text: "Use the same OAuth client already set up for Google Drive — add GBP scope", url: null },
                { step: "4", text: "Build backend routes for GBP posting (Replit work required — not yet done)", url: null },
              ].map(s => (
                <div key={s.step} className="flex items-start gap-3 bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#1e293b] text-slate-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{s.step}</span>
                  <p className="text-xs text-slate-500 flex-1">{s.text}</p>
                  {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="text-[11px] text-blue-400 hover:underline shrink-0 flex items-center gap-0.5 mt-0.5">Open <ExternalLink className="w-3 h-3 ml-0.5" /></a>}
                </div>
              ))}
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
