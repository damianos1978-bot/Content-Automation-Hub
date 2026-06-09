import { useState } from "react";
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
  Plus, Search, Download, Upload, Edit2, Trash2, Phone, Mail, Globe,
  Building2, MapPin, Tag, CheckCircle, Clock, AlertCircle, Star, Users,
  Briefcase, BookOpen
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

interface Contact {
  id: number;
  company: string | null;
  contactName: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  source: string | null;
  area: string | null;
  consentStatus: string;
  consentNotes: string | null;
  tags: string[] | null;
  lastContacted: string | null;
  followUpDate: string | null;
  campaignStatus: string;
  relationshipStatus: string;
  brochureSent: boolean;
  brochureSentAt: string | null;
  callbackDate: string | null;
  dealValue: number | null;
  notes: string | null;
  createdAt: string;
}

const BLANK_FORM = {
  contactName: "", company: "", role: "", email: "", phone: "",
  website: "", source: "", area: "", consentStatus: "unknown", consentNotes: "",
  tags: "", campaignStatus: "new", relationshipStatus: "prospect",
  brochureSent: false, dealValue: "", notes: "", followUpDate: "", callbackDate: "",
};

const STATUS_COLOURS: Record<string, string> = {
  new: "bg-blue-900/40 text-blue-300 border-blue-700/40",
  contacted: "bg-yellow-900/40 text-yellow-300 border-yellow-700/40",
  replied: "bg-purple-900/40 text-purple-300 border-purple-700/40",
  interested: "bg-green-900/40 text-green-300 border-green-700/40",
  brochure_sent: "bg-orange-900/40 text-orange-300 border-orange-700/40",
  not_suitable: "bg-slate-800 text-slate-400 border-slate-700",
  converted: "bg-emerald-900/40 text-emerald-300 border-emerald-700/40",
};

const REL_COLOURS: Record<string, string> = {
  prospect: "bg-slate-800 text-slate-400 border-slate-700",
  active: "bg-green-900/40 text-green-300 border-green-700/40",
  warm_lead: "bg-yellow-900/40 text-yellow-300 border-yellow-700/40",
  opportunity: "bg-orange-900/40 text-orange-300 border-orange-700/40",
  client: "bg-emerald-900/40 text-emerald-300 border-emerald-700/40",
};

export default function ContactsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [csvImport, setCsvImport] = useState(false);
  const [csvText, setCsvText] = useState("");

  const { data: contacts = [], isLoading } = useQuery<Contact[]>({
    queryKey: ["contacts"],
    queryFn: () => apiFetch("/api/contacts"),
  });

  const saveMut = useMutation({
    mutationFn: (data: typeof BLANK_FORM) => {
      const body = {
        ...data,
        tags: data.tags ? data.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
        dealValue: data.dealValue ? parseInt(data.dealValue as string) : undefined,
        followUpDate: data.followUpDate || undefined,
        callbackDate: data.callbackDate || undefined,
      };
      if (editing) return apiFetch(`/api/contacts/${editing.id}`, { method: "PATCH", body: JSON.stringify(body) });
      return apiFetch("/api/contacts", { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contacts"] });
      setShowForm(false); setEditing(null); setForm(BLANK_FORM);
      toast({ title: editing ? "Contact updated" : "Contact added" });
    },
    onError: () => toast({ title: "Error saving contact", variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/contacts/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["contacts"] }); toast({ title: "Contact deleted" }); },
  });

  const importMut = useMutation({
    mutationFn: (rows: Record<string, string>[]) => apiFetch("/api/contacts/import", { method: "POST", body: JSON.stringify({ rows }) }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["contacts"] });
      setCsvImport(false); setCsvText("");
      toast({ title: `Imported ${data.imported} contacts` });
    },
    onError: () => toast({ title: "Import failed", variant: "destructive" }),
  });

  function openEdit(c: Contact) {
    setEditing(c);
    setForm({
      contactName: c.contactName, company: c.company ?? "", role: c.role ?? "",
      email: c.email ?? "", phone: c.phone ?? "", website: c.website ?? "",
      source: c.source ?? "", area: c.area ?? "", consentStatus: c.consentStatus,
      consentNotes: c.consentNotes ?? "", tags: (c.tags ?? []).join(", "),
      campaignStatus: c.campaignStatus, relationshipStatus: c.relationshipStatus,
      brochureSent: c.brochureSent, dealValue: c.dealValue?.toString() ?? "",
      notes: c.notes ?? "", followUpDate: c.followUpDate ? c.followUpDate.split("T")[0] : "",
      callbackDate: c.callbackDate ? c.callbackDate.split("T")[0] : "",
    });
    setShowForm(true);
  }

  function parseCSV(text: string): Record<string, string>[] {
    const lines = text.trim().split("\n");
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
    return lines.slice(1).map(line => {
      const vals = line.split(",").map(v => v.trim().replace(/^"|"$/g, ""));
      const row: Record<string, string> = {};
      headers.forEach((h, i) => { row[h] = vals[i] ?? ""; });
      return row;
    });
  }

  const filtered = contacts.filter(c => {
    const s = search.toLowerCase();
    const matchSearch = !s || c.contactName.toLowerCase().includes(s) || (c.company ?? "").toLowerCase().includes(s) || (c.email ?? "").toLowerCase().includes(s);
    const matchRole = filterRole === "all" || c.role === filterRole;
    const matchStatus = filterStatus === "all" || c.campaignStatus === filterStatus;
    return matchSearch && matchRole && matchStatus;
  });

  const roles = [...new Set(contacts.map(c => c.role).filter(Boolean))] as string[];

  const statCounts = {
    total: contacts.length,
    architects: contacts.filter(c => c.role?.toLowerCase().includes("architect")).length,
    brochureSent: contacts.filter(c => c.brochureSent).length,
    interested: contacts.filter(c => c.campaignStatus === "interested").length,
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Contacts & Architect CRM</h1>
          <p className="text-slate-400 text-sm mt-1">Manage professional contacts, architect outreach, and relationship tracking.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" className="border-[#1e293b] text-slate-300 hover:bg-[#0f1f3d]"
            onClick={() => window.open(`${BASE}/api/contacts/export`, "_blank")}>
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
          <Button variant="outline" size="sm" className="border-[#1e293b] text-slate-300 hover:bg-[#0f1f3d]"
            onClick={() => setCsvImport(true)}>
            <Upload className="w-4 h-4 mr-2" /> Import CSV
          </Button>
          <Button size="sm" className="bg-[#f97316] hover:bg-[#ea6c00] text-white"
            onClick={() => { setEditing(null); setForm(BLANK_FORM); setShowForm(true); }}>
            <Plus className="w-4 h-4 mr-2" /> Add Contact
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Contacts", value: statCounts.total, icon: Users, colour: "text-blue-400" },
          { label: "Architects", value: statCounts.architects, icon: Briefcase, colour: "text-purple-400" },
          { label: "Brochure Sent", value: statCounts.brochureSent, icon: BookOpen, colour: "text-orange-400" },
          { label: "Interested", value: statCounts.interested, icon: Star, colour: "text-green-400" },
        ].map(s => (
          <Card key={s.label} className="bg-[#0f1f3d] border-[#1e293b]">
            <CardContent className="p-4 flex items-center gap-3">
              <s.icon className={`w-8 h-8 ${s.colour}`} />
              <div><p className="text-2xl font-bold text-white">{s.value}</p><p className="text-xs text-slate-400">{s.label}</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Compliance banner */}
      <div className="flex items-start gap-3 bg-amber-900/20 border border-amber-700/30 rounded-xl p-4">
        <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-amber-300 font-semibold text-sm">Consent & Compliance</p>
          <p className="text-amber-400/80 text-sm mt-1">Only contact individuals who have given consent or where legitimate interest applies. Record consent source and status for every contact. All email drafts include an unsubscribe option. Manual approval is required before any campaign is sent.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input className="pl-9 bg-[#0f1f3d] border-[#1e293b] text-white placeholder:text-slate-500"
            placeholder="Search name, company, email…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterRole} onValueChange={setFilterRole}>
          <SelectTrigger className="w-40 bg-[#0f1f3d] border-[#1e293b] text-white">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
            <SelectItem value="all">All Roles</SelectItem>
            {roles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44 bg-[#0f1f3d] border-[#1e293b] text-white">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
            <SelectItem value="all">All Statuses</SelectItem>
            {["new","contacted","replied","interested","brochure_sent","not_suitable","converted"].map(s =>
              <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Contact list */}
      {isLoading ? (
        <p className="text-slate-400 text-center py-8">Loading contacts…</p>
      ) : filtered.length === 0 ? (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardContent className="py-12 text-center">
            <Users className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No contacts yet. Add your first contact or import a CSV.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map(c => (
            <Card key={c.id} className="bg-[#0f1f3d] border-[#1e293b] hover:border-slate-600 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="text-white font-semibold">{c.contactName}</p>
                      {c.role && <Badge className="bg-slate-800 text-slate-300 border-slate-700 text-xs">{c.role}</Badge>}
                      {c.brochureSent && <Badge className="bg-orange-900/40 text-orange-300 border-orange-700/40 text-xs">📄 Brochure Sent</Badge>}
                      <Badge className={`text-xs ${STATUS_COLOURS[c.campaignStatus] ?? "bg-slate-800 text-slate-400"}`}>{c.campaignStatus.replace("_", " ")}</Badge>
                      <Badge className={`text-xs ${REL_COLOURS[c.relationshipStatus] ?? "bg-slate-800 text-slate-400"}`}>{c.relationshipStatus.replace("_", " ")}</Badge>
                    </div>
                    {c.company && <p className="text-slate-400 text-sm flex items-center gap-1"><Building2 className="w-3 h-3" /> {c.company}</p>}
                    <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">
                      {c.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {c.email}</span>}
                      {c.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {c.phone}</span>}
                      {c.area && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {c.area}</span>}
                      {c.website && <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> {c.website}</span>}
                    </div>
                    {(c.tags ?? []).length > 0 && (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {(c.tags ?? []).map(t => <span key={t} className="text-xs bg-[#0a1628] border border-[#1e293b] text-slate-400 px-2 py-0.5 rounded-full">{t}</span>)}
                      </div>
                    )}
                    {c.followUpDate && (
                      <p className="text-xs text-amber-400 mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Follow-up: {new Date(c.followUpDate).toLocaleDateString("en-GB")}
                      </p>
                    )}
                    {c.consentStatus !== "unknown" && (
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Consent: {c.consentStatus}
                        {c.consentNotes && ` — ${c.consentNotes}`}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" variant="ghost" className="text-slate-400 hover:text-white h-8 w-8 p-0" onClick={() => openEdit(c)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="ghost" className="text-slate-400 hover:text-red-400 h-8 w-8 p-0"
                      onClick={() => { if (confirm("Delete this contact?")) deleteMut.mutate(c.id); }}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={v => { if (!v) { setShowForm(false); setEditing(null); } }}>
        <DialogContent className="bg-[#0f1f3d] border-[#1e293b] text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Contact" : "Add Contact"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            {[
              { key: "contactName", label: "Contact Name *", required: true },
              { key: "company", label: "Company" },
              { key: "role", label: "Role (e.g. Architect, Developer)" },
              { key: "email", label: "Email" },
              { key: "phone", label: "Phone" },
              { key: "website", label: "Website" },
              { key: "source", label: "Source (e.g. LinkedIn, Planning Portal)" },
              { key: "area", label: "Area" },
              { key: "tags", label: "Tags (comma separated)" },
              { key: "dealValue", label: "Deal Value (£)" },
              { key: "followUpDate", label: "Follow-up Date", type: "date" },
              { key: "callbackDate", label: "Callback Date", type: "date" },
            ].map(f => (
              <div key={f.key}>
                <Label className="text-slate-300 text-xs">{f.label}</Label>
                <Input type={f.type ?? "text"} className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"
                  value={(form as Record<string, unknown>)[f.key] as string ?? ""}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
              </div>
            ))}
            <div>
              <Label className="text-slate-300 text-xs">Consent Status</Label>
              <Select value={form.consentStatus} onValueChange={v => setForm(p => ({ ...p, consentStatus: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  <SelectItem value="unknown">Unknown</SelectItem>
                  <SelectItem value="legitimate_interest">Legitimate Interest</SelectItem>
                  <SelectItem value="explicit_consent">Explicit Consent</SelectItem>
                  <SelectItem value="opted_out">Opted Out</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Campaign Status</Label>
              <Select value={form.campaignStatus} onValueChange={v => setForm(p => ({ ...p, campaignStatus: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  {["new","contacted","replied","interested","brochure_sent","not_suitable","converted"].map(s =>
                    <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Relationship Status</Label>
              <Select value={form.relationshipStatus} onValueChange={v => setForm(p => ({ ...p, relationshipStatus: v }))}>
                <SelectTrigger className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#0f1f3d] border-[#1e293b] text-white">
                  {["prospect","active","warm_lead","opportunity","client"].map(s =>
                    <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-slate-300 text-xs">Consent Notes / Source</Label>
              <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white"
                value={form.consentNotes}
                onChange={e => setForm(p => ({ ...p, consentNotes: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-slate-300 text-xs">Notes</Label>
              <Textarea className="mt-1 bg-[#0a1628] border-[#1e293b] text-white h-20 resize-none"
                value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="sm:col-span-2 flex items-center gap-3">
              <input type="checkbox" id="brochureSent" checked={form.brochureSent}
                onChange={e => setForm(p => ({ ...p, brochureSent: e.target.checked }))}
                className="w-4 h-4 accent-orange-500" />
              <Label htmlFor="brochureSent" className="text-slate-300 text-sm">Brochure sent to this contact</Label>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="text-slate-400" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</Button>
            <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white"
              onClick={() => saveMut.mutate(form)}
              disabled={!form.contactName || saveMut.isPending}>
              {saveMut.isPending ? "Saving…" : editing ? "Save Changes" : "Add Contact"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CSV Import Dialog */}
      <Dialog open={csvImport} onOpenChange={setCsvImport}>
        <DialogContent className="bg-[#0f1f3d] border-[#1e293b] text-white max-w-lg">
          <DialogHeader><DialogTitle>Import Contacts from CSV</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-slate-400 text-sm">Paste CSV content below. First row must be headers. Recognised columns: <code className="text-orange-400">contactName, company, role, email, phone, area, source, consentStatus, notes</code></p>
            <Textarea className="bg-[#0a1628] border-[#1e293b] text-white font-mono text-xs h-48 resize-none"
              placeholder={"contactName,company,role,email,phone,area\nJohn Smith,Smith Architects,Architect,john@smitharch.co.uk,07700 000001,Ealing"}
              value={csvText} onChange={e => setCsvText(e.target.value)} />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" className="text-slate-400" onClick={() => setCsvImport(false)}>Cancel</Button>
            <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white"
              onClick={() => importMut.mutate(parseCSV(csvText))}
              disabled={!csvText.trim() || importMut.isPending}>
              {importMut.isPending ? "Importing…" : "Import"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
