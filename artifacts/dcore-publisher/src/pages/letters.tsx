import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  Plus, FileText, Download, Edit2, Trash2, CheckCircle, AlertCircle,
  Mail, Send, Clock, Eye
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

interface Letter {
  id: number;
  type: string;
  recipientType: string;
  linkedLeadId: number | null;
  linkedContactId: number | null;
  recipientName: string;
  recipientCompany: string | null;
  recipientAddress: string | null;
  recipientEmail: string | null;
  projectType: string | null;
  projectAddress: string | null;
  applicationRef: string | null;
  salutation: string | null;
  subject: string | null;
  body: string;
  status: string;
  approvedAt: string | null;
  sentAt: string | null;
  createdAt: string;
}

const BLANK_GEN = {
  type: "postal" as "postal" | "email",
  recipientType: "homeowner" as "homeowner" | "architect" | "applicant",
  recipientName: "", recipientCompany: "", recipientAddress: "",
  recipientEmail: "", projectType: "", projectAddress: "",
  applicationRef: "", council: "",
};

const STATUS_COLOURS: Record<string, string> = {
  draft: "bg-slate-800 text-slate-400 border-slate-700",
  approved: "bg-blue-900/40 text-blue-300 border-blue-700/40",
  sent: "bg-green-900/40 text-green-300 border-green-700/40",
};

const TYPE_COLOURS: Record<string, string> = {
  postal: "bg-orange-900/40 text-orange-300 border-orange-700/40",
  email: "bg-blue-900/40 text-blue-300 border-blue-700/40",
};

const PROJECT_TYPES = [
  "house_extension", "loft_conversion", "bathroom", "kitchen",
  "full_refurbishment", "roofing", "landscaping", "driveway",
  "carpentry", "plastering", "painting", "structural_works", "new_build", "other",
];

export default function LettersPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showGen, setShowGen] = useState(false);
  const [genForm, setGenForm] = useState(BLANK_GEN);
  const [preview, setPreview] = useState<Letter | null>(null);
  const [editBody, setEditBody] = useState<string | null>(null);

  const { data: letters = [], isLoading } = useQuery<Letter[]>({
    queryKey: ["letters"],
    queryFn: () => apiFetch("/api/letters"),
  });

  const genMut = useMutation({
    mutationFn: () => apiFetch("/api/letters/generate", { method: "POST", body: JSON.stringify(genForm) }),
    onSuccess: (letter: Letter) => {
      qc.invalidateQueries({ queryKey: ["letters"] });
      setShowGen(false); setGenForm(BLANK_GEN);
      setPreview(letter);
      toast({ title: "Letter generated" });
    },
    onError: () => toast({ title: "Failed to generate letter", variant: "destructive" }),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: number; body: string }) =>
      apiFetch(`/api/letters/${id}`, { method: "PATCH", body: JSON.stringify({ body }) }),
    onSuccess: (updated: Letter) => {
      qc.invalidateQueries({ queryKey: ["letters"] });
      setPreview(updated); setEditBody(null);
      toast({ title: "Letter saved" });
    },
  });

  const approveMut = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/letters/${id}/approve`, { method: "POST" }),
    onSuccess: (updated: Letter) => {
      qc.invalidateQueries({ queryKey: ["letters"] });
      setPreview(updated);
      toast({ title: "Letter approved — ready to send" });
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/letters/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["letters"] });
      setPreview(null);
      toast({ title: "Letter deleted" });
    },
  });

  const filtered = letters.filter(l => {
    const mt = filterType === "all" || l.type === filterType;
    const ms = filterStatus === "all" || l.status === filterStatus;
    return mt && ms;
  });

  const statCounts = {
    total: letters.length,
    draft: letters.filter(l => l.status === "draft").length,
    approved: letters.filter(l => l.status === "approved").length,
    sent: letters.filter(l => l.status === "sent").length,
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Letter Generator</h1>
          <p className="text-slate-400 text-sm mt-1">Generate postal and email letters for homeowner and architect outreach. Approve before sending.</p>
        </div>
        <Button size="sm" className="bg-[#f97316] hover:bg-[#ea6c00] text-white" onClick={() => setShowGen(true)}>
          <Plus className="w-4 h-4 mr-2" /> Generate Letter
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Letters", value: statCounts.total, colour: "text-blue-400", icon: FileText },
          { label: "Drafts", value: statCounts.draft, colour: "text-slate-400", icon: Edit2 },
          { label: "Approved", value: statCounts.approved, colour: "text-green-400", icon: CheckCircle },
          { label: "Sent", value: statCounts.sent, colour: "text-orange-400", icon: Send },
        ].map(s => (
          <Card key={s.label} className="bg-[#0f1f3d] border-[#1e293b]">
            <CardContent className="p-4 flex items-center gap-3">
              <s.icon className={`w-8 h-8 ${s.colour}`} />
              <div><p className="text-2xl font-bold text-white">{s.value}</p><p className="text-xs text-slate-400">{s.label}</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-start gap-3 bg-amber-900/20 border border-amber-700/30 rounded-xl p-4">
        <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-amber-300/80 text-sm">All letters must be approved before sending. Postal letters should include your return address. Email letters must include an unsubscribe option. Review and edit all drafts before approval.</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-36 bg-[#0f1f3d] border-[#1e293b] text-white"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="postal">Postal</SelectItem>
            <SelectItem value="email">Email</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36 bg-[#0f1f3d] border-[#1e293b] text-white"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Letter list */}
      {isLoading ? (
        <p className="text-slate-400 text-center py-8">Loading letters…</p>
      ) : filtered.length === 0 ? (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No letters yet. Generate a letter from a planning lead or create one manually.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map(l => (
            <Card key={l.id} className="bg-[#0f1f3d] border-[#1e293b] hover:border-slate-600 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="text-white font-semibold">{l.recipientName}</p>
                      {l.recipientCompany && <span className="text-slate-400 text-sm">{l.recipientCompany}</span>}
                      <Badge className={`text-xs ${TYPE_COLOURS[l.type] ?? "bg-slate-800 text-slate-400"}`}>{l.type}</Badge>
                      <Badge className={`text-xs ${STATUS_COLOURS[l.status] ?? "bg-slate-800 text-slate-400"}`}>{l.status}</Badge>
                      <Badge className="bg-slate-800 text-slate-400 border-slate-700 text-xs">{l.recipientType}</Badge>
                    </div>
                    {l.subject && <p className="text-slate-400 text-sm mt-0.5">📧 {l.subject}</p>}
                    {l.projectAddress && <p className="text-slate-500 text-xs mt-0.5">📍 {l.projectAddress}</p>}
                    {l.applicationRef && <p className="text-slate-500 text-xs">Ref: {l.applicationRef}</p>}
                    <p className="text-slate-600 text-xs mt-1">{new Date(l.createdAt).toLocaleDateString("en-GB")}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0 flex-wrap">
                    <Button size="sm" variant="ghost" className="text-slate-400 hover:text-white h-7 text-xs" onClick={() => setPreview(l)}>
                      <Eye className="w-3 h-3 mr-1" /> View
                    </Button>
                    <Button size="sm" variant="ghost" className="text-slate-400 hover:text-orange-400 h-7 text-xs"
                      onClick={() => window.open(`${BASE}/api/letters/${l.id}/export`, "_blank")}>
                      <Download className="w-3 h-3 mr-1" /> Export
                    </Button>
                    {l.status === "draft" && (
                      <Button size="sm" variant="ghost" className="text-slate-400 hover:text-green-400 h-7 text-xs"
                        onClick={() => approveMut.mutate(l.id)}>
                        <CheckCircle className="w-3 h-3 mr-1" /> Approve
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="text-slate-400 hover:text-red-400 h-7 w-7 p-0"
                      onClick={() => { if (confirm("Delete this letter?")) deleteMut.mutate(l.id); }}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Generate Letter Dialog */}
      <Dialog open={showGen} onOpenChange={v => { if (!v) setShowGen(false); }}>
        <DialogContent className="bg-[#0f1f3d] border-[#1e293b] text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Generate Letter</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <div>
              <Label className="text-slate-300 text-xs">Letter Type</Label>
              <Select value={genForm.type} onValueChange={v => setGenForm(p => ({ ...p, type: v as "postal" | "email" }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  <SelectItem value="postal">Postal Letter</SelectItem>
                  <SelectItem value="email">Email Letter</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Recipient Type</Label>
              <Select value={genForm.recipientType} onValueChange={v => setGenForm(p => ({ ...p, recipientType: v as "homeowner" | "architect" | "applicant" }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  <SelectItem value="homeowner">Homeowner</SelectItem>
                  <SelectItem value="architect">Architect</SelectItem>
                  <SelectItem value="applicant">Applicant</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {[
              { key: "recipientName", label: "Recipient Name *" },
              { key: "recipientCompany", label: "Company (if architect)" },
              { key: "recipientAddress", label: "Postal Address" },
              { key: "recipientEmail", label: "Email Address" },
              { key: "projectAddress", label: "Project Address" },
              { key: "applicationRef", label: "Planning Application Ref" },
              { key: "council", label: "Council" },
            ].map(f => (
              <div key={f.key}>
                <Label className="text-slate-300 text-xs">{f.label}</Label>
                <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"
                  value={(genForm as Record<string, unknown>)[f.key] as string ?? ""}
                  onChange={e => setGenForm(p => ({ ...p, [f.key]: e.target.value }))} />
              </div>
            ))}
            <div className="sm:col-span-2">
              <Label className="text-slate-300 text-xs">Project Type</Label>
              <Select value={genForm.projectType} onValueChange={v => setGenForm(p => ({ ...p, projectType: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  {PROJECT_TYPES.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="text-slate-400" onClick={() => setShowGen(false)}>Cancel</Button>
            <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white"
              onClick={() => genMut.mutate()}
              disabled={!genForm.recipientName || genMut.isPending}>
              {genMut.isPending ? "Generating…" : "Generate Letter"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Letter Preview Dialog */}
      {preview && (
        <Dialog open={true} onOpenChange={() => { setPreview(null); setEditBody(null); }}>
          <DialogContent className="bg-[#0f1f3d] border-[#1e293b] text-white max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <DialogTitle>{preview.recipientName} — {preview.type} letter</DialogTitle>
                <div className="flex gap-2">
                  <Badge className={`${TYPE_COLOURS[preview.type] ?? ""}`}>{preview.type}</Badge>
                  <Badge className={`${STATUS_COLOURS[preview.status] ?? ""}`}>{preview.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="space-y-3 py-2">
              {preview.subject && (
                <div>
                  <Label className="text-slate-400 text-xs">Subject</Label>
                  <p className="text-white text-sm mt-1 font-medium">{preview.subject}</p>
                </div>
              )}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-slate-400 text-xs">Body</Label>
                  {editBody === null ? (
                    <Button size="sm" variant="ghost" className="text-slate-400 hover:text-white h-6 text-xs"
                      onClick={() => setEditBody(preview.body)}>
                      <Edit2 className="w-3 h-3 mr-1" /> Edit
                    </Button>
                  ) : (
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="text-slate-400 h-6 text-xs" onClick={() => setEditBody(null)}>Cancel</Button>
                      <Button size="sm" className="bg-[#f97316] hover:bg-[#ea6c00] text-white h-6 text-xs"
                        onClick={() => updateMut.mutate({ id: preview.id, body: editBody })}>Save</Button>
                    </div>
                  )}
                </div>
                {editBody !== null ? (
                  <Textarea className="text-sm text-slate-300 font-sans leading-relaxed bg-[#0a1628] border border-[#1e293b] rounded-lg p-4 h-64 resize-none"
                    value={editBody} onChange={e => setEditBody(e.target.value)} />
                ) : (
                  <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans leading-relaxed bg-[#0a1628] border border-[#1e293b] rounded-lg p-4">{preview.body}</pre>
                )}
              </div>
            </div>
            <DialogFooter className="gap-2 flex-wrap">
              <Button variant="ghost" className="text-slate-400" onClick={() => { setPreview(null); setEditBody(null); }}>Close</Button>
              <Button variant="outline" className="border-[#1e293b] text-slate-300"
                onClick={() => window.open(`${BASE}/api/letters/${preview.id}/export`, "_blank")}>
                <Download className="w-4 h-4 mr-2" /> Export
              </Button>
              {preview.status === "draft" && (
                <Button className="bg-green-700 hover:bg-green-600 text-white"
                  onClick={() => approveMut.mutate(preview.id)} disabled={approveMut.isPending}>
                  <CheckCircle className="w-4 h-4 mr-2" /> Approve Letter
                </Button>
              )}
              <Button size="sm" variant="ghost" className="text-red-400 hover:text-red-300"
                onClick={() => { if (confirm("Delete?")) deleteMut.mutate(preview.id); }}>
                <Trash2 className="w-4 h-4 mr-2" /> Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
