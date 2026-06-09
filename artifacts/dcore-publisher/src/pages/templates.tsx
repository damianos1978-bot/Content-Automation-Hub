import { useListTemplates, getListTemplatesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Hash, LayoutTemplate } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const PROJECT_TYPE_ICONS: Record<string, string> = {
  house_extension: "🏠", loft_conversion: "🏗️", bathroom: "🚿",
  kitchen: "🍳", full_refurbishment: "🔨", roofing: "🏚️",
  landscaping: "🌿", driveway: "🚗", carpentry: "🪵",
  plastering: "🧱", painting: "🎨", structural_works: "⚙️",
};

const PROJECT_TYPE_LABELS: Record<string, string> = {
  house_extension: "House Extension", loft_conversion: "Loft Conversion",
  bathroom: "Bathroom", kitchen: "Kitchen", full_refurbishment: "Full Refurbishment",
  roofing: "Roofing", landscaping: "Landscaping", driveway: "Driveway",
  carpentry: "Carpentry", plastering: "Plastering", painting: "Painting",
  structural_works: "Structural Works",
};

const PLATFORM_TABS = [
  { id: "google", label: "Google", field: "googleBusiness" },
  { id: "facebook", label: "Facebook", field: "facebook" },
  { id: "instagram", label: "Instagram", field: "instagram" },
  { id: "linkedin", label: "LinkedIn", field: "linkedin" },
  { id: "hashtags", label: "Hashtags", field: "hashtags" },
];

export default function TemplatesPage() {
  const { data: templates, isLoading } = useListTemplates({
    query: { queryKey: getListTemplatesQueryKey() }
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Content Templates</h1>
          <p className="text-slate-400 text-sm mt-1">Pre-written templates for each D-Core construction service. Auto-applied when you generate a content pack.</p>
        </div>
        <Link href="/upload">
          <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white">
            Use a Template
          </Button>
        </Link>
      </div>

      {/* How it works */}
      <Card className="bg-[#0f1f3d] border-[#1e293b] border-[#f97316]/20">
        <CardContent className="py-4 px-5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-[#f97316]/10 rounded-lg flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-4 h-4 text-[#f97316]" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">How Templates Work</p>
              <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                When you upload a project and click Generate, D-CORE Auto Publisher uses the matching service template as a base, then personalises it with your project title, location, description, and D-Core's company details automatically. Templates are starting points — all generated content is fully editable.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-64 w-full bg-[#0f1f3d] rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {(templates ?? []).map(t => (
            <Card key={t.id} data-testid={`card-template-${t.id}`}
              className="bg-[#0f1f3d] border-[#1e293b] hover:border-[#f97316]/30 transition-all duration-200">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#f97316]/10 rounded-xl flex items-center justify-center text-lg shrink-0">
                    {PROJECT_TYPE_ICONS[t.projectType] ?? "🏗️"}
                  </div>
                  <div>
                    <CardTitle className="text-white text-sm">{PROJECT_TYPE_LABELS[t.projectType] ?? t.projectType}</CardTitle>
                    <p className="text-slate-500 text-xs">{t.description}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <Tabs defaultValue="google">
                  <TabsList className="w-full bg-[#0a1628] border border-[#1e293b] rounded-lg h-8 p-0.5">
                    {PLATFORM_TABS.map(tab => (
                      <TabsTrigger key={tab.id} value={tab.id}
                        className="text-[10px] px-2 h-7 data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 rounded flex-1">
                        {tab.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {PLATFORM_TABS.map(tab => (
                    <TabsContent key={tab.id} value={tab.id} className="mt-3">
                      {tab.field === "hashtags" ? (
                        <div className="flex flex-wrap gap-1.5">
                          {(t.hashtags ?? []).map((h, i) => (
                            <Badge key={i} className="bg-[#f97316]/10 text-[#f97316] border-[#f97316]/20 text-xs">
                              <Hash className="w-2.5 h-2.5 mr-0.5" />{h.replace("#", "")}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-slate-400 text-xs leading-relaxed line-clamp-4 font-sans">
                          {tab.field === "googleBusiness" ? t.googleBusiness :
                           tab.field === "facebook" ? t.facebook :
                           tab.field === "instagram" ? t.instagram :
                           t.linkedin}
                        </p>
                      )}
                    </TabsContent>
                  ))}
                </Tabs>

                <div className="mt-4 pt-3 border-t border-[#1e293b]">
                  <Link href="/upload">
                    <Button size="sm" variant="outline"
                      className="w-full border-[#1e293b] text-slate-400 hover:text-white hover:bg-[#1e293b] h-7 text-xs">
                      Use This Template
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
