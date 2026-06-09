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
  Plus, Search, Download, Edit2, Trash2, Mail, FileText,
  MapPin, Link, Flame, ThermometerSun, Snowflake, ExternalLink,
  Building2, AlertCircle, CheckCircle2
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

interface PlanningLead {
  id: number;
  council: string;
  applicationRef: string | null;
  projectAddress: string;
  postcode: string | null;
  applicant: string | null;
  agent: string | null;
  architect: string | null;
  planningUrl: string | null;
  projectType: string;
  applicationStatus: string;
  decisionDate: string | null;
  leadQuality: string;
  nextAction: string | null;
  postalLetterReady: boolean;
  emailReady: boolean;
  notes: string | null;
  leadStatus: string;
  createdAt: string;
}

interface Letter {
  id: number;
  body: string;
  subject: string | null;
  status: string;
  type: string;
  recipientName: string;
}

const BLANK = {
  council: "", applicationRef: "", projectAddress: "", postcode: "",
  applicant: "", agent: "", architect: "", planningUrl: "", projectType: "",
  applicationStatus: "pending", decisionDate: "", leadQuality: "warm",
  nextAction: "", postalLetterReady: false, emailReady: false,
  notes: "", leadStatus: "new",
};

const QUALITY_STYLE: Record<string, { badge: string; icon: typeof Flame }> = {
  hot: { badge: "bg-red-900/40 text-red-300 border-red-700/40", icon: Flame },
  warm: { badge: "bg-yellow-900/40 text-yellow-300 border-yellow-700/40", icon: ThermometerSun },
  cold: { badge: "bg-blue-900/40 text-blue-300 border-blue-700/40", icon: Snowflake },
};

const STATUS_BADGE: Record<string, string> = {
  new: "bg-blue-900/40 text-blue-300 border-blue-700/40",
  contacted: "bg-yellow-900/40 text-yellow-300 border-yellow-700/40",
  letter_sent: "bg-orange-900/40 text-orange-300 border-orange-700/40",
  replied: "bg-purple-900/40 text-purple-300 border-purple-700/40",
  meeting_booked: "bg-green-900/40 text-green-300 border-green-700/40",
  won: "bg-emerald-900/40 text-emerald-300 border-emerald-700/40",
  not_suitable: "bg-slate-800 text-slate-400 border-slate-700",
};

const PROJECT_TYPES = [
  "house_extension", "loft_conversion", "bathroom", "kitchen",
  "full_refurbishment", "roofing", "landscaping", "driveway",
  "carpentry", "plastering", "painting", "structural_works", "new_build", "other",
];

export default function PlanningLeadsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filterQuality, setFilterQuality] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PlanningLead | null>(null);
  const [form, setForm] = useState(BLANK);
  const [letterDialog, setLetterDialog] = useState<{ lead: PlanningLead; letter: Letter } | null>(null);
  const [genLoading, setGenLoading] = useState<number | null>(null);

  const { data: leads = [], isLoading } = useQuery<PlanningLead[]>({
    queryKey: ["planning-leads"],
    queryFn: () => apiFetch("/api/planning-leads"),
  });

  const saveMut = useMutation({
    mutationFn: (data: typeof BLANK) => {
      const body = { ...data, decisionDate: data.decisionDate || undefined };
      if (editing) return apiFetch(`/api/planning-leads/${editing.id}`, { method: "PATCH", body: JSON.stringify(body) });
      return apiFetch("/api/planning-leads", { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["planning-leads"] });
      setShowForm(false); setEditing(null); setForm(BLANK);
      toast({ title: editing ? "Lead updated" : "Lead added" });
    },
    onError: () => toast({ title: "Error saving lead", variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/planning-leads/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["planning-leads"] }); toast({ title: "Lead deleted" }); },
  });

  async function generateLetter(lead: PlanningLead, type: "postal" | "email", recipientType: "homeowner" | "architect") {
    setGenLoading(lead.id);
    try {
      const letter = await apiFetch(`/api/planning-leads/${lead.id}/generate-letter`, {
        method: "POST",
        body: JSON.stringify({ type, recipientType }),
      });
      setLetterDialog({ lead, letter });
      qc.invalidateQueries({ queryKey: ["letters"] });
      toast({ title: "Letter generated" });
    } catch {
      toast({ title: "Failed to generate letter", variant: "destructive" });
    } finally {
      setGenLoading(null);
    }
  }

  function openEdit(l: PlanningLead) {
    setEditing(l);
    setForm({
      council: l.council, applicationRef: l.applicationRef ?? "", projectAddress: l.projectAddress,
      postcode: l.postcode ?? "", applicant: l.applicant ?? "", agent: l.agent ?? "",
      architect: l.architect ?? "", planningUrl: l.planningUrl ?? "", projectType: l.projectType,
      applicationStatus: l.applicationStatus, decisionDate: l.decisionDate ?? "",
      leadQuality: l.leadQuality, nextAction: l.nextAction ?? "", postalLetterReady: l.postalLetterReady,
      emailReady: l.emailReady, notes: l.notes ?? "", leadStatus: l.leadStatus,
    });
    setShowForm(true);
  }

  const filtered = leads.filter(l => {
    const s = search.toLowerCase();
    const match = !s || l.projectAddress.toLowerCase().includes(s) || l.council.toLowerCase().includes(s) ||
      (l.applicationRef ?? "").toLowerCase().includes(s) || (l.applicant ?? "").toLowerCase().includes(s) ||
      (l.architect ?? "").toLowerCase().includes(s);
    const mq = filterQuality === "all" || l.leadQuality === filterQuality;
    const ms = filterStatus === "all" || l.leadStatus === filterStatus;
    return match && mq && ms;
  });

  const statCounts = {
    total: leads.length,
    hot: leads.filter(l => l.leadQuality === "hot").length,
    lettersReady: leads.filter(l => l.postalLetterReady || l.emailReady).length,
    contacted: leads.filter(l => l.leadStatus !== "new").length,
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Planning Leads</h1>
          <p className="text-slate-400 text-sm mt-1">Track public planning applications and generate outreach letters for homeowners and architects.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" className="border-[#1e293b] text-slate-300 hover:bg-[#0f1f3d]"
            onClick={() => window.open(`${BASE}/api/planning-leads/export`, "_blank")}>
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
          <Button size="sm" className="bg-[#f97316] hover:bg-[#ea6c00] text-white"
            onClick={() => { setEditing(null); setForm(BLANK); setShowForm(true); }}>
            <Plus className="w-4 h-4 mr-2" /> Add Lead
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Leads", value: statCounts.total, colour: "text-blue-400", icon: Building2 },
          { label: "Hot Leads", value: statCounts.hot, colour: "text-red-400", icon: Flame },
          { label: "Letters Ready", value: statCounts.lettersReady, colour: "text-orange-400", icon: FileText },
          { label: "Contacted", value: statCounts.contacted, colour: "text-green-400", icon: CheckCircle2 },
        ].map(s => (
          <Card key={s.label} className="bg-[#0f1f3d] border-[#1e293b]">
            <CardContent className="p-4 flex items-center gap-3">
              <s.icon className={`w-8 h-8 ${s.colour}`} />
              <div><p className="text-2xl font-bold text-white">{s.value}</p><p className="text-xs text-slate-400">{s.label}</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-start gap-3 bg-blue-900/20 border border-blue-700/30 rounded-xl p-4">
        <AlertCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
        <p className="text-blue-300/80 text-sm">Planning data is sourced from public council planning portals. All applicant and agent details are publicly available via the planning register. Letters should be sent respectfully and must include your contact details and an opt-out option.</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input className="pl-9 bg-[#0f1f3d] border-[#1e293b] text-white placeholder:text-slate-500"
            placeholder="Search address, council, ref, applicant…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterQuality} onValueChange={setFilterQuality}>
          <SelectTrigger className="w-36 bg-[#0f1f3d] border-[#1e293b] text-white"><SelectValue placeholder="Quality" /></SelectTrigger>
          <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
            <SelectItem value="all">All Quality</SelectItem>
            <SelectItem value="hot">🔥 Hot</SelectItem>
            <SelectItem value="warm">🌡️ Warm</SelectItem>
            <SelectItem value="cold">❄️ Cold</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40 bg-[#0f1f3d] border-[#1e293b] text-white"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.keys(STATUS_BADGE).map(s => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Leads list */}
      {isLoading ? (
        <p className="text-slate-400 text-center py-8">Loading leads…</p>
      ) : filtered.length === 0 ? (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardContent className="py-12 text-center">
            <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No planning leads yet. Add leads from council planning portals.</p>
            <p className="text-slate-500 text-sm mt-2">Check: Ealing Council, Harrow Council, Hillingdon, Brent, Hounslow planning portals.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map(l => {
            const Q = QUALITY_STYLE[l.leadQuality] ?? QUALITY_STYLE.warm;
            return (
              <Card key={l.id} className="bg-[#0f1f3d] border-[#1e293b] hover:border-slate-600 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="text-white font-semibold">{l.projectAddress}</p>
                        {l.postcode && <span className="text-slate-500 text-xs">{l.postcode}</span>}
                        <Badge className={`text-xs ${Q.badge}`}><Q.icon className="w-3 h-3 mr-1" />{l.leadQuality}</Badge>
                        <Badge className={`text-xs ${STATUS_BADGE[l.leadStatus] ?? "bg-slate-800 text-slate-400"}`}>{l.leadStatus.replace("_", " ")}</Badge>
                        <Badge className="bg-slate-800 text-slate-400 border-slate-700 text-xs">{l.projectType.replace("_", " ")}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-slate-400 mb-2">
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {l.council}</span>
                        {l.applicationRef && <span>Ref: {l.applicationRef}</span>}
                        {l.applicationStatus && <span>Status: {l.applicationStatus}</span>}
                        {l.decisionDate && <span>Decision: {l.decisionDate}</span>}
                      </div>
                      {(l.applicant || l.agent || l.architect) && (
                        <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                          {l.applicant && <span>Applicant: {l.applicant}</span>}
                          {l.agent && <span>Agent: {l.agent}</span>}
                          {l.architect && <span>Architect: {l.architect}</span>}
                        </div>
                      )}
                      {l.nextAction && <p className="text-xs text-amber-400 mt-1">Next: {l.nextAction}</p>}
                      {l.notes && <p className="text-xs text-slate-500 mt-1">{l.notes}</p>}
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {l.postalLetterReady && <span className="text-xs bg-orange-900/20 border border-orange-700/30 text-orange-300 px-2 py-0.5 rounded-full">✉️ Postal Ready</span>}
                        {l.emailReady && <span className="text-xs bg-blue-900/20 border border-blue-700/30 text-blue-300 px-2 py-0.5 rounded-full">📧 Email Ready</span>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      {l.planningUrl && (
                        <Button size="sm" variant="ghost" className="text-slate-400 hover:text-blue-400 h-7 text-xs"
                          onClick={() => window.open(l.planningUrl!, "_blank")}>
                          <ExternalLink className="w-3 h-3 mr-1" /> Portal
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="text-slate-400 hover:text-orange-400 h-7 text-xs"
                        disabled={genLoading === l.id}
                        onClick={() => generateLetter(l, "postal", "homeowner")}>
                        <FileText className="w-3 h-3 mr-1" /> Letter
                      </Button>
                      {l.architect && (
                        <Button size="sm" variant="ghost" className="text-slate-400 hover:text-purple-400 h-7 text-xs"
                          disabled={genLoading === l.id}
                          onClick={() => generateLetter(l, "email", "architect")}>
                          <Mail className="w-3 h-3 mr-1" /> Arch. Email
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="text-slate-400 hover:text-white h-7 w-7 p-0" onClick={() => openEdit(l)}>
                        <Edit2 className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-slate-400 hover:text-red-400 h-7 w-7 p-0"
                        onClick={() => { if (confirm("Delete this lead?")) deleteMut.mutate(l.id); }}>
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={v => { if (!v) { setShowForm(false); setEditing(null); } }}>
        <DialogContent className="bg-[#0f1f3d] border-[#1e293b] text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Lead" : "Add Planning Lead"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            {[
              { key: "council", label: "Council *" },
              { key: "applicationRef", label: "Application Reference" },
              { key: "projectAddress", label: "Project Address *" },
              { key: "postcode", label: "Postcode" },
              { key: "applicant", label: "Applicant Name" },
              { key: "agent", label: "Agent" },
              { key: "architect", label: "Architect" },
              { key: "planningUrl", label: "Planning Portal URL" },
              { key: "decisionDate", label: "Decision Date", type: "date" },
              { key: "nextAction", label: "Next Action" },
            ].map(f => (
              <div key={f.key}>
                <Label className="text-slate-300 text-xs">{f.label}</Label>
                <Input type={f.type ?? "text"} className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"
                  value={(form as Record<string, unknown>)[f.key] as string ?? ""}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
              </div>
            ))}
            <div>
              <Label className="text-slate-300 text-xs">Project Type *</Label>
              <Select value={form.projectType} onValueChange={v => setForm(p => ({ ...p, projectType: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  {PROJECT_TYPES.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Lead Quality</Label>
              <Select value={form.leadQuality} onValueChange={v => setForm(p => ({ ...p, leadQuality: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  <SelectItem value="hot">🔥 Hot</SelectItem>
                  <SelectItem value="warm">🌡️ Warm</SelectItem>
                  <SelectItem value="cold">❄️ Cold</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Lead Status</Label>
              <Select value={form.leadStatus} onValueChange={v => setForm(p => ({ ...p, leadStatus: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  {Object.keys(STATUS_BADGE).map(s => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Application Status</Label>
              <Select value={form.applicationStatus} onValueChange={v => setForm(p => ({ ...p, applicationStatus: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  {["pending","approved","refused","withdrawn","appeal"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-slate-300 text-xs">Notes</Label>
              <Textarea className="mt-1 bg-[#0a1628] border-[#1e293b] text-white h-16 resize-none"
                value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="postalReady" checked={form.postalLetterReady}
                onChange={e => setForm(p => ({ ...p, postalLetterReady: e.target.checked }))} className="w-4 h-4 accent-orange-500" />
              <Label htmlFor="postalReady" className="text-slate-300 text-sm">Postal letter ready</Label>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="emailReady" checked={form.emailReady}
                onChange={e => setForm(p => ({ ...p, emailReady: e.target.checked }))} className="w-4 h-4 accent-orange-500" />
              <Label htmlFor="emailReady" className="text-slate-300 text-sm">Email ready</Label>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="text-slate-400" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</Button>
            <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white"
              onClick={() => saveMut.mutate(form)}
              disabled={!form.council || !form.projectAddress || !form.projectType || saveMut.isPending}>
              {saveMut.isPending ? "Saving…" : editing ? "Save Changes" : "Add Lead"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Letter Preview Dialog */}
      {letterDialog && (
        <Dialog open={true} onOpenChange={() => setLetterDialog(null)}>
          <DialogContent className="bg-[#0f1f3d] border-[#1e293b] text-white max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Generated Letter — {letterDialog.letter.type === "postal" ? "Postal" : "Email"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              {letterDialog.letter.subject && (
                <div>
                  <Label className="text-slate-400 text-xs">Subject</Label>
                  <p className="text-white text-sm mt-1 font-medium">{letterDialog.letter.subject}</p>
                </div>
              )}
              <div>
                <Label className="text-slate-400 text-xs">Body</Label>
                <pre className="mt-1 text-sm text-slate-300 whitespace-pre-wrap font-sans leading-relaxed bg-[#0a1628] border border-[#1e293b] rounded-lg p-4">{letterDialog.letter.body}</pre>
              </div>
              <p className="text-xs text-amber-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Status: {letterDialog.letter.status} — Go to Letters to approve and export.
              </p>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="ghost" className="text-slate-400" onClick={() => setLetterDialog(null)}>Close</Button>
              <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white"
                onClick={() => { window.open(`${BASE}/api/letters/${letterDialog.letter.id}/export`, "_blank"); }}>
                <Download className="w-4 h-4 mr-2" /> Export Letter
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
