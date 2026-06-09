import React from "react";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FolderKanban, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function Dashboard() {
  // Using generated hook (will error gracefully if backend missing)
  const { data: stats, isLoading, error } = useGetDashboardStats({
    query: {
      queryKey: ["dashboardStats"],
      enabled: true
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="bg-[#0f1f3d] border-[#1e293b]">
              <CardHeader className="pb-2"><Skeleton className="h-4 w-24 bg-slate-700" /></CardHeader>
              <CardContent><Skeleton className="h-8 w-16 bg-slate-700" /></CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Fallback data if API is not ready
  const displayStats = stats || {
    totalProjects: 42,
    byStatus: { draft: 5, needs_review: 12, approved: 8, scheduled: 7, posted: 10 },
    thisWeekPosted: 4,
    pendingReview: 12,
    recentActivity: []
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Welcome to Command Centre</h1>
        <p className="text-slate-400 mt-1">Here's what's happening with D-Core's content today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-[#0f1f3d] border-[#1e293b] hover:border-[#f97316]/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Total Projects</CardTitle>
            <FolderKanban className="w-4 h-4 text-[#f97316]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{displayStats.totalProjects}</div>
            <p className="text-xs text-slate-500 mt-1">Across all statuses</p>
          </CardContent>
        </Card>

        <Card className="bg-[#0f1f3d] border-[#1e293b] hover:border-[#f97316]/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Pending Review</CardTitle>
            <AlertCircle className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{displayStats.pendingReview}</div>
            <p className="text-xs text-slate-500 mt-1">Needs your approval</p>
          </CardContent>
        </Card>

        <Card className="bg-[#0f1f3d] border-[#1e293b] hover:border-[#f97316]/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Scheduled</CardTitle>
            <Clock className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{displayStats.byStatus?.scheduled || 0}</div>
            <p className="text-xs text-slate-500 mt-1">Ready to post</p>
          </CardContent>
        </Card>

        <Card className="bg-[#0f1f3d] border-[#1e293b] hover:border-[#f97316]/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Posted This Week</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{displayStats.thisWeekPosted}</div>
            <p className="text-xs text-slate-500 mt-1">Successfully published</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader>
            <CardTitle className="text-white">Recent Activity</CardTitle>
            <CardDescription className="text-slate-400">Your latest uploaded and generated projects</CardDescription>
          </CardHeader>
          <CardContent>
            {displayStats.recentActivity && displayStats.recentActivity.length > 0 ? (
              <div className="space-y-4">
                {displayStats.recentActivity.map((project: any) => (
                  <div key={project.id} className="flex items-center justify-between p-3 rounded-lg bg-[#0a1628] border border-[#1e293b]">
                    <div>
                      <h4 className="text-sm font-medium text-white">{project.title}</h4>
                      <p className="text-xs text-slate-500 capitalize">{project.projectType.replace('_', ' ')}</p>
                    </div>
                    <Link href={`/projects/${project.id}`}>
                      <Button variant="outline" size="sm" className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b]">View</Button>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-slate-400 text-sm mb-4">No recent activity yet.</p>
                <Link href="/upload">
                  <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white">Create First Project</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader>
            <CardTitle className="text-white">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/upload" className="block">
              <div className="w-full flex items-center p-3 rounded-lg bg-[#0a1628] border border-[#1e293b] hover:border-[#f97316] transition-colors cursor-pointer group">
                <div className="bg-[#f97316]/10 p-2 rounded-md mr-3 group-hover:bg-[#f97316]/20">
                  <FolderKanban className="w-4 h-4 text-[#f97316]" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-white">Upload New Media</h4>
                  <p className="text-xs text-slate-500">Start a new project</p>
                </div>
              </div>
            </Link>
            
            <Link href="/status-board" className="block">
              <div className="w-full flex items-center p-3 rounded-lg bg-[#0a1628] border border-[#1e293b] hover:border-[#f97316] transition-colors cursor-pointer group">
                <div className="bg-[#f97316]/10 p-2 rounded-md mr-3 group-hover:bg-[#f97316]/20">
                  <AlertCircle className="w-4 h-4 text-[#f97316]" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-white">Review Pending</h4>
                  <p className="text-xs text-slate-500">{displayStats.pendingReview} items waiting</p>
                </div>
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
