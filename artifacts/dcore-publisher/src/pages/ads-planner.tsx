import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  TrendingUp, Plus, Trash2, Edit3, Save, X, ExternalLink,
  Target, DollarSign, Search, Users, BarChart2, Lightbulb,
} from "lucide-react";

type Platform = "Google Search" | "Google LSA" | "Meta FB/IG" | "Checkatrade" | "MyBuilder" | "Bark" | "Nextdoor" | "Houzz" | "Other";
type CampaignStatus = "Idea" | "Planning" | "Active" | "Paused" | "Completed";

interface Campaign {
  id: string;
  name: string;
  platform: Platform;
  type: string;
  budget: string;
  keywords: string;
  audience: string;
  status: CampaignStatus;
  notes: string;
  createdAt: string;
}

const PLATFORMS: Platform[] = [
  "Google Search", "Google LSA", "Meta FB/IG", "Checkatrade", "MyBuilder", "Bark", "Nextdoor", "Houzz", "Other",
];

const STATUS_CLS: Record<CampaignStatus, string> = {
  Idea:      "bg-slate-700/40 text-slate-400 border-slate-600/40",
  Planning:  "bg-blue-900/40 text-blue-400 border-blue-700/40",
  Active:    "bg-green-900/40 text-green-400 border-green-700/40",
  Paused:    "bg-amber-900/40 text-amber-300 border-amber-700/40",
  Completed: "bg-purple-900/40 text-purple-400 border-purple-700/40",
};

const PLATFORM_CLS: Partial<Record<Platform, string>> = {
  "Google Search":  "bg-blue-900/30 text-blue-300",
  "Google LSA":     "bg-blue-900/30 text-blue-300",
  "Meta FB/IG":     "bg-indigo-900/30 text-indigo-300",
  "Checkatrade":    "bg-green-900/30 text-green-400",
  "MyBuilder":      "bg-amber-900/30 text-amber-300",
  "Bark":           "bg-orange-900/30 text-orange-300",
};

const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: "seed-1",
    name: "Kitchen Extension — West London",
    platform: "Google Search",
    type: "Search Ads",
    budget: "£400/month",
    keywords: "kitchen extension Ealing, kitchen extension Harrow, kitchen fitter West London, open plan kitchen conversion",
    audience: "Homeowners 30-60, home improvement intent, West London postcodes W7 W13 UB1 UB6 HA1 HA3",
    status: "Idea",
    notes: "High-value project type. CPC ~£4-8. Target March-September peak season.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "seed-2",
    name: "Loft Conversion — Wembley / Harrow",
    platform: "Meta FB/IG",
    type: "Lead Gen Ads",
    budget: "£300/month",
    keywords: "Homeowners in HA0 HA1 HA3 HA9 with home improvement interest",
    audience: "Homeowners age 28-55, Wembley / Harrow radius 5 miles, interests: home improvement, interior design, property",
    status: "Idea",
    notes: "Video ad showing before/after loft. Lead form: name, postcode, message. Retarget website visitors.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "seed-3",
    name: "Google Local Services Ads — All Trades",
    platform: "Google LSA",
    type: "Local Services",
    budget: "£250/month",
    keywords: "General builder, bathroom fitter, kitchen fitter, loft conversion, house extension",
    audience: "Local intent searches within 10 miles of Northolt UB5",
    status: "Planning",
    notes: "Pay per verified lead. Need Google screened badge — requires background check. Very high intent traffic.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "seed-4",
    name: "Checkatrade Premium Profile",
    platform: "Checkatrade",
    type: "Directory Listing",
    budget: "£130/month",
    keywords: "Builder, kitchen, bathroom, loft conversion, refurbishment, Northolt, Greenford, Ealing",
    audience: "Homeowners searching for vetted trades in West London",
    status: "Idea",
    notes: "High trust platform. Priority: get 10+ reviews first from recent jobs before paying for premium.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "seed-5",
    name: "Full Refurb — Instagram Stories",
    platform: "Meta FB/IG",
    type: "Brand Awareness",
    budget: "£150/month",
    keywords: "House renovation, full refurbishment West London",
    audience: "Property investors + BTL landlords in West London, age 30-65, investment interest",
    status: "Idea",
    notes: "Use before/after project photos from Hub content packs. Repurpose Instagram posts as paid dark posts.",
    createdAt: new Date().toISOString(),
  },
];

const EMPTY: Campaign = {
  id: "", name: "", platform: "Google Search", type: "", budget: "", keywords: "", audience: "", status: "Idea", notes: "", createdAt: "",
};

function CampaignForm({ initial, onSave, onCancel }: {
  initial: Campaign;
  onSave: (c: Campaign) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<Campaign>(initial);
  const set = (k: keyof Campaign, v: string) => setForm(prev => ({ ...prev, [k]: v }));

  return (
    <div className="space-y-3 bg-[#0a1628] border border-[#c9a84c]/20 rounded-xl p-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[9px] text-slate-500 uppercase tracking-wider">Campaign Name *</label>
          <input className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40"
            placeholder="e.g. Kitchen Extension West London" value={form.name} onChange={e => set("name", e.target.value)} />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] text-slate-500 uppercase tracking-wider">Platform *</label>
          <select className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#c9a84c]/40"
            value={form.platform} onChange={e => set("platform", e.target.value as Platform)}>
            {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[9px] text-slate-500 uppercase tracking-wider">Campaign Type</label>
          <input className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40"
            placeholder="e.g. Search Ads, Lead Gen, Retargeting" value={form.type} onChange={e => set("type", e.target.value)} />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] text-slate-500 uppercase tracking-wider">Monthly Budget</label>
          <input className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40"
            placeholder="e.g. £300/month" value={form.budget} onChange={e => set("budget", e.target.value)} />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] text-slate-500 uppercase tracking-wider flex items-center gap-1"><Search className="w-2.5 h-2.5" /> Keywords / Service</label>
          <textarea className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40 resize-none"
            rows={2} placeholder="kitchen extension Ealing, loft conversion Harrow..." value={form.keywords} onChange={e => set("keywords", e.target.value)} />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] text-slate-500 uppercase tracking-wider flex items-center gap-1"><Users className="w-2.5 h-2.5" /> Target Audience</label>
          <textarea className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40 resize-none"
            rows={2} placeholder="Homeowners 35-60, West London postcodes, home improvement interest..." value={form.audience} onChange={e => set("audience", e.target.value)} />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] text-slate-500 uppercase tracking-wider">Status</label>
          <select className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#c9a84c]/40"
            value={form.status} onChange={e => set("status", e.target.value as CampaignStatus)}>
            {(["Idea","Planning","Active","Paused","Completed"] as CampaignStatus[]).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[9px] text-slate-500 uppercase tracking-wider">Notes</label>
          <textarea className="w-full bg-[#0f1f3d] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40 resize-none"
            rows={2} placeholder="Strategy notes, CPC estimates, action items..." value={form.notes} onChange={e => set("notes", e.target.value)} />
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <Button size="sm" onClick={() => form.name && onSave(form)}
          className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-7">
          <Save className="w-3 h-3 mr-1.5" /> {initial.id ? "Save" : "Add Campaign"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel} className="text-slate-500 hover:text-white text-xs h-7">
          <X className="w-3 h-3 mr-1" /> Cancel
        </Button>
      </div>
    </div>
  );
}

export default function AdsPlanner() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<CampaignStatus | "All">("All");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("dcore_ads_campaigns");
      if (saved) {
        setCampaigns(JSON.parse(saved) as Campaign[]);
      } else {
        setCampaigns(SEED_CAMPAIGNS);
        localStorage.setItem("dcore_ads_campaigns", JSON.stringify(SEED_CAMPAIGNS));
      }
    } catch { setCampaigns(SEED_CAMPAIGNS); }
  }, []);

  const persist = (next: Campaign[]) => {
    setCampaigns(next);
    localStorage.setItem("dcore_ads_campaigns", JSON.stringify(next));
  };

  const addCampaign = (c: Campaign) => {
    const next = [...campaigns, { ...c, id: Date.now().toString(), createdAt: new Date().toISOString() }];
    persist(next);
    setAdding(false);
  };

  const updateCampaign = (c: Campaign) => {
    persist(campaigns.map(x => x.id === c.id ? c : x));
    setEditing(null);
  };

  const deleteCampaign = (id: string) => {
    persist(campaigns.filter(c => c.id !== id));
  };

  const cycleStatus = (id: string) => {
    const statuses: CampaignStatus[] = ["Idea", "Planning", "Active", "Paused", "Completed"];
    persist(campaigns.map(c => {
      if (c.id !== id) return c;
      const idx = statuses.indexOf(c.status);
      return { ...c, status: statuses[(idx + 1) % statuses.length] };
    }));
  };

  const filtered = filterStatus === "All" ? campaigns : campaigns.filter(c => c.status === filterStatus);

  const statusCounts = (["Idea","Planning","Active","Paused","Completed"] as CampaignStatus[]).map(s => ({
    s, count: campaigns.filter(c => c.status === s).length,
  }));

  const totalBudget = campaigns
    .filter(c => c.status === "Active")
    .map(c => parseFloat(c.budget.replace(/[^0-9.]/g, "") || "0"))
    .reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-[#c9a84c]" /> Paid Ads Planner
          </h1>
          <p className="text-sm text-slate-400 mt-1">Google, Meta, Checkatrade &amp; directory campaigns — plan budgets, keywords, audiences for D-Core</p>
        </div>
        <Button size="sm" onClick={() => { setAdding(true); setEditing(null); }}
          className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-8">
          <Plus className="w-3.5 h-3.5 mr-1.5" /> New Campaign
        </Button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {statusCounts.map(({ s, count }) => (
          <button key={s} onClick={() => setFilterStatus(filterStatus === s ? "All" : s)}
            className={`p-3 rounded-lg border text-center transition-all ${filterStatus === s ? "border-[#c9a84c]/40 bg-[#c9a84c]/10" : "bg-[#0f1f3d] border-[#1e293b] hover:border-[#c9a84c]/20"}`}>
            <p className={`text-xl font-bold ${STATUS_CLS[s].split(" ")[1]}`}>{count}</p>
            <p className="text-[9px] text-slate-500 uppercase tracking-wider mt-0.5">{s}</p>
          </button>
        ))}
      </div>

      {totalBudget > 0 && (
        <div className="flex items-center gap-2 bg-green-900/10 border border-green-800/20 rounded-lg px-4 py-2">
          <BarChart2 className="w-4 h-4 text-green-400" />
          <p className="text-xs text-green-400">
            Active campaigns total: <strong>£{totalBudget.toFixed(0)}/month</strong>
          </p>
        </div>
      )}

      {/* Add form */}
      {adding && (
        <CampaignForm initial={{ ...EMPTY }} onSave={addCampaign} onCancel={() => setAdding(false)} />
      )}

      {/* Campaign cards */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="text-center py-12 text-slate-500 text-sm">
            {filterStatus !== "All" ? `No ${filterStatus} campaigns.` : "No campaigns yet. Add your first one above."}
          </div>
        )}
        {filtered.map(campaign => (
          <div key={campaign.id}>
            {editing === campaign.id ? (
              <CampaignForm initial={campaign} onSave={updateCampaign} onCancel={() => setEditing(null)} />
            ) : (
              <Card className="bg-[#0f1f3d] border-[#1e293b] hover:border-[#c9a84c]/20 transition-all">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-white font-semibold text-sm">{campaign.name}</p>
                        <button onClick={() => cycleStatus(campaign.id)}>
                          <Badge className={`text-[9px] border cursor-pointer hover:opacity-80 ${STATUS_CLS[campaign.status]}`}>
                            {campaign.status}
                          </Badge>
                        </button>
                        <Badge className={`text-[9px] ${PLATFORM_CLS[campaign.platform] ?? "bg-slate-700/30 text-slate-400"} border-0`}>
                          {campaign.platform}
                        </Badge>
                        {campaign.type && <span className="text-[9px] text-slate-600">{campaign.type}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(campaign.id); setAdding(false); }}
                        className="h-6 px-2 text-slate-500 hover:text-white">
                        <Edit3 className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteCampaign(campaign.id)}
                        className="h-6 px-2 text-slate-500 hover:text-red-400">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {campaign.budget && (
                      <div>
                        <p className="text-[9px] text-slate-600 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                          <DollarSign className="w-2.5 h-2.5" /> Budget
                        </p>
                        <p className="text-xs text-white">{campaign.budget}</p>
                      </div>
                    )}
                    {campaign.keywords && (
                      <div>
                        <p className="text-[9px] text-slate-600 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                          <Search className="w-2.5 h-2.5" /> Keywords / Service
                        </p>
                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{campaign.keywords}</p>
                      </div>
                    )}
                    {campaign.audience && (
                      <div>
                        <p className="text-[9px] text-slate-600 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                          <Target className="w-2.5 h-2.5" /> Audience
                        </p>
                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{campaign.audience}</p>
                      </div>
                    )}
                  </div>

                  {campaign.notes && (
                    <div className="flex items-start gap-2 bg-[#0a1628] rounded-lg px-3 py-2">
                      <Lightbulb className="w-3 h-3 text-[#c9a84c]/50 shrink-0 mt-0.5" />
                      <p className="text-[10px] text-slate-500 leading-relaxed">{campaign.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        ))}
      </div>

      {/* Platform links */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-2">
          <CardTitle className="text-white text-xs flex items-center gap-2">
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" /> Platform Quick Links
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { name: "Google Ads",    url: "https://ads.google.com" },
            { name: "Meta Ads Mgr", url: "https://business.facebook.com/adsmanager" },
            { name: "Checkatrade",   url: "https://www.checkatrade.com/join" },
            { name: "MyBuilder",     url: "https://www.mybuilder.com" },
            { name: "Bark.com",      url: "https://www.bark.com/en/gb/become-a-professional" },
            { name: "Google LSA",    url: "https://ads.google.com/local-services-ads" },
            { name: "Nextdoor Biz",  url: "https://business.nextdoor.com" },
            { name: "Houzz Pro",     url: "https://www.houzz.co.uk/pro" },
          ].map(l => (
            <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm"
                className="w-full border-[#1e293b] text-slate-400 hover:text-white hover:bg-[#0a1628] h-7 text-[10px] justify-start">
                <ExternalLink className="w-3 h-3 mr-1.5 shrink-0" />
                <span className="truncate">{l.name}</span>
              </Button>
            </a>
          ))}
        </CardContent>
      </Card>

      <p className="text-[9px] text-slate-700 text-center">Campaigns saved in browser. Click status badge to cycle: Idea → Planning → Active → Paused → Completed.</p>
    </div>
  );
}
