import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Cloud, Copy, Check, ExternalLink, Eye, EyeOff, Save,
  Zap, Loader2, CheckCircle2, XCircle, AlertCircle, Info,
  FolderOpen, RefreshCw, Trash2, FileText, LogOut,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

interface GdriveConfig {
  saved: boolean;
  source: "database" | "env" | null;
  redirectUri: string;
  clientId: string | null;
  hasSecret: boolean;
  folderId: string | null;
  authorized: boolean;
  connected: boolean;
  authorizedAt: string | null;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
}

type Step = 1 | 2 | 3 | 4;

function stepFromConfig(cfg: GdriveConfig | null): Step {
  if (!cfg || !cfg.saved) return 1;
  if (!cfg.authorized) return 2;
  if (!cfg.connected) return 3;
  return 4;
}

export default function GoogleDrivePage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<GdriveConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeStep, setActiveStep] = useState<Step>(1);
  const [files, setFiles] = useState<DriveFile[]>([]);

  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [folderId, setFolderId] = useState("");
  const [folderInput, setFolderInput] = useState("");

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/gdrive/config`);
      const d = await r.json() as GdriveConfig;
      setConfig(d);
      if (d.clientId) setClientId(d.clientId);
      if (d.folderId) { setFolderId(d.folderId); setFolderInput(d.folderId); }
      const s = stepFromConfig(d);
      setActiveStep(s);
    } catch {
      setConfig(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthResult = params.get("oauth");
    const oauthMessage = params.get("message");
    if (oauthResult) window.history.replaceState({}, "", window.location.pathname);

    void fetchConfig().then(() => {
      if (oauthResult === "success") {
        toast({ title: "✓ Google account authorized", description: "Now run Test Connection to confirm access." });
        setActiveStep(3);
      } else if (oauthResult === "error") {
        toast({ title: "Authorization failed", description: decodeURIComponent(oauthMessage ?? "Unknown error"), variant: "destructive" });
        setActiveStep(2);
      }
    });
  }, []);

  const handleSaveCreds = async () => {
    setSaving(true);
    try {
      const body: Record<string, string> = { clientId };
      if (clientSecret.trim()) body.clientSecret = clientSecret.trim();
      if (folderId.trim()) body.folderId = folderId.trim();
      const r = await fetch(`${BASE}/api/gdrive/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json() as { ok: boolean; message?: string; error?: string };
      if (d.ok) {
        setClientSecret("");
        toast({ title: "Credentials saved", description: d.message });
        await fetchConfig();
        setActiveStep(2);
      } else {
        toast({ title: "Save failed", description: d.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleAuthorize = () => {
    window.location.href = `${BASE}/api/gdrive/auth`;
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const r = await fetch(`${BASE}/api/gdrive/test`);
      const d = await r.json() as { ok: boolean; error?: string; message?: string; files?: DriveFile[]; fileCount?: number; needsReauth?: boolean };
      if (d.ok) {
        setFiles(d.files ?? []);
        toast({ title: `✓ Connected — ${d.fileCount ?? 0} file(s) found in folder` });
        await fetchConfig();
        setActiveStep(4);
      } else if (d.needsReauth) {
        toast({ title: "Re-authorization needed", description: "Your token expired. Please authorize again.", variant: "destructive" });
        await fetchConfig();
        setActiveStep(2);
      } else {
        toast({ title: "Test failed", description: d.message ?? d.error ?? "Unknown error", variant: "destructive" });
        await fetchConfig();
      }
    } catch {
      toast({ title: "Network error during test", variant: "destructive" });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveFolder = async () => {
    setSavingFolder(true);
    try {
      const r = await fetch(`${BASE}/api/gdrive/folder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderId: folderInput.trim() }),
      });
      const d = await r.json() as { ok: boolean; message?: string; error?: string };
      if (d.ok) {
        setFolderId(folderInput.trim());
        toast({ title: "Folder saved", description: d.message });
        await fetchConfig();
      } else {
        toast({ title: "Error", description: d.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setSavingFolder(false);
    }
  };

  const handleRemove = async () => {
    if (!confirm("Remove all Google Drive credentials and disconnect? You will need to re-enter Client ID and Secret to reconnect.")) return;
    setRemoving(true);
    try {
      await fetch(`${BASE}/api/gdrive/config`, { method: "DELETE" });
      setClientId(""); setClientSecret(""); setFolderId(""); setFolderInput(""); setFiles([]);
      toast({ title: "Google Drive disconnected" });
      await fetchConfig();
      setActiveStep(1);
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setRemoving(false);
    }
  };

  const handleRevokeToken = async () => {
    if (!confirm("Revoke the current authorization token? You will need to authorize again but credentials are kept.")) return;
    try {
      await fetch(`${BASE}/api/gdrive/token`, { method: "DELETE" });
      toast({ title: "Token revoked. Credentials kept — authorize again to reconnect." });
      await fetchConfig();
      setActiveStep(2);
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    }
  };

  const copyText = (text: string, which: "uri" | "id") => {
    void navigator.clipboard.writeText(text);
    if (which === "uri") { setCopiedUri(true); setTimeout(() => setCopiedUri(false), 1800); }
    else { setCopiedId(true); setTimeout(() => setCopiedId(false), 1800); }
  };

  const canSave = clientId.trim() && (clientSecret.trim() || (config?.hasSecret ?? false));

  const STEPS = [
    { n: 1 as Step, label: "Credentials" },
    { n: 2 as Step, label: "Authorize" },
    { n: 3 as Step, label: "Test" },
    { n: 4 as Step, label: "Connected" },
  ];

  const completedStep = stepFromConfig(config);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-slate-400 text-sm pt-8">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Drive configuration…
      </div>
    );
  }

  const redirectUri = config?.redirectUri ?? "";

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Google Drive Connection</h1>
          <p className="text-slate-400 text-sm">Connect D-Core content folder in 4 steps — no Replit Secrets needed.</p>
        </div>
        {config?.connected ? (
          <Badge className="bg-green-900/40 text-green-400 border-green-700/40 flex items-center gap-1.5 px-3 py-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> Connected
          </Badge>
        ) : config?.authorized ? (
          <Badge className="bg-amber-900/40 text-amber-300 border-amber-700/40 flex items-center gap-1.5 px-3 py-1.5">
            <AlertCircle className="w-3.5 h-3.5" /> Authorized — Test required
          </Badge>
        ) : config?.saved ? (
          <Badge className="bg-blue-900/40 text-blue-300 border-blue-700/40 flex items-center gap-1.5 px-3 py-1.5">
            <Info className="w-3.5 h-3.5" /> Saved — Authorize required
          </Badge>
        ) : (
          <Badge className="bg-red-900/40 text-red-400 border-red-700/40 flex items-center gap-1.5 px-3 py-1.5">
            <XCircle className="w-3.5 h-3.5" /> Not Configured
          </Badge>
        )}
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-0">
        {STEPS.map((s, idx) => {
          const done = completedStep > s.n;
          const active = activeStep === s.n;
          return (
            <div key={s.n} className="flex items-center flex-1">
              <button
                onClick={() => (done || active || s.n <= completedStep) ? setActiveStep(s.n) : undefined}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors w-full
                  ${active ? "bg-[#c9a84c]/15 text-[#c9a84c] border border-[#c9a84c]/40"
                    : done ? "text-green-400 hover:text-green-300 cursor-pointer"
                    : "text-slate-600 cursor-default"}`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0
                  ${active ? "bg-[#c9a84c] text-[#071018]" : done ? "bg-green-700 text-white" : "bg-[#1e293b] text-slate-500"}`}>
                  {done ? <Check className="w-2.5 h-2.5" /> : s.n}
                </span>
                {s.label}
              </button>
              {idx < STEPS.length - 1 && <div className="w-4 h-px bg-[#1e293b] shrink-0" />}
            </div>
          );
        })}
      </div>

      {/* ───── STEP 1: CREDENTIALS ───── */}
      {activeStep === 1 && (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
              <Cloud className="w-4 h-4 text-[#c9a84c]" /> Step 1 — Google OAuth Credentials
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Redirect URI */}
            <div className="bg-[#071018] border border-[#c9a84c]/20 rounded-xl p-4">
              <p className="text-xs font-semibold text-[#c9a84c] mb-2 flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5" /> Copy this redirect URI into Google Cloud Console
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs text-white bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2.5 font-mono break-all">
                  {redirectUri || "Loading…"}
                </code>
                <Button size="sm" variant="outline"
                  onClick={() => redirectUri && copyText(redirectUri, "uri")}
                  className="border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/10 h-9 shrink-0">
                  {copiedUri ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
              </div>
              <p className="text-[11px] text-slate-600 mt-2">
                In Google Cloud Console → APIs & Services → Credentials → your OAuth client → Authorised redirect URIs → paste this exact URL
              </p>
            </div>

            {/* Client ID */}
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Client ID</Label>
              <Input
                value={clientId}
                onChange={e => setClientId(e.target.value)}
                placeholder="123456789-abc.apps.googleusercontent.com"
                className="bg-[#0a1628] border-[#1e293b] text-white text-sm font-mono"
              />
            </div>

            {/* Client Secret */}
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">
                Client Secret
                {config?.hasSecret && !clientSecret && (
                  <span className="ml-2 text-green-500 font-normal">✓ saved — leave blank to keep</span>
                )}
              </Label>
              <div className="relative">
                <Input
                  value={clientSecret}
                  onChange={e => setClientSecret(e.target.value)}
                  placeholder={config?.hasSecret ? "••••••••  (leave blank to keep existing)" : "GOCSPX-…"}
                  type={showSecret ? "text" : "password"}
                  className="bg-[#0a1628] border-[#1e293b] text-white text-sm font-mono pr-10"
                  autoComplete="new-password"
                />
                <button type="button" onClick={() => setShowSecret(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300" tabIndex={-1}>
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button onClick={() => void handleSaveCreds()} disabled={!canSave || saving}
              className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs">
              {saving ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Saving…</> : <><Save className="w-3.5 h-3.5 mr-1.5" />Save & Continue</>}
            </Button>

            <div className="bg-[#071018] border border-[#1e293b] rounded-xl p-4 mt-2">
              <p className="text-xs font-semibold text-slate-400 mb-3 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#c9a84c]" /> How to get credentials (5 minutes)
              </p>
              <ol className="space-y-1.5 text-xs text-slate-500 list-decimal list-inside">
                <li>Go to <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">console.cloud.google.com</a> → New Project</li>
                <li>APIs & Services → Enable APIs → search "Google Drive API" → Enable</li>
                <li>APIs & Services → OAuth consent screen → External → add your email as Test User</li>
                <li>Credentials → Create Credentials → OAuth 2.0 Client ID → Web Application</li>
                <li>Authorised redirect URIs → Add URI → paste the redirect URI shown above</li>
                <li>Copy Client ID and Client Secret → paste above → Save</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ───── STEP 2: AUTHORIZE ───── */}
      {activeStep === 2 && (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-[#c9a84c]" /> Step 2 — Authorize Google Account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-[#071018] border border-blue-700/30 rounded-xl p-4">
              <p className="text-sm text-slate-300 font-semibold mb-1">What happens next</p>
              <p className="text-xs text-slate-500 mb-3">
                Clicking Authorize opens Google's sign-in page in the same tab. Sign in with the Google account that has access to your D-Core Drive folder. After approving, you'll be redirected back here automatically.
              </p>
              <ul className="space-y-1 text-xs text-slate-500">
                <li className="flex items-start gap-1.5"><Check className="w-3 h-3 text-green-400 shrink-0 mt-0.5" /> Read access only — no files are modified</li>
                <li className="flex items-start gap-1.5"><Check className="w-3 h-3 text-green-400 shrink-0 mt-0.5" /> Token stored in PostgreSQL — not in browser storage</li>
                <li className="flex items-start gap-1.5"><Check className="w-3 h-3 text-green-400 shrink-0 mt-0.5" /> Auto-refreshed on expiry — one-time authorization</li>
              </ul>
            </div>

            {config?.clientId && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Client ID:</span>
                <code className="text-slate-400 font-mono truncate">{config.clientId.slice(0, 40)}…</code>
                <button onClick={() => setActiveStep(1)} className="text-[#c9a84c] hover:underline ml-auto shrink-0">Edit credentials</button>
              </div>
            )}

            <div className="flex gap-3 flex-wrap">
              <Button onClick={handleAuthorize}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-5">
                <ExternalLink className="w-4 h-4 mr-2" /> Authorize with Google
              </Button>
              {config?.authorized && (
                <Button variant="outline" onClick={() => setActiveStep(3)}
                  className="border-[#1e293b] text-slate-300 hover:text-white text-sm">
                  Already authorized — skip to Test →
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ───── STEP 3: TEST ───── */}
      {activeStep === 3 && (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#c9a84c]" /> Step 3 — Test Connection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2 bg-green-900/10 border border-green-700/20 rounded-xl px-4 py-3">
              <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
              <p className="text-xs text-green-300">Google account authorized ✓ — test confirms Drive API access and lists files in the chosen folder.</p>
            </div>

            {/* Folder picker */}
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">D-Core Content Folder ID (optional)</Label>
              <div className="flex gap-2">
                <Input
                  value={folderInput}
                  onChange={e => setFolderInput(e.target.value)}
                  placeholder="Leave blank to list root, or paste folder ID from Drive URL"
                  className="bg-[#0a1628] border-[#1e293b] text-white text-sm font-mono"
                />
                <Button size="sm" onClick={() => void handleSaveFolder()} disabled={savingFolder || !folderInput.trim()}
                  className="bg-slate-700 hover:bg-slate-600 text-white text-xs shrink-0 h-9">
                  {savingFolder ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                </Button>
              </div>
              <p className="text-[11px] text-slate-600">
                Find the folder ID in its Drive URL: drive.google.com/drive/folders/<span className="text-slate-400">THIS_PART</span>
                {folderId && <span className="ml-2 text-green-500">✓ saved: {folderId.slice(0, 20)}…</span>}
              </p>
            </div>

            <Button onClick={() => void handleTest()} disabled={testing}
              className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-sm px-5">
              {testing
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Testing…</>
                : <><Zap className="w-4 h-4 mr-2" />Test Connection & List Files</>}
            </Button>

            <p className="text-[11px] text-slate-600">
              Status changes to <span className="text-green-400">Connected</span> only after a successful Drive API response. A failed test does not mark the connection as active.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button onClick={() => setActiveStep(2)} className="text-xs text-slate-500 hover:text-slate-300">← Back to Authorize</button>
              <span className="text-slate-700">·</span>
              <button onClick={() => void handleRevokeToken()} className="text-xs text-red-400/70 hover:text-red-400">Revoke token</button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ───── STEP 4: CONNECTED ───── */}
      {activeStep === 4 && (
        <div className="space-y-4">
          <Card className="bg-[#0f1f3d] border-green-700/30">
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-900/30 flex items-center justify-center">
                  <Cloud className="w-5 h-5 text-green-400" />
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold text-sm">Google Drive connected ✓</p>
                  <p className="text-xs text-slate-400">
                    {config?.authorizedAt
                      ? `Authorized ${new Date(config.authorizedAt).toLocaleString("en-GB")}`
                      : "Drive API access confirmed"}
                    {config?.folderId && <span className="ml-2 text-slate-500">· Folder: {config.folderId.slice(0, 24)}…</span>}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => void handleTest()} disabled={testing} variant="outline"
                    className="border-[#1e293b] text-slate-300 hover:text-white text-xs h-8">
                    {testing ? <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />Testing…</> : <><RefreshCw className="w-3 h-3 mr-1" />Re-test</>}
                  </Button>
                  <Button size="sm" onClick={() => void handleRevokeToken()} variant="ghost"
                    className="text-amber-400/70 hover:text-amber-400 hover:bg-amber-900/20 text-xs h-8">
                    <LogOut className="w-3 h-3 mr-1" />Re-authorize
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Folder ID display + copy */}
          {config?.folderId && (
            <Card className="bg-[#0f1f3d] border-[#1e293b]">
              <CardContent className="p-4">
                <p className="text-xs text-slate-400 mb-2 flex items-center gap-1.5">
                  <FolderOpen className="w-3.5 h-3.5 text-[#c9a84c]" /> D-Core Content Folder
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs text-slate-300 bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2 font-mono truncate">
                    {config.folderId}
                  </code>
                  <Button size="sm" variant="ghost" onClick={() => copyText(config.folderId!, "id")}
                    className="text-slate-500 hover:text-slate-300 h-8">
                    {copiedId ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <Input value={folderInput} onChange={e => setFolderInput(e.target.value)}
                    placeholder="Change folder ID"
                    className="bg-[#0a1628] border-[#1e293b] text-white text-sm font-mono h-8" />
                  <Button size="sm" onClick={() => void handleSaveFolder()} disabled={savingFolder || !folderInput.trim() || folderInput === config.folderId}
                    className="bg-slate-700 hover:bg-slate-600 text-white text-xs h-8 shrink-0">
                    {savingFolder ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Update"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* File list */}
          {files.length > 0 ? (
            <Card className="bg-[#0f1f3d] border-[#1e293b]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-white flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-[#c9a84c]" /> Files in folder
                    <Badge className="text-[10px] bg-green-900/40 text-green-400 border-green-700/40">{files.length}</Badge>
                  </p>
                  <Button size="sm" variant="ghost" onClick={() => setFiles([])}
                    className="text-slate-500 hover:text-slate-300 h-6 text-xs">Clear</Button>
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {files.map(f => (
                    <div key={f.id} className="flex items-center gap-2.5 bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2">
                      <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="text-xs text-slate-300 truncate flex-1">{f.name}</span>
                      {f.size && <span className="text-[10px] text-slate-600 shrink-0">{Math.round(parseInt(f.size, 10) / 1024)} KB</span>}
                      {f.modifiedTime && <span className="text-[10px] text-slate-600 shrink-0">{new Date(f.modifiedTime).toLocaleDateString("en-GB")}</span>}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-[#0f1f3d] border-[#1e293b]">
              <CardContent className="p-4">
                <p className="text-xs text-slate-500">Run Re-test to refresh the file list.</p>
                <Button size="sm" onClick={() => void handleTest()} disabled={testing}
                  className="mt-3 bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs">
                  {testing ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Fetching…</> : <><Zap className="w-3.5 h-3.5 mr-1.5" />Fetch files</>}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* D-Core Drive Classification System */}
      <div className="border border-[#c9a84c]/20 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-white text-sm font-bold flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#c9a84c]" /> D-Core Drive Classification System
            </h3>
            <p className="text-[10px] text-slate-500 mt-0.5">14 standardowych kubełków dla projektów D-Core — wyekstrahowane z Shadow Admin Drive MVP</p>
          </div>
          <Badge className="text-[9px] bg-[#c9a84c]/10 text-[#c9a84c] border-[#c9a84c]/20">Wzorzec zintegrowany ✓</Badge>
        </div>

        {/* 14 Buckets */}
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2">
          {[
            { n: 1,  label: "Photos — Before",        icon: "📷", keywords: "before, pre, _b_",            cls: "border-slate-600/30" },
            { n: 2,  label: "Photos — During",        icon: "🔨", keywords: "during, wip, progress, mid",  cls: "border-slate-600/30" },
            { n: 3,  label: "Photos — Completed",     icon: "✅", keywords: "after, complete, finished",   cls: "border-green-800/20" },
            { n: 4,  label: "Client Documents",       icon: "📋", keywords: "contract, letter, client",    cls: "border-slate-600/30" },
            { n: 5,  label: "Estimates & Quotes",     icon: "💷", keywords: "estimate, quote, quotation",  cls: "border-amber-800/20" },
            { n: 6,  label: "Invoices & Payments",    icon: "🧾", keywords: "invoice, receipt, payment",   cls: "border-amber-800/20" },
            { n: 7,  label: "Planning & Permits",     icon: "🏛️", keywords: "planning, permit, council",   cls: "border-slate-600/30" },
            { n: 8,  label: "Health & Safety",        icon: "⛑️", keywords: "safety, coshh, risk, health", cls: "border-red-800/20" },
            { n: 9,  label: "Site Surveys & Reports", icon: "📊", keywords: "survey, report, inspection",  cls: "border-slate-600/30" },
            { n: 10, label: "Technical Drawings",     icon: "📐", keywords: "drawing, cad, plan, blueprint",cls: "border-blue-800/20" },
            { n: 11, label: "Supplier & Orders",      icon: "📦", keywords: "supplier, purchase, order",   cls: "border-slate-600/30" },
            { n: 12, label: "Marketing Assets",       icon: "🎨", keywords: "marketing, promo, brand",     cls: "border-purple-800/20" },
            { n: 13, label: "Lead & CRM Exports",     icon: "📬", keywords: "lead, enquiry, crm",          cls: "border-slate-600/30" },
            { n: 14, label: "Archive — Legacy",       icon: "🗄️", keywords: "archive, old, legacy, backup",cls: "border-slate-700/40" },
          ].map(b => (
            <div key={b.n} className={`bg-[#0a1628] border ${b.cls} rounded-lg p-2.5 space-y-1`}>
              <div className="flex items-center gap-1.5">
                <span className="text-sm">{b.icon}</span>
                <span className="text-[9px] text-slate-500 font-bold">#{b.n}</span>
              </div>
              <p className="text-[10px] text-white font-semibold leading-tight">{b.label}</p>
              <p className="text-[9px] text-slate-600 leading-tight">{b.keywords}</p>
            </div>
          ))}
        </div>

        {/* Migration Status Flow */}
        <div className="space-y-2">
          <p className="text-[9px] text-slate-600 uppercase tracking-widest font-semibold">Migration Status Flow</p>
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { label: "Unclassified", cls: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
              { label: "→", cls: "text-slate-600" },
              { label: "Classified",   cls: "bg-blue-900/40 text-blue-400 border-blue-700/40" },
              { label: "→", cls: "text-slate-600" },
              { label: "Duplicate?",   cls: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
              { label: "→", cls: "text-slate-600" },
              { label: "Migrated ✓",  cls: "bg-green-900/40 text-green-400 border-green-700/40" },
            ].map((s, i) => (
              s.label === "→"
                ? <span key={i} className={`text-xs ${s.cls}`}>→</span>
                : <Badge key={i} className={`text-[10px] border ${s.cls}`}>{s.label}</Badge>
            ))}
          </div>
          <p className="text-[10px] text-slate-600 leading-relaxed">
            Duplikat = ten sam plik w &gt;1 kubełku lub zduplikowana nazwa. Wzorzec z D-Core Shadow Admin Drive MVP — implementacja: auto-scan przy synchronizacji Drive folder.
          </p>
        </div>

        {/* Keyword classifier reference */}
        <div className="bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2">
          <p className="text-[9px] text-slate-600 uppercase tracking-widest font-semibold mb-1.5">Keyword Auto-Classifier — logika nazw plików</p>
          <p className="text-[10px] text-slate-500 leading-relaxed">
            Nazwa pliku → sprawdź keywords każdego kubełka → przypisz do pierwszego pasującego. 
            Brak dopasowania → <code className="text-[#c9a84c] bg-[#071018] px-1 rounded">Unclassified</code> (kubełek #14 legacy lub ręczna klasyfikacja). 
            Case-insensitive, separator: underscore/hyphen/space.
          </p>
        </div>
      </div>

      {/* Remove all / disconnect */}
      {config?.saved && (
        <div className="flex items-center justify-end pt-2 border-t border-[#1e293b]">
          <Button variant="ghost" size="sm" onClick={() => void handleRemove()} disabled={removing}
            className="text-xs text-red-400/60 hover:text-red-400 hover:bg-red-900/20">
            {removing ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 mr-1" />}
            Remove all credentials & disconnect
          </Button>
        </div>
      )}
    </div>
  );
}
