import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { SiFacebook, SiInstagram, SiMeta } from "react-icons/si";
import {
  CheckCircle, XCircle, AlertTriangle, Copy, ExternalLink,
  RefreshCw, Send, FileText, Eye, EyeOff, ChevronDown, ChevronRight,
  Loader2, Clock, ShieldCheck, Zap,
} from "lucide-react";

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

type MetaStatusCode =
  | "not_configured" | "credentials_saved" | "token_valid"
  | "page_accessible" | "instagram_accessible"
  | "ready_for_publishing" | "requires_api_approval";

interface MetaStatusData {
  status: MetaStatusCode;
  configured: boolean;
  hasToken: boolean;
  hasPageId: boolean;
  hasInstagramId: boolean;
  appId: string | null;
  pageId: string | null;
  instagramAccountId: string | null;
  webhookVerifyToken: string | null;
  appSecretSaved: boolean;
  tokenSaved: boolean;
  lastTested: string | null;
  lastError: string | null;
  tokenExpiry: string | null;
  grantedPermissions?: string[];
  tokenInfo?: { userId?: string; name?: string };
  pageInfo?: { id?: string; name?: string; category?: string };
  instagramInfo?: { id?: string; username?: string; name?: string };
  missingPermissions?: string[];
}

const STATUS_CONFIG: Record<MetaStatusCode, { label: string; border: string; dot: string; bg: string }> = {
  not_configured:       { label: "Not Configured",         border: "border-slate-700/40",   dot: "bg-slate-500",   bg: "bg-slate-800/30" },
  credentials_saved:    { label: "Credentials Saved",      border: "border-amber-700/40",   dot: "bg-amber-400",   bg: "bg-amber-900/20" },
  token_valid:          { label: "Token Valid",             border: "border-blue-700/40",    dot: "bg-blue-400",    bg: "bg-blue-900/20" },
  page_accessible:      { label: "Page Accessible",         border: "border-indigo-700/40",  dot: "bg-indigo-400",  bg: "bg-indigo-900/20" },
  instagram_accessible: { label: "Instagram Accessible",   border: "border-pink-700/40",    dot: "bg-pink-400",    bg: "bg-pink-900/20" },
  ready_for_publishing: { label: "Ready for Publishing",   border: "border-green-700/40",   dot: "bg-green-400",   bg: "bg-green-900/20" },
  requires_api_approval:{ label: "Requires API Approval",  border: "border-orange-700/40",  dot: "bg-orange-400",  bg: "bg-orange-900/20" },
};

const STATUS_STEPS: MetaStatusCode[] = [
  "not_configured", "credentials_saved", "token_valid",
  "page_accessible", "instagram_accessible", "ready_for_publishing",
];

const REQUIRED_PERMISSIONS = [
  { id: "pages_show_list",           desc: "List pages managed by the user" },
  { id: "pages_read_engagement",     desc: "Read page engagement metrics" },
  { id: "pages_manage_posts",        desc: "Create and manage posts on the page" },
  { id: "instagram_basic",           desc: "Access Instagram Business Account data" },
  { id: "instagram_content_publish", desc: "Publish photos and videos to Instagram" },
];

function daysUntilExpiry(iso: string | null): number | null {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function TokenExpiryBadge({ expiry }: { expiry: string | null }) {
  const days = daysUntilExpiry(expiry);
  if (days === null) return null;
  if (days < 0) return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-400 bg-red-900/30 border border-red-700/40 rounded-full px-2 py-0.5">
      <Clock className="w-3 h-3" /> Expired
    </span>
  );
  if (days <= 7) return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-400 bg-red-900/30 border border-red-700/40 rounded-full px-2 py-0.5">
      <Clock className="w-3 h-3" /> Expires in {days}d — renew now
    </span>
  );
  if (days <= 30) return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-400 bg-amber-900/30 border border-amber-700/40 rounded-full px-2 py-0.5">
      <Clock className="w-3 h-3" /> Expires in {days}d
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-green-400 bg-green-900/30 border border-green-700/40 rounded-full px-2 py-0.5">
      <Clock className="w-3 h-3" /> Expires in {days}d
    </span>
  );
}

export default function MetaConnectPage() {
  const { toast } = useToast();

  const [status, setStatus] = useState<MetaStatusData | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({ appId: "", appSecret: "", pageId: "", instagramAccountId: "", pageAccessToken: "", webhookVerifyToken: "" });
  const [showSecret, setShowSecret] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);

  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, { ok: boolean; msg: string }>>({});

  const [draftMsg, setDraftMsg] = useState("");
  const [draftPlatform, setDraftPlatform] = useState<"facebook" | "instagram">("facebook");
  const [savingDraft, setSavingDraft] = useState(false);

  const [instrOpen, setInstrOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const redirectUri = `${window.location.origin}${BASE}/api/meta/oauth-callback`;

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/meta/status`);
      const d = await r.json() as MetaStatusData;
      setStatus(d);
      setForm(f => ({
        ...f,
        appId: d.appId ?? "",
        pageId: d.pageId ?? "",
        instagramAccountId: d.instagramAccountId ?? "",
        webhookVerifyToken: d.webhookVerifyToken ?? "",
      }));
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => { void fetchStatus(); }, []);

  const handleSave = async () => {
    if (!form.appId.trim()) { toast({ title: "App ID is required", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const r = await fetch(`${BASE}/api/meta/credentials`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json() as { ok: boolean; error?: string };
      if (d.ok) { toast({ title: "Credentials saved ✓" }); await fetchStatus(); }
      else { toast({ title: d.error ?? "Save failed", variant: "destructive" }); }
    } finally { setSaving(false); }
  };

  const handleClear = async () => {
    setClearing(true);
    try {
      await fetch(`${BASE}/api/meta/credentials`, { method: "DELETE" });
      setForm({ appId: "", appSecret: "", pageId: "", instagramAccountId: "", pageAccessToken: "", webhookVerifyToken: "" });
      setResults({});
      toast({ title: "All Meta credentials cleared" });
      await fetchStatus();
    } finally { setClearing(false); }
  };

  const runTest = async (key: string, path: string) => {
    setTesting(key);
    try {
      const r = await fetch(`${BASE}/api/meta/${path}`, { method: "POST" });
      const d = await r.json() as { ok: boolean; error?: string };
      setResults(prev => ({ ...prev, [key]: { ok: d.ok, msg: d.ok ? "Success" : (d.error ?? "Failed") } }));
      if (d.ok) toast({ title: `${key} test passed ✓` });
      else toast({ title: `${key} test failed`, description: d.error, variant: "destructive" });
      await fetchStatus();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error";
      setResults(prev => ({ ...prev, [key]: { ok: false, msg } }));
    } finally { setTesting(null); }
  };

  const handleDraft = async () => {
    if (!draftMsg.trim()) { toast({ title: "Enter a message first", variant: "destructive" }); return; }
    setSavingDraft(true);
    try {
      const r = await fetch(`${BASE}/api/meta/draft-post`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: draftMsg, platform: draftPlatform }),
      });
      const d = await r.json() as { ok: boolean; error?: string };
      if (d.ok) {
        toast({ title: "Draft saved to approval queue ✓", description: "No post published. Review and approve manually." });
        setDraftMsg("");
      } else { toast({ title: d.error ?? "Failed", variant: "destructive" }); }
    } finally { setSavingDraft(false); }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
    toast({ title: `${label} copied` });
  };

  const sc = status ? STATUS_CONFIG[status.status] : STATUS_CONFIG.not_configured;
  const stepIdx = status ? STATUS_STEPS.indexOf(status.status) : 0;

  // Build missing items list
  const missingItems: string[] = [];
  if (!status?.configured) {
    missingItems.push("Meta App ID — create app at developers.facebook.com");
    missingItems.push("Meta App Secret — from App Settings → Basic");
    missingItems.push("Facebook Page ID — from your page About section or Graph API Explorer");
    missingItems.push("Instagram Business Account ID — after linking @dcoreconstructionltd to your Meta App");
    missingItems.push("Long-lived Page Access Token — generated via Graph API Explorer (~60 days)");
  } else {
    if (!status.appSecretSaved) missingItems.push("Meta App Secret — not yet saved");
    if (!status.hasToken) missingItems.push("Long-lived Page Access Token — not yet provided");
    if (!status.hasPageId) missingItems.push("Facebook Page ID — not entered");
    if (!status.hasInstagramId) missingItems.push("Instagram Business Account ID — not entered");
    if (!status.lastTested) missingItems.push("Run Token test to verify credentials");
    if (status.status === "requires_api_approval" && status.missingPermissions?.length) {
      status.missingPermissions.forEach(p => missingItems.push(`Missing permission: ${p} (requires Meta App Review)`));
    }
    if (status.status === "credentials_saved" || status.status === "token_valid") {
      if (!status.pageInfo?.id) missingItems.push("Run Facebook Page test");
      if (!status.instagramInfo?.id) missingItems.push("Run Instagram test");
    }
    if (status.tokenExpiry) {
      const days = daysUntilExpiry(status.tokenExpiry);
      if (days !== null && days < 7) missingItems.push(`Token expires in ${days} day(s) — renew immediately`);
    }
  }

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <SiMeta className="w-5 h-5 text-blue-400" />
          <h1 className="text-2xl font-bold text-white">Meta Connect</h1>
          {!loading && status && (
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${sc.border} ${sc.bg} ${
              status.status === "ready_for_publishing" ? "text-green-400" :
              status.status === "requires_api_approval" ? "text-orange-400" :
              status.status === "not_configured" ? "text-slate-400" : "text-amber-400"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
              {sc.label}
            </span>
          )}
        </div>
        <p className="text-slate-400 text-sm">
          Configure Meta API credentials to enable Facebook and Instagram publishing.
          Your Facebook Page and @dcoreconstructionltd are already connected in Meta Business Suite — you just need to supply API tokens.
        </p>
      </div>

      {/* Status progression */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {STATUS_STEPS.map((step, i) => {
          const conf = STATUS_CONFIG[step];
          const done = i <= stepIdx;
          const active = i === stepIdx;
          return (
            <div key={step} className="flex items-center gap-1 shrink-0">
              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium border transition-all ${
                done
                  ? active
                    ? `${conf.border} ${conf.bg} ${status?.status === "ready_for_publishing" ? "text-green-400" : status?.status === "requires_api_approval" ? "text-orange-400" : "text-amber-400"}`
                    : "border-slate-700/40 bg-slate-800/30 text-slate-500"
                  : "border-slate-800/40 bg-transparent text-slate-700"
              }`}>
                {done && !active && <CheckCircle className="w-3 h-3 text-slate-500" />}
                {active && <span className={`w-1.5 h-1.5 rounded-full ${conf.dot}`} />}
                {conf.label}
              </div>
              {i < STATUS_STEPS.length - 1 && <span className="text-slate-700 text-xs">›</span>}
            </div>
          );
        })}
      </div>

      {/* What's missing panel */}
      {missingItems.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-900/15 border border-amber-700/30">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-amber-300 text-xs font-semibold mb-2">
              {missingItems.length} item{missingItems.length > 1 ? "s" : ""} required before publishing
            </p>
            <ul className="space-y-1">
              {missingItems.map((item, i) => (
                <li key={i} className="flex items-start gap-1.5 text-amber-400/80 text-xs">
                  <XCircle className="w-3 h-3 shrink-0 mt-0.5 text-amber-500" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Ready state — all green */}
      {missingItems.length === 0 && status?.status === "ready_for_publishing" && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-green-900/20 border border-green-700/30">
          <Zap className="w-4 h-4 text-green-400 shrink-0" />
          <div>
            <p className="text-green-300 text-sm font-semibold">Ready for Publishing</p>
            <p className="text-green-400/70 text-xs">Token valid, Page and Instagram accessible, all tests passed. Use the draft queue to stage posts for approval.</p>
          </div>
        </div>
      )}

      {/* Account banners */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-blue-900/20 border border-blue-700/30 rounded-lg px-3 py-2">
          <SiFacebook className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <p className="text-blue-300 text-xs font-medium">DCore Construction</p>
            <p className="text-blue-400/60 text-[10px]">Connected in Meta Business Suite</p>
          </div>
          {status?.pageInfo?.name && <CheckCircle className="w-3.5 h-3.5 text-green-400 ml-1" />}
        </div>
        <div className="flex items-center gap-2 bg-pink-900/20 border border-pink-700/30 rounded-lg px-3 py-2">
          <SiInstagram className="w-4 h-4 text-pink-400 shrink-0" />
          <div>
            <p className="text-pink-300 text-xs font-medium">@dcoreconstructionltd</p>
            <p className="text-pink-400/60 text-[10px]">Connected in Meta Business Suite</p>
          </div>
          {status?.instagramInfo?.username && <CheckCircle className="w-3.5 h-3.5 text-green-400 ml-1" />}
        </div>
        <div className="flex items-center gap-2 bg-amber-900/20 border border-amber-700/30 rounded-lg px-3 py-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <p className="text-amber-300 text-xs font-medium">API App Approval</p>
            <p className="text-amber-400/60 text-[10px]">
              {status?.status === "ready_for_publishing" ? "All permissions granted" : "Credentials not yet supplied"}
            </p>
          </div>
        </div>
      </div>

      {/* Token expiry card — show only when token saved */}
      {status?.tokenSaved && (
        <div className={`flex items-center gap-4 p-3 rounded-xl border ${
          status.tokenExpiry && daysUntilExpiry(status.tokenExpiry) !== null && daysUntilExpiry(status.tokenExpiry)! < 7
            ? "bg-red-900/20 border-red-700/30"
            : status.tokenExpiry && daysUntilExpiry(status.tokenExpiry)! < 30
              ? "bg-amber-900/20 border-amber-700/30"
              : "bg-[#0f1f3d] border-[#1e293b]"
        }`}>
          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
          <div className="flex-1">
            <p className="text-white text-xs font-medium">Long-lived Access Token</p>
            {status.tokenExpiry ? (
              <p className="text-slate-400 text-[10px]">
                Expires: {new Date(status.tokenExpiry).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            ) : (
              <p className="text-slate-500 text-[10px]">Expiry unknown — run Token test to fetch it</p>
            )}
          </div>
          <TokenExpiryBadge expiry={status.tokenExpiry} />
        </div>
      )}

      {/* Credentials form */}
      <Card className="bg-[#0f1f3d] border-[#c9a84c]/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#c9a84c]" />
            Meta App Credentials
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Meta App ID <span className="text-red-400">*</span></Label>
              <Input value={form.appId} onChange={e => setForm(f => ({ ...f, appId: e.target.value }))}
                className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono"
                placeholder="1234567890123456" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Meta App Secret <span className="text-red-400">*</span></Label>
              <div className="relative">
                <Input type={showSecret ? "text" : "password"} value={form.appSecret}
                  onChange={e => setForm(f => ({ ...f, appSecret: e.target.value }))}
                  className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono pr-8"
                  placeholder={status?.appSecretSaved ? "••••••••••••••••••••••••••••••••" : "Enter App Secret"} />
                <button onClick={() => setShowSecret(s => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {status?.appSecretSaved && !form.appSecret && (
                <p className="text-[10px] text-green-500">✓ Saved — leave blank to keep</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Facebook Page ID <span className="text-red-400">*</span></Label>
              <Input value={form.pageId} onChange={e => setForm(f => ({ ...f, pageId: e.target.value }))}
                className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono"
                placeholder="123456789012345" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Instagram Business Account ID <span className="text-red-400">*</span></Label>
              <Input value={form.instagramAccountId} onChange={e => setForm(f => ({ ...f, instagramAccountId: e.target.value }))}
                className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono"
                placeholder="17841400000000000" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs text-slate-400">
                Long-lived Page Access Token <span className="text-red-400">*</span>
                <span className="text-slate-600 ml-2 text-[10px]">~60 days — refresh before expiry</span>
              </Label>
              <div className="relative">
                <Input type={showToken ? "text" : "password"} value={form.pageAccessToken}
                  onChange={e => setForm(f => ({ ...f, pageAccessToken: e.target.value }))}
                  className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono pr-8"
                  placeholder={status?.tokenSaved ? "••••••••••••••••••••••••••••••••" : "EAAxxxxx… (get from Graph API Explorer)"} />
                <button onClick={() => setShowToken(s => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {status?.tokenSaved && !form.pageAccessToken && (
                <p className="text-[10px] text-green-500">✓ Token saved — leave blank to keep</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Webhook Verify Token <span className="text-slate-600">(optional)</span></Label>
              <Input value={form.webhookVerifyToken} onChange={e => setForm(f => ({ ...f, webhookVerifyToken: e.target.value }))}
                className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono"
                placeholder="any-secret-string-you-choose" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">OAuth Redirect URI <span className="text-slate-600">(copy to Meta Dashboard)</span></Label>
              <div className="flex gap-2">
                <Input value={redirectUri} readOnly
                  className="bg-[#0a1628] border-[#1e293b] text-slate-400 h-8 text-xs font-mono flex-1" />
                <Button size="sm" variant="outline" onClick={() => copyText(redirectUri, "Redirect URI")}
                  className="border-[#1e293b] text-slate-300 hover:text-white h-8 px-2 shrink-0">
                  {copied ? <CheckCircle className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#1e293b]">
            <Button onClick={handleSave} disabled={saving}
              className="bg-[#c9a84c] hover:bg-[#e8c96a] text-[#07101c] font-semibold text-sm h-8">
              {saving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
              {saving ? "Saving…" : "Save Meta Credentials"}
            </Button>
            {status?.configured && (
              <Button variant="outline" onClick={handleClear} disabled={clearing}
                className="border-red-800/50 text-red-400 hover:text-red-300 hover:bg-red-900/20 h-8 text-xs">
                {clearing ? "Clearing…" : "Clear All"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Connection Tests */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center justify-between">
            <span>Connection Tests</span>
            <Button size="sm" variant="ghost" onClick={() => void fetchStatus()} disabled={loading}
              className="text-slate-500 hover:text-white h-6 text-[10px] px-2">
              <RefreshCw className={`w-3 h-3 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {!status?.configured && (
            <p className="text-slate-500 text-xs">Save credentials first, then run tests.</p>
          )}

          {[
            { key: "token",     label: "1. Test Token",               sub: "Graph API /me + debug_token for expiry",   path: "test-token",     requires: "tokenSaved" as keyof MetaStatusData },
            { key: "page",      label: "2. Test Facebook Page",        sub: "Fetches page name, category, fan count",   path: "test-page",      requires: "hasPageId"  as keyof MetaStatusData },
            { key: "instagram", label: "3. Test Instagram Account",    sub: "Fetches @username and followers",          path: "test-instagram", requires: "hasInstagramId" as keyof MetaStatusData },
          ].map(({ key, label, sub, path, requires }) => {
            const res = results[key];
            const canRun = !!(status?.configured && status[requires]);
            return (
              <div key={key} className={`flex items-center gap-3 p-2.5 rounded-lg border transition-colors ${
                res?.ok ? "bg-green-900/10 border-green-800/30" :
                res ? "bg-red-900/10 border-red-800/30" :
                "bg-[#0a1628] border-[#1e293b]"
              }`}>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-300 text-xs font-medium">{label}</p>
                  <p className="text-slate-600 text-[10px]">{sub}</p>
                </div>
                {res && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {res.ok
                      ? <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                      : <XCircle className="w-3.5 h-3.5 text-red-400" />}
                    <span className={`text-[10px] ${res.ok ? "text-green-400" : "text-red-400"}`}>{res.msg}</span>
                  </div>
                )}
                <Button size="sm" variant="outline" onClick={() => void runTest(key, path)}
                  disabled={!canRun || testing === key}
                  className="border-[#1e293b] text-slate-300 hover:text-white h-7 text-xs shrink-0">
                  {testing === key
                    ? <Loader2 className="w-3 h-3 animate-spin" />
                    : <RefreshCw className="w-3 h-3 mr-1" />}
                  {testing === key ? "Testing…" : "Test"}
                </Button>
              </div>
            );
          })}

          {/* Missing permissions alert */}
          {status?.missingPermissions && status.missingPermissions.length > 0 && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-orange-900/20 border border-orange-700/30">
              <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-orange-300 text-xs font-semibold mb-1">Missing permissions on current token:</p>
                {status.missingPermissions.map(p => (
                  <code key={p} className="block text-orange-400/80 text-[10px] font-mono">{p}</code>
                ))}
                <p className="text-orange-400/60 text-[10px] mt-1.5">Go to Meta App → App Review → request these permissions.</p>
              </div>
            </div>
          )}

          {/* Token info */}
          {status?.tokenInfo?.name && (
            <div className="flex items-center gap-2 p-2.5 rounded bg-blue-900/20 border border-blue-700/30">
              <CheckCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <div className="flex-1">
                <p className="text-blue-300 text-xs">Token valid — <strong>{status.tokenInfo.name}</strong> (ID: {status.tokenInfo.userId})</p>
                {status.tokenExpiry && (
                  <p className="text-blue-400/60 text-[10px]">
                    Expires: {new Date(status.tokenExpiry).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                )}
              </div>
              <TokenExpiryBadge expiry={status.tokenExpiry} />
            </div>
          )}
          {status?.pageInfo?.name && (
            <div className="flex items-center gap-2 p-2.5 rounded bg-indigo-900/20 border border-indigo-700/30">
              <SiFacebook className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <p className="text-blue-300 text-xs">Page: <strong>{status.pageInfo.name}</strong> — {status.pageInfo.category}</p>
            </div>
          )}
          {status?.instagramInfo?.username && (
            <div className="flex items-center gap-2 p-2.5 rounded bg-pink-900/20 border border-pink-700/30">
              <SiInstagram className="w-3.5 h-3.5 text-pink-400 shrink-0" />
              <p className="text-pink-300 text-xs">Instagram: <strong>@{status.instagramInfo.username}</strong> — {status.instagramInfo.name}</p>
            </div>
          )}
          {status?.lastError && (
            <div className="flex items-start gap-2 p-2.5 rounded bg-red-900/20 border border-red-700/30">
              <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-400 text-xs">{status.lastError}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Required Permissions reference */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm">Required Meta Permissions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {REQUIRED_PERMISSIONS.map(p => {
              const granted = status?.grantedPermissions?.includes(p.id);
              const missing = status?.missingPermissions?.includes(p.id);
              const tested = !!(status?.grantedPermissions || status?.missingPermissions);
              return (
                <div key={p.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#0a1628] border border-[#1e293b]">
                  <div>
                    <code className="text-[#c9a84c] text-xs font-mono">{p.id}</code>
                    <p className="text-slate-500 text-[10px]">{p.desc}</p>
                  </div>
                  {!tested
                    ? <Badge className="bg-slate-800 text-slate-500 border-slate-700 text-[10px]">Not tested</Badge>
                    : granted
                      ? <Badge className="bg-green-900/30 text-green-400 border-green-700/40 text-[10px]">✓ Granted</Badge>
                      : missing
                        ? <Badge className="bg-red-900/30 text-red-400 border-red-700/40 text-[10px]">✗ Missing</Badge>
                        : <Badge className="bg-slate-800 text-slate-500 border-slate-700 text-[10px]">Not tested</Badge>}
                </div>
              );
            })}
          </div>
          {status?.status === "requires_api_approval" && (
            <p className="text-xs text-slate-500 mt-3">
              During development you can test with your own accounts without App Review. For production publishing,
              submit <code className="text-[#c9a84c]">pages_manage_posts</code> and <code className="text-[#c9a84c]">instagram_content_publish</code> for Meta review.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Draft Post — approval gate */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-400" />
            Create Draft Post
            <Badge className="bg-amber-900/30 text-amber-400 border-amber-700/40 text-[10px]">Approval gate — not published</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-slate-500 text-xs">
            Posts are saved to an internal approval queue. Nothing is published to Facebook or Instagram without manual review.
          </p>
          <div className="flex gap-2">
            {(["facebook", "instagram"] as const).map(p => (
              <button key={p} onClick={() => setDraftPlatform(p)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                  draftPlatform === p
                    ? p === "facebook" ? "bg-blue-900/30 border-blue-700/50 text-blue-300" : "bg-pink-900/30 border-pink-700/50 text-pink-300"
                    : "bg-[#0a1628] border-[#1e293b] text-slate-500"
                }`}>
                {p === "facebook" ? <SiFacebook className="w-3 h-3" /> : <SiInstagram className="w-3 h-3" />}
                {p === "facebook" ? "Facebook" : "Instagram"}
              </button>
            ))}
          </div>
          <Textarea value={draftMsg} onChange={e => setDraftMsg(e.target.value)} rows={4}
            className="bg-[#0a1628] border-[#1e293b] text-slate-300 text-sm resize-none"
            placeholder="Write your post content here…" />
          <Button onClick={handleDraft} disabled={savingDraft || !draftMsg.trim()}
            className="bg-[#c9a84c] hover:bg-[#e8c96a] text-[#07101c] font-semibold text-sm h-8">
            {savingDraft ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}
            {savingDraft ? "Saving…" : "Save to Approval Queue"}
          </Button>
        </CardContent>
      </Card>

      {/* Step-by-step instructions — collapsible */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <button className="w-full text-left p-4 flex items-center justify-between" onClick={() => setInstrOpen(o => !o)}>
          <div className="flex items-center gap-2">
            <ExternalLink className="w-4 h-4 text-slate-400" />
            <span className="text-white text-sm font-semibold">Step-by-step: What Damian needs to do in Meta Developers</span>
          </div>
          {instrOpen ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
        </button>
        {instrOpen && (
          <CardContent className="pt-0 space-y-4 border-t border-[#1e293b]">
            {[
              {
                step: 1, title: "Create a Meta App",
                items: ["Go to → developers.facebook.com/apps → Create App", "Type: Business", "Name: D-Core Auto Publisher", "Link to D-Core Construction Ltd Business Manager"],
                link: "https://developers.facebook.com/apps", linkLabel: "Open Meta Developers",
              },
              {
                step: 2, title: "Add Facebook Login for Business + Pages API",
                items: ["In app dashboard → Add Product → Facebook Login for Business", "Add Product → Pages API", "Facebook Login settings → Valid OAuth Redirect URIs → add:"],
                code: redirectUri,
              },
              {
                step: 3, title: "Add Instagram Graph API",
                items: ["Add Product → Instagram Graph API", "Link your Instagram Business Account @dcoreconstructionltd", "Copy the Instagram Business Account ID — paste into the form above"],
                link: "https://developers.facebook.com/docs/instagram-api/getting-started", linkLabel: "Instagram API docs",
              },
              {
                step: 4, title: "Request required permissions (App Review)",
                items: ["Go to App Review → Permissions and Features", "Request each of the following:"],
                permissions: true,
              },
              {
                step: 5, title: "Generate long-lived Page Access Token",
                items: [
                  "Go to → developers.facebook.com/tools/explorer",
                  "Select your app → Select your page → generate User Token with all 5 permissions",
                  "Exchange short-lived token for long-lived (~60 days):",
                ],
                code: `GET https://graph.facebook.com/v19.0/oauth/access_token\n  ?grant_type=fb_exchange_token\n  &client_id={META_APP_ID}\n  &client_secret={META_APP_SECRET}\n  &fb_exchange_token={SHORT_LIVED_TOKEN}`,
                link: "https://developers.facebook.com/tools/explorer", linkLabel: "Open Graph API Explorer",
              },
              {
                step: 6, title: "Paste all values into the form above",
                items: [
                  "App ID → Meta App ID",
                  "App Secret → Meta App Secret (Settings → Basic in your app dashboard)",
                  "Page ID → Facebook Page ID (page About section or Graph Explorer)",
                  "Instagram Account ID → Instagram Business Account ID",
                  "Long-lived token → Long-lived Page Access Token",
                  "Click Save Meta Credentials → run all 3 tests in order",
                ],
              },
            ].map(({ step, title, items, code, link, linkLabel, permissions }) => (
              <div key={step} className="flex gap-3 pt-3 first:pt-0">
                <div className="w-6 h-6 rounded-full bg-[#c9a84c]/20 border border-[#c9a84c]/40 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[#c9a84c] text-xs font-bold">{step}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-semibold mb-1">{title}</p>
                  {items.map((item, i) => <p key={i} className="text-slate-400 text-xs mb-0.5">• {item}</p>)}
                  {(permissions as boolean | undefined) && (
                    <div className="mt-2 space-y-1">
                      {REQUIRED_PERMISSIONS.map(p => (
                        <div key={p.id} className="flex items-center gap-2 p-1.5 rounded bg-[#0a1628] border border-[#1e293b]">
                          <code className="text-[#c9a84c] text-[10px] font-mono shrink-0">{p.id}</code>
                          <span className="text-slate-500 text-[10px]">— {p.desc}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {code && (
                    <div className="mt-2 flex gap-2">
                      <div className="bg-[#0a1628] border border-[#1e293b] rounded px-2 py-1.5 flex-1 overflow-x-auto">
                        <code className="text-slate-400 text-[10px] font-mono whitespace-pre">{code}</code>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => copyText(code, "Snippet")}
                        className="border-[#1e293b] text-slate-500 hover:text-white h-auto px-2 shrink-0 self-start">
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                  {link && (
                    <a href={link} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#c9a84c] hover:text-[#e8c96a] text-xs mt-1.5">
                      <ExternalLink className="w-3 h-3" /> {linkLabel}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
