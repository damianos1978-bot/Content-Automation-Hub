import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Mail, Eye, EyeOff, Save, Zap, Trash2, CheckCircle2,
  XCircle, Loader2, Info,
} from "lucide-react";

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

interface SmtpStatus {
  saved: boolean;
  source: "database" | "env" | null;
  connected: boolean;
  host: string | null;
  port: number;
  user: string | null;
  from: string | null;
  hasPass: boolean;
}

export default function SmtpSettingsPage() {
  const [status, setStatus] = useState<SmtpStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [host, setHost] = useState("");
  const [port, setPort] = useState("587");
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [from, setFrom] = useState("");
  const [testTo, setTestTo] = useState("");
  const [showPass, setShowPass] = useState(false);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const fetchStatus = async () => {
    setLoadingStatus(true);
    try {
      const r = await fetch(`${BASE}/api/smtp/config`);
      const d = (await r.json()) as SmtpStatus;
      setStatus(d);
      if (d.saved) {
        setHost(d.host ?? "");
        setPort(String(d.port ?? 587));
        setUser(d.user ?? "");
        setFrom(d.from ?? "");
        setTestTo(d.user ?? "");
      }
    } catch {
      setStatus(null);
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => { void fetchStatus(); }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
    setTestMsg(null);
    try {
      const body: Record<string, string | number> = { host, port: Number(port) || 587, user, from: from || user };
      if (pass.trim()) body.pass = pass.trim();
      const r = await fetch(`${BASE}/api/smtp/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json() as { ok: boolean; message?: string; error?: string };
      setSaveMsg({ ok: d.ok, text: d.ok ? (d.message ?? "Saved.") : (d.error ?? "Error saving.") });
      if (d.ok) {
        setPass("");
        await fetchStatus();
      }
    } catch {
      setSaveMsg({ ok: false, text: "Network error. Try again." });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const r = await fetch(`${BASE}/api/smtp/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testTo || user }),
      });
      const d = await r.json() as { ok: boolean; message?: string; error?: string };
      setTestMsg({ ok: d.ok, text: d.ok ? (d.message ?? "Test passed.") : (d.error ?? "Test failed.") });
      if (d.ok) await fetchStatus();
    } catch {
      setTestMsg({ ok: false, text: "Network error during test." });
    } finally {
      setTesting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Remove saved SMTP configuration? You will need to re-enter it to send emails.")) return;
    setDeleting(true);
    try {
      await fetch(`${BASE}/api/smtp/config`, { method: "DELETE" });
      setHost(""); setPort("587"); setUser(""); setPass(""); setFrom(""); setTestTo("");
      setSaveMsg(null); setTestMsg(null);
      await fetchStatus();
    } catch {
      // ignore
    } finally {
      setDeleting(false);
    }
  };

  const canSave = host.trim() && user.trim() && (pass.trim() || (status?.hasPass ?? false));
  const canTest = status?.saved ?? false;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">SMTP Email Settings</h1>
          <p className="text-slate-400 text-sm">
            Configure your outgoing email. Stored securely in the project database — no Replit Secrets needed.
          </p>
        </div>
        {loadingStatus ? (
          <Badge className="bg-slate-700/40 text-slate-400 border-slate-600/40">Checking…</Badge>
        ) : status?.connected ? (
          <Badge className="bg-green-900/40 text-green-400 border-green-700/40 flex items-center gap-1.5 px-3 py-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> Connected &amp; Tested
          </Badge>
        ) : status?.saved ? (
          <Badge className="bg-amber-900/40 text-amber-300 border-amber-700/40 flex items-center gap-1.5 px-3 py-1.5">
            <Info className="w-3.5 h-3.5" /> Saved — Test required
          </Badge>
        ) : (
          <Badge className="bg-red-900/40 text-red-400 border-red-700/40 flex items-center gap-1.5 px-3 py-1.5">
            <XCircle className="w-3.5 h-3.5" /> Not Configured
          </Badge>
        )}
      </div>

      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#c9a84c]" /> SMTP Connection Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs text-slate-400">SMTP Host</Label>
              <Input
                value={host}
                onChange={e => setHost(e.target.value)}
                placeholder="smtp.gmail.com"
                className="bg-[#0a1628] border-[#1e293b] text-white text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Port</Label>
              <Input
                value={port}
                onChange={e => setPort(e.target.value)}
                placeholder="587"
                type="number"
                className="bg-[#0a1628] border-[#1e293b] text-white text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-slate-400">Email / Username</Label>
            <Input
              value={user}
              onChange={e => setUser(e.target.value)}
              placeholder="info@dcoreconstruction.co.uk"
              type="email"
              className="bg-[#0a1628] border-[#1e293b] text-white text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-slate-400">
              Password / App Password
              {status?.hasPass && !pass && (
                <span className="ml-2 text-green-500 font-normal">✓ saved — leave blank to keep</span>
              )}
            </Label>
            <div className="relative">
              <Input
                value={pass}
                onChange={e => setPass(e.target.value)}
                placeholder={status?.hasPass ? "••••••••••••  (leave blank to keep existing)" : "App password or SMTP password"}
                type={showPass ? "text" : "password"}
                className="bg-[#0a1628] border-[#1e293b] text-white text-sm pr-10"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPass(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-slate-400">From Name / Address (optional)</Label>
            <Input
              value={from}
              onChange={e => setFrom(e.target.value)}
              placeholder="info@dcoreconstruction.co.uk"
              className="bg-[#0a1628] border-[#1e293b] text-white text-sm"
            />
            <p className="text-[11px] text-slate-600">Defaults to username if blank.</p>
          </div>

          {saveMsg && (
            <div className={`text-xs px-3 py-2 rounded-lg border ${saveMsg.ok ? "bg-green-900/20 border-green-700/40 text-green-400" : "bg-red-900/20 border-red-700/40 text-red-400"}`}>
              {saveMsg.text}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <Button
              onClick={() => void handleSave()}
              disabled={!canSave || saving}
              className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs"
            >
              {saving ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Saving…</> : <><Save className="w-3.5 h-3.5 mr-1.5" />Save Configuration</>}
            </Button>
            {status?.saved && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleDelete()}
                disabled={deleting}
                className="text-xs text-red-400 hover:text-red-300 hover:bg-red-900/20"
              >
                {deleting ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 mr-1" />}
                Remove
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#c9a84c]" /> Test Connection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!canTest ? (
            <p className="text-xs text-slate-500">Save your configuration above before running a test.</p>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-400">Send test email to</Label>
                <Input
                  value={testTo}
                  onChange={e => setTestTo(e.target.value)}
                  placeholder={user || "recipient@example.com"}
                  type="email"
                  className="bg-[#0a1628] border-[#1e293b] text-white text-sm"
                />
                <p className="text-[11px] text-slate-600">Defaults to your username if blank.</p>
              </div>

              {testMsg && (
                <div className={`text-xs px-3 py-2 rounded-lg border ${testMsg.ok ? "bg-green-900/20 border-green-700/40 text-green-400" : "bg-red-900/20 border-red-700/40 text-red-400"}`}>
                  {testMsg.ok ? <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" />{testMsg.text}</span> : <span className="flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" />{testMsg.text}</span>}
                </div>
              )}

              <Button
                onClick={() => void handleTest()}
                disabled={testing}
                className="bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs"
              >
                {testing
                  ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Sending test…</>
                  : <><Zap className="w-3.5 h-3.5 mr-1.5" />Test Connection &amp; Send Email</>}
              </Button>

              <p className="text-[11px] text-slate-600">
                Status only changes to <span className="text-green-400">Connected</span> after a real successful send. A failed test will not mark the connection as active.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="bg-[#071018] border-[#1e293b]">
        <CardContent className="p-4">
          <p className="text-xs font-semibold text-slate-400 mb-3 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#c9a84c]" /> Gmail setup in 2 minutes
          </p>
          <ol className="space-y-2 text-xs text-slate-500 list-decimal list-inside">
            <li>Go to <span className="text-slate-300">myaccount.google.com → Security → 2-Step Verification</span> (must be on)</li>
            <li>Then <span className="text-slate-300">App passwords → Other → type "D-Core"</span> → Generate</li>
            <li>Copy the 16-character password (spaces optional)</li>
            <li>Host: <span className="text-slate-300">smtp.gmail.com</span> · Port: <span className="text-slate-300">587</span></li>
            <li>Username: your full Gmail address · Password: the App Password from step 3</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
