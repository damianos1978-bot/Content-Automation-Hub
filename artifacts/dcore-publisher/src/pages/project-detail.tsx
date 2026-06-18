import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetProject, useGetContentPack, useUpdateContentPack,
  useGenerateContentPack, useApproveProject, useScheduleProject,
  useMarkPosted, getGetProjectQueryKey, getGetContentPackQueryKey,
  getListProjectsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Zap, CheckCircle2, RefreshCw, CalendarDays,
  Download, Check, Hash, Search, Edit3, Save, X,
  BookOpen, ClipboardList, Lightbulb, Star,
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

interface PlatformTab {
  id: string;
  label: string;
  field: string;
  content: string;
}

interface ProjectContext {
  source: string;
  learningNotes: string;
  improvementBacklog: string;
}

function useProjectContext(id: number) {
  const key = `dcore_project_context_${id}`;
  const [ctx, setCtx] = useState<ProjectContext>({ source: "", learningNotes: "", improvementBacklog: "" });
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) setCtx(JSON.parse(saved) as ProjectContext);
    } catch { /* ignore */ }
  }, [key]);
  const save = (next: ProjectContext) => {
    setCtx(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
  };
  return { ctx, save };
}

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id, 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [actionLoading, setActionLoading] = useState(false);
  const { ctx, save: saveCtx } = useProjectContext(id);
  const [ctxDraft, setCtxDraft] = useState<ProjectContext | null>(null);
  const editingCtx = ctxDraft ?? ctx;
  const [ctxOpen, setCtxOpen] = useState(false);

  const { data: project, isLoading: projectLoading } = useGetProject(id, {
    query: { enabled: !!id, queryKey: getGetProjectQueryKey(id) }
  });
  const { data: pack, isLoading: packLoading } = useGetContentPack(id, {
    query: { enabled: !!id, queryKey: getGetContentPackQueryKey(id) }
  });

  const generate = useGenerateContentPack();
  const approve = useApproveProject();
  const schedule = useScheduleProject();
  const markPosted = useMarkPosted();
  const updatePack = useUpdateContentPack();

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: getGetProjectQueryKey(id) });
    qc.invalidateQueries({ queryKey: getGetContentPackQueryKey(id) });
    qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });
  };

  const doAction = async (fn: () => Promise<unknown>, msg: string) => {
    setActionLoading(true);
    try { await fn(); invalidateAll(); toast({ title: msg }); }
    catch { toast({ title: "Action failed", variant: "destructive" }); }
    finally { setActionLoading(false); }
  };

  const startEdit = (field: string, value: string) => {
    setEditing(field);
    setEditValues(prev => ({ ...prev, [field]: value }));
  };

  const saveEdit = async (field: string) => {
    if (!pack) return;
    try {
      await updatePack.mutateAsync({ id, data: { [field]: editValues[field] } as Record<string, string> });
      qc.invalidateQueries({ queryKey: getGetContentPackQueryKey(id) });
      setEditing(null);
      toast({ title: "Saved" });
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    }
  };

  const handleExport = () => {
    if (!project || !pack) return;
    const data = { project, contentPack: pack, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `dcore-${project.title.replace(/\s+/g, "-").toLowerCase()}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const handleSchedule = async () => {
    const date = prompt("Enter schedule date/time (YYYY-MM-DD HH:MM):");
    if (!date) return;
    await doAction(() => schedule.mutateAsync({ id, data: { scheduledAt: new Date(date).toISOString() } }), "Scheduled!");
  };

  if (projectLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64 bg-[#0f1f3d]" />
        <Skeleton className="h-96 w-full bg-[#0f1f3d] rounded-xl" />
      </div>
    );
  }

  if (!project) return (
    <div className="text-center py-16 text-slate-400">Project not found. <button onClick={() => setLocation("/projects")} className="text-[#f97316] underline">Back to Projects</button></div>
  );

  const platforms: PlatformTab[] = pack ? [
    { id: "google", label: "Google Business", field: "googleBusiness", content: pack.googleBusiness },
    { id: "facebook", label: "Facebook", field: "facebook", content: pack.facebook },
    { id: "instagram", label: "Instagram", field: "instagram", content: pack.instagram },
    { id: "linkedin", label: "LinkedIn", field: "linkedin", content: pack.linkedin },
    { id: "pinterest", label: "Pinterest", field: "pinterestTitle", content: `${pack.pinterestTitle}\n\n${pack.pinterestDescription}` },
    { id: "youtube", label: "YouTube Shorts", field: "youtubeShortsTitle", content: `${pack.youtubeShortsTitle}\n\n${pack.youtubeShortsDescription}` },
    { id: "blog", label: "Blog Draft", field: "blogDraft", content: pack.blogDraft },
    { id: "seo", label: "SEO", field: "seoTitle", content: `SEO Title:\n${pack.seoTitle}\n\nMeta Description:\n${pack.seoMetaDescription}\n\nImage Alt Text:\n${pack.imageAltText}` },
  ] : [];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <button onClick={() => setLocation("/projects")}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to Projects
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{project.title}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Badge className={`text-xs border ${STATUS_STYLES[project.status] ?? "bg-slate-700 text-slate-300"}`}>
              {STATUS_LABELS[project.status] ?? project.status}
            </Badge>
            <span className="text-slate-500 text-xs">{project.projectType.replace(/_/g, " ")}</span>
            <span className="text-slate-600 text-xs">•</span>
            <span className="text-slate-500 text-xs">{new Date(project.createdAt).toLocaleDateString("en-GB")}</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2">
          {project.status === "draft" && (
            <Button size="sm" onClick={() => doAction(() => generate.mutateAsync({ id }), "Content pack generated!")}
              disabled={actionLoading} className="bg-[#f97316] hover:bg-[#ea6c00] text-white h-8 text-xs">
              <Zap className="w-3.5 h-3.5 mr-1.5" /> Generate Pack
            </Button>
          )}
          {project.status === "needs_review" && (
            <>
              <Button size="sm" onClick={() => doAction(() => approve.mutateAsync({ id }), "Approved!")}
                disabled={actionLoading} className="bg-green-700 hover:bg-green-600 text-white h-8 text-xs">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Approve All
              </Button>
              <Button size="sm" variant="outline" onClick={() => doAction(() => generate.mutateAsync({ id }), "Regenerated!")}
                disabled={actionLoading} className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-8 text-xs">
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Regenerate
              </Button>
            </>
          )}
          {project.status === "approved" && (
            <Button size="sm" variant="outline" onClick={handleSchedule} disabled={actionLoading}
              className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-8 text-xs">
              <CalendarDays className="w-3.5 h-3.5 mr-1.5" /> Schedule
            </Button>
          )}
          {(project.status === "approved" || project.status === "scheduled") && (
            <Button size="sm" variant="outline" onClick={() => doAction(() => markPosted.mutateAsync({ id }), "Marked as posted!")}
              disabled={actionLoading} className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-8 text-xs">
              <Check className="w-3.5 h-3.5 mr-1.5" /> Mark as Posted
            </Button>
          )}
          {pack && (
            <Button size="sm" variant="outline" onClick={handleExport}
              className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-8 text-xs">
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export JSON
            </Button>
          )}
        </div>
      </div>

      {/* Content Pack */}
      {packLoading ? (
        <Skeleton className="h-96 w-full bg-[#0f1f3d] rounded-xl" />
      ) : !pack ? (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardContent className="py-16 text-center">
            <Zap className="w-10 h-10 text-[#f97316] mx-auto mb-4 opacity-50" />
            <p className="text-slate-400 mb-4">No content pack generated yet.</p>
            <Button onClick={() => doAction(() => generate.mutateAsync({ id }), "Generated!")} disabled={actionLoading}
              className="bg-[#f97316] hover:bg-[#ea6c00] text-white">
              <Zap className="w-4 h-4 mr-2" /> Generate Content Pack
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-0">
            <CardTitle className="text-white text-base">Content Pack — All Platforms</CardTitle>
          </CardHeader>
          <CardContent className="p-0 mt-2">
            <Tabs defaultValue="google">
              <TabsList className="w-full rounded-none bg-[#0a1628] border-b border-[#1e293b] overflow-x-auto flex-nowrap justify-start px-4 gap-1 h-10">
                {platforms.map(t => (
                  <TabsTrigger key={t.id} value={t.id}
                    className="text-xs shrink-0 data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 rounded-md px-3 py-1.5">
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              {platforms.map(t => (
                <TabsContent key={t.id} value={t.id} className="p-5 mt-0">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-slate-300">{t.label}</span>
                    {editing === t.field ? (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => saveEdit(t.field)} className="bg-[#f97316] hover:bg-[#ea6c00] text-white h-7 text-xs">
                          <Save className="w-3 h-3 mr-1" /> Save
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}
                          className="text-slate-400 hover:text-white h-7 text-xs">
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => startEdit(t.field, t.content)}
                        className="text-slate-400 hover:text-white h-7 text-xs">
                        <Edit3 className="w-3 h-3 mr-1" /> Edit
                      </Button>
                    )}
                  </div>

                  {editing === t.field ? (
                    <Textarea value={editValues[t.field] ?? ""} onChange={e => setEditValues(prev => ({ ...prev, [t.field]: e.target.value }))}
                      rows={10} className="bg-[#0a1628] border-[#1e293b] text-slate-300 focus:border-[#f97316] resize-none font-mono text-sm" />
                  ) : (
                    <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans leading-relaxed max-h-80 overflow-y-auto">
                      {t.content}
                    </pre>
                  )}

                  {t.id === "instagram" || t.id === "facebook" ? (
                    <div className="mt-4">
                      <p className="text-xs text-slate-500 mb-2">Hashtags</p>
                      <div className="flex flex-wrap gap-1.5">
                        {pack.hashtags?.map((h, i) => (
                          <Badge key={i} className="bg-[#f97316]/10 text-[#f97316] border-[#f97316]/20 text-xs">
                            <Hash className="w-2.5 h-2.5 mr-1" />{h.replace("#", "")}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {t.id === "seo" && (
                    <div className="mt-4">
                      <p className="text-xs text-slate-500 mb-2">Local Keywords</p>
                      <div className="flex flex-wrap gap-1.5">
                        {pack.localKeywords?.map((kw, i) => (
                          <Badge key={i} className="bg-[#0a1628] text-slate-400 border-[#1e293b] text-xs">
                            <Search className="w-2.5 h-2.5 mr-1" />{kw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Project description */}
      {project.description && (
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-2">
            <CardTitle className="text-white text-sm">Project Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-400 text-sm">{project.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Context & Notes — Shadow Manager pattern */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#c9a84c]" /> Context &amp; Notes
            </CardTitle>
            <button
              onClick={() => setCtxOpen(!ctxOpen)}
              className="text-[10px] text-slate-500 hover:text-white flex items-center gap-1"
            >
              {ctxOpen ? "Zamknij" : "Otwórz"} <ClipboardList className="w-3 h-3" />
            </button>
          </div>
          {!ctxOpen && (ctx.source || ctx.learningNotes || ctx.improvementBacklog) && (
            <p className="text-[10px] text-slate-500 mt-1 truncate">
              {ctx.source || ctx.learningNotes || ctx.improvementBacklog}
            </p>
          )}
        </CardHeader>
        {ctxOpen && (
          <CardContent className="space-y-4 pt-0">
            {/* Reliability label */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[9px] text-slate-600 uppercase font-semibold tracking-wider">Reliability:</span>
              <Badge className={`text-[9px] border ${
                project.status === "posted" ? "bg-green-900/40 text-green-400 border-green-700/40" :
                project.status === "approved" || project.status === "scheduled" ? "bg-blue-900/40 text-blue-400 border-blue-700/40" :
                project.status === "needs_review" ? "bg-amber-900/40 text-amber-300 border-amber-700/40" :
                project.status === "failed" ? "bg-red-900/40 text-red-400 border-red-700/40" :
                "bg-slate-700/40 text-slate-400 border-slate-600/40"
              }`}>
                {project.status === "posted" ? "COMPLETE" :
                 project.status === "approved" || project.status === "scheduled" ? "VERIFIED" :
                 project.status === "needs_review" ? "PARTIAL" :
                 project.status === "failed" ? "FAILED" : "DRAFT"}
              </Badge>
              <span className="text-[9px] text-slate-600 uppercase font-semibold tracking-wider ml-2">Completeness:</span>
              <Badge className={`text-[9px] border ${pack ? "bg-green-900/40 text-green-400 border-green-700/40" : "bg-slate-700/40 text-slate-400 border-slate-600/40"}`}>
                {pack ? "CONTENT PACK READY" : "NO CONTENT"}
              </Badge>
            </div>

            {/* Context source */}
            <div className="space-y-1">
              <label className="text-[9px] text-slate-500 uppercase tracking-widest font-semibold flex items-center gap-1">
                <Star className="w-2.5 h-2.5" /> Context Source
              </label>
              <input
                className="w-full bg-[#0a1628] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#c9a84c]/40"
                placeholder="Skąd pochodzi ten projekt? (np. lead telefoniczny, strona WWW, polecenie...)"
                value={editingCtx.source}
                onChange={e => setCtxDraft({ ...editingCtx, source: e.target.value })}
              />
            </div>

            {/* Learning notes */}
            <div className="space-y-1">
              <label className="text-[9px] text-slate-500 uppercase tracking-widest font-semibold flex items-center gap-1">
                <Lightbulb className="w-2.5 h-2.5" /> Learning Notes
              </label>
              <Textarea
                className="bg-[#0a1628] border-[#1e293b] text-xs text-white placeholder-slate-600 min-h-[70px] focus:border-[#c9a84c]/40"
                placeholder="Co nowego nauczyłeś się z tego projektu? Wzorce, problemy, rozwiązania..."
                value={editingCtx.learningNotes}
                onChange={e => setCtxDraft({ ...editingCtx, learningNotes: e.target.value })}
              />
            </div>

            {/* Improvement backlog */}
            <div className="space-y-1">
              <label className="text-[9px] text-slate-500 uppercase tracking-widest font-semibold flex items-center gap-1">
                <ClipboardList className="w-2.5 h-2.5" /> Improvement Backlog
              </label>
              <Textarea
                className="bg-[#0a1628] border-[#1e293b] text-xs text-white placeholder-slate-600 min-h-[70px] focus:border-[#c9a84c]/40"
                placeholder="Co można poprawić następnym razem? Lista usprawnień dla podobnych projektów..."
                value={editingCtx.improvementBacklog}
                onChange={e => setCtxDraft({ ...editingCtx, improvementBacklog: e.target.value })}
              />
            </div>

            {/* Save / Cancel */}
            {ctxDraft && (
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={() => { saveCtx(ctxDraft); setCtxDraft(null); toast({ title: "Context saved" }); }}
                  className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold text-xs h-7">
                  <Save className="w-3 h-3 mr-1.5" /> Zapisz
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setCtxDraft(null)}
                  className="text-slate-500 hover:text-white text-xs h-7">
                  <X className="w-3 h-3 mr-1" /> Anuluj
                </Button>
              </div>
            )}
            <p className="text-[9px] text-slate-600">Notatki zapisane lokalnie w przeglądarce (localStorage) — wzorzec z Shadow Manager.</p>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
