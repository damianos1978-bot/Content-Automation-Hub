import { useState, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { useCreateProject, useGenerateContentPack, useGetContentPack, getGetContentPackQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Upload, ImagePlus, Video, X, Zap, RefreshCw,
  CheckCircle2, Globe, Share2, Hash, FileText, Search
} from "lucide-react";

const PROJECT_TYPES = [
  { value: "house_extension", label: "House Extension" },
  { value: "loft_conversion", label: "Loft Conversion" },
  { value: "bathroom", label: "Bathroom Renovation" },
  { value: "kitchen", label: "Kitchen Renovation" },
  { value: "full_refurbishment", label: "Full Refurbishment" },
  { value: "roofing", label: "Roofing Works" },
  { value: "landscaping", label: "Landscaping" },
  { value: "driveway", label: "Driveway Installation" },
  { value: "carpentry", label: "Carpentry Works" },
  { value: "plastering", label: "Plastering" },
  { value: "painting", label: "Painting & Decorating" },
  { value: "structural_works", label: "Structural Works" },
];

function detectType(filename: string): string | null {
  const name = filename.toLowerCase();
  if (name.includes("ext") || name.includes("extension")) return "house_extension";
  if (name.includes("loft")) return "loft_conversion";
  if (name.includes("bath")) return "bathroom";
  if (name.includes("kitchen") || name.includes("kitch")) return "kitchen";
  if (name.includes("refurb")) return "full_refurbishment";
  if (name.includes("roof")) return "roofing";
  if (name.includes("garden") || name.includes("landscape")) return "landscaping";
  if (name.includes("drive")) return "driveway";
  if (name.includes("carp") || name.includes("join")) return "carpentry";
  if (name.includes("plaster")) return "plastering";
  if (name.includes("paint") || name.includes("decor")) return "painting";
  if (name.includes("struct") || name.includes("beam") || name.includes("rsj")) return "structural_works";
  return null;
}

interface FileItem { name: string; size: number; type: string; preview?: string }

export default function UploadPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [projectType, setProjectType] = useState("");
  const [description, setDescription] = useState("");
  const [autoDetect, setAutoDetect] = useState(true);
  const [createdProjectId, setCreatedProjectId] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const createProject = useCreateProject();
  const generatePack = useGenerateContentPack();

  const { data: contentPack } = useGetContentPack(
    createdProjectId ?? 0,
    { query: { enabled: !!createdProjectId, queryKey: getGetContentPackQueryKey(createdProjectId ?? 0) } }
  );

  const handleFiles = useCallback((newFiles: File[]) => {
    const items: FileItem[] = newFiles.map(f => ({
      name: f.name, size: f.size, type: f.type,
      preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined
    }));
    setFiles(prev => [...prev, ...items]);
    if (autoDetect && !projectType && items.length > 0) {
      const detected = detectType(items[0].name);
      if (detected) setProjectType(detected);
    }
  }, [autoDetect, projectType]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    handleFiles(Array.from(e.dataTransfer.files));
  }, [handleFiles]);

  const removeFile = (i: number) => setFiles(prev => prev.filter((_, idx) => idx !== i));

  const handleGenerate = async () => {
    if (!title.trim()) { toast({ title: "Title required", variant: "destructive" }); return; }
    if (!projectType) { toast({ title: "Project type required", variant: "destructive" }); return; }
    setGenerating(true);
    try {
      const project = await createProject.mutateAsync({
        data: { title, projectType, description: description || undefined, mediaFiles: files.map(f => f.name) }
      });
      setCreatedProjectId(project.id);
      await generatePack.mutateAsync({ id: project.id });
      await qc.invalidateQueries({ queryKey: getGetContentPackQueryKey(project.id) });
      toast({ title: "Content pack generated!", description: "All platforms ready for review." });
    } catch {
      toast({ title: "Generation failed", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const platformTabs = contentPack ? [
    { id: "google", label: "Google Business", content: contentPack.googleBusiness },
    { id: "facebook", label: "Facebook", content: contentPack.facebook },
    { id: "instagram", label: "Instagram", content: contentPack.instagram },
    { id: "linkedin", label: "LinkedIn", content: contentPack.linkedin },
    { id: "pinterest", label: "Pinterest", content: `${contentPack.pinterestTitle}\n\n${contentPack.pinterestDescription}` },
    { id: "youtube", label: "YouTube Shorts", content: `${contentPack.youtubeShortsTitle}\n\n${contentPack.youtubeShortsDescription}` },
    { id: "blog", label: "Blog Draft", content: contentPack.blogDraft },
    { id: "seo", label: "SEO", content: `Title: ${contentPack.seoTitle}\n\nMeta: ${contentPack.seoMetaDescription}\n\nAlt Text: ${contentPack.imageAltText}` },
  ] : [];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-white">New Project</h1>
        <p className="text-slate-400 text-sm mt-1">Upload media, fill in details, and generate your complete content pack in one click.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Upload + Details */}
        <div className="space-y-5">
          {/* Drop zone */}
          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base flex items-center gap-2"><ImagePlus className="w-4 h-4 text-[#f97316]" /> Media Upload</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                data-testid="dropzone"
                onDrop={onDrop}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onClick={() => inputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${isDragging ? "border-[#f97316] bg-[#f97316]/5" : "border-[#1e293b] hover:border-[#f97316]/50 hover:bg-[#0a1628]"}`}
              >
                <Upload className={`w-10 h-10 mx-auto mb-3 transition-colors ${isDragging ? "text-[#f97316]" : "text-slate-500"}`} />
                <p className="text-slate-300 font-medium">Drop photos & videos here</p>
                <p className="text-slate-500 text-sm mt-1">or click to browse</p>
                <p className="text-slate-600 text-xs mt-2">JPG, PNG, MP4, MOV, HEIC supported</p>
                <input ref={inputRef} type="file" multiple accept="image/*,video/*" className="hidden"
                  onChange={e => handleFiles(Array.from(e.target.files ?? []))} />
              </div>

              {files.length > 0 && (
                <div className="mt-4 space-y-2">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-[#0a1628] border border-[#1e293b]">
                      {f.preview ? (
                        <img src={f.preview} alt={f.name} className="w-10 h-10 rounded object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-[#1e293b] flex items-center justify-center">
                          <Video className="w-4 h-4 text-slate-500" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white truncate">{f.name}</p>
                        <p className="text-xs text-slate-500">{(f.size / 1024).toFixed(0)} KB</p>
                      </div>
                      <Button variant="ghost" size="icon" className="w-6 h-6 text-slate-500 hover:text-red-400" onClick={() => removeFile(i)}>
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Project Details */}
          <Card className="bg-[#0f1f3d] border-[#1e293b]">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base">Project Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm text-slate-400 mb-1.5 block">Project Title *</label>
                <Input data-testid="input-title" placeholder="e.g. Rear Extension — Greenford" value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="bg-[#0a1628] border-[#1e293b] text-white placeholder:text-slate-600 focus:border-[#f97316]" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm text-slate-400">Project Type *</label>
                  <button onClick={() => setAutoDetect(!autoDetect)}
                    className={`text-xs flex items-center gap-1 transition-colors ${autoDetect ? "text-[#f97316]" : "text-slate-500"}`}>
                    <Zap className="w-3 h-3" /> Auto-detect {autoDetect ? "ON" : "OFF"}
                  </button>
                </div>
                <Select value={projectType} onValueChange={setProjectType}>
                  <SelectTrigger data-testid="select-project-type" className="bg-[#0a1628] border-[#1e293b] text-white focus:border-[#f97316]">
                    <SelectValue placeholder="Select project type" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f1f3d] border-[#1e293b]">
                    {PROJECT_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value} className="text-white hover:bg-[#1e293b] focus:bg-[#1e293b]">{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-slate-400 mb-1.5 block">Project Description (optional)</label>
                <Textarea data-testid="input-description" placeholder="Briefly describe the project — location, scope, any special details..."
                  value={description} onChange={e => setDescription(e.target.value)} rows={3}
                  className="bg-[#0a1628] border-[#1e293b] text-white placeholder:text-slate-600 focus:border-[#f97316] resize-none" />
              </div>
            </CardContent>
          </Card>

          <Button data-testid="button-generate" onClick={handleGenerate} disabled={generating || createProject.isPending}
            className="w-full bg-[#f97316] hover:bg-[#ea6c00] text-white font-semibold h-12 text-base shadow-lg shadow-[#f97316]/20 transition-all">
            {generating ? (
              <><RefreshCw className="w-5 h-5 mr-2 animate-spin" /> Generating Content Pack...</>
            ) : (
              <><Zap className="w-5 h-5 mr-2" /> Generate Content Pack</>
            )}
          </Button>
        </div>

        {/* Right: Generated Content */}
        <div>
          {!contentPack ? (
            <Card className="bg-[#0f1f3d] border-[#1e293b] h-full min-h-[400px] flex items-center justify-center">
              <CardContent className="text-center py-16">
                <div className="w-16 h-16 bg-[#f97316]/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-8 h-8 text-[#f97316]" />
                </div>
                <p className="text-white font-semibold text-lg">Content Pack Preview</p>
                <p className="text-slate-400 text-sm mt-2 max-w-xs mx-auto">Upload your media, fill in the details above, and click Generate. Your full content pack will appear here.</p>
                <div className="mt-6 flex flex-wrap gap-2 justify-center">
                  {["Google Business","Facebook","Instagram","LinkedIn","Pinterest","YouTube","Blog","SEO"].map(p => (
                    <Badge key={p} className="bg-[#0a1628] text-slate-500 border-[#1e293b] text-xs">{p}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-[#0f1f3d] border-[#1e293b]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white text-base flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-400" /> Content Pack Ready
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={handleGenerate} disabled={generating}
                      className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-7 text-xs">
                      <RefreshCw className="w-3 h-3 mr-1" /> Regenerate
                    </Button>
                    <Button size="sm" onClick={() => setLocation(`/projects/${createdProjectId}`)}
                      className="bg-[#f97316] hover:bg-[#ea6c00] text-white h-7 text-xs">
                      Open Project
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Tabs defaultValue="google">
                  <TabsList className="w-full rounded-none bg-[#0a1628] border-b border-[#1e293b] overflow-x-auto flex-nowrap justify-start px-4 gap-1 h-10">
                    {platformTabs.map(t => (
                      <TabsTrigger key={t.id} value={t.id} className="text-xs shrink-0 data-[state=active]:bg-[#f97316] data-[state=active]:text-white text-slate-400 rounded-md px-3 py-1.5">
                        {t.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {platformTabs.map(t => (
                    <TabsContent key={t.id} value={t.id} className="p-4 mt-0">
                      <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans leading-relaxed max-h-72 overflow-y-auto">
                        {t.content}
                      </pre>
                      {t.id === "seo" && (
                        <div className="mt-4">
                          <p className="text-xs text-slate-500 mb-2">Local Keywords</p>
                          <div className="flex flex-wrap gap-1.5">
                            {contentPack.localKeywords?.map((kw, i) => (
                              <Badge key={i} className="bg-[#0a1628] text-slate-400 border-[#1e293b] text-xs"><Search className="w-2.5 h-2.5 mr-1" />{kw}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {(t.id === "instagram" || t.id === "facebook") && (
                        <div className="mt-4">
                          <p className="text-xs text-slate-500 mb-2">Hashtags</p>
                          <div className="flex flex-wrap gap-1.5">
                            {contentPack.hashtags?.map((h, i) => (
                              <Badge key={i} className="bg-[#f97316]/10 text-[#f97316] border-[#f97316]/20 text-xs"><Hash className="w-2.5 h-2.5 mr-1" />{h.replace("#","")}</Badge>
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
        </div>
      </div>
    </div>
  );
}
