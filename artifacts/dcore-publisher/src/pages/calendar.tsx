import { Link } from "wouter";
import { useGetCalendar, getGetCalendarQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-slate-700/60 text-slate-300 border-slate-600",
  needs_review: "bg-amber-900/40 text-amber-400 border-amber-700/40",
  approved: "bg-blue-900/40 text-blue-400 border-blue-700/40",
  scheduled: "bg-purple-900/40 text-purple-400 border-purple-700/40",
  posted: "bg-green-900/40 text-green-400 border-green-700/40",
  failed: "bg-red-900/40 text-red-400 border-red-700/40",
  pending_connection: "bg-orange-900/40 text-orange-400 border-orange-700/40",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft", needs_review: "Review", approved: "Approved",
  scheduled: "Scheduled", posted: "Posted", failed: "Failed", pending_connection: "Pending"
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDate(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function CalendarPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const { data: entries, isLoading } = useGetCalendar({}, {
    query: { queryKey: getGetCalendarQueryKey() }
  });

  const weekStart = getWeekStart(new Date());
  weekStart.setDate(weekStart.getDate() + weekOffset * 7);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const getEntriesForDay = (day: Date) => {
    return (entries ?? []).filter(e => {
      if (!e.date) return false;
      const entryDate = new Date(e.date);
      return entryDate.toDateString() === day.toDateString();
    });
  };

  const allStatuses = [
    { id: "draft", label: "Draft", dot: "bg-slate-500" },
    { id: "needs_review", label: "Needs Review", dot: "bg-amber-500" },
    { id: "approved", label: "Approved", dot: "bg-blue-500" },
    { id: "scheduled", label: "Scheduled", dot: "bg-purple-500" },
    { id: "posted", label: "Posted", dot: "bg-green-500" },
    { id: "failed", label: "Failed", dot: "bg-red-500" },
  ];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Content Calendar</h1>
          <p className="text-slate-400 text-sm mt-1">Weekly view of all scheduled and posted content.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => setWeekOffset(w => w - 1)}
            className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-8 w-8">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-slate-300 font-medium min-w-[160px] text-center">
            {formatDate(weekDays[0])} — {formatDate(weekDays[6])}
          </span>
          <Button variant="outline" size="icon" onClick={() => setWeekOffset(w => w + 1)}
            className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-8 w-8">
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setWeekOffset(0)}
            className="border-[#1e293b] text-slate-300 hover:text-white hover:bg-[#1e293b] h-8 text-xs">
            Today
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4">
        {allStatuses.map(s => (
          <div key={s.id} className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${s.dot}`} />
            <span className="text-xs text-slate-400">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      {isLoading ? (
        <Skeleton className="h-96 w-full bg-[#0f1f3d] rounded-xl" />
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day, i) => {
            const isToday = day.toDateString() === today.toDateString();
            const dayEntries = getEntriesForDay(day);
            return (
              <div key={i} className={`bg-[#0f1f3d] rounded-xl border transition-colors ${isToday ? "border-[#f97316]/50" : "border-[#1e293b]"} min-h-[160px] flex flex-col`}>
                <div className={`p-2 border-b ${isToday ? "border-[#f97316]/30" : "border-[#1e293b]"}`}>
                  <p className="text-xs text-slate-500 font-medium">{DAYS[i]}</p>
                  <p className={`text-base font-bold ${isToday ? "text-[#f97316]" : "text-white"}`}>
                    {day.getDate()}
                  </p>
                  {isToday && <span className="text-[10px] text-[#f97316] font-semibold">TODAY</span>}
                </div>
                <div className="flex-1 p-1.5 space-y-1 overflow-y-auto">
                  {dayEntries.length === 0 ? (
                    <div className="h-full flex items-center justify-center">
                      <p className="text-slate-700 text-xs text-center">—</p>
                    </div>
                  ) : dayEntries.map(e => (
                    <Link key={e.id} href={`/projects/${e.projectId}`}>
                      <div className={`rounded p-1.5 border cursor-pointer hover:opacity-80 transition-opacity ${STATUS_STYLES[e.status] ?? "bg-slate-700/60 text-slate-300"}`}>
                        <p className="text-[10px] font-semibold leading-tight truncate">{e.projectTitle}</p>
                        <p className="text-[9px] opacity-70 truncate mt-0.5">{e.projectType.replace(/_/g, " ")}</p>
                        <Badge className={`mt-1 text-[9px] px-1 py-0 h-3.5 border-0 ${STATUS_STYLES[e.status]}`}>
                          {STATUS_LABELS[e.status] ?? e.status}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Monthly stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {allStatuses.slice(0, 4).map(s => {
          const count = (entries ?? []).filter(e => e.status === s.id).length;
          return (
            <Card key={s.id} className="bg-[#0f1f3d] border-[#1e293b]">
              <CardContent className="py-3 px-4 flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${s.dot} shrink-0`} />
                <div>
                  <p className="text-xl font-bold text-white">{count}</p>
                  <p className="text-xs text-slate-500">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
