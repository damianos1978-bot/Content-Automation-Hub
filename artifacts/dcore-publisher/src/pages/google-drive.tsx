import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  FolderOpen, ExternalLink, CheckSquare, Square, Cloud, AlertCircle,
  Folder, RefreshCw, Info, ChevronRight, Copy, Check,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1wNlXtRIkh9c8Vq2jtwMlXGkytiv_vT-U";
const DRIVE_FOLDER_ID = "1wNlXtRIkh9c8Vq2jtwMlXGkytiv_vT-U";

const FOLDER_STRUCTURE = [
  { name: "Prace do importu", desc: "Raw project photos ready to be imported", icon: "📥" },
  { name: "Wybrane do postów", desc: "Selected photos approved for social posting", icon: "✅" },
  { name: "Before After", desc: "Before and after comparison photos", icon: "🔄" },
  { name: "Blog Images", desc: "Images formatted for website blog posts", icon: "📝" },
  { name: "Social Ready", desc: "Cropped and sized for each platform", icon: "📱" },
  { name: "Archive", desc: "Completed project archive", icon: "🗂️" },
];

const OAUTH_CHECKLIST = [
  { id: "gcp", label: "Create a Google Cloud Project at console.cloud.google.com", done: false },
  { id: "drive_api", label: "Enable Google Drive API in the project", done: false },
  { id: "oauth_screen", label: "Configure OAuth consent screen (External, add test users)", done: false },
  { id: "credentials", label: "Create OAuth 2.0 credentials (Web Application type)", done: false },
  { id: "redirect", label: "Add authorised redirect URI for this app", done: false },
  { id: "env_vars", label: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET as env secrets", done: false },
  { id: "scope", label: "Request scope: https://www.googleapis.com/auth/drive.readonly", done: false },
  { id: "share", label: "Share the D-Core Content folder with the service account or OAuth user", done: false },
];

const IMPORT_WORKFLOW = [
  { step: 1, title: "Scan 'Prace do importu'", desc: "Auto-fetch new files added to the import folder" },
  { step: 2, title: "Preview & Select", desc: "Choose which photos to use for which project" },
  { step: 3, title: "Auto-resize", desc: "Generate platform-specific crops (1:1 square, 4:5 portrait, 16:9 landscape)" },
  { step: 4, title: "Move to 'Wybrane do postów'", desc: "Move approved files to the selected folder" },
  { step: 5, title: "Attach to Project", desc: "Link files to a project in the content pipeline" },
  { step: 6, title: "Auto-post on schedule", desc: "Include selected photos in the social media post" },
];

export default function GoogleDrivePage() {
  const { toast } = useToast();
  const [checklist, setChecklist] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem("dcore_gdrive_checklist") ?? "{}");
    } catch {
      return {};
    }
  });
  const [folderUrl, setFolderUrl] = useState(() =>
    localStorage.getItem("dcore_gdrive_folder_url") ?? DRIVE_FOLDER_URL
  );
  const [editingUrl, setEditingUrl] = useState(false);
  const [urlInput, setUrlInput] = useState(folderUrl);
  const [copied, setCopied] = useState(false);

  const completedCount = OAUTH_CHECKLIST.filter(item => checklist[item.id]).length;
  const isConnected = completedCount === OAUTH_CHECKLIST.length;

  const toggleItem = (id: string) => {
    const next = { ...checklist, [id]: !checklist[id] };
    setChecklist(next);
    localStorage.setItem("dcore_gdrive_checklist", JSON.stringify(next));
  };

  const saveFolderUrl = () => {
    setFolderUrl(urlInput);
    localStorage.setItem("dcore_gdrive_folder_url", urlInput);
    setEditingUrl(false);
    toast({ title: "Folder URL saved" });
  };

  const copyFolderId = () => {
    navigator.clipboard.writeText(DRIVE_FOLDER_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Google Drive Connection</h1>
        <p className="text-slate-400 text-sm">
          Connect the D-Core Content Google Drive folder for automatic photo import and content pipeline integration.
        </p>
      </div>

      {/* Connection Status */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardContent className="p-5">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isConnected ? "bg-green-900/40" : "bg-slate-700/40"}`}>
                <Cloud className={`w-6 h-6 ${isConnected ? "text-green-400" : "text-slate-400"}`} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-white font-semibold">Google Drive</span>
                  <Badge className={isConnected
                    ? "bg-green-900/40 text-green-400 border-green-700/40"
                    : "bg-slate-700/40 text-slate-400 border-slate-600/40"}>
                    {isConnected ? "Connected" : "Not Connected"}
                  </Badge>
                </div>
                <p className="text-slate-400 text-xs">
                  {completedCount}/{OAUTH_CHECKLIST.length} setup steps completed
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] text-xs"
                onClick={() => window.open(folderUrl, "_blank")}
              >
                <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
                Open in Drive
                <ExternalLink className="w-3 h-3 ml-1.5" />
              </Button>
            </div>
          </div>

          {/* Folder URL */}
          <div className="mt-4 pt-4 border-t border-[#1e293b]">
            <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wider">D-Core Content Folder</p>
            {editingUrl ? (
              <div className="flex gap-2">
                <Input
                  value={urlInput}
                  onChange={e => setUrlInput(e.target.value)}
                  className="bg-[#0a1628] border-[#1e293b] text-slate-300 text-xs h-8"
                  placeholder="https://drive.google.com/drive/folders/..."
                />
                <Button size="sm" onClick={saveFolderUrl} className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold h-8 text-xs">Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingUrl(false)} className="text-slate-400 h-8 text-xs">Cancel</Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs text-[#c9a84c] bg-[#0a1628] rounded px-3 py-2 border border-[#1e293b] truncate">
                  {folderUrl}
                </code>
                <Button size="sm" variant="ghost" onClick={() => setEditingUrl(true)} className="text-slate-400 hover:text-white h-8 text-xs shrink-0">Edit</Button>
              </div>
            )}
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-slate-500">Folder ID:</span>
              <code className="text-xs text-slate-400">{DRIVE_FOLDER_ID}</code>
              <button onClick={copyFolderId} className="text-slate-600 hover:text-slate-300 transition-colors">
                {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Folder Structure */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <Folder className="w-4 h-4 text-[#c9a84c]" />
            D-Core Content — Folder Structure
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-1.5">
            {FOLDER_STRUCTURE.map(folder => (
              <div key={folder.name} className="flex items-center gap-3 bg-[#0a1628] rounded-lg px-3 py-2.5">
                <span className="text-base">{folder.icon}</span>
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">{folder.name}</p>
                  <p className="text-xs text-slate-500">{folder.desc}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600" />
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-start gap-2 bg-amber-900/20 border border-amber-700/30 rounded-lg p-3">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-300">
              This is the expected folder structure. Once the Drive API is connected, the app will auto-detect these sub-folders. Create them in Google Drive if they don't exist yet.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* OAuth/API Setup Checklist */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-[#c9a84c]" />
              OAuth / API Setup Checklist
            </CardTitle>
            <span className="text-xs text-slate-400">{completedCount}/{OAUTH_CHECKLIST.length} done</span>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-2">
          {OAUTH_CHECKLIST.map(item => (
            <button
              key={item.id}
              onClick={() => toggleItem(item.id)}
              className="w-full flex items-start gap-3 text-left bg-[#0a1628] rounded-lg px-3 py-2.5 hover:bg-[#0f1f3d] transition-colors"
            >
              {checklist[item.id]
                ? <CheckSquare className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                : <Square className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
              }
              <span className={`text-sm ${checklist[item.id] ? "text-slate-400 line-through" : "text-slate-300"}`}>
                {item.label}
              </span>
            </button>
          ))}
          <div className="pt-2">
            <Button
              size="sm"
              variant="outline"
              className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] text-xs"
              onClick={() => window.open("https://console.cloud.google.com", "_blank")}
            >
              <ExternalLink className="w-3 h-3 mr-1.5" />
              Open Google Cloud Console
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Future Auto-Import Workflow */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[#c9a84c]" />
            Auto-Import Workflow (Coming After Connection)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-2">
            {IMPORT_WORKFLOW.map((w, i) => (
              <div key={w.step} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-[#c9a84c]/20 border border-[#c9a84c]/30 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[#c9a84c] text-xs font-bold">{w.step}</span>
                </div>
                {i < IMPORT_WORKFLOW.length - 1 && (
                  <div className="absolute ml-3 mt-6 w-0 h-5 border-l border-dashed border-[#1e293b]" />
                )}
                <div>
                  <p className="text-sm text-white font-medium">{w.title}</p>
                  <p className="text-xs text-slate-400">{w.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 bg-slate-800/40 border border-[#1e293b] rounded-lg p-3">
            <p className="text-xs text-slate-400">
              <span className="text-[#c9a84c] font-semibold">Status:</span> Auto-import is not yet active.
              Complete the OAuth setup checklist above and provide the credentials to enable this workflow.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Notice */}
      <div className="flex items-start gap-3 bg-blue-900/20 border border-blue-700/30 rounded-xl p-4">
        <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-blue-300 font-medium mb-1">No credentials stored here</p>
          <p className="text-xs text-blue-400">
            API keys and OAuth credentials must be added as Replit environment secrets (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET).
            They are never stored in the app UI. Contact your developer to configure these after completing the checklist above.
          </p>
        </div>
      </div>
    </div>
  );
}
