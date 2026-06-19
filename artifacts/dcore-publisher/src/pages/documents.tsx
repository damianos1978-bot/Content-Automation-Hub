import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Files, ShieldAlert, Calculator, Receipt, FileText, HardDrive,
  FolderOpen, CheckCircle2, Clock, Circle, Plus, Trash2,
  ExternalLink, Download, ArrowRight, Info, Edit3, Save, X,
} from "lucide-react";

type DocStatus = "Not Started" | "In Progress" | "Complete" | "Needs Review";

interface DocItem {
  id: string;
  name: string;
  category: string;
  status: DocStatus;
  notes: string;
  updatedAt: string;
}

const STATUS_CLS: Record<DocStatus, string> = {
  "Not Started":  "bg-slate-700/40 text-slate-400 border-slate-600/40",
  "In Progress":  "bg-amber-900/40 text-amber-300 border-amber-700/40",
  "Complete":     "bg-green-900/40 text-green-400 border-green-700/40",
  "Needs Review": "bg-red-900/40 text-red-400 border-red-700/40",
};

const STATUS_ICON: Record<DocStatus, React.ElementType> = {
  "Not Started":  Circle,
  "In Progress":  Clock,
  "Complete":     CheckCircle2,
  "Needs Review": Info,
};

const SEED_DOCS: DocItem[] = [
  { id: "rams-general",    name: "General RAMS — All Construction Works",     category: "rams",     status: "Not Started", notes: "Cover fire, dust, manual handling, PPE, working at height, tool safety.", updatedAt: new Date().toISOString() },
  { id: "rams-loft",       name: "RAMS — Loft Conversion Specific",           category: "rams",     status: "Not Started", notes: "Roof access, structural works, dormer construction safety.",               updatedAt: new Date().toISOString() },
  { id: "rams-kitchen",    name: "RAMS — Kitchen Installation",               category: "rams",     status: "Not Started", notes: "Electrical isolation, gas safety, lifting heavy units.",                    updatedAt: new Date().toISOString() },
  { id: "rams-bathroom",   name: "RAMS — Bathroom Refurbishment",             category: "rams",     status: "Not Started", notes: "Water isolation, wet work, mould/asbestos risk assessment.",               updatedAt: new Date().toISOString() },
  { id: "rams-demolition", name: "RAMS — Structural / Demolition Works",      category: "rams",     status: "Not Started", notes: "RSJ installation, load-bearing wall removal, temporary supports.",         updatedAt: new Date().toISOString() },

  { id: "quote-template",  name: "Standard Quote Template (PDF)",             category: "quotes",   status: "Complete",    notes: "Generated via Hub Estimator → PDF export. Includes itemised breakdown.",  updatedAt: new Date().toISOString() },
  { id: "quote-kitchen",   name: "Kitchen Renovation Quote Pack",             category: "quotes",   status: "Complete",    notes: "Fixed-price quote with project scope, timeline, payment terms.",           updatedAt: new Date().toISOString() },
  { id: "quote-loft",      name: "Loft Conversion Quote Pack",                category: "quotes",   status: "In Progress", notes: "Includes structural engineer allowance, planning fee estimate.",            updatedAt: new Date().toISOString() },
  { id: "quote-extension", name: "House Extension Quote Template",            category: "quotes",   status: "Not Started", notes: "Single/double storey. Allowance for planning + building control fees.",    updatedAt: new Date().toISOString() },

  { id: "invoice-standard",name: "Standard Invoice Template",                 category: "invoices", status: "Complete",    notes: "Company details, VAT number, payment terms (14 days). Via Hub Estimator.", updatedAt: new Date().toISOString() },
  { id: "invoice-stage",   name: "Stage Payment Invoice Template",            category: "invoices", status: "Not Started", notes: "Deposit → Structural stage → Second fix → Completion. 4-stage format.",    updatedAt: new Date().toISOString() },
  { id: "invoice-variation",name:"Variation Order / Additional Works",        category: "invoices", status: "Not Started", notes: "Client-approved extras beyond original scope. Sign-off required.",         updatedAt: new Date().toISOString() },

  { id: "letter-welcome",  name: "Welcome / Instruction Letter",              category: "letters",  status: "Complete",    notes: "Project start, D-Core contact details, site rules. Via Hub Letter Gen.",   updatedAt: new Date().toISOString() },
  { id: "letter-proposal", name: "Formal Proposal Letter",                    category: "letters",  status: "Complete",    notes: "Accompanies quote — professional introduction letter. Via Letter Gen.",     updatedAt: new Date().toISOString() },
  { id: "letter-completion",name:"Project Completion Letter",                 category: "letters",  status: "Not Started", notes: "Handover document — works completed, warranty, aftercare contacts.",       updatedAt: new Date().toISOString() },
  { id: "letter-complaint",name: "Complaint Response Template",               category: "letters",  status: "Not Started", notes: "Professional response to client complaints. Via Hub Letter Gen.",           updatedAt: new Date().toISOString() },

  { id: "site-photo-log",  name: "Site Photo Record Protocol",                category: "site",     status: "Not Started", notes: "Before/during/after photos → Drive buckets 1, 2, 3. See /google-drive.",  updatedAt: new Date().toISOString() },
  { id: "site-induction",  name: "Site Induction Checklist",                  category: "site",     status: "Not Started", notes: "First day on site — PPE, fire exits, emergency contacts, site rules.",     updatedAt: new Date().toISOString() },
  { id: "site-permit-work",name: "Permit to Work — High Risk Activities",     category: "site",     status: "Not Started", notes: "Hot works, confined space, live electrical, asbestos disturbance.",        updatedAt: new Date().toISOString() },
  { id: "site-handover",   name: "Site Handover / Defects Checklist",         category: "site",     status: "Not Started", notes: "Snagging list sign-off — client and D-Core representative.",               updatedAt: new Date().toISOString() },
];

const CATEGORIES = [
  { id: "rams",     label: "RAMS",              icon: ShieldAlert, color: "text-red-400",    hint: "Risk Assessment & Method Statements — required for all construction works" },
  { id: "quotes",   label: "Quotes",            icon: Calculator,  color: "text-amber-400",  hint: "Generated via Estimator → link below. PDFs ready to send to clients." },
  { id: "invoices", label: "Invoices",          icon: Receipt,     color: "text-green-400",  hint: "Invoice templates including stage payments and variation orders." },
  { id: "letters",  label: "Client Letters",    icon: FileText,    color: "text-blue-400",   hint: "Professional correspondence generated via Letter Generator." },
  { id: "site",     label: "Site Documents",    icon: HardDrive,   color: "text-purple-400", hint: "Photo logs, induction checklists, permits, handover documents." },
  { id: "drive",    label: "Drive Buckets",     icon: FolderOpen,  color: "text-[#c9a84c]",  hint: "Google Drive classification system — 14 buckets for D-Core." },
];

export default function DocumentsPage() {
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [activeCategory, setActiveCategory] = useState("rams");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newDoc, setNewDoc] = useState(false);
  const [draftDoc, setDraftDoc] = useState<Partial<DocItem>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("dcore_documents");
      if (saved) setDocs(JSON.parse(saved) as DocItem[]);
      else { setDocs(SEED_DOCS); localStorage.setItem("dcore_documents", JSON.stringify(SEED_DOCS)); }
    } catch { setDocs(SEED_DOCS); }
  }, []);

  const persist = (next: DocItem[]) => {
    setDocs(next);
    localStorage.setItem("dcore_documents", JSON.stringify(next));
  };

  const cycleStatus = (id: string) => {
    const statuses: DocStatus[] = ["Not Started", "In Progress", "Complete", "Needs Review"];
    persist(docs.map(d => {
      if (d.id !== id) return d;
      const idx = statuses.indexOf(d.status);
      return { ...d, status: statuses[(idx + 1) % statuses.length], updatedAt: new Date().toISOString() };
    }));
  };

  const deleteDoc = (id: string) => persist(docs.filter(d => d.id !== id));

  const saveEdit = (id: string, name: string, notes: string) => {
    persist(docs.map(d => d.id === id ? { ...d, name, notes, updatedAt: new Date().toISOString() } : d));
    setEditingId(null);
  };

  const addDoc = () => {
    if (!draftDoc.name) return;
    const next: DocItem = {
      id: Date.now().toString(),
      name: draftDoc.name,
      category: activeCategory,
      status: "Not Started",
      notes: draftDoc.notes ?? "",
      updatedAt: new Date().toISOString(),
    };
    persist([...docs, next]);
    setNewDoc(false);
    setDraftDoc({});
  };

  const categoryDocs = docs.filter(d => d.category === activeCategory);
  const catConf = CATEGORIES.find(c => c.id === activeCategory);

  const completeSummary = CATEGORIES.map(cat => {
    const catDocs = docs.filter(d => d.category === cat.id && cat.id !== "drive");
    const done = catDocs.filter(d => d.status === "Complete").length;
    return { ...cat, total: catDocs.length, done };
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Files className="w-6 h-6 text-[#c9a84c]" /> Documents Control
        </h1>
        <p className="text-sm text-slate-400 mt-1">RAMS, quotes, invoices, client letters, site documents &amp; Drive classification — all D-Core document types</p>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {completeSummary.map(cat => (
          <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
            className={`p-2.5 rounded-lg border text-center transition-all ${activeCategory === cat.id ? "border-[#c9a84c]/40 bg-[#c9a84c]/10" : "bg-[#0f1f3d] border-[#1e293b] hover:border-[#c9a84c]/20"}`}>
            <cat.icon className={`w-4 h-4 mx-auto mb-1 ${activeCategory === cat.id ? "text-[#c9a84c]" : cat.color}`} />
            <p className="text-[9px] text-slate-500 truncate">{cat.label}</p>
            {cat.id !== "drive" && (
              <p className={`text-[9px] mt-0.5 font-bold ${cat.done === cat.total && cat.total > 0 ? "text-green-400" : "text-slate-600"}`}>
                {cat.done}/{cat.total}
              </p>
            )}
          </button>
        ))}
      </div>

      {/* Category content */}
      {activeCategory === "drive" ? (
        /* Drive Buckets — link to /google-drive */
        <Card className="bg-[#0f1f3d] border-[#c9a84c]/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#c9a84c]" /> D-Core Drive Classification System
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-slate-400">14 standardowych kubełków dla wszystkich plików projektu. Zarządzaj połączeniem z Google Drive na dedykowanej stronie.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2">
              {[
                { n: 1, icon: "📷", label: "Photos — Before" },
                { n: 2, icon: "🔨", label: "Photos — During" },
                { n: 3, icon: "✅", label: "Photos — Done" },
                { n: 4, icon: "📋", label: "Client Docs" },
                { n: 5, icon: "💷", label: "Quotes" },
                { n: 6, icon: "🧾", label: "Invoices" },
                { n: 7, icon: "🏛️", label: "Planning" },
                { n: 8, icon: "⛑️", label: "H&S" },
                { n: 9, icon: "📊", label: "Surveys" },
                { n: 10, icon: "📐", label: "Drawings" },
                { n: 11, icon: "📦", label: "Suppliers" },
                { n: 12, icon: "🎨", label: "Marketing" },
                { n: 13, icon: "📬", label: "CRM / Leads" },
                { n: 14, icon: "🗄️", label: "Archive" },
              ].map(b => (
                <div key={b.n} className="bg-[#0a1628] border border-[#1e293b] rounded-lg p-2 text-center">
                  <div className="text-sm mb-1">{b.icon}</div>
                  <p className="text-[8px] text-slate-500 font-bold">#{b.n}</p>
                  <p className="text-[9px] text-white leading-tight">{b.label}</p>
                </div>
              ))}
            </div>
            <Link href="/google-drive">
              <Button className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-8">
                <FolderOpen className="w-3.5 h-3.5 mr-1.5" /> Manage Google Drive Connection
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {/* Category header */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-3">
              {catConf && <catConf.icon className={`w-4 h-4 mt-0.5 shrink-0 ${catConf.color}`} />}
              <div>
                <h2 className="text-white font-semibold text-sm">{catConf?.label}</h2>
                <p className="text-[10px] text-slate-500 mt-0.5">{catConf?.hint}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(activeCategory === "quotes" || activeCategory === "invoices") && (
                <Link href="/estimator">
                  <Button size="sm" variant="outline"
                    className="border-[#1e293b] text-slate-300 hover:text-white text-xs h-7">
                    <Calculator className="w-3 h-3 mr-1.5" /> Open Estimator
                  </Button>
                </Link>
              )}
              {activeCategory === "letters" && (
                <Link href="/letters">
                  <Button size="sm" variant="outline"
                    className="border-[#1e293b] text-slate-300 hover:text-white text-xs h-7">
                    <FileText className="w-3 h-3 mr-1.5" /> Letter Generator
                  </Button>
                </Link>
              )}
              <Button size="sm" onClick={() => { setNewDoc(true); setDraftDoc({}); }}
                className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-7">
                <Plus className="w-3 h-3 mr-1" /> Add
              </Button>
            </div>
          </div>

          {/* New doc form */}
          {newDoc && (
            <div className="bg-[#0a1628] border border-[#c9a84c]/20 rounded-lg p-3 space-y-2">
              <input className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40"
                placeholder="Document name..." value={draftDoc.name ?? ""} onChange={e => setDraftDoc(prev => ({ ...prev, name: e.target.value }))} />
              <textarea className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40 resize-none"
                rows={2} placeholder="Notes..." value={draftDoc.notes ?? ""} onChange={e => setDraftDoc(prev => ({ ...prev, notes: e.target.value }))} />
              <div className="flex gap-2">
                <Button size="sm" onClick={addDoc} className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-7">
                  <Save className="w-3 h-3 mr-1" /> Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setNewDoc(false)} className="text-slate-500 hover:text-white text-xs h-7">
                  <X className="w-3 h-3 mr-1" /> Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Document list */}
          <div className="space-y-2">
            {categoryDocs.length === 0 && (
              <div className="text-center py-10 text-slate-500 text-sm">No documents in this category yet.</div>
            )}
            {categoryDocs.map(doc => {
              const StatusIcon = STATUS_ICON[doc.status];
              const isEditing = editingId === doc.id;

              return (
                <Card key={doc.id} className="bg-[#0f1f3d] border-[#1e293b]">
                  <CardContent className="p-3 space-y-2">
                    {isEditing ? (
                      <EditDocInline doc={doc} onSave={saveEdit} onCancel={() => setEditingId(null)} />
                    ) : (
                      <>
                        <div className="flex items-start gap-3">
                          <button onClick={() => cycleStatus(doc.id)} className="mt-0.5 shrink-0">
                            <StatusIcon className={`w-4 h-4 ${STATUS_CLS[doc.status].split(" ")[1]} cursor-pointer hover:opacity-70`} />
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-white text-xs font-semibold">{doc.name}</p>
                              <button onClick={() => cycleStatus(doc.id)}>
                                <Badge className={`text-[8px] border cursor-pointer hover:opacity-80 ${STATUS_CLS[doc.status]}`}>
                                  {doc.status}
                                </Badge>
                              </button>
                            </div>
                            {doc.notes && <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">{doc.notes}</p>}
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <Button size="sm" variant="ghost" onClick={() => setEditingId(doc.id)}
                              className="h-6 px-2 text-slate-600 hover:text-white">
                              <Edit3 className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => deleteDoc(doc.id)}
                              className="h-6 px-2 text-slate-600 hover:text-red-400">
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer tip */}
      <div className="flex items-start gap-2 text-[10px] text-slate-600 bg-[#0f1f3d] border border-[#1e293b] rounded-lg p-3">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
        <p>Click status badge to cycle: Not Started → In Progress → Complete → Needs Review. All changes saved automatically in browser.</p>
      </div>
    </div>
  );
}

function EditDocInline({ doc, onSave, onCancel }: {
  doc: DocItem;
  onSave: (id: string, name: string, notes: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(doc.name);
  const [notes, setNotes] = useState(doc.notes);
  return (
    <div className="space-y-2">
      <input className="w-full bg-[#0a1628] border border-[#c9a84c]/20 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40"
        value={name} onChange={e => setName(e.target.value)} />
      <textarea className="w-full bg-[#0a1628] border border-[#c9a84c]/20 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40 resize-none"
        rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onSave(doc.id, name, notes)}
          className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-7">
          <Save className="w-3 h-3 mr-1" /> Save
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel} className="text-slate-500 hover:text-white text-xs h-7">
          <X className="w-3 h-3 mr-1" /> Cancel
        </Button>
      </div>
    </div>
  );
}
