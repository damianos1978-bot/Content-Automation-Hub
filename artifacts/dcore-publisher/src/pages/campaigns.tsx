import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  Plus, Mail, Users, CheckCircle, AlertCircle, Send, Eye,
  BarChart3, Trash2, RefreshCw, Edit2, Download, Shield, ChevronDown, ChevronUp
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiFetch(path: string, opts?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return null;
  return res.json();
}

interface EmailDraft {
  id: string;
  contactId?: number;
  recipientName: string;
  recipientEmail: string;
  company?: string;
  subjectLine: string;
  body: string;
  followUp1Subject: string;
  followUp1Body: string;
  followUp2Subject: string;
  followUp2Body: string;
  status: "draft" | "approved" | "sent" | "replied" | "interested" | "not_suitable";
}

interface Campaign {
  id: number;
  name: string;
  type: string;
  status: string;
  brochureFile: string | null;
  targetAudience: string | null;
  notes: string | null;
  emailDrafts: EmailDraft[];
  totalContacts: number;
  totalSent: number;
  totalReplied: number;
  totalInterested: number;
  totalConverted: number;
  approvedAt: string | null;
  createdAt: string;
}

interface CampaignStats {
  totalCampaigns: number;
  newLeads: number;
  brochureSent: number;
  followUpsDue: number;
  replied: number;
  interested: number;
  notSuitable: number;
  converted: number;
}

const DRAFT_STATUS_COLOURS: Record<string, string> = {
  draft: "bg-slate-800 text-slate-400 border-slate-700",
  approved: "bg-blue-900/40 text-blue-300 border-blue-700/40",
  sent: "bg-orange-900/40 text-orange-300 border-orange-700/40",
  replied: "bg-purple-900/40 text-purple-300 border-purple-700/40",
  interested: "bg-green-900/40 text-green-300 border-green-700/40",
  not_suitable: "bg-slate-800 text-slate-500 border-slate-700",
};

const CAMPAIGN_STATUS_COLOURS: Record<string, string> = {
  draft: "bg-slate-800 text-slate-400 border-slate-700",
  approved: "bg-blue-900/40 text-blue-300 border-blue-700/40",
  sending: "bg-orange-900/40 text-orange-300 border-orange-700/40",
  sent: "bg-green-900/40 text-green-300 border-green-700/40",
  paused: "bg-yellow-900/40 text-yellow-300 border-yellow-700/40",
};

export default function CampaignsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ name: "", type: "architect_outreach", targetAudience: "", notes: "", brochureFile: "" });
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [expandedDraft, setExpandedDraft] = useState<string | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState<{ configured: boolean; host: string | null } | null>(null);
  const [sendLoading, setSendLoading] = useState(false);

  useEffect(() => {
    apiFetch("/api/email/status").then(setSmtpStatus).catch(() => {});
  }, []);

  const { data: campaigns = [], isLoading } = useQuery<Campaign[]>({
    queryKey: ["campaigns"],
    queryFn: () => apiFetch("/api/campaigns"),
  });

  const { data: stats } = useQuery<CampaignStats>({
    queryKey: ["campaigns-stats"],
    queryFn: () => apiFetch("/api/campaigns/stats"),
  });

  const createMut = useMutation({
    mutationFn: () => apiFetch("/api/campaigns", { method: "POST", body: JSON.stringify(newForm) }),
    onSuccess: (c: Campaign) => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      setShowNew(false);
      setNewForm({ name: "", type: "architect_outreach", targetAudience: "", notes: "", brochureFile: "" });
      setActiveCampaign(c);
      toast({ title: "Campaign created" });
    },
    onError: () => toast({ title: "Failed to create campaign", variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/campaigns/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      if (activeCampaign) setActiveCampaign(null);
      toast({ title: "Campaign deleted" });
    },
  });

  const approveMut = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/campaigns/${id}/approve`, { method: "POST" }),
    onSuccess: (updated: Campaign) => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      setActiveCampaign(updated);
      toast({ title: "Campaign approved — ready to send" });
    },
  });

  const updateDraftMut = useMutation({
    mutationFn: ({ campaignId, draftId, data }: { campaignId: number; draftId: string; data: Partial<EmailDraft> }) =>
      apiFetch(`/api/campaigns/${campaignId}/drafts/${draftId}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: (updated: Campaign) => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      setActiveCampaign(updated);
    },
  });

  async function generateEmails(campaign: Campaign) {
    setGenLoading(true);
    try {
      const result = await apiFetch(`/api/campaigns/${campaign.id}/generate-emails`, { method: "POST", body: JSON.stringify({}) });
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      const updated = await apiFetch(`/api/campaigns/${campaign.id}`);
      setActiveCampaign(updated);
      toast({ title: `Generated ${result.generated} email drafts` });
    } catch {
      toast({ title: "Failed to generate emails", variant: "destructive" });
    } finally {
      setGenLoading(false);
    }
  }

  function exportCampaignPack(campaign: Campaign) {
    const pack = {
      campaign: { id: campaign.id, name: campaign.name, type: campaign.type, createdAt: campaign.createdAt },
      stats: { total: campaign.totalContacts, sent: campaign.totalSent, replied: campaign.totalReplied, interested: campaign.totalInterested },
      drafts: campaign.emailDrafts,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `campaign-${campaign.id}-pack.json`; a.click();
    URL.revokeObjectURL(url);
  }

  async function testSmtp() {
    try {
      const result = await apiFetch("/api/email/test", { method: "POST", body: "{}" });
      toast({
        title: result.ok ? "SMTP test passed ✓" : "SMTP test failed",
        description: result.message ?? result.error,
        variant: result.ok ? "default" : "destructive",
      });
      if (result.ok) {
        try {
          const states = JSON.parse(localStorage.getItem("dcore_integration_states") ?? "{}");
          states.smtp_gmail = { status: "connected", testedAt: new Date().toISOString() };
          localStorage.setItem("dcore_integration_states", JSON.stringify(states));
        } catch { /* ignore */ }
      }
      apiFetch("/api/email/status").then(setSmtpStatus).catch(() => {});
    } catch (err) {
      toast({ title: "SMTP test failed", description: err instanceof Error ? err.message : "Error", variant: "destructive" });
    }
  }

  async function sendCampaign(campaign: Campaign) {
    const draftCount = campaign.emailDrafts.filter(d => d.status === "draft" || d.status === "approved").length;
    if (!confirm(`Send ${draftCount} email${draftCount !== 1 ? "s" : ""} now via ${smtpStatus?.host ?? "SMTP"}?\n\nThis will deliver them immediately and cannot be undone.`)) return;
    setSendLoading(true);
    try {
      const result = await apiFetch(`/api/campaigns/${campaign.id}/send`, { method: "POST", body: "{}" });
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      const updated = await apiFetch(`/api/campaigns/${campaign.id}`);
      setActiveCampaign(updated);
      toast({
        title: `✓ Sent ${result.sent} email${result.sent !== 1 ? "s" : ""}`,
        description: result.failed > 0 ? `${result.failed} failed to deliver.` : "All emails delivered successfully.",
      });
    } catch (err) {
      toast({ title: "Send failed", description: err instanceof Error ? err.message : "Error", variant: "destructive" });
    } finally {
      setSendLoading(false);
    }
  }

  const STAT_ITEMS = stats ? [
    { label: "Total Campaigns", value: stats.totalCampaigns, colour: "text-blue-400" },
    { label: "Drafts", value: stats.newLeads, colour: "text-slate-400" },
    { label: "Brochure Sent", value: stats.brochureSent, colour: "text-orange-400" },
    { label: "Follow-ups Due", value: stats.followUpsDue, colour: "text-yellow-400" },
    { label: "Replied", value: stats.replied, colour: "text-purple-400" },
    { label: "Interested", value: stats.interested, colour: "text-green-400" },
    { label: "Converted", value: stats.converted, colour: "text-emerald-400" },
  ] : [];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Email Campaigns</h1>
          <p className="text-slate-400 text-sm mt-1">Build and manage architect outreach and brochure campaigns. Manual approval required before sending.</p>
        </div>
        <Button size="sm" className="bg-[#f97316] hover:bg-[#ea6c00] text-white" onClick={() => setShowNew(true)}>
          <Plus className="w-4 h-4 mr-2" /> New Campaign
        </Button>
      </div>

      {/* Compliance */}
      <div className="flex items-start gap-3 bg-amber-900/20 border border-amber-700/30 rounded-xl p-4">
        <Shield className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-amber-300 font-semibold text-sm">Compliance Safeguards</p>
          <p className="text-amber-400/80 text-sm mt-1">All email drafts include an unsubscribe option. You must manually approve a campaign before sending. Rate limit: no more than 50 emails per day. Only contact individuals where consent or legitimate interest applies. Never send to opted-out contacts.</p>
        </div>
      </div>

      {/* Stats */}
      {STAT_ITEMS.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {STAT_ITEMS.map(s => (
            <Card key={s.label} className="bg-[#0f1f3d] border-[#1e293b]">
              <CardContent className="p-3 text-center">
                <p className={`text-2xl font-bold ${s.colour}`}>{s.value}</p>
                <p className="text-xs text-slate-400 mt-0.5 leading-tight">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Campaign list */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Campaigns</h2>
          {isLoading ? <p className="text-slate-400 text-sm">Loading…</p> : campaigns.length === 0 ? (
            <Card className="bg-[#0f1f3d] border-[#1e293b]">
              <CardContent className="py-8 text-center text-slate-400 text-sm">
                <Mail className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                No campaigns yet.
              </CardContent>
            </Card>
          ) : (
            campaigns.map(c => (
              <Card key={c.id}
                className={`bg-[#0f1f3d] border-[#1e293b] hover:border-slate-600 cursor-pointer transition-colors ${activeCampaign?.id === c.id ? "ring-1 ring-[#f97316]" : ""}`}
                onClick={() => setActiveCampaign(c)}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-semibold text-sm truncate">{c.name}</p>
                      <p className="text-slate-500 text-xs mt-0.5">{c.type.replace("_", " ")}</p>
                    </div>
                    <Badge className={`text-xs shrink-0 ${CAMPAIGN_STATUS_COLOURS[c.status] ?? "bg-slate-800 text-slate-400"}`}>{c.status}</Badge>
                  </div>
                  <div className="flex gap-3 mt-2 text-xs text-slate-500">
                    <span><Users className="w-3 h-3 inline mr-0.5" />{c.totalContacts}</span>
                    <span><Send className="w-3 h-3 inline mr-0.5" />{c.totalSent}</span>
                    <span className="text-green-400"><CheckCircle className="w-3 h-3 inline mr-0.5" />{c.totalInterested}</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Campaign detail */}
        <div className="lg:col-span-2">
          {!activeCampaign ? (
            <Card className="bg-[#0f1f3d] border-[#1e293b]">
              <CardContent className="py-16 text-center">
                <BarChart3 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400">Select a campaign to view details and email drafts.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <Card className="bg-[#0f1f3d] border-[#1e293b]">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <CardTitle className="text-white">{activeCampaign.name}</CardTitle>
                    <div className="flex gap-2">
                      <Badge className={`${CAMPAIGN_STATUS_COLOURS[activeCampaign.status] ?? "bg-slate-800 text-slate-400"}`}>{activeCampaign.status}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    {[
                      { label: "Contacts", value: activeCampaign.totalContacts, colour: "text-blue-400" },
                      { label: "Sent", value: activeCampaign.totalSent, colour: "text-orange-400" },
                      { label: "Replied", value: activeCampaign.totalReplied, colour: "text-purple-400" },
                      { label: "Interested", value: activeCampaign.totalInterested, colour: "text-green-400" },
                    ].map(s => (
                      <div key={s.label} className="bg-[#0a1628] rounded-lg p-3">
                        <p className={`text-xl font-bold ${s.colour}`}>{s.value}</p>
                        <p className="text-xs text-slate-400">{s.label}</p>
                      </div>
                    ))}
                  </div>
                  {activeCampaign.targetAudience && <p className="text-slate-400 text-sm">Target: {activeCampaign.targetAudience}</p>}
                  {activeCampaign.notes && <p className="text-slate-500 text-sm">{activeCampaign.notes}</p>}
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant="outline" className="border-[#1e293b] text-slate-300 hover:bg-[#0f1f3d]"
                      onClick={() => generateEmails(activeCampaign)} disabled={genLoading}>
                      <RefreshCw className={`w-4 h-4 mr-2 ${genLoading ? "animate-spin" : ""}`} />
                      {genLoading ? "Generating…" : "Generate Email Drafts"}
                    </Button>
                    {activeCampaign.status === "draft" && activeCampaign.emailDrafts.length > 0 && (
                      <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white"
                        onClick={() => approveMut.mutate(activeCampaign.id)} disabled={approveMut.isPending}>
                        <CheckCircle className="w-4 h-4 mr-2" /> Approve Campaign
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="border-[#1e293b] text-slate-300 hover:bg-[#0f1f3d]"
                      onClick={() => exportCampaignPack(activeCampaign)}>
                      <Download className="w-4 h-4 mr-2" /> Export Pack
                    </Button>
                    <Button size="sm" variant="ghost" className="text-red-400 hover:text-red-300"
                      onClick={() => { if (confirm("Delete this campaign?")) deleteMut.mutate(activeCampaign.id); }}>
                      <Trash2 className="w-4 h-4 mr-2" /> Delete
                    </Button>
                  </div>
                  {activeCampaign.status === "approved" && (
                    <div className={`flex items-center gap-3 border rounded-lg p-3 flex-wrap ${smtpStatus?.configured ? "bg-green-900/20 border-green-700/30" : "bg-amber-900/20 border-amber-700/30"}`}>
                      {smtpStatus?.configured ? (
                        <>
                          <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-green-300 text-sm font-semibold">Ready to send via {smtpStatus.host}</p>
                            <p className="text-green-400/70 text-xs">Includes unsubscribe footer — all drafts/approved recipients.</p>
                          </div>
                          <Button size="sm" className="bg-green-700 hover:bg-green-600 text-white shrink-0 text-xs"
                            onClick={() => sendCampaign(activeCampaign)} disabled={sendLoading}>
                            <Send className="w-3.5 h-3.5 mr-1.5" />
                            {sendLoading ? "Sending…" : "Send Campaign"}
                          </Button>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-amber-300 text-sm font-semibold">SMTP not configured — manual send only</p>
                            <p className="text-amber-400/70 text-xs">Add SMTP_HOST, SMTP_USER, SMTP_PASS to Replit Secrets to enable one-click sending. Or copy drafts and send via your email client.</p>
                          </div>
                          <Button size="sm" variant="outline" className="border-amber-700/50 text-amber-300 hover:bg-amber-900/30 shrink-0 text-xs"
                            onClick={testSmtp}>
                            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Test SMTP
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Email Drafts */}
              {activeCampaign.emailDrafts.length > 0 && (
                <Card className="bg-[#0f1f3d] border-[#1e293b]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-sm">Email Drafts ({activeCampaign.emailDrafts.length})</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {activeCampaign.emailDrafts.map(draft => (
                      <div key={draft.id} className="bg-[#0a1628] border border-[#1e293b] rounded-lg">
                        <div className="p-3 flex items-center justify-between gap-2 cursor-pointer"
                          onClick={() => setExpandedDraft(expandedDraft === draft.id ? null : draft.id)}>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-white text-sm font-medium truncate">{draft.recipientName}</p>
                              {draft.company && <span className="text-slate-500 text-xs">{draft.company}</span>}
                              <Badge className={`text-xs ${DRAFT_STATUS_COLOURS[draft.status] ?? "bg-slate-800 text-slate-400"}`}>{draft.status}</Badge>
                            </div>
                            <p className="text-slate-500 text-xs mt-0.5 truncate">{draft.recipientEmail}</p>
                            <p className="text-slate-400 text-xs mt-0.5 truncate">{draft.subjectLine}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Select value={draft.status}
                              onValueChange={v => updateDraftMut.mutate({ campaignId: activeCampaign.id, draftId: draft.id, data: { status: v as EmailDraft["status"] } })}>
                              <SelectTrigger className="h-7 w-28 bg-[#0f1f3d] border-[#1e293b] text-white text-xs" onClick={e => e.stopPropagation()}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                                {["draft","approved","sent","replied","interested","not_suitable"].map(s =>
                                  <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            {expandedDraft === draft.id ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                          </div>
                        </div>
                        {expandedDraft === draft.id && (
                          <div className="px-3 pb-3 space-y-3 border-t border-[#1e293b] pt-3">
                            <div>
                              <p className="text-slate-400 text-xs font-medium mb-1">Subject: {draft.subjectLine}</p>
                              <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans leading-relaxed bg-[#0f1f3d] rounded p-3 border border-[#1e293b]">{draft.body}</pre>
                            </div>
                            <details className="group">
                              <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-300">Follow-up 1: {draft.followUp1Subject}</summary>
                              <pre className="text-xs text-slate-400 whitespace-pre-wrap font-sans mt-2 p-2 bg-[#0f1f3d] rounded border border-[#1e293b]">{draft.followUp1Body}</pre>
                            </details>
                            <details className="group">
                              <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-300">Follow-up 2: {draft.followUp2Subject}</summary>
                              <pre className="text-xs text-slate-400 whitespace-pre-wrap font-sans mt-2 p-2 bg-[#0f1f3d] rounded border border-[#1e293b]">{draft.followUp2Body}</pre>
                            </details>
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>

      {/* New Campaign Dialog */}
      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="bg-[#0f1f3d] border-[#1e293b] text-white max-w-md">
          <DialogHeader><DialogTitle>New Campaign</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-slate-300 text-xs">Campaign Name *</Label>
              <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"
                placeholder="e.g. Architect Outreach Q3 2026"
                value={newForm.name} onChange={e => setNewForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Campaign Type</Label>
              <Select value={newForm.type} onValueChange={v => setNewForm(p => ({ ...p, type: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  <SelectItem value="architect_outreach">Architect Outreach</SelectItem>
                  <SelectItem value="homeowner">Homeowner Outreach</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Target Audience</Label>
              <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"
                placeholder="e.g. Architects in Ealing and Harrow"
                value={newForm.targetAudience} onChange={e => setNewForm(p => ({ ...p, targetAudience: e.target.value }))} />
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Brochure File Name</Label>
              <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"
                placeholder="e.g. D-Core-Brochure-2026.pdf"
                value={newForm.brochureFile} onChange={e => setNewForm(p => ({ ...p, brochureFile: e.target.value }))} />
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Notes</Label>
              <Textarea className="mt-1 bg-[#0a1628] border-[#1e293b] text-white h-16 resize-none"
                value={newForm.notes} onChange={e => setNewForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="text-slate-400" onClick={() => setShowNew(false)}>Cancel</Button>
            <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white"
              onClick={() => createMut.mutate()}
              disabled={!newForm.name || createMut.isPending}>
              {createMut.isPending ? "Creating…" : "Create Campaign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
