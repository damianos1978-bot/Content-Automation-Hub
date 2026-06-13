import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  SiFacebook, SiInstagram, SiMeta,
} from "react-icons/si";
import {
  CheckCircle, XCircle, AlertTriangle, Copy, ExternalLink,
  RefreshCw, Send, FileText, Eye, EyeOff, ChevronDown, ChevronRight, Loader2,
} from "lucide-react";

const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");

type MetaStatusCode =
  | "not_configured"
  | "credentials_saved"
  | "token_valid"
  | "page_accessible"
  | "instagram_accessible"
  | "ready_for_publishing"
  | "requires_api_approval";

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
  tokenInfo?: { userId?: string; name?: string };
  pageInfo?: { id?: string; name?: string; category?: string };
  instagramInfo?: { id?: string; username?: string; name?: string };
  missingPermissions?: string[];
}

const STATUS_CONFIG: Record<MetaStatusCode, { label: string; color: string; dot: string }> = {
  not_configured:      { label: "Not Configured",        color: "text-slate-400",  dot: "bg-slate-500" },
  credentials_saved:   { label: "Credentials Saved",     color: "text-amber-400",  dot: "bg-amber-400" },
  token_valid:         { label: "Token Valid",            color: "text-blue-400",   dot: "bg-blue-400" },
  page_accessible:     { label: "Page Accessible",        color: "text-indigo-400", dot: "bg-indigo-400" },
  instagram_accessible:{ label: "Instagram Accessible",  color: "text-pink-400",   dot: "bg-pink-400" },
  ready_for_publishing:{ label: "Ready for Publishing",  color: "text-green-400",  dot: "bg-green-400" },
  requires_api_approval:{ label: "Requires API Approval", color: "text-orange-400", dot: "bg-orange-400" },
};

const REQUIRED_PERMISSIONS = [
  { id: "pages_show_list",          desc: "List pages managed by the user" },
  { id: "pages_read_engagement",    desc: "Read page engagement metrics" },
  { id: "pages_manage_posts",       desc: "Create and manage posts on the page" },
  { id: "instagram_basic",          desc: "Access Instagram Business Account data" },
  { id: "instagram_content_publish",desc: "Publish photos and videos to Instagram" },
];

export default function MetaConnectPage() {
  const { toast } = useToast();

  const [status, setStatus] = useState<MetaStatusData | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    appId: "", appSecret: "", pageId: "",
    instagramAccountId: "", pageAccessToken: "", webhookVerifyToken: "",
  });
  const [showSecret, setShowSecret] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);

  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, { ok: boolean; msg: string; detail?: object }>>({});

  const [draftMsg, setDraftMsg] = useState("");
  const [draftPlatform, setDraftPlatform] = useState<"facebook" | "instagram">("facebook");
  const [savingDraft, setSavingDraft] = useState(false);

  const [instrOpen, setInstrOpen] = useState(true);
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
      if (d.ok) {
        toast({ title: "Credentials saved ✓" });
        await fetchStatus();
      } else {
        toast({ title: d.error ?? "Save failed", variant: "destructive" });
      }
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
      const d = await r.json() as { ok: boolean; error?: string; [k: string]: unknown };
      const { ok, error, ...rest } = d;
      setResults(prev => ({ ...prev, [key]: { ok, msg: ok ? "Success" : (error ?? "Failed"), detail: rest } }));
      if (ok) toast({ title: `${key} test passed ✓` });
      else toast({ title: `${key} test failed`, description: error, variant: "destructive" });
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
      const d = await r.json() as { ok: boolean; draft?: { id: number }; error?: string };
      if (d.ok) {
        toast({ title: "Draft saved to approval queue ✓", description: "No post has been published. Approve manually before going live." });
        setDraftMsg("");
      } else {
        toast({ title: d.error ?? "Failed", variant: "destructive" });
      }
    } finally { setSavingDraft(false); }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: `${label} copied` });
  };

  const sc = status ? STATUS_CONFIG[status.status] : STATUS_CONFIG.not_configured;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <SiMeta className="w-5 h-5 text-blue-400" />
          <h1 className="text-2xl font-bold text-white">Meta Connect</h1>
          {!loading && status && (
            <Badge className={`ml-2 text-xs border ${
              status.status === "ready_for_publishing" ? "bg-green-900/30 text-green-400 border-green-700/40" :
              status.status === "requires_api_approval" ? "bg-orange-900/30 text-orange-400 border-orange-700/40" :
              status.status === "not_configured" ? "bg-slate-800 text-slate-400 border-slate-700/40" :
              "bg-amber-900/30 text-amber-400 border-amber-700/40"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full mr-1.5 inline-block ${sc.dot}`} />
              {sc.label}
            </Badge>
          )}
        </div>
        <p className="text-slate-400 text-sm">
          Configure Meta API credentials to enable Facebook and Instagram publishing for D-Core Construction Ltd.
          Facebook Page and Instagram @dcoreconstructionltd are already connected in Meta Business Suite — you just need to supply API tokens.
        </p>
      </div>

      {/* Current accounts banner */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-blue-900/20 border border-blue-700/30 rounded-lg px-3 py-2">
          <SiFacebook className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <p className="text-blue-300 text-xs font-medium">DCore Construction</p>
            <p className="text-blue-400/60 text-[10px]">Connected in Meta Business Suite</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-pink-900/20 border border-pink-700/30 rounded-lg px-3 py-2">
          <SiInstagram className="w-4 h-4 text-pink-400 shrink-0" />
          <div>
            <p className="text-pink-300 text-xs font-medium">@dcoreconstructionltd</p>
            <p className="text-pink-400/60 text-[10px]">Connected in Meta Business Suite</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-amber-900/20 border border-amber-700/30 rounded-lg px-3 py-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <p className="text-amber-300 text-xs font-medium">API App Approval</p>
            <p className="text-amber-400/60 text-[10px]">App credentials not yet supplied</p>
          </div>
        </div>
      </div>

      {/* Credentials form */}
      <Card className="bg-[#0f1f3d] border-[#c9a84c]/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <SiMeta className="w-4 h-4 text-blue-400" />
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
                <Input
                  type={showSecret ? "text" : "password"}
                  value={form.appSecret}
                  onChange={e => setForm(f => ({ ...f, appSecret: e.target.value }))}
                  className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono pr-8"
                  placeholder={status?.appSecretSaved ? "••••••••••••••••••••••••••••••••" : "Enter App Secret"}
                />
                <button onClick={() => setShowSecret(s => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {status?.appSecretSaved && !form.appSecret && (
                <p className="text-[10px] text-green-500">✓ Saved (leave blank to keep existing)</p>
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
              <Label className="text-xs text-slate-400">Long-lived Page Access Token <span className="text-red-400">*</span></Label>
              <div className="relative">
                <Input
                  type={showToken ? "text" : "password"}
                  value={form.pageAccessToken}
                  onChange={e => setForm(f => ({ ...f, pageAccessToken: e.target.value }))}
                  className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono pr-8"
                  placeholder={status?.tokenSaved ? "••••••••••••••••••••••••••••••••" : "EAAxxxxx... (long-lived, ~60 days)"}
                />
                <button onClick={() => setShowToken(s => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {status?.tokenSaved && !form.pageAccessToken && (
                <p className="text-[10px] text-green-500">✓ Token saved (leave blank to keep existing)</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Webhook Verify Token (optional)</Label>
              <Input value={form.webhookVerifyToken} onChange={e => setForm(f => ({ ...f, webhookVerifyToken: e.target.value }))}
                className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm font-mono"
                placeholder="any-secret-string-you-choose" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">OAuth Redirect URI (copy to Meta Dashboard)</Label>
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

          <div className="flex gap-2 pt-2 border-t border-[#1e293b]">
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

      {/* Test buttons */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm">Connection Tests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!status?.configured && (
            <p className="text-slate-500 text-xs">Save credentials above before running tests.</p>
          )}
          {[
            { key: "token",     label: "Test Token (Graph API /me)",     path: "test-token",     icon: <SiMeta className="w-3.5 h-3.5" />,      requires: "tokenSaved" },
            { key: "page",      label: "Test Facebook Page Access",      path: "test-page",      icon: <SiFacebook className="w-3.5 h-3.5 text-blue-400" />, requires: "hasPageId" },
            { key: "instagram", label: "Test Instagram Business Account", path: "test-instagram", icon: <SiInstagram className="w-3.5 h-3.5 text-pink-400" />,  requires: "hasInstagramId" },
          ].map(({ key, label, path, icon, requires }) => {
            const res = results[key];
            const canRun = status?.configured && status[requires as keyof MetaStatusData];
            return (
              <div key={key} className="flex items-center gap-3 p-2.5 rounded-lg bg-[#0a1628] border border-[#1e293b]">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {icon}
                  <span className="text-slate-300 text-xs">{label}</span>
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

          {/* Missing permissions */}
          {status?.missingPermissions && status.missingPermissions.length > 0 && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-orange-900/20 border border-orange-700/30 mt-2">
              <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-orange-300 text-xs font-semibold mb-1">Missing permissions on current token:</p>
                {status.missingPermissions.map(p => (
                  <p key={p} className="text-orange-400/80 text-[10px] font-mono">{p}</p>
                ))}
                <p className="text-orange-400/60 text-[10px] mt-1">Request these in your Meta App → App Review.</p>
              </div>
            </div>
          )}

          {/* Token info */}
          {status?.tokenInfo?.name && (
            <div className="flex items-center gap-2 p-2 rounded bg-blue-900/20 border border-blue-700/30">
              <CheckCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <p className="text-blue-300 text-xs">Token valid — authenticated as <strong>{status.tokenInfo.name}</strong> (ID: {status.tokenInfo.userId})</p>
            </div>
          )}
          {status?.pageInfo?.name && (
            <div className="flex items-center gap-2 p-2 rounded bg-indigo-900/20 border border-indigo-700/30">
              <SiFacebook className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <p className="text-blue-300 text-xs">Page: <strong>{status.pageInfo.name}</strong> — {status.pageInfo.category}</p>
            </div>
          )}
          {status?.instagramInfo?.username && (
            <div className="flex items-center gap-2 p-2 rounded bg-pink-900/20 border border-pink-700/30">
              <SiInstagram className="w-3.5 h-3.5 text-pink-400 shrink-0" />
              <p className="text-pink-300 text-xs">Instagram: <strong>@{status.instagramInfo.username}</strong> — {status.instagramInfo.name}</p>
            </div>
          )}
          {status?.lastError && (
            <div className="flex items-start gap-2 p-2 rounded bg-red-900/20 border border-red-700/30">
              <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-400 text-xs">{status.lastError}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Draft post */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-400" />
            Create Draft Post
            <Badge className="bg-amber-900/30 text-amber-400 border-amber-700/40 text-xs ml-1">Approval gate — not published</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-slate-500 text-xs">
            Draft posts are saved to an internal approval queue. No post is published to Facebook or Instagram without manual review and approval.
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
            placeholder="Write your post content here… Hashtags, emojis, project description." />
          <Button onClick={handleDraft} disabled={savingDraft || !draftMsg.trim()}
            className="bg-[#c9a84c] hover:bg-[#e8c96a] text-[#07101c] font-semibold text-sm h-8">
            {savingDraft ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}
            {savingDraft ? "Saving…" : "Save to Approval Queue"}
          </Button>
        </CardContent>
      </Card>

      {/* Step-by-step instructions */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-0 cursor-pointer" onClick={() => setInstrOpen(o => !o)}>
          <CardTitle className="text-white text-sm flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-slate-400" />
              Step-by-step: What Damian needs to do in Meta Developers
            </span>
            {instrOpen ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
          </CardTitle>
        </CardHeader>
        {instrOpen && (
          <CardContent className="pt-4 space-y-4">
            {[
              {
                step: 1,
                title: "Create a Meta App",
                items: [
                  "Go to → developers.facebook.com/apps → Create App",
                  "Choose type: Business",
                  "App name: D-Core Auto Publisher",
                  "Link to D-Core Construction Ltd Business Manager account",
                ],
                link: "https://developers.facebook.com/apps",
                linkLabel: "Open Meta Developers",
              },
              {
                step: 2,
                title: "Add Facebook Login & Pages products",
                items: [
                  "In your app dashboard → Add Product → Facebook Login for Business",
                  "Add Product → Pages API",
                  "In Facebook Login settings → Add Valid OAuth Redirect URI:",
                ],
                code: redirectUri,
              },
              {
                step: 3,
                title: "Add Instagram Graph API",
                items: [
                  "Add Product → Instagram Graph API",
                  "Link your Instagram Business Account @dcoreconstructionltd",
                  "Copy the Instagram Business Account ID — paste it above",
                ],
                link: "https://developers.facebook.com/docs/instagram-api/getting-started",
                linkLabel: "Instagram API docs",
              },
              {
                step: 4,
                title: "Request required permissions (App Review)",
                items: [
                  "Go to App Review → Permissions and Features",
                  "Request each of the following permissions:",
                ],
                permissions: true,
              },
              {
                step: 5,
                title: "Generate a long-lived Page Access Token",
                items: [
                  "Go to Graph API Explorer → developers.facebook.com/tools/explorer",
                  "Select your app → Select your Page",
                  "Generate User Token with all required permissions",
                  "Exchange for long-lived token (valid ~60 days) via:",
                ],
                code: `GET https://graph.facebook.com/v19.0/oauth/access_token?grant_type=fb_exchange_token&client_id={APP_ID}&client_secret={APP_SECRET}&fb_exchange_token={SHORT_TOKEN}`,
                link: "https://developers.facebook.com/tools/explorer",
                linkLabel: "Open Graph API Explorer",
              },
              {
                step: 6,
                title: "Copy IDs and paste above",
                items: [
                  "App ID → Meta App ID field",
                  "App Secret → Meta App Secret field (Settings → Basic)",
                  "Page ID → Facebook Page ID field (Page About section or Graph API)",
                  "Instagram Account ID → Instagram Business Account ID field",
                  "Long-lived token → Page Access Token field",
                  "Click Save Meta Credentials → Run all tests",
                ],
              },
            ].map(({ step, title, items, link, linkLabel, code, permissions }) => (
              <div key={step} className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-[#c9a84c]/20 border border-[#c9a84c]/40 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[#c9a84c] text-xs font-bold">{step}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-semibold mb-1">{title}</p>
                  {items.map((item, i) => (
                    <p key={i} className="text-slate-400 text-xs mb-0.5">• {item}</p>
                  ))}
                  {permissions && (
                    <div className="mt-2 space-y-1">
                      {REQUIRED_PERMISSIONS.map(p => (
                        <div key={p.id} className="flex items-start gap-2 p-1.5 rounded bg-[#0a1628] border border-[#1e293b]">
                          <code className="text-[#c9a84c] text-[10px] font-mono shrink-0">{p.id}</code>
                          <span className="text-slate-500 text-[10px]">— {p.desc}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {code && (
                    <div className="mt-2 flex gap-2">
                      <div className="bg-[#0a1628] border border-[#1e293b] rounded px-2 py-1 flex-1 overflow-x-auto">
                        <code className="text-slate-400 text-[10px] font-mono whitespace-pre">{code}</code>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => copyText(code, "Snippet")}
                        className="border-[#1e293b] text-slate-500 hover:text-white h-7 px-2 shrink-0">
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

            <div className="mt-2 p-3 rounded-lg bg-slate-800/50 border border-slate-700/40">
              <p className="text-slate-400 text-xs">
                <strong className="text-white">Important:</strong> Meta requires App Review for <code className="text-[#c9a84c]">pages_manage_posts</code> and <code className="text-[#c9a84c]">instagram_content_publish</code>. 
                During development, you can test with your own accounts without approval. For public/production publishing you need approved app. 
                Instagram @dcoreconstructionltd and Facebook DCore Construction are already in Meta Business Suite — so the review process should be straightforward.
              </p>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Permissions reference */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm">Required Meta Permissions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {REQUIRED_PERMISSIONS.map(p => {
              const isGranted = status?.missingPermissions ? !status.missingPermissions.includes(p.id) : null;
              return (
                <div key={p.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#0a1628] border border-[#1e293b]">
                  <div>
                    <code className="text-[#c9a84c] text-xs font-mono">{p.id}</code>
                    <p className="text-slate-500 text-[10px]">{p.desc}</p>
                  </div>
                  {isGranted === null
                    ? <Badge className="bg-slate-800 text-slate-500 border-slate-700 text-[10px]">Not tested</Badge>
                    : isGranted
                      ? <Badge className="bg-green-900/30 text-green-400 border-green-700/40 text-[10px]">✓ Granted</Badge>
                      : <Badge className="bg-red-900/30 text-red-400 border-red-700/40 text-[10px]">Missing</Badge>}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
