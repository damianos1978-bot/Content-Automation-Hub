import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListProjects, getListProjectsQueryKey,
  useGenerateContentPack, useApproveProject, useDeleteProject, useMarkPosted
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Search, Plus, Zap, CheckCircle2, RefreshCw,
  Eye, CalendarDays, Download, Check, Trash2, Filter
} from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-slate-700 text-slate-300",
  needs_review: "bg-amber-900/50 text-amber-400 border-amber-700/50",
  approved: "bg-blue-900/50 text-blue-400 border-blue-700/50",
  scheduled: "bg-purple-900/50 text-purple-400 border-purple-700/50",
  posted: "bg-green-900/50 text-green-400 border-green-700/50",
  failed: "bg-red-900/50 text-red-400 border-red-700/50",
  pending_connection: "bg-orange-900/50 text-orange-400 border-orange-700/50",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft", needs_review: "Needs Review", approved: "Approved",
  scheduled: "Scheduled", posted: "Posted", failed: "Failed", pending_connection: "Pending Connection"
};

const PROJECT_TYPE_LABELS: Record<string, string> = {
  house_extension: "House Extension", loft_conversion: "Loft Conversion",
  bathroom: "Bathroom", kitchen: "Kitchen", full_refurbishment: "Full Refurbishment",
  roofing: "Roofing", landscaping: "Landscaping", driveway: "Driveway",
  carpentry: "Carpentry", plastering: "Plastering", painting: "Painting",
  structural_works: "Structural Works",
};

export default function ProjectsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const { data: projects, isLoading } = useListProjects(
    {},
    { query: { queryKey: getListProjectsQueryKey() } }
  );

  const generate = useGenerateContentPack();
  const approve = useApproveProject();
  const markPosted = useMarkPosted();
  const deleteProject = useDeleteProject();

  const invalidate = () => qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });

  const action = async (fn: () => Promise<unknown>, id: number, msg: string) => {
    setLoadingId(id);
    try { await fn(); invalidate(); toast({ title: msg }); }
    catch { toast({ title: "Action failed", variant: "destructive" }); }
    finally { setLoadingId(null); }
  };

  const filtered = (projects ?? []).filter(p => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.projectType.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    const matchType = typeFilter === "all" || p.projectType === typeFilter;
    return matchSearch && matchStatus && matchType;
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Project Library</h1>
          <p className="text-slate-400 text-sm mt-1">{projects?.length ?? 0} projects total</p>
        </div>
        <Link href="/upload">
          <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white">
            <Plus className="w-4 h-4 mr-2" /> New Project
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input data-testid="input-search" placeholder="Search projects..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 bg-[#0f1f3d] border-[#1e293b] text-white placeholder:text-slate-600 focus:border-[#f97316]" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40 bg-[#0f1f3d] border-[#1e293b] text-slate-300">
            <Filter className="w-3.5 h-3.5 mr-2" /><SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
            <SelectItem value="all" className="text-white hover:bg-[#1e293b] focus:bg-[#1e293b]">All Statuses</SelectItem>
            {Object.entries(STATUS_LABELS).map(([v, l]) => (
              <SelectItem key={v} value={v} className="text-white hover:bg-[#1e293b] focus:bg-[#1e293b]">{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-44 bg-[#0f1f3d] border-[#1e293b] text-slate-300">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
            <SelectItem value="all" className="text-white hover:bg-[#1e293b] focus:bg-[#1e293b]">All Types</SelectItem>
            {Object.entries(PROJECT_TYPE_LABELS).map(([v, l]) => (
              <SelectItem key={v} value={v} className="text-white hover:bg-[#1e293b] focus:bg-[#1e293b]">{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Projects list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 w-full bg-[#0f1f3d] rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardContent className="py-16 text-center">
            <p className="text-slate-400 mb-4">No projects found.</p>
            <Link href="/upload"><Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white">Create First Project</Button></Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(p => (
            <Card key={p.id} data-testid={`card-project-${p.id}`}
              className="bg-[#0f1f3d] border-[#1e293b] hover:border-[#f97316]/30 transition-all duration-200">
              <CardContent className="py-4 px-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-white font-semibold truncate">{p.title}</h3>
                      <Badge className={`text-xs border ${STATUS_STYLES[p.status] ?? "bg-slate-700 text-slate-300"}`}>
                        {STATUS_LABELS[p.status] ?? p.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-slate-500">{PROJECT_TYPE_LABELS[p.projectType] ?? p.projectType}</span>
                      <span className="text-xs text-slate-600">•</span>
                      <span className="text-xs text-slate-500">{new Date(p.createdAt).toLocaleDateString("en-GB")}</span>
                      {p.scheduledAt && (
                        <>
                          <span className="text-xs text-slate-600">•</span>
                          <span className="text-xs text-purple-400">Scheduled {new Date(p.scheduledAt).toLocaleDateString("en-GB")}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {p.status === "draft" && (
                      <Button size="sm" onClick={() => action(() => generate.mutateAsync({ id: p.id }), p.id, "Content pack generated!")}
                        disabled={loadingId === p.id}
                        className="bg-[#f97316] hover:bg-[#ea6c00] text-white h-7 text-xs px-2.5">
                        {loadingId === p.id ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Zap className="w-3 h-3 mr-1" />}
                        Generate
                      </Button>
                    )}
                    {p.status === "needs_review" && (
                      <>
                        <Button size="sm" onClick={() => action(() => approve.mutateAsync({ id: p.id }), p.id, "Approved!")}
                          disabled={loadingId === p.id}
                          className="bg-green-700 hover:bg-green-600 text-white h-7 text-xs px-2.5">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => action(() => generate.mutateAsync({ id: p.id }), p.id, "Regenerated!")}
                          disabled={loadingId === p.id}
                          className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-7 text-xs px-2.5">
                          <RefreshCw className="w-3 h-3 mr-1" /> Regenerate
                        </Button>
                      </>
                    )}
                    {(p.status === "approved" || p.status === "scheduled") && (
                      <Button size="sm" onClick={() => action(() => markPosted.mutateAsync({ id: p.id }), p.id, "Marked as posted!")}
                        disabled={loadingId === p.id}
                        className="bg-green-700 hover:bg-green-600 text-white h-7 text-xs px-2.5">
                        <Check className="w-3 h-3 mr-1" /> Mark Posted
                      </Button>
                    )}
                    <Link href={`/projects/${p.id}`}>
                      <Button size="sm" variant="outline"
                        className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-7 text-xs px-2.5">
                        <Eye className="w-3 h-3 mr-1" /> View
                      </Button>
                    </Link>
                    <Button size="sm" variant="ghost" onClick={() => action(() => deleteProject.mutateAsync({ id: p.id }), p.id, "Deleted")}
                      disabled={loadingId === p.id}
                      className="text-slate-600 hover:text-red-400 hover:bg-transparent h-7 w-7 p-0">
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
