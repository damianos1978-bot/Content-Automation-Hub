import React from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Upload, 
  FolderKanban, 
  CalendarDays, 
  LayoutTemplate, 
  Blocks, 
  KanbanSquare,
  Menu,
  Building2
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "New Project", icon: Upload },
  { href: "/projects", label: "Project Library", icon: FolderKanban },
  { href: "/calendar", label: "Content Calendar", icon: CalendarDays },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/integrations", label: "Integrations", icon: Blocks },
  { href: "/status-board", label: "Status Board", icon: KanbanSquare },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const NavContent = () => (
    <div className="flex flex-col h-full bg-[#0a1628] text-white">
      <div className="p-6 flex items-center gap-3 border-b border-[#0f1f3d]">
        <div className="bg-[#f97316] p-2 rounded-lg">
          <Building2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-lg leading-tight tracking-tight">D-CORE</h1>
          <p className="text-xs text-[#f97316] font-medium uppercase tracking-wider">Auto Publisher</p>
        </div>
      </div>
      <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href}>
              <div className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-all duration-200 ${isActive ? "bg-[#f97316] text-white font-medium shadow-md shadow-[#f97316]/20" : "text-slate-400 hover:text-white hover:bg-[#0f1f3d]"}`}>
                <item.icon className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="p-4 border-t border-[#0f1f3d] text-xs text-slate-500">
        <p>D-Core Construction Ltd</p>
        <p>07538 001562</p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-[#0a1628] overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-64 flex-col fixed inset-y-0 left-0 border-r border-[#0f1f3d] z-20">
        <NavContent />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:pl-64 h-full relative">
        <header className="h-16 flex items-center justify-between px-4 sm:px-6 bg-[#0a1628] border-b border-[#0f1f3d] sticky top-0 z-10">
          <div className="flex items-center">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden mr-2 text-slate-300 hover:text-white hover:bg-[#0f1f3d]">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 bg-[#0a1628] border-r-[#0f1f3d]">
                <NavContent />
              </SheetContent>
            </Sheet>
            <h2 className="text-lg font-semibold text-white capitalize tracking-wide">
              {navItems.find(i => i.href === location)?.label || "Dashboard"}
            </h2>
          </div>
          <div>
            <Link href="/upload">
              <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white">
                <Upload className="w-4 h-4 mr-2" />
                New Project
              </Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#0a1628]">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
