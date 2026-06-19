import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ExternalLink, Briefcase, Star, StarOff, StickyNote, ChevronDown, ChevronUp,
  Building2, HardHat, Truck, Megaphone, MapPin, Users, Globe, Wrench,
} from "lucide-react";

interface Resource {
  id: string;
  name: string;
  url: string;
  desc: string;
  type: string;
  priority: "high" | "med" | "low";
  free: boolean;
}

const TABS = [
  { id: "tender",     label: "Tender Portals",       icon: Building2 },
  { id: "register",  label: "Trade Registration",   icon: HardHat   },
  { id: "planning",  label: "Planning Leads",        icon: MapPin    },
  { id: "specialist",label: "Specialists & Subs",   icon: Wrench    },
  { id: "supplier",  label: "Suppliers",             icon: Truck     },
  { id: "ads",       label: "Advertising Channels", icon: Megaphone },
];

const RESOURCES: Record<string, Resource[]> = {
  tender: [
    { id: "contracts-finder", name: "Contracts Finder",        url: "https://www.contractsfinder.service.gov.uk", desc: "UK government public contracts — free to search and register for alerts",      type: "Gov / Free",    priority: "high", free: true  },
    { id: "find-tender",      name: "Find a Tender Service",   url: "https://www.find-tender.service.gov.uk",    desc: "Official UK procurement notices (replaced OJEU post-Brexit)",                  type: "Gov / Free",    priority: "high", free: true  },
    { id: "competefor",       name: "CompeteFor",              url: "https://www.competefor.com",                desc: "Supply chain opportunities for major UK infrastructure projects",                type: "Free",          priority: "high", free: true  },
    { id: "procontract",      name: "ProContract / Delta",     url: "https://www.delta-esourcing.com",           desc: "Public sector eSourcing portal used by councils and NHS trusts",                type: "Free",          priority: "med",  free: true  },
    { id: "london-tenders",   name: "London Tenders Portal",   url: "https://www.londontenders.org",             desc: "London boroughs and GLA procurement notices",                                   type: "Gov / Free",    priority: "high", free: true  },
    { id: "mytenders",        name: "myTenders",               url: "https://www.mytenders.co.uk",               desc: "UK public and private sector tenders — free basic, paid for alerts",             type: "Freemium",      priority: "med",  free: false },
    { id: "constructionline", name: "Constructionline",        url: "https://www.constructionline.co.uk",        desc: "UK's largest construction pre-qualification scheme — required by many clients",  type: "Paid Scheme",   priority: "high", free: false },
  ],
  register: [
    { id: "fmb",             name: "Federation of Master Builders",  url: "https://www.fmb.org.uk",                   desc: "UK's largest builders trade association — membership adds credibility",     type: "Trade Body",    priority: "high", free: false },
    { id: "checkatrade",     name: "Checkatrade",                    url: "https://www.checkatrade.com/join",          desc: "UK's leading vetted trades platform — strong lead source",                  type: "Paid Listing",  priority: "high", free: false },
    { id: "trustmark",       name: "TrustMark",                      url: "https://www.trustmark.org.uk/tradespeople", desc: "Government-endorsed quality scheme for home improvement work",             type: "Gov Scheme",    priority: "high", free: false },
    { id: "which-traders",   name: "Which? Trusted Traders",         url: "https://trustedtraders.which.co.uk",        desc: "High-trust consumer brand — smaller volume but quality leads",             type: "Paid Listing",  priority: "med",  free: false },
    { id: "mybuilder",       name: "MyBuilder",                      url: "https://www.mybuilder.com/become-a-tradesperson", desc: "Pay-per-lead model for UK tradespeople — popular with homeowners",  type: "Pay-per-lead",  priority: "high", free: true  },
    { id: "ratedpeople",     name: "Rated People",                   url: "https://www.ratedpeople.com/register",     desc: "Pay-per-quote platform — homeowner job postings with reviews",              type: "Pay-per-lead",  priority: "high", free: true  },
    { id: "bark",            name: "Bark.com",                       url: "https://www.bark.com/en/gb/become-a-professional", desc: "Lead marketplace across UK — buy lead credits for local jobs",    type: "Pay-per-lead",  priority: "med",  free: false },
    { id: "houzz-pro",       name: "Houzz Pro UK",                   url: "https://www.houzz.co.uk/pro",              desc: "Home renovation platform — profile for architects and builders",            type: "Freemium",      priority: "med",  free: true  },
    { id: "napit",           name: "NAPIT",                          url: "https://www.napit.org.uk",                 desc: "Approved competent person scheme for electrical and building works",         type: "Compliance",    priority: "low",  free: false },
  ],
  planning: [
    { id: "planning-portal",  name: "Planning Portal",           url: "https://www.planningportal.co.uk",          desc: "National planning application search — find local planning notices",          type: "Gov / Free",   priority: "high", free: true  },
    { id: "ealing-planning",  name: "Ealing Council Planning",   url: "https://pam.ealing.gov.uk/online-applications", desc: "Local planning applications for Ealing — core D-Core service area",     type: "Gov / Free",   priority: "high", free: true  },
    { id: "harrow-planning",  name: "Harrow Council Planning",   url: "https://plansearch.harrow.gov.uk/swift/apas/run/wphapas.login", desc: "Harrow planning search — service area",             type: "Gov / Free",   priority: "high", free: true  },
    { id: "hillingdon-planning",name:"Hillingdon Planning",      url: "https://www.hillingdon.gov.uk/planning",    desc: "Hillingdon (Uxbridge area) planning applications",                           type: "Gov / Free",   priority: "high", free: true  },
    { id: "brent-planning",   name: "Brent Council Planning",    url: "https://pa.brent.gov.uk/online-applications", desc: "Brent (Wembley area) planning applications",                             type: "Gov / Free",   priority: "high", free: true  },
    { id: "barbour-abi",      name: "Barbour ABI",               url: "https://www.barbour-abi.com",               desc: "UK's largest construction project leads database (subscription)",            type: "Paid Data",    priority: "med",  free: false },
    { id: "glenigan",         name: "Glenigan",                  url: "https://www.glenigan.com",                  desc: "Construction intelligence — project leads, planning data (subscription)",   type: "Paid Data",    priority: "med",  free: false },
    { id: "construction-enquirer",name:"Construction Enquirer",  url: "https://www.constructionenquirer.com",      desc: "Free UK construction news and project announcements",                        type: "Free News",    priority: "low",  free: true  },
  ],
  specialist: [
    { id: "spec-electric",  name: "Electricians",      url: "https://www.checkatrade.com", desc: "Electrical first fix, second fix, consumer units. Use CRM to store preferred subcontractors.",  type: "Sub",  priority: "high", free: true },
    { id: "spec-plumbing",  name: "Plumbers",          url: "https://www.checkatrade.com", desc: "Plumbing rough-in, sanitary ware installation, heating systems.",                                type: "Sub",  priority: "high", free: true },
    { id: "spec-plastering",name: "Plasterers",        url: "https://www.checkatrade.com", desc: "Skimming, dot-and-dab, artex removal, coving.",                                                   type: "Sub",  priority: "high", free: true },
    { id: "spec-tiling",    name: "Tilers",            url: "https://www.checkatrade.com", desc: "Floor and wall tiling, wetroom waterproofing.",                                                    type: "Sub",  priority: "high", free: true },
    { id: "spec-roofing",   name: "Roofers",           url: "https://www.checkatrade.com", desc: "Flat roof, pitched roof, skylights, dormer builds.",                                              type: "Sub",  priority: "med",  free: true },
    { id: "spec-scaffolding",name:"Scaffolders",       url: "https://www.checkatrade.com", desc: "Scaffold hire and erection for multi-storey or loft projects.",                                   type: "Sub",  priority: "med",  free: true },
    { id: "spec-skip",      name: "Skip Hire",         url: "https://www.skipshireuk.com", desc: "Waste management — skip permits from local council where required.",                              type: "Service", priority: "med",free: true },
    { id: "spec-structural",name: "Structural Engineers", url: "https://www.istructe.org/resources/find-an-engineer", desc: "SE sign-off for RSJ beams, loft conversions, structural openings.",  type: "Professional", priority: "high", free: true },
    { id: "spec-architect", name: "Architects / Designers", url: "https://www.riba.org/find-an-architect", desc: "RIBA directory — for complex projects needing planning drawings.",              type: "Professional", priority: "med",  free: true },
  ],
  supplier: [
    { id: "travis-perkins", name: "Travis Perkins Trade",   url: "https://www.travisperkins.co.uk/trade-account", desc: "UK's largest builders merchant — trade account for credit terms",      type: "Merchant",      priority: "high", free: true },
    { id: "jewsons",        name: "Jewson",                  url: "https://www.jewson.co.uk",                       desc: "National builders merchant — local Greenford / Southall branches",   type: "Merchant",      priority: "high", free: true },
    { id: "buildbase",      name: "Buildbase",               url: "https://www.buildbase.co.uk",                    desc: "Builders merchant with branches across West London",                  type: "Merchant",      priority: "high", free: true },
    { id: "selco",          name: "Selco Builders Warehouse",url: "https://www.selcobw.com",                        desc: "Trade-only cash & carry — bulk purchases, same-day collect",          type: "Trade Only",    priority: "high", free: true },
    { id: "wickes-trade",   name: "Wickes Trade",            url: "https://www.wickes.co.uk/trade",                 desc: "Kitchens, bathrooms, materials — trade card for discounts",           type: "Retail / Trade",priority: "med",  free: true },
    { id: "city-plumbing",  name: "City Plumbing",           url: "https://www.cityplumbing.co.uk",                 desc: "Plumbing and heating specialist — trade accounts available",          type: "Specialist",    priority: "med",  free: true },
    { id: "cef",            name: "CEF Electrical",          url: "https://www.cef.co.uk",                          desc: "City Electrical Factors — electrical supplies for trade",             type: "Specialist",    priority: "med",  free: true },
    { id: "bq-trade",       name: "B&Q TradePoint",          url: "https://www.diy.com/trade",                      desc: "Trade card for B&Q — discounts on fixtures, finishes, materials",    type: "Retail / Trade",priority: "low",  free: true },
    { id: "screwfix",       name: "Screwfix",                url: "https://www.screwfix.com",                       desc: "Tools, fixings, accessories — click and collect from local stores",   type: "Trade",         priority: "med",  free: true },
    { id: "toolstation",    name: "Toolstation",             url: "https://www.toolstation.com",                    desc: "Budget-friendly tools and accessories — good for consumables",        type: "Trade",         priority: "low",  free: true },
  ],
  ads: [
    { id: "google-lsa",       name: "Google Local Services Ads",   url: "https://ads.google.com/local-services-ads", desc: "Pay-per-lead model — appears above Google Search results for local trade searches",    type: "Google",       priority: "high", free: false },
    { id: "google-search-ads",name: "Google Search Ads",           url: "https://ads.google.com",                    desc: "Keyword-targeted ads — 'kitchen fitter Ealing', 'loft conversion Wembley' etc.",        type: "Google",       priority: "high", free: false },
    { id: "meta-ads",         name: "Meta Ads Manager",            url: "https://business.facebook.com/adsmanager", desc: "Facebook + Instagram ads — target homeowners in Ealing, Harrow, Wembley postcodes",    type: "Meta",         priority: "high", free: false },
    { id: "checkatrade-ads",  name: "Checkatrade Premium",         url: "https://www.checkatrade.com/join",          desc: "Promoted listings on UK's most trusted trades directory",                              type: "Directory",    priority: "high", free: false },
    { id: "mybuilder-premium",name: "MyBuilder Sponsored",         url: "https://www.mybuilder.com",                 desc: "Sponsored profile — appear at top of local builder searches",                          type: "Directory",    priority: "med",  free: false },
    { id: "bark-ads",         name: "Bark.com Credits",            url: "https://www.bark.com/en/gb",                desc: "Buy lead credits to respond to homeowner job postings in West London",                 type: "Lead Market",  priority: "med",  free: false },
    { id: "nextdoor-ads",     name: "Nextdoor Business",           url: "https://business.nextdoor.com",             desc: "Hyper-local advertising — reach homeowners by specific neighbourhoods",                type: "Social",       priority: "med",  free: false },
    { id: "houzz-ads",        name: "Houzz Advertising",           url: "https://www.houzz.co.uk/pro",               desc: "Home renovation platform — featured placement for kitchen/bathroom projects",          type: "Niche",        priority: "med",  free: false },
    { id: "google-gbp",       name: "Google Business Profile",     url: "https://business.google.com",               desc: "Free listing — must be verified. Posts, photos, Q&A, reviews. Required for LSA.",     type: "Free / Google",priority: "high", free: true  },
  ],
};

const PRIORITY_CLS = {
  high: "bg-red-900/30 text-red-400 border-red-700/30",
  med:  "bg-amber-900/30 text-amber-300 border-amber-700/30",
  low:  "bg-slate-700/30 text-slate-400 border-slate-600/30",
};

export default function JobsPage() {
  const [activeTab, setActiveTab] = useState("tender");
  const [starred, setStarred] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [showStarredOnly, setShowStarredOnly] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem("dcore_jobs_starred");
      const n = localStorage.getItem("dcore_jobs_notes");
      if (s) setStarred(new Set(JSON.parse(s) as string[]));
      if (n) setNotes(JSON.parse(n) as Record<string, string>);
    } catch { /* ignore */ }
  }, []);

  const toggleStar = (id: string) => {
    setStarred(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      localStorage.setItem("dcore_jobs_starred", JSON.stringify([...next]));
      return next;
    });
  };

  const saveNote = (id: string, val: string) => {
    const next = { ...notes, [id]: val };
    setNotes(next);
    localStorage.setItem("dcore_jobs_notes", JSON.stringify(next));
  };

  const resources = (RESOURCES[activeTab] ?? []).filter(r =>
    showStarredOnly ? starred.has(r.id) : true
  );

  const starredCount = [...starred].filter(id =>
    Object.values(RESOURCES).flat().some(r => r.id === id)
  ).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-[#c9a84c]" /> Jobs &amp; Opportunities
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Tender portals, trade registration, planning leads, specialists, suppliers &amp; advertising — D-Core construction network
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={showStarredOnly ? "default" : "outline"}
            onClick={() => setShowStarredOnly(!showStarredOnly)}
            className={showStarredOnly
              ? "bg-[#c9a84c] text-[#071018] font-bold text-xs h-8"
              : "border-[#1e293b] text-slate-300 hover:text-white text-xs h-8"}
          >
            <Star className="w-3.5 h-3.5 mr-1.5" />
            Starred ({starredCount})
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? "bg-[#c9a84c]/15 text-[#c9a84c] border border-[#c9a84c]/30"
                : "text-slate-400 hover:text-white hover:bg-[#0f1f3d] border border-transparent"
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
            <span className={`text-[9px] rounded-full px-1.5 py-0.5 ${
              activeTab === tab.id ? "bg-[#c9a84c]/20 text-[#c9a84c]" : "bg-[#1e293b] text-slate-500"
            }`}>
              {RESOURCES[tab.id]?.length ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* Resource grid */}
      {resources.length === 0 ? (
        <div className="text-center py-16 text-slate-500 text-sm">
          {showStarredOnly ? "No starred items in this tab." : "No resources found."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {resources.map(res => (
            <Card
              key={res.id}
              className={`bg-[#0f1f3d] border ${starred.has(res.id) ? "border-[#c9a84c]/30" : "border-[#1e293b]"} hover:border-[#c9a84c]/20 transition-all`}
            >
              <CardContent className="p-3.5 space-y-2.5">
                {/* Name row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-white text-xs font-semibold leading-tight">{res.name}</p>
                      {res.free && (
                        <Badge className="text-[8px] bg-green-900/30 text-green-400 border-green-700/30">FREE</Badge>
                      )}
                      <Badge className={`text-[8px] border ${PRIORITY_CLS[res.priority]}`}>
                        {res.priority.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-[9px] text-[#c9a84c]/60 mt-0.5">{res.type}</p>
                  </div>
                  <button
                    onClick={() => toggleStar(res.id)}
                    className="text-slate-500 hover:text-[#c9a84c] transition-colors shrink-0"
                  >
                    {starred.has(res.id)
                      ? <Star className="w-3.5 h-3.5 text-[#c9a84c]" />
                      : <StarOff className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Description */}
                <p className="text-[10px] text-slate-400 leading-relaxed">{res.desc}</p>

                {/* Notes + Link */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => setOpenNote(openNote === res.id ? null : res.id)}
                    className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-white"
                  >
                    <StickyNote className="w-3 h-3" />
                    {notes[res.id] ? "Edit note" : "Add note"}
                    {openNote === res.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                  <a href={res.url} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="ghost"
                      className="h-6 px-2 text-[10px] text-[#c9a84c] hover:text-[#e8c05c]">
                      <ExternalLink className="w-3 h-3 mr-1" /> Open
                    </Button>
                  </a>
                </div>

                {/* Note input */}
                {openNote === res.id && (
                  <textarea
                    className="w-full bg-[#0a1628] border border-[#1e293b] rounded-lg px-2.5 py-2 text-[10px] text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40 resize-none"
                    rows={2}
                    placeholder="Personal notes, action items, contact name..."
                    value={notes[res.id] ?? ""}
                    onChange={e => saveNote(res.id, e.target.value)}
                  />
                )}

                {/* Saved note preview */}
                {notes[res.id] && openNote !== res.id && (
                  <p className="text-[9px] text-slate-500 italic truncate border-l border-[#c9a84c]/20 pl-2">
                    {notes[res.id]}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Tip */}
      <div className="flex items-start gap-2 text-[10px] text-slate-600 bg-[#0f1f3d] border border-[#1e293b] rounded-lg p-3">
        <Globe className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
        <p>Star important resources to quick-access them across tabs. Add personal notes to track your status, contacts, and action items. Data saves automatically in browser.</p>
      </div>
    </div>
  );
}
