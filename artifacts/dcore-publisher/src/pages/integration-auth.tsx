import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  CheckSquare, Square, ExternalLink, AlertCircle, ChevronDown,
  ChevronUp, ShieldCheck, Info, Settings, Zap,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface IntegrationDef {
  id: string;
  priority: number;
  name: string;
  emoji: string;
  description: string;
  envVars: { key: string; description: string; secret: boolean }[];
  redirectUri?: string;
  checklistItems: string[];
  manualFallback?: { label: string; url: string };
  docsUrl: string;
  docLabel: string;
  accountUrlLabel: string;
}

const INTEGRATIONS: IntegrationDef[] = [
  {
    id: "google_drive", priority: 1, name: "Google Drive", emoji: "💾",
    description: "Import project photos from the D-Core Content folder. Required for auto photo pipeline.",
    envVars: [
      { key: "GOOGLE_CLIENT_ID", description: "OAuth 2.0 Client ID from Google Cloud Console", secret: false },
      { key: "GOOGLE_CLIENT_SECRET", description: "OAuth 2.0 Client Secret — store as Replit secret", secret: true },
      { key: "GOOGLE_REFRESH_TOKEN", description: "OAuth refresh token after first authorisation — store as Replit secret", secret: true },
    ],
    redirectUri: "/api/auth/google/callback",
    checklistItems: [
      "Google account with access to D-Core Content Drive folder",
      "Google Cloud Project created at console.cloud.google.com",
      "Google Drive API enabled in the Cloud Project",
      "OAuth consent screen configured (External, test mode OK initially)",
      "OAuth 2.0 Web Application credentials created",
      "Authorised redirect URI added to OAuth credentials",
      "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET added as Replit environment secrets",
      "D-Core Content folder shared with the OAuth user or service account",
    ],
    manualFallback: { label: "Open D-Core Drive folder", url: "https://drive.google.com/drive/folders/1wNlXtRIkh9c8Vq2jtwMlXGkytiv_vT-U" },
    docsUrl: "https://console.cloud.google.com",
    docLabel: "Google Cloud Console",
    accountUrlLabel: "Drive Folder URL",
  },
  {
    id: "smtp_gmail", priority: 2, name: "SMTP / Gmail Email", emoji: "📧",
    description: "Send email campaigns and lead outreach. Required for Email Campaigns module to actually send.",
    envVars: [
      { key: "SMTP_HOST", description: "Mail server host, e.g. smtp.gmail.com", secret: false },
      { key: "SMTP_PORT", description: "Mail server port, e.g. 587 (TLS)", secret: false },
      { key: "SMTP_USER", description: "Sender email address, e.g. info@dcoreconstruction.co.uk", secret: false },
      { key: "SMTP_PASS", description: "Gmail App Password (NOT your main Gmail password) — store as Replit secret", secret: true },
    ],
    checklistItems: [
      "Gmail account: info@dcoreconstruction.co.uk accessible",
      "2-Step Verification enabled on the Gmail account",
      "Gmail App Password generated (Google Account → Security → App Passwords → Mail)",
      "SMTP_HOST=smtp.gmail.com added to Replit environment",
      "SMTP_PORT=587 added to Replit environment",
      "SMTP_USER=info@dcoreconstruction.co.uk added to Replit environment",
      "SMTP_PASS (App Password) added as Replit secret",
    ],
    manualFallback: { label: "Open Gmail", url: "https://mail.google.com" },
    docsUrl: "https://myaccount.google.com/apppasswords",
    docLabel: "Gmail App Passwords",
    accountUrlLabel: "Sender Email Address",
  },
  {
    id: "website_blog", priority: 3, name: "Website Blog / CMS", emoji: "🌐",
    description: "Auto-publish blog drafts to dcoreconstruction.co.uk. Depends on which CMS is in use.",
    envVars: [
      { key: "CMS_API_URL", description: "Base URL of your CMS REST API, e.g. https://dcoreconstruction.co.uk/wp-json/wp/v2", secret: false },
      { key: "CMS_USERNAME", description: "CMS admin username for API authentication", secret: false },
      { key: "CMS_APP_PASSWORD", description: "WordPress Application Password — store as Replit secret", secret: true },
    ],
    checklistItems: [
      "Confirm which CMS is in use (WordPress, Wix, Squarespace, custom)",
      "Admin access to dcoreconstruction.co.uk CMS",
      "For WordPress: Application Passwords enabled (Users → Profile → Application Passwords)",
      "API endpoint accessible (e.g. /wp-json/wp/v2/posts for WordPress)",
      "CMS_API_URL added to Replit environment",
      "CMS_USERNAME and CMS_APP_PASSWORD added as Replit secrets",
    ],
    manualFallback: { label: "Open website CMS admin", url: "https://dcoreconstruction.co.uk/wp-admin" },
    docsUrl: "https://developer.wordpress.org/rest-api/",
    docLabel: "WordPress REST API Docs",
    accountUrlLabel: "CMS Admin URL",
  },
  {
    id: "google_business", priority: 4, name: "Google Business Profile", emoji: "📍",
    description: "Post updates directly to D-Core's Google Business Profile listing.",
    envVars: [
      { key: "GOOGLE_CLIENT_ID", description: "Shared with Google Drive — same OAuth app can cover both", secret: false },
      { key: "GOOGLE_CLIENT_SECRET", description: "Same as Google Drive — store as Replit secret", secret: true },
      { key: "GBP_ACCOUNT_ID", description: "Google Business Profile account ID (from API response)", secret: false },
      { key: "GBP_LOCATION_ID", description: "Location ID for D-Core Construction Ltd listing", secret: false },
    ],
    redirectUri: "/api/auth/google/callback",
    checklistItems: [
      "Google account that owns the D-Core Construction Ltd GBP listing",
      "GBP listing verified by Google (physical postcard or other method)",
      "Google Cloud Project with Business Profile API enabled",
      "OAuth 2.0 credentials with scope: business.manage",
      "GBP Account ID and Location ID obtained from Business Profile API",
      "GBP_ACCOUNT_ID and GBP_LOCATION_ID added to Replit environment",
    ],
    manualFallback: { label: "Open Google Business Profile", url: "https://business.google.com" },
    docsUrl: "https://developers.google.com/my-business/reference/rest",
    docLabel: "Business Profile API Docs",
    accountUrlLabel: "GBP Profile URL",
  },
  {
    id: "facebook", priority: 5, name: "Facebook Page", emoji: "👥",
    description: "Auto-post project updates to the D-Core Construction Ltd Facebook page.",
    envVars: [
      { key: "FACEBOOK_PAGE_ID", description: "Numeric Facebook Page ID for D-Core Construction Ltd", secret: false },
      { key: "FACEBOOK_PAGE_ACCESS_TOKEN", description: "Long-lived Page Access Token — store as Replit secret", secret: true },
    ],
    checklistItems: [
      "Facebook account with admin access to D-Core Construction Ltd page",
      "Meta Developer account created at developers.facebook.com",
      "Facebook App created (type: Business)",
      "Facebook Login product added to the app",
      "Pages API permission (pages_manage_posts) requested and approved",
      "Page Access Token generated (use Graph API Explorer initially)",
      "Exchange for long-lived token (60-day expiry) and store as Replit secret",
      "Business Verification may be required for publishing permissions",
    ],
    manualFallback: { label: "Open Meta Business Suite", url: "https://business.facebook.com" },
    docsUrl: "https://developers.facebook.com",
    docLabel: "Meta Developer Console",
    accountUrlLabel: "Facebook Page URL",
  },
  {
    id: "instagram", priority: 5, name: "Instagram Business", emoji: "📸",
    description: "Auto-post project photos and updates to D-Core's Instagram Business account.",
    envVars: [
      { key: "INSTAGRAM_BUSINESS_ACCOUNT_ID", description: "Instagram Business Account ID linked to the Facebook page", secret: false },
      { key: "FACEBOOK_PAGE_ACCESS_TOKEN", description: "Shared with Facebook — same Page Access Token covers Instagram via Graph API", secret: true },
    ],
    checklistItems: [
      "Instagram account converted to Business or Creator account",
      "Instagram account linked to the D-Core Facebook Page in settings",
      "Facebook App with instagram_basic and instagram_content_publish permissions",
      "Instagram Business Account ID obtained from Graph API",
      "Same Page Access Token as Facebook covers Instagram via /v18.0/{ig-user-id}/media endpoint",
      "Image URL must be publicly accessible for Instagram media container creation",
    ],
    manualFallback: { label: "Open Instagram", url: "https://www.instagram.com" },
    docsUrl: "https://developers.facebook.com/docs/instagram-api",
    docLabel: "Instagram Graph API Docs",
    accountUrlLabel: "Instagram Profile URL",
  },
  {
    id: "linkedin", priority: 6, name: "LinkedIn Company Page", emoji: "💼",
    description: "Post project updates and company news to D-Core's LinkedIn Company Page.",
    envVars: [
      { key: "LINKEDIN_CLIENT_ID", description: "LinkedIn App Client ID from LinkedIn Developer Portal", secret: false },
      { key: "LINKEDIN_CLIENT_SECRET", description: "LinkedIn App Client Secret — store as Replit secret", secret: true },
      { key: "LINKEDIN_ACCESS_TOKEN", description: "OAuth 2.0 access token for the company page admin — store as Replit secret", secret: true },
      { key: "LINKEDIN_COMPANY_URN", description: "Company URN, e.g. urn:li:organization:12345678", secret: false },
    ],
    redirectUri: "/api/auth/linkedin/callback",
    checklistItems: [
      "LinkedIn account with Super Admin access to D-Core Construction Ltd company page",
      "LinkedIn Developer Application created at linkedin.com/developers",
      "Products: Share on LinkedIn and Sign In with LinkedIn requested",
      "OAuth redirect URI added to the app settings",
      "LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET added as Replit secrets",
      "Access token obtained via OAuth 2.0 flow and added as Replit secret",
      "Company URN obtained from LinkedIn API",
    ],
    manualFallback: { label: "Open LinkedIn Company Page", url: "https://www.linkedin.com/company/" },
    docsUrl: "https://www.linkedin.com/developers",
    docLabel: "LinkedIn Developer Portal",
    accountUrlLabel: "LinkedIn Company Page URL",
  },
  {
    id: "pinterest", priority: 7, name: "Pinterest Business", emoji: "📌",
    description: "Auto-pin project photos to D-Core's Pinterest boards.",
    envVars: [
      { key: "PINTEREST_APP_ID", description: "Pinterest App ID from developers.pinterest.com", secret: false },
      { key: "PINTEREST_APP_SECRET", description: "Pinterest App Secret — store as Replit secret", secret: true },
      { key: "PINTEREST_ACCESS_TOKEN", description: "OAuth access token — store as Replit secret", secret: true },
      { key: "PINTEREST_BOARD_ID", description: "Default Pinterest Board ID for D-Core project posts", secret: false },
    ],
    redirectUri: "/api/auth/pinterest/callback",
    checklistItems: [
      "Pinterest Business account for D-Core Construction Ltd",
      "Pinterest Developer App created at developers.pinterest.com",
      "OAuth redirect URI configured",
      "Pins:read, Pins:write, Boards:read scopes requested",
      "Access token obtained and stored as Replit secret",
      "Default board created and Board ID noted",
    ],
    manualFallback: { label: "Open Pinterest Business Hub", url: "https://business.pinterest.com" },
    docsUrl: "https://developers.pinterest.com",
    docLabel: "Pinterest Developer Docs",
    accountUrlLabel: "Pinterest Profile URL",
  },
  {
    id: "youtube", priority: 8, name: "YouTube Channel", emoji: "▶️",
    description: "Upload YouTube Shorts and project videos to D-Core's YouTube channel.",
    envVars: [
      { key: "YOUTUBE_CLIENT_ID", description: "Google OAuth Client ID with YouTube Data API v3 scope", secret: false },
      { key: "YOUTUBE_CLIENT_SECRET", description: "OAuth Client Secret — store as Replit secret", secret: true },
      { key: "YOUTUBE_REFRESH_TOKEN", description: "OAuth refresh token for the channel owner — store as Replit secret", secret: true },
    ],
    redirectUri: "/api/auth/youtube/callback",
    checklistItems: [
      "YouTube channel linked to D-Core Google account",
      "Google Cloud Project with YouTube Data API v3 enabled",
      "OAuth 2.0 credentials with scope: https://www.googleapis.com/auth/youtube.upload",
      "Channel not in limited state (no violations, API quota available)",
      "YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN added as Replit secrets",
      "Note: YouTube requires actual video files — content must be pre-recorded/rendered",
    ],
    manualFallback: { label: "Open YouTube Studio", url: "https://studio.youtube.com" },
    docsUrl: "https://developers.google.com/youtube/v3",
    docLabel: "YouTube Data API v3 Docs",
    accountUrlLabel: "YouTube Channel URL",
  },
  {
    id: "search_console", priority: 9, name: "Google Search Console", emoji: "🔍",
    description: "View search performance data for dcoreconstruction.co.uk (read-only, no posting).",
    envVars: [
      { key: "GSC_CLIENT_ID", description: "Google OAuth Client ID with Search Console scope", secret: false },
      { key: "GSC_CLIENT_SECRET", description: "OAuth Client Secret — store as Replit secret", secret: true },
      { key: "GSC_SITE_URL", description: "Verified site URL, e.g. https://dcoreconstruction.co.uk", secret: false },
    ],
    checklistItems: [
      "Google account that is a verified owner of dcoreconstruction.co.uk in Search Console",
      "Site ownership verified (DNS record, HTML file, or GA tag method)",
      "Google Cloud Project with Search Console API enabled",
      "OAuth credentials with scope: https://www.googleapis.com/auth/webmasters.readonly",
    ],
    manualFallback: { label: "Open Search Console", url: "https://search.google.com/search-console" },
    docsUrl: "https://developers.google.com/webmaster-tools",
    docLabel: "Search Console API Docs",
    accountUrlLabel: "Search Console Site URL",
  },
  {
    id: "analytics", priority: 9, name: "Google Analytics", emoji: "📊",
    description: "View website traffic and conversion data from GA4 (read-only).",
    envVars: [
      { key: "GA4_PROPERTY_ID", description: "GA4 Property ID, e.g. 123456789", secret: false },
      { key: "GA_CLIENT_ID", description: "Google OAuth Client ID with Analytics scope", secret: false },
      { key: "GA_CLIENT_SECRET", description: "OAuth Client Secret — store as Replit secret", secret: true },
    ],
    checklistItems: [
      "Google Analytics 4 property set up for dcoreconstruction.co.uk",
      "GA tracking tag installed on the website",
      "Google account with Edit or Viewer access to the GA4 property",
      "Google Cloud Project with Google Analytics Data API enabled",
      "GA4 Property ID noted from GA Admin settings",
    ],
    manualFallback: { label: "Open Google Analytics", url: "https://analytics.google.com" },
    docsUrl: "https://developers.google.com/analytics/devguides/reporting/data/v1",
    docLabel: "GA4 Data API Docs",
    accountUrlLabel: "GA4 Property URL",
  },
];

type ConnectionStatus = "not_connected" | "pending" | "connected" | "error";
interface IntegrationState {
  status: ConnectionStatus;
  accountUrl: string;
  notes: string;
  lastTested: string | null;
  lastConnected: string | null;
  checklistDone: Record<string, boolean>;
}
type AllStates = Record<string, IntegrationState>;

function defaultState(): IntegrationState {
  return { status: "not_connected", accountUrl: "", notes: "", lastTested: null, lastConnected: null, checklistDone: {} };
}

const STATUS_CONFIG: Record<ConnectionStatus, { label: string; color: string }> = {
  not_connected: { label: "Not Connected", color: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
  pending: { label: "Pending Setup", color: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  connected: { label: "Connected", color: "bg-green-900/40 text-green-400 border-green-700/40" },
  error: { label: "Error", color: "bg-red-900/40 text-red-400 border-red-700/40" },
};

export default function IntegrationAuthPage() {
  const { toast } = useToast();

  const [globalSettings, setGlobalSettings] = useState(() => {
    try { return JSON.parse(localStorage.getItem("dcore_global_settings") ?? "{}"); }
    catch { return {}; }
  });
  const [states, setStates] = useState<AllStates>(() => {
    try { return JSON.parse(localStorage.getItem("dcore_integration_states") ?? "{}"); }
    catch { return {}; }
  });
  const [expanded, setExpanded] = useState<string | null>(null);

  const getState = (id: string): IntegrationState => states[id] ?? defaultState();

  const updateState = (id: string, patch: Partial<IntegrationState>) => {
    setStates(prev => {
      const next = { ...prev, [id]: { ...defaultState(), ...prev[id], ...patch } };
      localStorage.setItem("dcore_integration_states", JSON.stringify(next));
      return next;
    });
  };

  const toggleChecklist = (id: string, item: string) => {
    const st = getState(id);
    const next = { ...st.checklistDone, [item]: !st.checklistDone[item] };
    updateState(id, { checklistDone: next });
  };

  const handleTestConnection = (id: string) => {
    toast({ title: "Connection test", description: "Test placeholder — credentials not yet configured." });
    updateState(id, { lastTested: new Date().toISOString() });
  };

  const updateGlobal = (key: string, value: boolean) => {
    const next = { ...globalSettings, [key]: value };
    setGlobalSettings(next);
    localStorage.setItem("dcore_global_settings", JSON.stringify(next));
  };

  const connectedCount = INTEGRATIONS.filter(i => getState(i.id).status === "connected").length;
  const pendingCount = INTEGRATIONS.filter(i => getState(i.id).status === "pending").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Integration Authorization Centre</h1>
        <p className="text-slate-400 text-sm">
          Configure credentials and connection status for all external integrations. API keys must be stored as Replit secrets — never in plain text fields.
        </p>
      </div>

      {/* Global Settings */}
      <Card className="bg-[#0f1f3d] border-[#c9a84c]/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#c9a84c]" />
            Global Publishing Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          <div className="flex items-center justify-between bg-[#0a1628] rounded-lg px-4 py-3">
            <div>
              <p className="text-sm text-white font-medium">Dry-Run Mode</p>
              <p className="text-xs text-slate-400">Generate and preview all posts — nothing is published to any platform.</p>
            </div>
            <Switch checked={globalSettings.dryRun ?? true} onCheckedChange={v => updateGlobal("dryRun", v)} />
          </div>
          <div className="flex items-center justify-between bg-[#0a1628] rounded-lg px-4 py-3">
            <div>
              <p className="text-sm text-white font-medium">Manual Approval Required</p>
              <p className="text-xs text-slate-400">Every post and email must be manually approved before it can go live.</p>
            </div>
            <Switch checked={globalSettings.manualApproval ?? true} onCheckedChange={v => updateGlobal("manualApproval", v)} />
          </div>
          <div className="flex items-center justify-between bg-[#0a1628] rounded-lg px-4 py-3">
            <div>
              <p className="text-sm text-white font-medium">Block Posting if Disconnected</p>
              <p className="text-xs text-slate-400">Prevent any posting to platforms that show "Not Connected" status.</p>
            </div>
            <Switch checked={globalSettings.blockIfDisconnected ?? true} onCheckedChange={v => updateGlobal("blockIfDisconnected", v)} />
          </div>
          <div className="grid grid-cols-3 gap-3 pt-1">
            {[
              { label: "Connected", value: connectedCount, color: "text-green-400" },
              { label: "Pending Setup", value: pendingCount, color: "text-amber-400" },
              { label: "Not Connected", value: INTEGRATIONS.length - connectedCount - pendingCount, color: "text-slate-400" },
            ].map(s => (
              <div key={s.label} className="bg-[#0a1628] rounded-lg p-3 text-center">
                <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-[10px] text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Security Notice */}
      <div className="flex items-start gap-3 bg-blue-900/20 border border-blue-700/30 rounded-xl p-4">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-blue-300 font-medium mb-1">How to store credentials securely</p>
          <p className="text-xs text-blue-400">
            All API keys, OAuth secrets, and tokens must be added as <strong>Replit Environment Secrets</strong> (not in these forms).
            Go to <strong>Replit → Secrets</strong> tab and add each key listed below. The app reads them automatically at startup.
            These forms track setup progress and connection status only — no secrets are stored here.
          </p>
        </div>
      </div>

      {/* Priority guide */}
      <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Recommended Setup Priority</p>
        <div className="flex flex-wrap gap-2">
          {INTEGRATIONS.filter((v, i, a) => a.findIndex(x => x.priority === v.priority) === i).sort((a, b) => a.priority - b.priority).flatMap(({ priority }) => {
            const group = INTEGRATIONS.filter(i => i.priority === priority);
            return group.map((integ, j) => (
              <div key={integ.id} className="flex items-center gap-1.5 bg-[#0a1628] rounded-full px-3 py-1 text-xs">
                <span className="w-4 h-4 rounded-full bg-[#c9a84c]/20 text-[#c9a84c] text-[10px] flex items-center justify-center font-bold">{integ.priority}</span>
                <span className="text-slate-300">{integ.emoji} {integ.name}</span>
              </div>
            ));
          })}
        </div>
      </div>

      {/* Integration cards */}
      <div className="space-y-3">
        {INTEGRATIONS.map(integ => {
          const st = getState(integ.id);
          const isExpanded = expanded === integ.id;
          const statusConf = STATUS_CONFIG[st.status];
          const completedItems = Object.values(st.checklistDone).filter(Boolean).length;
          const totalItems = integ.checklistItems.length;

          return (
            <Card key={integ.id} className="bg-[#0f1f3d] border-[#1e293b] overflow-hidden">
              {/* Header row */}
              <button
                className="w-full flex items-center gap-4 p-4 text-left hover:bg-[#0a1628]/50 transition-colors"
                onClick={() => setExpanded(isExpanded ? null : integ.id)}
              >
                <div className="w-10 h-10 rounded-xl bg-[#0a1628] flex items-center justify-center text-xl shrink-0">
                  {integ.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <span className="text-white font-semibold text-sm">{integ.name}</span>
                    <Badge className={`text-xs border ${statusConf.color}`}>{statusConf.label}</Badge>
                    <span className="text-[10px] bg-[#0a1628] text-slate-500 rounded-full px-2 py-0.5">
                      Priority {integ.priority}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">{integ.description}</p>
                  <p className="text-[10px] text-slate-600 mt-0.5">Checklist: {completedItems}/{totalItems} done</p>
                </div>
                {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />}
              </button>

              {/* Expanded body */}
              {isExpanded && (
                <div className="border-t border-[#1e293b] p-5 space-y-5">
                  {/* Status + Account URL */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Connection Status</Label>
                      <div className="flex gap-1.5 flex-wrap">
                        {(["not_connected", "pending", "connected", "error"] as ConnectionStatus[]).map(s => (
                          <button
                            key={s}
                            onClick={() => updateState(integ.id, { status: s })}
                            className={`text-xs px-3 py-1 rounded-full border transition-colors ${st.status === s ? STATUS_CONFIG[s].color : "border-[#1e293b] text-slate-500 hover:text-slate-300"}`}
                          >
                            {STATUS_CONFIG[s].label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">{integ.accountUrlLabel}</Label>
                      <Input
                        value={st.accountUrl}
                        onChange={e => updateState(integ.id, { accountUrl: e.target.value })}
                        className="bg-[#0a1628] border-[#1e293b] text-slate-300 h-8 text-xs"
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  {/* Required Env Vars */}
                  <div>
                    <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-2">Required Replit Secrets / Environment Variables</p>
                    <div className="space-y-1.5">
                      {integ.envVars.map(ev => (
                        <div key={ev.key} className="flex items-start gap-3 bg-[#0a1628] rounded-lg px-3 py-2">
                          <code className={`text-xs font-mono shrink-0 ${ev.secret ? "text-amber-300" : "text-blue-300"}`}>{ev.key}</code>
                          <span className="text-xs text-slate-400">{ev.description}</span>
                          {ev.secret && <span className="shrink-0 text-[9px] bg-amber-900/40 text-amber-400 border border-amber-700/40 rounded px-1.5 py-0.5 ml-auto">SECRET</span>}
                        </div>
                      ))}
                    </div>
                    {integ.redirectUri && (
                      <div className="mt-2 flex items-center gap-2 bg-[#0a1628] rounded-lg px-3 py-2">
                        <span className="text-xs text-slate-500">Callback/Redirect URI:</span>
                        <code className="text-xs text-slate-300 font-mono">{window.location.origin}{integ.redirectUri}</code>
                      </div>
                    )}
                  </div>

                  {/* Setup Checklist */}
                  <div>
                    <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-2">
                      Setup Checklist — {completedItems}/{totalItems} complete
                    </p>
                    <div className="space-y-1.5">
                      {integ.checklistItems.map(item => (
                        <button
                          key={item}
                          onClick={() => toggleChecklist(integ.id, item)}
                          className="w-full flex items-start gap-2.5 text-left bg-[#0a1628] rounded-lg px-3 py-2 hover:bg-[#0f1f3d] transition-colors"
                        >
                          {st.checklistDone[item]
                            ? <CheckSquare className="w-3.5 h-3.5 text-green-400 shrink-0 mt-0.5" />
                            : <Square className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
                          }
                          <span className={`text-xs ${st.checklistDone[item] ? "text-slate-500 line-through" : "text-slate-300"}`}>
                            {item}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Last test + notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-[#0a1628] rounded-lg p-3 text-xs space-y-1">
                      <p className="text-slate-500 font-medium">Last Test Result</p>
                      <p className="text-slate-400">{st.lastTested ? `Tested ${new Date(st.lastTested).toLocaleString("en-GB")}` : "Not tested yet"}</p>
                      <p className="text-slate-500 font-medium mt-2">Last Connected</p>
                      <p className="text-slate-400">{st.lastConnected ? new Date(st.lastConnected).toLocaleString("en-GB") : "Never"}</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Owner Notes</Label>
                      <Textarea
                        value={st.notes}
                        onChange={e => updateState(integ.id, { notes: e.target.value })}
                        rows={3}
                        className="bg-[#0a1628] border-[#1e293b] text-slate-300 text-xs resize-none"
                        placeholder="Account owner, contact info, any blockers…"
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleTestConnection(integ.id)}
                      className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] text-xs"
                      disabled={st.status === "not_connected"}
                    >
                      <Zap className="w-3 h-3 mr-1.5" />
                      Test Connection
                      {st.status === "not_connected" && <span className="ml-1 text-slate-500">(set credentials first)</span>}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(integ.docsUrl, "_blank")}
                      className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] text-xs"
                    >
                      <ExternalLink className="w-3 h-3 mr-1.5" />
                      {integ.docLabel}
                    </Button>
                    {integ.manualFallback && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open(integ.manualFallback!.url, "_blank")}
                        className="border-[#1e293b] text-[#c9a84c] hover:bg-[#c9a84c]/10 text-xs"
                      >
                        <ExternalLink className="w-3 h-3 mr-1.5" />
                        {integ.manualFallback.label}
                      </Button>
                    )}
                  </div>

                  {st.status !== "connected" && (
                    <div className="flex items-start gap-2 bg-amber-900/20 border border-amber-700/30 rounded-lg p-3">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-300">
                        <strong>Manual fallback active.</strong> Until this integration is connected, copy generated content manually using the link above. No automated posting will occur.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
