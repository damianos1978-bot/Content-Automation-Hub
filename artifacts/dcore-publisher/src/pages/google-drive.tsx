import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FolderOpen, ExternalLink, CheckSquare, Square, Cloud, AlertCircle,
  Folder, RefreshCw, Info, ChevronRight, Copy, Check, Zap,
  MessageSquare, Key, Link2, Image, ScanSearch, Layers, Star,
  GitCompare, FileText, Move, Archive, ArrowRight, ShieldCheck,
  ToggleLeft, ToggleRight, Clock,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1wNlXtRIkh9c8Vq2jtwMlXGkytiv_vT-U";
const DRIVE_FOLDER_ID = "1wNlXtRIkh9c8Vq2jtwMlXGkytiv_vT-U";

const FOLDER_STRUCTURE = [
  { name: "Prace do importu", emoji: "📥", desc: "Raw project photos ready to be imported into the pipeline", color: "text-blue-400", badge: "Import Queue" },
  { name: "Wybrane do postów", emoji: "✅", desc: "Selected and approved photos for social media posting", color: "text-green-400", badge: "Selected" },
  { name: "Before After", emoji: "🔄", desc: "Before/after comparison pairs for project showcases", color: "text-purple-400", badge: "Comparison" },
  { name: "Blog Images", emoji: "📝", desc: "Formatted images for website blog posts and articles", color: "text-orange-400", badge: "Blog" },
  { name: "Social Ready", emoji: "📱", desc: "Cropped and sized for each platform (1:1, 4:5, 16:9)", color: "text-pink-400", badge: "Social" },
  { name: "Archive", emoji: "🗂️", desc: "Completed and processed project archive — do not re-import", color: "text-slate-400", badge: "Archive" },
  { name: "00_MASTER_ASSETS", emoji: "⭐", desc: "Brand assets, logo files, reusable templates — pinned at top", color: "text-[#c9a84c]", badge: "Master" },
];

const FUTURE_WORKFLOWS = [
  {
    icon: ScanSearch,
    title: "Scan New Files",
    desc: "Automatically detect new photos added to 'Prace do importu' since last sync",
    trigger: "Scheduled or manual",
    requires: "Drive API read access",
    status: "pending_api",
  },
  {
    icon: Layers,
    title: "Group by Project",
    desc: "Cluster photos by shooting date, folder name, or filename pattern to suggest project groupings",
    trigger: "After scan",
    requires: "Drive API + AI grouping",
    status: "pending_api",
  },
  {
    icon: Star,
    title: "Select Best Photos",
    desc: "Score photos by sharpness, lighting, and composition to surface the top candidates automatically",
    trigger: "After grouping",
    requires: "Vision API (future)",
    status: "future",
  },
  {
    icon: GitCompare,
    title: "Detect Before / After",
    desc: "Identify matching before/after pairs from naming patterns or metadata and move to Before After folder",
    trigger: "After grouping",
    requires: "Drive API write access",
    status: "pending_api",
  },
  {
    icon: FileText,
    title: "Create Content Pack",
    desc: "Generate a full D-Core content pack (social captions, blog article, hashtags) from the grouped photos",
    trigger: "After photo selection",
    requires: "Auto Publisher pipeline",
    status: "ready_when_connected",
  },
  {
    icon: Move,
    title: "Move / Copy Selected",
    desc: "Copy approved images to 'Wybrane do postów' and 'Social Ready' with correct crops for each platform",
    trigger: "After content pack created",
    requires: "Drive API write access",
    status: "pending_api",
  },
  {
    icon: Archive,
    title: "Archive Processed Files",
    desc: "Move processed originals from 'Prace do importu' to Archive automatically once posted",
    trigger: "After post confirmed",
    requires: "Drive API write access",
    status: "pending_api",
  },
];

const WORKFLOW_STATUS = {
  pending_api: { label: "Needs Drive API", color: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  future: { label: "Future Feature", color: "bg-purple-900/40 text-purple-300 border-purple-700/40" },
  ready_when_connected: { label: "Ready on Connect", color: "bg-blue-900/40 text-blue-300 border-blue-700/40" },
};

const OAUTH_CHECKLIST = [
  { id: "gcp", label: "Create a Google Cloud Project at console.cloud.google.com", link: "https://console.cloud.google.com" },
  { id: "drive_api", label: "Enable Google Drive API inside the Cloud Project" },
  { id: "oauth_screen", label: "Configure OAuth consent screen (External, add your email as test user)" },
  { id: "credentials", label: "Create OAuth 2.0 credentials — type: Web Application" },
  { id: "redirect", label: "Add authorised redirect URI: https://content-automation-hub.replit.app/api/auth/google/callback" },
  { id: "env_client_id", label: "Add GOOGLE_CLIENT_ID as a Replit environment secret" },
  { id: "env_client_secret", label: "Add GOOGLE_CLIENT_SECRET as a Replit environment secret" },
  { id: "scope", label: "Request scope: https://www.googleapis.com/auth/drive.readonly" },
  { id: "share_folder", label: "Share the D-Core Content folder with the authorised Google account" },
  { id: "test_pass", label: "Click 'Test Connection' and confirm it returns success" },
];

const SYNC_MODES = [
  { value: "disabled", label: "Disabled — no auto-sync" },
  { value: "manual", label: "Manual only — sync on demand" },
  { value: "hourly", label: "Hourly (requires OAuth)" },
  { value: "daily", label: "Daily at 06:00 (requires OAuth)" },
];

interface DriveConfig {
  folderUrl: string;
  folderIdOverride: string;
  oauthStatus: "not_started" | "in_progress" | "authorized" | "error";
  syncMode: string;
  manualImportMode: boolean;
  lastSync: string | null;
  lastTestResult: "untested" | "pass" | "fail";
  lastTested: string | null;
  notes: string;
  checklist: Record<string, boolean>;
}

const DEFAULT: DriveConfig = {
  folderUrl: DRIVE_FOLDER_URL,
  folderIdOverride: "",
  oauthStatus: "not_started",
  syncMode: "disabled",
  manualImportMode: true,
  lastSync: null,
  lastTestResult: "untested",
  lastTested: null,
  notes: "",
  checklist: {},
};

const OAUTH_STATUS_CONF = {
  not_started: { label: "Not Started", color: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
  in_progress: { label: "In Progress", color: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  authorized: { label: "Authorized ✓", color: "bg-green-900/40 text-green-400 border-green-700/40" },
  error: { label: "Error", color: "bg-red-900/40 text-red-400 border-red-700/40" },
};

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function GoogleDrivePage() {
  const { toast } = useToast();
  const [cfg, setCfg] = useState<DriveConfig>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("dcore_gdrive_config") ?? "{}");
      const legacyChecklist = JSON.parse(localStorage.getItem("dcore_gdrive_checklist") ?? "{}");
      const legacyUrl = localStorage.getItem("dcore_gdrive_folder_url") ?? "";
      return { ...DEFAULT, ...stored, checklist: { ...legacyChecklist, ...(stored.checklist ?? {}) }, folderUrl: stored.folderUrl || legacyUrl || DRIVE_FOLDER_URL };
    } catch { return DEFAULT; }
  });
  const [editingUrl, setEditingUrl] = useState(false);
  const [urlInput, setUrlInput] = useState(cfg.folderUrl);
  const [copied, setCopied] = useState(false);
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [testLoading, setTestLoading] = useState(false);

  const save = (patch: Partial<DriveConfig>) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    localStorage.setItem("dcore_gdrive_config", JSON.stringify(next));
  };

  const toggle = (id: string) => save({ checklist: { ...cfg.checklist, [id]: !cfg.checklist[id] } });
  const completedCount = OAUTH_CHECKLIST.filter(i => cfg.checklist[i.id]).length;
  const isFullySetup = cfg.oauthStatus === "authorized" && cfg.lastTestResult === "pass";
  const folderId = cfg.folderIdOverride || DRIVE_FOLDER_ID;

  const handleAuthorize = () => {
    window.location.href = "/api/gdrive/auth";
  };

  const handleTest = async () => {
    const now = new Date().toISOString();
    setTestLoading(true);
    try {
      const res = await fetch(`${BASE}/api/gdrive/test`);
      const result = await res.json() as { ok: boolean; error?: string; message?: string; fileCount?: number; files?: DriveFile[]; needsReauth?: boolean; authorizedAt?: string };
      if (result.ok) {
        save({ lastTested: now, lastTestResult: "pass", oauthStatus: "authorized" });
        setDriveFiles(result.files ?? []);
        toast({ title: `✓ Drive connected — ${result.fileCount ?? 0} file${result.fileCount !== 1 ? "s" : ""} in folder` });
      } else if (result.error === "not_configured") {
        save({ lastTested: now, lastTestResult: "fail" });
        toast({ title: "Not configured", description: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to Replit Secrets.", variant: "destructive" });
      } else if (result.error === "not_authorized" || result.needsReauth) {
        save({ lastTested: now, lastTestResult: "fail", oauthStatus: "not_started" });
        toast({ title: "Not authorized", description: "Click 'Authorize' to connect Google Drive.", variant: "destructive" });
      } else {
        save({ lastTested: now, lastTestResult: "fail" });
        toast({ title: "Connection failed", description: result.message ?? result.error ?? "Unknown error", variant: "destructive" });
      }
    } catch {
      save({ lastTested: now, lastTestResult: "fail" });
      toast({ title: "Test failed", description: "Could not reach API server.", variant: "destructive" });
    } finally {
      setTestLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthResult = params.get("oauth");
    const oauthMessage = params.get("message");
    const now = new Date().toISOString();
    if (oauthResult === "success") {
      save({ oauthStatus: "authorized" });
      toast({ title: "Google Drive authorized ✓", description: "Click Test to verify the connection and list files." });
      window.history.replaceState({}, "", window.location.pathname);
    } else if (oauthResult === "error") {
      save({ oauthStatus: "error", lastTested: now, lastTestResult: "fail" });
      toast({ title: "Authorization failed", description: decodeURIComponent(oauthMessage ?? "Unknown error"), variant: "destructive" });
      window.history.replaceState({}, "", window.location.pathname);
    } else {
      fetch(`${BASE}/api/gdrive/status`)
        .then(r => r.json() as Promise<{ configured: boolean; authorized: boolean }>)
        .then(s => { if (s.authorized && cfg.oauthStatus !== "authorized") save({ oauthStatus: "authorized" }); })
        .catch(() => {});
    }
  }, []);

  const copyId = () => {
    navigator.clipboard.writeText(folderId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const saveFolderUrl = () => {
    save({ folderUrl: urlInput });
    localStorage.setItem("dcore_gdrive_folder_url", urlInput);
    setEditingUrl(false);
    toast({ title: "Folder URL saved" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Google Drive Connection</h1>
        <p className="text-slate-400 text-sm">
          Connect the D-Core Content folder for photo import, content pipeline integration, and archive management.
        </p>
      </div>

      {/* Status bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "OAuth Status", value: OAUTH_STATUS_CONF[cfg.oauthStatus].label, color: OAUTH_STATUS_CONF[cfg.oauthStatus].color },
          { label: "Sync Mode", value: SYNC_MODES.find(m => m.value === cfg.syncMode)?.label.split(" —")[0] ?? "—", color: "bg-slate-700/40 text-slate-300 border-slate-600/40" },
          { label: "Last Sync", value: cfg.lastSync ? new Date(cfg.lastSync).toLocaleDateString("en-GB") : "Never", color: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
          { label: "Connection Test", value: cfg.lastTestResult === "pass" ? "Pass ✓" : cfg.lastTestResult === "fail" ? "Failed" : "Untested", color: cfg.lastTestResult === "pass" ? "bg-green-900/40 text-green-400 border-green-700/40" : "bg-slate-700/40 text-slate-400 border-slate-600/40" },
        ].map(s => (
          <div key={s.label} className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-3">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">{s.label}</p>
            <Badge className={`text-[11px] border ${s.color}`}>{s.value}</Badge>
          </div>
        ))}
      </div>

      {/* Folder URL card */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardContent className="p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#c9a84c]/10 flex items-center justify-center">
              <Cloud className="w-5 h-5 text-[#c9a84c]" />
            </div>
            <div className="flex-1">
              <p className="text-white font-semibold text-sm">D-Core Content Folder</p>
              <p className="text-xs text-slate-400">Google Drive root folder for all project media</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => window.open(cfg.folderUrl, "_blank")}
                className="border-[#1e293b] text-slate-300 hover:text-white text-xs h-7">
                <FolderOpen className="w-3 h-3 mr-1" /> Open Drive <ExternalLink className="w-3 h-3 ml-1" />
              </Button>
              <Button size="sm" onClick={handleAuthorize}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-7">
                <Link2 className="w-3 h-3 mr-1" /> Authorize
              </Button>
              <Button size="sm" onClick={handleTest} disabled={testLoading}
                className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-7">
                {testLoading
                  ? <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />Testing…</>
                  : <><Zap className="w-3 h-3 mr-1" /> Test</>}
              </Button>
            </div>
          </div>

          {editingUrl ? (
            <div className="flex gap-2 mb-3">
              <Input value={urlInput} onChange={e => setUrlInput(e.target.value)}
                className="bg-[#0a1628] border-[#1e293b] text-slate-300 text-xs h-8"
                placeholder="https://drive.google.com/drive/folders/..." />
              <Button size="sm" onClick={saveFolderUrl} className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold h-8 text-xs shrink-0">Save</Button>
              <Button size="sm" variant="ghost" onClick={() => setEditingUrl(false)} className="text-slate-400 h-8 text-xs shrink-0">Cancel</Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-3">
              <code className="flex-1 text-xs text-[#c9a84c] bg-[#0a1628] rounded px-3 py-2 border border-[#1e293b] truncate">{cfg.folderUrl}</code>
              <Button size="sm" variant="ghost" onClick={() => { setUrlInput(cfg.folderUrl); setEditingUrl(true); }} className="text-slate-400 hover:text-white h-8 text-xs shrink-0">Edit</Button>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Folder ID:</span>
            <code className="text-slate-400 font-mono">{folderId}</code>
            <button onClick={copyId} className="text-slate-600 hover:text-slate-300 transition-colors ml-0.5">
              {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-[#1e293b]">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Sync Mode</Label>
              <Select value={cfg.syncMode} onValueChange={v => save({ syncMode: v })}>
                <SelectTrigger className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                  {SYNC_MODES.map(m => <SelectItem key={m.value} value={m.value} className="text-slate-300 text-xs">{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
              {cfg.syncMode !== "disabled" && cfg.oauthStatus !== "authorized" && (
                <p className="text-[10px] text-amber-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Sync stays paused until OAuth is authorized and test passes
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">OAuth Status</Label>
              <Select value={cfg.oauthStatus} onValueChange={v => save({ oauthStatus: v as DriveConfig["oauthStatus"] })}>
                <SelectTrigger className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                  {(["not_started","in_progress","authorized","error"] as const).map(s => (
                    <SelectItem key={s} value={s} className="text-slate-300 text-xs">{OAUTH_STATUS_CONF[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400 flex items-center gap-1.5">
                {cfg.manualImportMode ? <ToggleRight className="w-3.5 h-3.5 text-green-400" /> : <ToggleLeft className="w-3.5 h-3.5 text-slate-500" />}
                Manual Import Mode
              </Label>
              <button onClick={() => save({ manualImportMode: !cfg.manualImportMode })}
                className={`w-full h-8 rounded-md border text-xs px-3 text-left transition-colors ${cfg.manualImportMode ? "bg-green-900/20 border-green-700/40 text-green-300" : "bg-[#0a1628] border-[#1e293b] text-slate-400"}`}>
                {cfg.manualImportMode ? "ON — copy Drive links manually into projects" : "OFF — automated import only"}
              </button>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Last Sync
              </Label>
              <div className="h-8 bg-[#0a1628] border border-[#1e293b] rounded-md px-3 flex items-center text-xs text-slate-400">
                {cfg.lastSync ? new Date(cfg.lastSync).toLocaleString("en-GB") : "Never synced"}
              </div>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs text-slate-400">Notes</Label>
              <Textarea value={cfg.notes} onChange={e => save({ notes: e.target.value })}
                rows={2} className="bg-[#0a1628] border-[#1e293b] text-slate-300 text-sm resize-none"
                placeholder="Credentials location, folder sharing notes, access details..." />
            </div>
          </div>
        </CardContent>
      </Card>

      {driveFiles.length > 0 && (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-[#c9a84c]" />
                <p className="text-sm font-semibold text-white">Files in Drive Folder</p>
                <Badge className="text-[10px] bg-green-900/40 text-green-400 border-green-700/40">
                  {driveFiles.length} file{driveFiles.length !== 1 ? "s" : ""}
                </Badge>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setDriveFiles([])}
                className="text-slate-500 hover:text-slate-300 h-6 text-xs">Clear</Button>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {driveFiles.map(f => (
                <div key={f.id} className="flex items-center gap-2.5 bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2">
                  <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="text-xs text-slate-300 truncate flex-1">{f.name}</span>
                  {f.size && (
                    <span className="text-[10px] text-slate-600 shrink-0">
                      {Math.round(parseInt(f.size, 10) / 1024)} KB
                    </span>
                  )}
                  {f.modifiedTime && (
                    <span className="text-[10px] text-slate-600 shrink-0 ml-2">
                      {new Date(f.modifiedTime).toLocaleDateString("en-GB")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="modes">
        <TabsList className="w-full bg-[#0f1f3d] border border-[#1e293b] grid grid-cols-4">
          <TabsTrigger value="modes" className="data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">Access Modes</TabsTrigger>
          <TabsTrigger value="folders" className="data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">Folder Structure</TabsTrigger>
          <TabsTrigger value="workflows" className="data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">Future Workflows</TabsTrigger>
          <TabsTrigger value="fallback" className="data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">Manual Fallback</TabsTrigger>
        </TabsList>

        {/* Tab 1: Modes */}
        <TabsContent value="modes" className="space-y-4 mt-5">
          <div className="flex items-start gap-2 bg-amber-900/20 border border-amber-700/30 rounded-xl p-3">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-300">
              <strong>Important:</strong> Using Google Drive as a ChatGPT plugin does NOT automatically give this Replit app permission to access your Drive.
              These are two completely separate authorizations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Mode 1 */}
            <div className="bg-[#0f1f3d] border border-blue-700/30 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-900/30 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">Mode 1: ChatGPT / Drive Plugin</p>
                  <Badge className="text-[10px] bg-blue-900/40 text-blue-300 border-blue-700/40">Available Now</Badge>
                </div>
              </div>
              <div className="space-y-2 mb-4">
                {[
                  "Lets ChatGPT read your Drive files inside a conversation",
                  "Great for: referencing project specs, reading documents, inspecting file names",
                  "Auth is between ChatGPT ↔ Google — not this app",
                  "Replit Auto Publisher gets zero access from this",
                  "Useful for asking ChatGPT 'what photos are in Prace do importu?'",
                ].map((t, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                    <ChevronRight className="w-3 h-3 text-blue-400 shrink-0 mt-0.5" />
                    <span>{t}</span>
                  </div>
                ))}
              </div>
              <div className="bg-[#0a1628] rounded-lg p-3 border border-blue-700/20">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">What it enables</p>
                <p className="text-xs text-blue-300">Reference Drive content inside ChatGPT chats — manual copying to Auto Publisher still required</p>
              </div>
            </div>

            {/* Mode 2 */}
            <div className="bg-[#0f1f3d] border border-[#c9a84c]/30 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#c9a84c]/10 flex items-center justify-center">
                  <Key className="w-5 h-5 text-[#c9a84c]" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">Mode 2: Real App Integration (OAuth)</p>
                  <Badge className="text-[10px] bg-amber-900/40 text-amber-300 border-amber-700/40">Requires Setup</Badge>
                </div>
              </div>
              <div className="space-y-2 mb-4">
                {[
                  "Auto Publisher gets its own Drive API access via OAuth 2.0",
                  "Requires: Google Cloud Project + Drive API enabled",
                  "Credentials (Client ID + Secret) stored as Replit secrets",
                  "User completes one-time OAuth authorization in the app",
                  "Enables: auto-scan, photo import, archive, blog image push",
                ].map((t, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                    <ChevronRight className="w-3 h-3 text-[#c9a84c] shrink-0 mt-0.5" />
                    <span>{t}</span>
                  </div>
                ))}
              </div>
              <div className="bg-[#0a1628] rounded-lg p-3 border border-[#c9a84c]/20">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">What it enables</p>
                <p className="text-xs text-[#c9a84c]">Full auto-import pipeline — scan, group, select, publish, archive without manual steps</p>
              </div>
            </div>
          </div>

          {/* Comparison table */}
          <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1e293b]">
              <p className="text-sm text-white font-semibold">What each mode can do</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#0a1628]">
                    <th className="text-left text-slate-500 font-medium px-4 py-2.5 w-1/2">Capability</th>
                    <th className="text-center text-blue-400 font-medium px-3 py-2.5">ChatGPT Plugin</th>
                    <th className="text-center text-[#c9a84c] font-medium px-3 py-2.5">App OAuth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]">
                  {[
                    ["Reference Drive files in ChatGPT chat", true, false],
                    ["Auto Publisher reads Drive at runtime", false, true],
                    ["Auto-scan 'Prace do importu' folder", false, true],
                    ["Move/copy files between folders", false, true],
                    ["Archive processed files", false, true],
                    ["Requires Replit secrets (Client ID/Secret)", false, true],
                    ["Works right now without any setup", true, false],
                  ].map(([cap, chatgpt, oauth]) => (
                    <tr key={String(cap)} className="hover:bg-[#0a1628]/50">
                      <td className="text-slate-400 px-4 py-2.5">{String(cap)}</td>
                      <td className="text-center px-3 py-2.5">
                        {chatgpt ? <Check className="w-4 h-4 text-green-400 mx-auto" /> : <span className="text-slate-700 text-base">—</span>}
                      </td>
                      <td className="text-center px-3 py-2.5">
                        {oauth ? <Check className="w-4 h-4 text-green-400 mx-auto" /> : <span className="text-slate-700 text-base">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* OAuth Setup Checklist */}
          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#c9a84c]" />
                  OAuth / API Setup Checklist (Mode 2)
                </CardTitle>
                <span className="text-xs text-slate-500">{completedCount}/{OAUTH_CHECKLIST.length} done</span>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {OAUTH_CHECKLIST.map((item, i) => (
                <button key={item.id} onClick={() => toggle(item.id)}
                  className="w-full flex items-start gap-3 text-left bg-[#0a1628] rounded-lg px-3 py-2.5 hover:bg-[#0f1f3d] transition-colors">
                  <span className="text-[10px] text-slate-600 font-mono w-3 mt-1 shrink-0">{i + 1}</span>
                  {cfg.checklist[item.id]
                    ? <CheckSquare className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                    : <Square className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />}
                  <span className={`text-sm flex-1 ${cfg.checklist[item.id] ? "text-slate-500 line-through" : "text-slate-300"}`}>
                    {item.label}
                  </span>
                  {item.link && (
                    <a href={item.link} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                      className="text-slate-500 hover:text-[#c9a84c] shrink-0">
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </button>
              ))}
              <div className="flex items-center gap-2 pt-2">
                <Button size="sm" variant="outline" onClick={() => window.open("https://console.cloud.google.com", "_blank")}
                  className="border-[#1e293b] text-slate-300 hover:text-white text-xs">
                  <ExternalLink className="w-3 h-3 mr-1.5" /> Google Cloud Console
                </Button>
                <Button size="sm" variant="outline" onClick={() => window.open("https://docs.replit.com/replit-workspace/storing-sensitive-information-environment-variables", "_blank")}
                  className="border-[#1e293b] text-slate-300 hover:text-white text-xs">
                  <ShieldCheck className="w-3 h-3 mr-1.5" /> Replit Secrets Docs
                </Button>
              </div>
              <div className="flex items-start gap-2 bg-blue-900/20 border border-blue-700/30 rounded-lg p-3 mt-2">
                <Info className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <p className="text-xs text-blue-300">
                  Credentials go into Replit Secrets (padlock icon in sidebar), not into this form. They are never visible in the app UI.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Folder Structure */}
        <TabsContent value="folders" className="space-y-4 mt-5">
          <div className="flex items-start gap-2 bg-blue-900/20 border border-blue-700/30 rounded-xl p-3">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-300">
              Create these sub-folders inside the D-Core Content folder on Google Drive. The auto-import workflow will scan and move files between them.
              The folder structure is fixed — do not rename folders or the import pipeline will not find them.
            </p>
          </div>

          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-sm flex items-center gap-2">
                <Folder className="w-4 h-4 text-[#c9a84c]" />
                D-Core Content /
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {FOLDER_STRUCTURE.map(folder => (
                <div key={folder.name} className="bg-[#0a1628] rounded-lg px-4 py-3 flex items-center gap-3">
                  <span className="text-xl shrink-0">{folder.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className={`text-sm font-semibold font-mono ${folder.color}`}>{folder.name}</span>
                      <Badge className="text-[10px] bg-slate-700/40 text-slate-400 border-slate-600/40">{folder.badge}</Badge>
                    </div>
                    <p className="text-xs text-slate-400">{folder.desc}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* File flow diagram */}
          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-sm flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#c9a84c]" />
                File Flow (once API connected)
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center gap-2 flex-wrap text-xs">
                {[
                  { folder: "Prace do importu", emoji: "📥", desc: "Raw photos arrive here" },
                  { folder: "Wybrane do postów", emoji: "✅", desc: "After review + approval" },
                  { folder: "Social Ready", emoji: "📱", desc: "After cropping" },
                  { folder: "Archive", emoji: "🗂️", desc: "After posting" },
                ].map((step, i, arr) => (
                  <div key={step.folder} className="flex items-center gap-2">
                    <div className="bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2 text-center">
                      <span className="text-base block mb-0.5">{step.emoji}</span>
                      <p className="text-[10px] text-white font-medium">{step.folder}</p>
                      <p className="text-[9px] text-slate-500">{step.desc}</p>
                    </div>
                    {i < arr.length - 1 && <ArrowRight className="w-4 h-4 text-[#c9a84c] shrink-0" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Future Workflows */}
        <TabsContent value="workflows" className="space-y-3 mt-5">
          <div className="flex items-start gap-2 bg-slate-800/40 border border-[#1e293b] rounded-xl p-3">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-400">
              These workflows are planned for after the Drive API connection is active. They run automatically in sequence once triggered.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FUTURE_WORKFLOWS.map((wf, i) => {
              const statusConf = WORKFLOW_STATUS[wf.status as keyof typeof WORKFLOW_STATUS];
              return (
                <div key={wf.title} className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-8 h-8 rounded-lg bg-[#c9a84c]/10 flex items-center justify-center shrink-0">
                      <wf.icon className="w-4 h-4 text-[#c9a84c]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="text-[10px] text-slate-600 font-mono">Step {i + 1}</span>
                        <span className="text-sm text-white font-semibold">{wf.title}</span>
                      </div>
                      <Badge className={`text-[10px] border ${statusConf.color}`}>{statusConf.label}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mb-3">{wf.desc}</p>
                  <div className="space-y-1 text-[10px]">
                    <div className="flex items-center gap-2 text-slate-500">
                      <Zap className="w-3 h-3" /><span>Trigger: {wf.trigger}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <Key className="w-3 h-3" /><span>Requires: {wf.requires}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-700/20 border border-[#1e293b] rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-400">
              All workflows above are <strong className="text-slate-300">inactive</strong> until OAuth credentials are configured and the connection test passes.
              No files will be moved or modified until that point.
            </p>
          </div>
        </TabsContent>

        {/* Tab 4: Manual Fallback */}
        <TabsContent value="fallback" className="space-y-4 mt-5">
          <div className="flex items-start gap-2 bg-green-900/20 border border-green-700/30 rounded-xl p-3">
            <Check className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
            <p className="text-xs text-green-300">
              The manual fallback is fully operational right now — no API connection needed. Use it until OAuth is configured and the connection test passes.
            </p>
          </div>

          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-sm flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#c9a84c]" />
                Manual Import — Step by Step
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {[
                { step: 1, title: "Upload photos to Drive", desc: "Add project photos to the 'Prace do importu' folder in D-Core Content on Google Drive" },
                { step: 2, title: "Get the file/folder link", desc: "Right-click the file or folder in Drive → 'Get link' → set to 'Anyone with the link'" },
                { step: 3, title: "Create a new project", desc: "Open Auto Publisher → New Project → fill in project details and service type" },
                { step: 4, title: "Paste the Drive link", desc: "In the project form, paste the Drive folder or file link into the 'Media / Drive Link' field" },
                { step: 5, title: "Generate the content pack", desc: "Click Generate — the app creates all platform captions, blog article, and hashtags" },
                { step: 6, title: "Download photos manually", desc: "Download the photos from Drive, attach them when posting manually to each platform" },
                { step: 7, title: "Mark folder as processed", desc: "Move processed photos to 'Wybrane do postów' manually in Google Drive" },
              ].map(row => (
                <div key={row.step} className="flex items-start gap-3 bg-[#0a1628] rounded-lg px-3 py-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#c9a84c]/20 border border-[#c9a84c]/30 flex items-center justify-center text-[10px] text-[#c9a84c] font-bold shrink-0 mt-0.5">
                    {row.step}
                  </span>
                  <div>
                    <p className="text-sm text-white font-medium">{row.title}</p>
                    <p className="text-xs text-slate-400">{row.desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-sm flex items-center gap-2">
                <Image className="w-4 h-4 text-[#c9a84c]" />
                Using Drive as a Reference (ChatGPT Plugin Mode)
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2 text-xs text-slate-400">
              <p>If you have the Google Drive ChatGPT plugin enabled, you can use ChatGPT to help with tasks like:</p>
              <div className="space-y-1.5 mt-2">
                {[
                  "\"List all photos in the 'Prace do importu' folder\"",
                  "\"Which projects have before/after photos?\"",
                  "\"Summarise the file names in D-Core Content so I can create a project entry\"",
                  "\"Which photos should I use for the Ealing loft conversion project?\"",
                ].map((prompt, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <MessageSquare className="w-3 h-3 text-blue-400 shrink-0 mt-0.5" />
                    <span className="text-slate-300 italic">{prompt}</span>
                  </div>
                ))}
              </div>
              <div className="bg-[#0a1628] rounded-lg p-3 mt-3 border border-[#1e293b]">
                <p className="text-[10px] text-amber-400 flex items-center gap-1 mb-1">
                  <AlertCircle className="w-3 h-3" /> Remember
                </p>
                <p>ChatGPT can read the files and tell you about them, but you still need to copy the relevant Drive links manually into Auto Publisher.
                  The app cannot see Drive files unless OAuth Mode 2 is set up.</p>
              </div>
            </CardContent>
          </Card>

          <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4">
            <p className="text-sm text-white font-semibold mb-3">When to switch from manual to automated</p>
            <div className="space-y-1.5">
              {[
                { trigger: "GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET added to Replit secrets", action: "OAuth flow can be started" },
                { trigger: "OAuth authorization completed + test passes", action: "Auto-scan activates" },
                { trigger: "Auto-scan active", action: "Full import pipeline runs automatically" },
              ].map(row => (
                <div key={row.trigger} className="flex items-start gap-3 bg-[#0a1628] rounded-lg px-3 py-2.5 text-xs">
                  <span className="text-slate-400 flex-1">{row.trigger}</span>
                  <ArrowRight className="w-3 h-3 text-[#c9a84c] shrink-0 mt-0.5" />
                  <span className="text-[#c9a84c] shrink-0">{row.action}</span>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
