import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, ExternalLink, Wifi, WifiOff, Settings } from "lucide-react";
import { Link } from "wouter";
import {
  SiGoogle, SiFacebook, SiInstagram,
  SiPinterest, SiYoutube, SiWordpress, SiGoogledrive,
  SiGoogleanalytics, SiGooglesearchconsole
} from "react-icons/si";
import { Linkedin } from "lucide-react";

const INTEGRATIONS = [
  {
    id: "google_business",
    name: "Google Business Profile",
    description: "Post updates, photos and offers directly to your Google Business listing.",
    icon: SiGoogle,
    iconColor: "#4285F4",
    category: "Publishing",
    docsUrl: "https://developers.google.com/my-business",
  },
  {
    id: "facebook",
    name: "Facebook",
    description: "Publish posts and photos to your Facebook business page automatically.",
    icon: SiFacebook,
    iconColor: "#1877F2",
    category: "Publishing",
    docsUrl: "https://developers.facebook.com/docs/pages",
  },
  {
    id: "instagram",
    name: "Instagram",
    description: "Auto-publish photo and video content to your Instagram business account.",
    icon: SiInstagram,
    iconColor: "#E4405F",
    category: "Publishing",
    docsUrl: "https://developers.facebook.com/docs/instagram-api",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    description: "Share professional project updates to your LinkedIn company page.",
    icon: Linkedin,
    iconColor: "#0A66C2",
    category: "Publishing",
    docsUrl: "https://learn.microsoft.com/en-us/linkedin/marketing/",
  },
  {
    id: "pinterest",
    name: "Pinterest",
    description: "Create pins automatically from your project photos and descriptions.",
    icon: SiPinterest,
    iconColor: "#E60023",
    category: "Publishing",
    docsUrl: "https://developers.pinterest.com/docs/",
  },
  {
    id: "youtube",
    name: "YouTube",
    description: "Upload Shorts and videos directly to your YouTube channel.",
    icon: SiYoutube,
    iconColor: "#FF0000",
    category: "Publishing",
    docsUrl: "https://developers.google.com/youtube/v3",
  },
  {
    id: "website_blog",
    name: "Website Blog",
    description: "Publish blog posts to your website at dcoreconstruction.co.uk automatically.",
    icon: SiWordpress,
    iconColor: "#21759B",
    category: "Website",
    docsUrl: "https://developer.wordpress.com/docs/api/",
  },
  {
    id: "google_drive",
    name: "Google Drive",
    description: "Save exported content packs and media files directly to Drive.",
    icon: SiGoogledrive,
    iconColor: "#4285F4",
    category: "Storage",
    docsUrl: "https://developers.google.com/drive",
  },
  {
    id: "google_search_console",
    name: "Google Search Console",
    description: "Monitor SEO performance and keyword rankings for your content.",
    icon: SiGooglesearchconsole,
    iconColor: "#4285F4",
    category: "Analytics",
    docsUrl: "https://developers.google.com/webmaster-tools",
  },
  {
    id: "google_analytics",
    name: "Google Analytics",
    description: "Track traffic and conversions driven by your published content.",
    icon: SiGoogleanalytics,
    iconColor: "#E37400",
    category: "Analytics",
    docsUrl: "https://developers.google.com/analytics",
  },
];

const CATEGORY_ORDER = ["Publishing", "Website", "Storage", "Analytics"];

export default function IntegrationsPage() {
  const grouped = CATEGORY_ORDER.reduce<Record<string, typeof INTEGRATIONS>>((acc, cat) => {
    acc[cat] = INTEGRATIONS.filter(i => i.category === cat);
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-white">Integrations</h1>
        <p className="text-slate-400 text-sm mt-1">Connect your accounts to enable one-click auto-publishing across all platforms.</p>
      </div>

      {/* Banner */}
      <div className="flex items-start gap-3 bg-amber-900/20 border border-amber-700/30 rounded-xl p-4">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-amber-300 font-semibold text-sm">Publishing APIs — Placeholder Mode</p>
          <p className="text-amber-400/80 text-sm mt-1">
            All publishing integrations below are currently in placeholder mode. Content packs are fully generated — connect your accounts to enable one-click auto-publishing to each platform. No manual copying needed once connected.
          </p>
        </div>
      </div>

      {/* Company info */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm">D-Core Construction Ltd — Connected Profiles</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            {[
              { label: "Website", value: "dcoreconstruction.co.uk", status: "verified" },
              { label: "Google Business", value: "D-Core Construction Ltd", status: "verified" },
              { label: "Facebook", value: "DCore Construction", status: "pending" },
              { label: "Instagram", value: "@dcoreconstructionltd", status: "pending" },
              { label: "LinkedIn", value: "D-Core Construction Ltd", status: "pending" },
              { label: "Search Console", value: "dcoreconstruction.co.uk", status: "verified" },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between p-2.5 rounded-lg bg-[#0a1628] border border-[#1e293b]">
                <div>
                  <p className="text-slate-400 text-xs">{item.label}</p>
                  <p className="text-white text-xs font-medium">{item.value}</p>
                </div>
                <Badge className={item.status === "verified"
                  ? "bg-green-900/40 text-green-400 border-green-700/40 text-xs"
                  : "bg-amber-900/40 text-amber-400 border-amber-700/40 text-xs"}>
                  {item.status === "verified" ? "Verified" : "Pending"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Integration categories */}
      {CATEGORY_ORDER.map(cat => (
        <div key={cat}>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">{cat}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {grouped[cat].map(integration => {
              const Icon = integration.icon;
              const isMetaCard = integration.id === "facebook" || integration.id === "instagram";
              return (
                <Card key={integration.id} data-testid={`card-integration-${integration.id}`}
                  className={`bg-[#0f1f3d] border-[#1e293b] hover:border-slate-600 transition-colors ${isMetaCard ? "border-[#c9a84c]/20" : ""}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[#0a1628] border border-[#1e293b] flex items-center justify-center shrink-0">
                          <Icon style={{ color: integration.iconColor }} className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-white font-semibold text-sm">{integration.name}</p>
                          {isMetaCard ? (
                            <Badge className="bg-amber-900/30 text-amber-400 border-amber-700/40 text-xs mt-0.5 h-4">
                              <Settings className="w-2.5 h-2.5 mr-1" /> Needs API credentials
                            </Badge>
                          ) : (
                            <Badge className="bg-slate-800 text-slate-500 border-slate-700 text-xs mt-0.5 h-4">
                              <WifiOff className="w-2.5 h-2.5 mr-1" /> Not Connected
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed mb-4">{integration.description}</p>
                    <div className="flex gap-2">
                      {isMetaCard ? (
                        <Button size="sm" asChild
                          className="flex-1 bg-[#c9a84c]/10 border border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/20 h-7 text-xs">
                          <Link href="/meta-connect">
                            <Settings className="w-3 h-3 mr-1.5" /> Configure
                          </Link>
                        </Button>
                      ) : (
                        <Button size="sm" disabled
                          className="flex-1 bg-[#0a1628] border border-[#1e293b] text-slate-500 hover:bg-[#0a1628] h-7 text-xs cursor-not-allowed">
                          <Wifi className="w-3 h-3 mr-1.5" /> Connect
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" asChild
                        className="text-slate-500 hover:text-slate-300 h-7 w-7 p-0">
                        <a href={integration.docsUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </Button>
                    </div>
                    <p className="text-[10px] text-slate-600 mt-2 text-center">
                      {isMetaCard ? "Meta Business Suite connected — API credentials needed" : "Publishing API — connect to enable auto-publishing"}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
