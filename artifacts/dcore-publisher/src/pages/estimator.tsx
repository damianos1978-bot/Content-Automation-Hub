import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  Plus, Calculator, TrendingUp, Eye, CheckCircle2, XCircle,
  MapPin, Phone, Mail, Trash2, Edit2, ClipboardList, ChevronDown, FileDown,
} from "lucide-react";
import { downloadEstimatePdf } from "@/lib/generateEstimatePdf";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
async function apiFetch(path: string, opts?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, { headers: { "Content-Type": "application/json" }, ...opts });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return null;
  return res.json();
}

const PROJECT_TYPES = [
  "house_extension", "loft_conversion", "full_refurbishment", "structural_works",
  "bathroom_renovation", "kitchen_renovation", "roofing", "new_build",
  "commercial_fit_out", "basement_conversion", "landscaping", "general_building",
];
const PROJECT_TYPE_LABELS: Record<string, string> = {
  house_extension: "House Extension", loft_conversion: "Loft Conversion",
  full_refurbishment: "Full Refurbishment", structural_works: "Structural Works",
  bathroom_renovation: "Bathroom Renovation", kitchen_renovation: "Kitchen Renovation",
  roofing: "Roofing", new_build: "New Build",
  commercial_fit_out: "Commercial Fit-Out", basement_conversion: "Basement Conversion",
  landscaping: "Landscaping", general_building: "General Building",
};
const PROPERTY_TYPES = ["House", "Flat", "Maisonette", "Terraced", "Semi-Detached", "Detached", "Commercial", "Other"];
const STANDARD_LEVELS = [
  { value: "basic", label: "Basic — functional, cost-effective" },
  { value: "standard", label: "Standard — good quality mid-range" },
  { value: "premium", label: "Premium — high-spec finishes" },
  { value: "luxury", label: "Luxury — top-of-range everything" },
];
const MATERIALS_BY = [
  { value: "d_core", label: "D-Core supplies all materials" },
  { value: "client", label: "Client supplies all materials" },
  { value: "mixed", label: "Mixed — agreed per item" },
];
const STATUSES = [
  { value: "new_estimate", label: "New Estimate", color: "bg-blue-900/40 text-blue-300 border-blue-700/40" },
  { value: "site_visit_required", label: "Site Visit Required", color: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  { value: "quote_sent", label: "Quote Sent", color: "bg-purple-900/40 text-purple-300 border-purple-700/40" },
  { value: "won", label: "Won ✓", color: "bg-green-900/40 text-green-300 border-green-700/40" },
  { value: "lost", label: "Lost", color: "bg-slate-700/40 text-slate-400 border-slate-600/40" },
];

interface Estimate {
  id: number; clientName: string; clientEmail?: string; clientPhone?: string;
  postcode?: string; address?: string; projectType: string; propertyType?: string;
  approximateSize?: string; scope?: string; standardLevel?: string; materialsBy?: string;
  attachments?: string[]; guidePriceLow?: number; guidePriceHigh?: number;
  labourDays?: number; dayRate?: number; materialAllowance?: number; preliminaries?: number;
  waste?: number; accessParking?: number; contingencyPct?: number; ohpPct?: number;
  vatIncluded?: boolean; totalExVat?: number; totalIncVat?: number;
  assumptions?: string; exclusions?: string; siteVisitRequired?: boolean;
  siteVisitDate?: string; siteVisitNotes?: string; status: string; notes?: string;
  createdAt: string; updatedAt: string;
}

type FormData = Omit<Estimate, "id" | "createdAt" | "updatedAt">;

const DEFAULT_FORM: FormData = {
  clientName: "", clientEmail: "", clientPhone: "", postcode: "", address: "",
  projectType: "house_extension", propertyType: "House", approximateSize: "",
  scope: "", standardLevel: "standard", materialsBy: "d_core", attachments: [],
  guidePriceLow: undefined, guidePriceHigh: undefined,
  labourDays: undefined, dayRate: 350, materialAllowance: undefined,
  preliminaries: undefined, waste: undefined, accessParking: undefined,
  contingencyPct: 10, ohpPct: 15, vatIncluded: false,
  totalExVat: undefined, totalIncVat: undefined,
  assumptions: "Based on client description only. Subject to site survey.\nNo structural issues assumed beyond stated scope.\nExisting services (electrical, plumbing) in working order.\nGood access to site during working hours.",
  exclusions: "Party wall agreement costs\nPlanning fees\nArchitect/structural engineer fees\nBuilding Regulations application\nSkip hire unless stated\nDecorating unless stated",
  siteVisitRequired: false, siteVisitDate: "", siteVisitNotes: "", status: "new_estimate", notes: "",
};

function fmt(n?: number) { return n != null ? `£${n.toLocaleString()}` : "—"; }
function roundTo500(n: number) { return Math.round(n / 500) * 500; }

function calcTotals(f: FormData) {
  const labour = (f.labourDays ?? 0) * (f.dayRate ?? 0);
  const mats = f.materialAllowance ?? 0;
  const prelims = f.preliminaries ?? 0;
  const waste = f.waste ?? 0;
  const access = f.accessParking ?? 0;
  const subtotal = labour + mats + prelims + waste + access;
  const contingency = Math.round(subtotal * (f.contingencyPct ?? 10) / 100);
  const ohp = Math.round((subtotal + contingency) * (f.ohpPct ?? 15) / 100);
  const totalExVat = subtotal + contingency + ohp;
  const vat = f.vatIncluded ? Math.round(totalExVat * 0.2) : 0;
  const totalIncVat = totalExVat + vat;
  const guideLow = roundTo500(totalExVat * 0.9);
  const guideHigh = roundTo500(totalExVat * 1.15);
  return { labour, mats, prelims, waste, access, subtotal, contingency, ohp, totalExVat, vat, totalIncVat, guideLow, guideHigh };
}

export default function EstimatorPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>({ ...DEFAULT_FORM });
  const [deleting, setDeleting] = useState<number | null>(null);

  const { data: estimates = [], isLoading } = useQuery<Estimate[]>({
    queryKey: ["estimates"],
    queryFn: () => apiFetch("/api/estimates"),
  });

  const createMut = useMutation({ mutationFn: (d: FormData) => apiFetch("/api/estimates", { method: "POST", body: JSON.stringify(d) }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["estimates"] }); setSheetOpen(false); toast({ title: "Estimate saved" }); } });
  const updateMut = useMutation({ mutationFn: ({ id, d }: { id: number; d: Partial<FormData> }) => apiFetch(`/api/estimates/${id}`, { method: "PATCH", body: JSON.stringify(d) }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["estimates"] }); setSheetOpen(false); toast({ title: "Estimate updated" }); } });
  const deleteMut = useMutation({ mutationFn: (id: number) => apiFetch(`/api/estimates/${id}`, { method: "DELETE" }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["estimates"] }); toast({ title: "Estimate deleted" }); } });

  const calcd = calcTotals(form);

  const n = (field: keyof FormData) => (val: string | number | boolean | undefined) =>
    setForm(prev => ({ ...prev, [field]: val }));

  const openNew = () => { setEditId(null); setForm({ ...DEFAULT_FORM }); setSheetOpen(true); };
  const openEdit = (e: Estimate) => {
    setEditId(e.id);
    setForm({
      clientName: e.clientName, clientEmail: e.clientEmail ?? "", clientPhone: e.clientPhone ?? "",
      postcode: e.postcode ?? "", address: e.address ?? "", projectType: e.projectType,
      propertyType: e.propertyType ?? "House", approximateSize: e.approximateSize ?? "",
      scope: e.scope ?? "", standardLevel: e.standardLevel ?? "standard",
      materialsBy: e.materialsBy ?? "d_core", attachments: e.attachments ?? [],
      guidePriceLow: e.guidePriceLow, guidePriceHigh: e.guidePriceHigh,
      labourDays: e.labourDays, dayRate: e.dayRate ?? 350,
      materialAllowance: e.materialAllowance, preliminaries: e.preliminaries,
      waste: e.waste, accessParking: e.accessParking, contingencyPct: e.contingencyPct ?? 10,
      ohpPct: e.ohpPct ?? 15, vatIncluded: e.vatIncluded ?? false,
      totalExVat: e.totalExVat, totalIncVat: e.totalIncVat,
      assumptions: e.assumptions ?? DEFAULT_FORM.assumptions,
      exclusions: e.exclusions ?? DEFAULT_FORM.exclusions,
      siteVisitRequired: e.siteVisitRequired ?? false,
      siteVisitDate: e.siteVisitDate ? e.siteVisitDate.slice(0, 16) : "",
      siteVisitNotes: e.siteVisitNotes ?? "", status: e.status, notes: e.notes ?? "",
    });
    setSheetOpen(true);
  };

  const handleSave = () => {
    const toSave = {
      ...form,
      guidePriceLow: calcd.guideLow || form.guidePriceLow,
      guidePriceHigh: calcd.guideHigh || form.guidePriceHigh,
      totalExVat: calcd.totalExVat || form.totalExVat,
      totalIncVat: calcd.totalIncVat || form.totalIncVat,
    };
    if (editId) updateMut.mutate({ id: editId, d: toSave });
    else createMut.mutate(toSave);
  };

  const stats = {
    total: estimates.length,
    new: estimates.filter(e => e.status === "new_estimate").length,
    siteVisit: estimates.filter(e => e.status === "site_visit_required").length,
    quoteSent: estimates.filter(e => e.status === "quote_sent").length,
    won: estimates.filter(e => e.status === "won").length,
  };

  const statusStyle = (s: string) => STATUSES.find(x => x.value === s)?.color ?? "bg-slate-700 text-slate-400";
  const statusLabel = (s: string) => STATUSES.find(x => x.value === s)?.label ?? s;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Instant Estimator</h1>
          <p className="text-slate-400 text-sm">Generate guide prices and capture client enquiries.</p>
        </div>
        <Button onClick={openNew} className="bg-[#f97316] hover:bg-[#ea6c00] text-white">
          <Plus className="w-4 h-4 mr-2" /> New Estimate
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total", value: stats.total, icon: ClipboardList, color: "text-slate-300" },
          { label: "New", value: stats.new, icon: Calculator, color: "text-blue-400" },
          { label: "Site Visit", value: stats.siteVisit, icon: MapPin, color: "text-amber-400" },
          { label: "Quote Sent", value: stats.quoteSent, icon: TrendingUp, color: "text-purple-400" },
          { label: "Won", value: stats.won, icon: CheckCircle2, color: "text-green-400" },
        ].map(s => (
          <Card key={s.label} className="bg-[#0f1f3d] border-[#1e293b]">
            <CardContent className="p-4 flex items-center gap-3">
              <s.icon className={`w-5 h-5 shrink-0 ${s.color}`} />
              <div>
                <p className="text-xl font-bold text-white">{s.value}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-500">Loading estimates…</div>
      ) : estimates.length === 0 ? (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardContent className="py-16 text-center">
            <Calculator className="w-10 h-10 text-[#f97316] mx-auto mb-4 opacity-40" />
            <p className="text-slate-400 mb-4">No estimates yet.</p>
            <Button onClick={openNew} className="bg-[#f97316] hover:bg-[#ea6c00] text-white">
              <Plus className="w-4 h-4 mr-2" /> Create First Estimate
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {estimates.map(e => (
            <Card key={e.id} className="bg-[#0f1f3d] border-[#1e293b] hover:border-[#c9a84c]/30 transition-colors cursor-pointer" onClick={() => openEdit(e)}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-white font-semibold text-sm truncate">{e.clientName}</span>
                      <Badge className={`text-xs border ${statusStyle(e.status)}`}>{statusLabel(e.status)}</Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                      <span>{PROJECT_TYPE_LABELS[e.projectType] ?? e.projectType}</span>
                      {e.postcode && <span className="flex items-center gap-1"><MapPin className="w-2.5 h-2.5" />{e.postcode}</span>}
                      {e.clientPhone && <span className="flex items-center gap-1"><Phone className="w-2.5 h-2.5" />{e.clientPhone}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {e.guidePriceLow && e.guidePriceHigh ? (
                      <p className="text-[#c9a84c] font-semibold text-sm">{fmt(e.guidePriceLow)} – {fmt(e.guidePriceHigh)}</p>
                    ) : e.totalExVat ? (
                      <p className="text-[#c9a84c] font-semibold text-sm">{fmt(e.totalExVat)} ex VAT</p>
                    ) : (
                      <p className="text-slate-600 text-sm">No price yet</p>
                    )}
                    <p className="text-[10px] text-slate-600">{new Date(e.createdAt).toLocaleDateString("en-GB")}</p>
                  </div>
                  <div className="flex gap-1" onClick={ev => ev.stopPropagation()}>
                    <Button size="sm" variant="ghost" onClick={() => downloadEstimatePdf(e)}
                      className="h-8 w-8 p-0 text-slate-400 hover:text-[#c9a84c]" title="Download PDF">
                      <FileDown className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => openEdit(e)} className="h-8 w-8 p-0 text-slate-400 hover:text-white">
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setDeleting(e.id); deleteMut.mutate(e.id); }} className="h-8 w-8 p-0 text-slate-400 hover:text-red-400"
                      disabled={deleteMut.isPending && deleting === e.id}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl bg-[#0a1628] border-l border-[#1e293b] overflow-y-auto p-0">
          <SheetHeader className="p-6 pb-4 border-b border-[#1e293b] sticky top-0 bg-[#0a1628] z-10">
            <SheetTitle className="text-white text-lg">
              {editId ? "Edit Estimate" : "New Estimate"}
            </SheetTitle>
          </SheetHeader>

          <div className="p-6">
            <Tabs defaultValue="client">
              <TabsList className="w-full bg-[#0f1f3d] border border-[#1e293b] mb-6">
                <TabsTrigger value="client" className="flex-1 data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">
                  Client & Project
                </TabsTrigger>
                <TabsTrigger value="internal" className="flex-1 data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 text-xs">
                  Internal Estimate
                </TabsTrigger>
              </TabsList>

              {/* Tab 1: Client & Project */}
              <TabsContent value="client" className="space-y-5 mt-0">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-3">Client Details</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs text-slate-400">Client Name *</Label>
                      <Input value={form.clientName} onChange={e => n("clientName")(e.target.value)} className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm" placeholder="Full name or company" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Email</Label>
                      <Input value={form.clientEmail} onChange={e => n("clientEmail")(e.target.value)} className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm" type="email" placeholder="email@example.com" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Phone</Label>
                      <Input value={form.clientPhone} onChange={e => n("clientPhone")(e.target.value)} className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm" placeholder="07xxx xxxxxx" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Postcode / Area</Label>
                      <Input value={form.postcode} onChange={e => n("postcode")(e.target.value)} className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm" placeholder="UB1, W5, HA1…" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Full Address</Label>
                      <Input value={form.address} onChange={e => n("address")(e.target.value)} className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm" placeholder="Optional" />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-3">Project Details</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Project Type *</Label>
                      <Select value={form.projectType} onValueChange={n("projectType")}>
                        <SelectTrigger className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                          {PROJECT_TYPES.map(t => <SelectItem key={t} value={t} className="text-slate-300">{PROJECT_TYPE_LABELS[t]}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Property Type</Label>
                      <Select value={form.propertyType ?? "House"} onValueChange={n("propertyType")}>
                        <SelectTrigger className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                          {PROPERTY_TYPES.map(t => <SelectItem key={t} value={t} className="text-slate-300">{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Approx. Size (m² or description)</Label>
                      <Input value={form.approximateSize} onChange={e => n("approximateSize")(e.target.value)} className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm" placeholder="e.g. 30m² or 'single storey rear'" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Standard Level</Label>
                      <Select value={form.standardLevel ?? "standard"} onValueChange={n("standardLevel")}>
                        <SelectTrigger className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                          {STANDARD_LEVELS.map(s => <SelectItem key={s.value} value={s.value} className="text-slate-300">{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs text-slate-400">Materials Supplied By</Label>
                      <Select value={form.materialsBy ?? "d_core"} onValueChange={n("materialsBy")}>
                        <SelectTrigger className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                          {MATERIALS_BY.map(m => <SelectItem key={m.value} value={m.value} className="text-slate-300">{m.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs text-slate-400">Scope of Works</Label>
                      <Textarea value={form.scope} onChange={e => n("scope")(e.target.value)} rows={4} className="bg-[#0f1f3d] border-[#1e293b] text-slate-300 text-sm resize-none" placeholder="Describe the works required…" />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs text-slate-400">Photos / Plans Upload</Label>
                      <div className="border border-dashed border-[#1e293b] rounded-lg p-4 text-center">
                        <p className="text-xs text-slate-500">File upload coming soon — object storage not yet configured.</p>
                        <p className="text-[10px] text-slate-600 mt-1">Add filenames manually or share a Google Drive link in notes.</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-3">Guide Price (Client-Facing)</p>
                  {calcd.totalExVat > 0 ? (
                    <div className="bg-[#c9a84c]/10 border border-[#c9a84c]/30 rounded-xl p-4 text-center">
                      <p className="text-xs text-slate-400 mb-1">Estimated Guide Price Range</p>
                      <p className="text-2xl font-bold text-[#c9a84c]">{fmt(calcd.guideLow)} – {fmt(calcd.guideHigh)}</p>
                      <p className="text-xs text-slate-500 mt-1">Based on internal cost breakdown (ex VAT)</p>
                    </div>
                  ) : (
                    <div className="bg-[#0f1f3d] border border-[#1e293b] rounded-xl p-4 text-center">
                      <p className="text-xs text-slate-500">Complete the Internal Estimate tab to auto-generate guide price.</p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-3">Site Visit & Status</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-400">Lead Status</Label>
                      <Select value={form.status} onValueChange={n("status")}>
                        <SelectTrigger className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                          {STATUSES.map(s => <SelectItem key={s.value} value={s.value} className="text-slate-300">{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center gap-2 bg-[#0f1f3d] border border-[#1e293b] rounded-md px-3 h-8 mt-5">
                      <Switch checked={form.siteVisitRequired ?? false} onCheckedChange={v => n("siteVisitRequired")(v)} />
                      <Label className="text-xs text-slate-400">Site visit required</Label>
                    </div>
                    {form.siteVisitRequired && (
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs text-slate-400">Site Visit Date/Time</Label>
                        <Input type="datetime-local" value={form.siteVisitDate} onChange={e => n("siteVisitDate")(e.target.value)} className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm" />
                      </div>
                    )}
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs text-slate-400">Internal Notes</Label>
                      <Textarea value={form.notes} onChange={e => n("notes")(e.target.value)} rows={2} className="bg-[#0f1f3d] border-[#1e293b] text-slate-300 text-sm resize-none" placeholder="Internal notes for the team…" />
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Tab 2: Internal Estimate */}
              <TabsContent value="internal" className="space-y-5 mt-0">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">Cost Breakdown</p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Labour Days", field: "labourDays" as const, placeholder: "e.g. 15" },
                    { label: "Day Rate (£)", field: "dayRate" as const, placeholder: "350" },
                    { label: "Materials (£)", field: "materialAllowance" as const, placeholder: "e.g. 8000" },
                    { label: "Preliminaries (£)", field: "preliminaries" as const, placeholder: "e.g. 500" },
                    { label: "Waste Disposal (£)", field: "waste" as const, placeholder: "e.g. 300" },
                    { label: "Access / Parking (£)", field: "accessParking" as const, placeholder: "e.g. 200" },
                    { label: "Contingency (%)", field: "contingencyPct" as const, placeholder: "10" },
                    { label: "OHP (%)", field: "ohpPct" as const, placeholder: "15" },
                  ].map(({ label, field, placeholder }) => (
                    <div key={field} className="space-y-1.5">
                      <Label className="text-xs text-slate-400">{label}</Label>
                      <Input type="number" value={form[field] ?? ""} onChange={e => n(field)(e.target.value === "" ? undefined : Number(e.target.value))} className="bg-[#0f1f3d] border-[#1e293b] text-white h-8 text-sm" placeholder={placeholder} />
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 bg-[#0f1f3d] border border-[#1e293b] rounded-md px-3 py-2">
                  <Switch checked={form.vatIncluded ?? false} onCheckedChange={v => n("vatIncluded")(v)} />
                  <Label className="text-xs text-slate-400">Add 20% VAT to total</Label>
                </div>

                {/* Totals */}
                <div className="bg-[#0a1628] border border-[#1e293b] rounded-xl overflow-hidden">
                  <div className="p-4 space-y-1.5">
                    {[
                      { label: "Labour", value: calcd.labour },
                      { label: "Materials", value: calcd.mats },
                      { label: "Preliminaries", value: calcd.prelims },
                      { label: "Waste", value: calcd.waste },
                      { label: "Access/Parking", value: calcd.access },
                    ].map(row => (
                      <div key={row.label} className="flex justify-between text-xs">
                        <span className="text-slate-500">{row.label}</span>
                        <span className="text-slate-400 font-mono">{fmt(row.value)}</span>
                      </div>
                    ))}
                    <div className="border-t border-[#1e293b] pt-1.5 flex justify-between text-xs">
                      <span className="text-slate-400">Subtotal</span>
                      <span className="text-slate-300 font-mono">{fmt(calcd.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Contingency ({form.contingencyPct ?? 10}%)</span>
                      <span className="text-slate-400 font-mono">+ {fmt(calcd.contingency)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">OHP ({form.ohpPct ?? 15}%)</span>
                      <span className="text-slate-400 font-mono">+ {fmt(calcd.ohp)}</span>
                    </div>
                    <div className="border-t border-[#c9a84c]/30 pt-2 flex justify-between text-sm font-semibold">
                      <span className="text-white">Total ex VAT</span>
                      <span className="text-[#c9a84c] font-mono">{fmt(calcd.totalExVat)}</span>
                    </div>
                    {form.vatIncluded && (
                      <>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">VAT (20%)</span>
                          <span className="text-slate-400 font-mono">+ {fmt(calcd.vat)}</span>
                        </div>
                        <div className="flex justify-between text-sm font-semibold">
                          <span className="text-white">Total inc VAT</span>
                          <span className="text-[#c9a84c] font-mono">{fmt(calcd.totalIncVat)}</span>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="border-t border-[#1e293b] bg-[#c9a84c]/5 p-4">
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Guide Price Range (Client)</p>
                    <p className="text-xl font-bold text-[#c9a84c]">{fmt(calcd.guideLow)} – {fmt(calcd.guideHigh)}</p>
                    <p className="text-[10px] text-slate-600 mt-0.5">90%–115% of cost total, rounded to nearest £500</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-400">Assumptions</Label>
                    <Textarea value={form.assumptions} onChange={e => n("assumptions")(e.target.value)} rows={5} className="bg-[#0f1f3d] border-[#1e293b] text-slate-300 text-xs resize-none" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-400">Exclusions</Label>
                    <Textarea value={form.exclusions} onChange={e => n("exclusions")(e.target.value)} rows={5} className="bg-[#0f1f3d] border-[#1e293b] text-slate-300 text-xs resize-none" />
                  </div>
                </div>

                <div className="bg-amber-900/20 border border-amber-700/30 rounded-lg p-3 text-xs text-amber-300">
                  <strong>Site Visit CTA:</strong> This estimate is indicative only. A free site survey is recommended before issuing a formal quotation. Call 07538 001562 or email info@dcoreconstruction.co.uk to arrange.
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex gap-2 mt-6 pt-4 border-t border-[#1e293b]">
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} className="flex-1 bg-[#f97316] hover:bg-[#ea6c00] text-white">
                {editId ? "Update Estimate" : "Save Estimate"}
              </Button>
              {editId && (
                <Button
                  variant="outline"
                  className="border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/10 hover:border-[#c9a84c] shrink-0"
                  onClick={() => {
                    const saved = { ...form, id: editId, createdAt: new Date().toISOString() };
                    downloadEstimatePdf(saved);
                  }}
                  title="Download PDF estimate"
                >
                  <FileDown className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
              )}
              <Button variant="ghost" onClick={() => setSheetOpen(false)} className="text-slate-400 hover:text-white">
                Cancel
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
