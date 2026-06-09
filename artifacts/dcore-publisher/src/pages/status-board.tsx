import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListProjects, getListProjectsQueryKey,
  useGenerateContentPack, useApproveProject, useMarkPosted
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Zap, CheckCircle2, Check, Eye, RefreshCw } from "lucide-react";
import { useState } from "react";

const COLUMNS = [
  { id: "draft", label: "Draft", color: "border-slate-600", badge: "bg-slate-700 text-slate-300", dot: "bg-slate-500" },
  { id: "needs_review", label: "Needs Review", color: "border-amber-700/40", badge: "bg-amber-900/40 text-amber-400", dot: "bg-amber-500" },
  { id: "approved", label: "Approved", color: "border-blue-700/40", badge: "bg-blue-900/40 text-blue-400", dot: "bg-blue-500" },
  { id: "scheduled", label: "Scheduled", color: "border-purple-700/40", badge: "bg-purple-900/40 text-purple-400", dot: "bg-purple-500" },
  { id: "posted", label: "Posted", color: "border-green-700/40", badge: "bg-green-900/40 text-green-400", dot: "bg-green-500" },
  { id: "failed", label: "Failed", color: "border-red-700/40", badge: "bg-red-900/40 text-red-400", dot: "bg-red-500" },
  { id: "pending_connection", label: "Pending", color: "border-orange-700/40", badge: "bg-orange-900/40 text-orange-400", dot: "bg-orange-500" },
];

const PROJECT_TYPE_LABELS: Record<string, string> = {
  house_extension: "House Extension", loft_conversion: "Loft Conversion",
  bathroom: "Bathroom", kitchen: "Kitchen", full_refurbishment: "Full Refurb",
  roofing: "Roofing", landscaping: "Landscaping", driveway: "Driveway",
  carpentry: "Carpentry", plastering: "Plastering", painting: "Painting",
  structural_works: "Structural Works",
};

export default function StatusBoardPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const { data: projects, isLoading } = useListProjects({}, { query: { queryKey: getListProjectsQueryKey() } });

  const generate = useGenerateContentPack();
  const approve = useApproveProject();
  const markPosted = useMarkPosted();

  const invalidate = () => qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });

  const action = async (fn: () => Promise<unknown>, id: number, msg: string) => {
    setLoadingId(id);
    try { await fn(); invalidate(); toast({ title: msg }); }
    catch { toast({ title: "Action failed", variant: "destructive" }); }
    finally { setLoadingId(null); }
  };

  if (isLoading) return (
    <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
      {COLUMNS.map(c => <Skeleton key={c.id} className="h-64 w-full bg-[#0f1f3d] rounded-xl" />)}
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-white">Status Board</h1>
        <p className="text-slate-400 text-sm mt-1">Kanban view of all projects by publishing status.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3 overflow-x-auto">
        {COLUMNS.map(col => {
          const colProjects = (projects ?? []).filter(p => p.status === col.id);
          return (
            <div key={col.id} className={`min-w-[200px] bg-[#0f1f3d] rounded-xl border ${col.color} flex flex-col`}>
              <div className="p-3 border-b border-[#1e293b] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${col.dot}`} />
                  <span className="text-xs font-semibold text-white">{col.label}</span>
                </div>
                <span className="text-xs text-slate-500 bg-[#0a1628] px-1.5 py-0.5 rounded">{colProjects.length}</span>
              </div>
              <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[calc(100vh-280px)]">
                {colProjects.length === 0 ? (
                  <p className="text-slate-600 text-xs text-center py-4">Empty</p>
                ) : colProjects.map(p => (
                  <div key={p.id} data-testid={`board-card-${p.id}`}
                    className="bg-[#0a1628] rounded-lg p-2.5 border border-[#1e293b] hover:border-[#f97316]/30 transition-colors">
                    <p className="text-white text-xs font-medium leading-tight mb-1">{p.title}</p>
                    <p className="text-slate-500 text-xs mb-2">{PROJECT_TYPE_LABELS[p.projectType] ?? p.projectType}</p>
                    <div className="flex flex-wrap gap-1">
                      {col.id === "draft" && (
                        <Button size="sm" onClick={() => action(() => generate.mutateAsync({ id: p.id }), p.id, "Generated!")}
                          disabled={loadingId === p.id}
                          className="bg-[#f97316] hover:bg-[#ea6c00] text-white h-6 text-xs px-2 w-full">
                          {loadingId === p.id ? <RefreshCw className="w-2.5 h-2.5 animate-spin" /> : <Zap className="w-2.5 h-2.5 mr-1" />}
                          Generate
                        </Button>
                      )}
                      {col.id === "needs_review" && (
                        <Button size="sm" onClick={() => action(() => approve.mutateAsync({ id: p.id }), p.id, "Approved!")}
                          disabled={loadingId === p.id}
                          className="bg-green-700 hover:bg-green-600 text-white h-6 text-xs px-2 w-full">
                          <CheckCircle2 className="w-2.5 h-2.5 mr-1" /> Approve
                        </Button>
                      )}
                      {(col.id === "approved" || col.id === "scheduled") && (
                        <Button size="sm" onClick={() => action(() => markPosted.mutateAsync({ id: p.id }), p.id, "Posted!")}
                          disabled={loadingId === p.id}
                          className="bg-green-700 hover:bg-green-600 text-white h-6 text-xs px-2 w-full">
                          <Check className="w-2.5 h-2.5 mr-1" /> Mark Posted
                        </Button>
                      )}
                      <Link href={`/projects/${p.id}`} className="w-full">
                        <Button size="sm" variant="outline"
                          className="border-[#1e293b] text-slate-400 hover:text-white hover:bg-[#1e293b] h-6 text-xs px-2 w-full">
                          <Eye className="w-2.5 h-2.5 mr-1" /> View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
