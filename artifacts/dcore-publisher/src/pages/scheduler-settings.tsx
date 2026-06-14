import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Clock, ShieldCheck, Calendar, Play, Pause, AlertCircle,
  CheckCircle2, Info, RefreshCw, History,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

interface SchedulerConfig {
  dryRun: boolean;
  manualApproval: boolean;
  blockUnconnected: boolean;
  activeDays: string[];
  startTime: string;
  endTime: string;
  maxPostsPerDay: string;
  defaultPlatforms: string[];
  emailApprovalNotify: boolean;
}

const DEFAULT_CONFIG: SchedulerConfig = {
  dryRun: true,
  manualApproval: true,
  blockUnconnected: true,
  activeDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  startTime: "08:00",
  endTime: "18:00",
  maxPostsPerDay: "3",
  defaultPlatforms: ["google_business", "facebook", "instagram"],
  emailApprovalNotify: false,
};

export default function SchedulerSettingsPage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<SchedulerConfig>(() => {
    try { return { ...DEFAULT_CONFIG, ...JSON.parse(localStorage.getItem("dcore_scheduler_config") ?? "{}") }; }
    catch { return DEFAULT_CONFIG; }
  });

  const save = (patch: Partial<SchedulerConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    localStorage.setItem("dcore_scheduler_config", JSON.stringify(next));
    toast({ title: "Settings saved" });
  };

  const toggleDay = (day: string) => {
    const days = config.activeDays.includes(day)
      ? config.activeDays.filter(d => d !== day)
      : [...config.activeDays, day];
    save({ activeDays: days });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Scheduler & Approval Gate</h1>
        <p className="text-slate-400 text-sm">
          Control when and how content is published. All external posting is disabled until integrations are connected and approvals are given.
        </p>
        <div className="mt-3 flex items-start gap-2 bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2.5 text-xs text-slate-400">
          <Info className="w-3.5 h-3.5 text-[#c9a84c] shrink-0 mt-0.5" />
          <span>
            <span className="text-white font-medium">Preferences saved locally.</span> The backend scheduler runs every 60 seconds and processes approved projects. These UI settings are stored in your browser — they do not yet control the backend scheduler timing or dry-run behaviour directly. The scheduler currently updates DB status only; actual external API posting (Facebook, Instagram) is not yet implemented.
          </span>
        </div>
      </div>

      {/* Status banner */}
      {config.dryRun && (
        <div className="flex items-center gap-3 bg-amber-900/20 border border-amber-700/40 rounded-xl p-4">
          <Pause className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <p className="text-sm text-amber-300 font-semibold">Dry-Run Mode is ON</p>
            <p className="text-xs text-amber-400">No content will be posted to any platform. The scheduler will simulate actions and log them.</p>
          </div>
        </div>
      )}

      {/* Core Settings */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#c9a84c]" />
            Approval Gate
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          {[
            {
              key: "dryRun" as const,
              label: "Dry-Run Mode",
              desc: "Simulate all posting — nothing goes live. Safe to keep ON until integrations are confirmed.",
              icon: Pause,
              color: "text-amber-400",
            },
            {
              key: "manualApproval" as const,
              label: "Manual Approval Required",
              desc: "Every post and email must reach 'Approved' status before the scheduler can publish it.",
              icon: CheckCircle2,
              color: "text-green-400",
            },
            {
              key: "blockUnconnected" as const,
              label: "Block Disconnected Platforms",
              desc: "Skip any platform where credentials are not configured — post to connected platforms only.",
              icon: ShieldCheck,
              color: "text-blue-400",
            },
            {
              key: "emailApprovalNotify" as const,
              label: "Email Notification on Approval",
              desc: "Send a notification email when a post is approved and ready to publish. Requires SMTP configured.",
              icon: Info,
              color: "text-slate-400",
            },
          ].map(({ key, label, desc, icon: Icon, color }) => (
            <div key={key} className="flex items-center justify-between bg-[#0a1628] rounded-lg px-4 py-3 gap-4">
              <div className="flex items-start gap-3">
                <Icon className={`w-4 h-4 ${color} shrink-0 mt-0.5`} />
                <div>
                  <p className="text-sm text-white font-medium">{label}</p>
                  <p className="text-xs text-slate-400">{desc}</p>
                </div>
              </div>
              <Switch checked={config[key]} onCheckedChange={v => save({ [key]: v })} />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Schedule Window */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#c9a84c]" />
            Publishing Window
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-4">
          <div>
            <p className="text-xs text-slate-500 mb-2 font-medium">Active Days</p>
            <div className="flex flex-wrap gap-2">
              {DAYS.map(day => (
                <button
                  key={day}
                  onClick={() => toggleDay(day)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    config.activeDays.includes(day)
                      ? "bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/40"
                      : "bg-[#0a1628] text-slate-500 border-[#1e293b] hover:text-slate-300"
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Earliest post time</Label>
              <Input type="time" value={config.startTime} onChange={e => save({ startTime: e.target.value })} className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Latest post time</Label>
              <Input type="time" value={config.endTime} onChange={e => save({ endTime: e.target.value })} className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Max posts per day</Label>
              <Select value={config.maxPostsPerDay} onValueChange={v => save({ maxPostsPerDay: v })}>
                <SelectTrigger className="bg-[#0a1628] border-[#1e293b] text-white h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                  {["1","2","3","5","10"].map(n => <SelectItem key={n} value={n} className="text-slate-300">{n} post{n === "1" ? "" : "s"}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#c9a84c]" />
            Publishing Workflow
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-2">
            {[
              { status: "Draft", desc: "Project created, content not yet generated", badge: "bg-slate-700 text-slate-400", action: "→ Generate Pack" },
              { status: "Needs Review", desc: "Content generated, awaiting human review", badge: "bg-amber-900/40 text-amber-300 border-amber-700/40", action: "→ Approve or Regenerate" },
              { status: "Approved", desc: "Reviewed and approved by team", badge: "bg-blue-900/40 text-blue-300 border-blue-700/40", action: "→ Schedule or Publish Now" },
              { status: "Scheduled", desc: "Queued for the scheduler — date/time set", badge: "bg-purple-900/40 text-purple-300 border-purple-700/40", action: "→ Scheduler publishes at set time" },
              { status: "Posted", desc: "Successfully published to all platforms", badge: "bg-green-900/40 text-green-300 border-green-700/40", action: "✓ Done" },
              { status: "Failed", desc: "Scheduler tried to post but encountered an error", badge: "bg-red-900/40 text-red-300 border-red-700/40", action: "→ Check error log, retry" },
            ].map((row) => (
              <div key={row.status} className="flex items-center gap-3 bg-[#0a1628] rounded-lg px-3 py-2.5">
                <Badge className={`text-xs border shrink-0 ${row.badge}`}>{row.status}</Badge>
                <p className="text-xs text-slate-400 flex-1">{row.desc}</p>
                <span className="text-xs text-slate-600 shrink-0">{row.action}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Publish History */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <History className="w-4 h-4 text-[#c9a84c]" />
              Publish History
            </CardTitle>
            <Button size="sm" variant="ghost" className="text-slate-400 hover:text-white h-7 text-xs">
              <RefreshCw className="w-3 h-3 mr-1" /> Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="bg-[#0a1628] rounded-lg border border-[#1e293b] py-8 text-center">
            <History className="w-8 h-8 text-slate-700 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No publish history yet.</p>
            <p className="text-slate-600 text-xs mt-1">Published posts will appear here once integrations are connected and dry-run mode is turned off.</p>
          </div>
        </CardContent>
      </Card>

      {/* Error Log */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#c9a84c]" />
            Error Log
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="bg-[#0a1628] rounded-lg border border-[#1e293b] py-8 text-center">
            <CheckCircle2 className="w-8 h-8 text-slate-700 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No errors logged.</p>
            <p className="text-slate-600 text-xs mt-1">Scheduler and posting errors will appear here for review and retry.</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-start gap-3 bg-blue-900/20 border border-blue-700/30 rounded-xl p-4">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-400">
          The scheduler requires a background worker (cron job) to execute at the scheduled times.
          This is not yet active — to enable real auto-posting, a scheduler worker must be deployed alongside the API server.
          Until then, all scheduled posts require manual triggering via the Project Detail page.
        </p>
      </div>
    </div>
  );
}
