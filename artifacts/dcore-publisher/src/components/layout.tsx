import React from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Upload,
  FolderKanban,
  CalendarDays,
  LayoutTemplate,
  KanbanSquare,
  Menu,
  Users,
  MapPin,
  FileText,
  Megaphone,
  Palette,
  Calculator,
  ShieldCheck,
  FolderOpen,
  Clock,
  Globe,
  Layers,
  BookOpen,
  Zap,
  Mail,
  Rocket,
  Share2,
  ScrollText,
  BrainCircuit,
  ClipboardCheck,
  Briefcase,
  TrendingUp,
  Files,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { DcoreLogo } from "@/components/dcore-logo";

const NAV_GROUPS = [
  {
    label: "Command Centre",
    items: [
      { href: "/", label: "Master Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Content & Publishing",
    items: [
      { href: "/upload",       label: "New Project",      icon: Upload         },
      { href: "/projects",     label: "Project Library",  icon: FolderKanban   },
      { href: "/calendar",     label: "Content Calendar", icon: CalendarDays   },
      { href: "/templates",    label: "Templates",        icon: LayoutTemplate },
      { href: "/status-board", label: "Status Board",     icon: KanbanSquare   },
      { href: "/ai-hub",       label: "AI Content Hub",   icon: BrainCircuit   },
    ],
  },
  {
    label: "Lead Engine",
    items: [
      { href: "/planning-leads", label: "Planning Leads",  icon: MapPin    },
      { href: "/contacts",       label: "Contacts & CRM",  icon: Users     },
      { href: "/lead-intake",    label: "Lead Intake",     icon: Globe     },
      { href: "/website-bridge", label: "Website Bridge",  icon: Share2    },
    ],
  },
  {
    label: "Quotes & Docs",
    items: [
      { href: "/estimator",  label: "Estimator",          icon: Calculator },
      { href: "/letters",    label: "Letter Generator",   icon: FileText   },
      { href: "/documents",  label: "Documents Control",  icon: Files      },
    ],
  },
  {
    label: "Campaigns & Ads",
    items: [
      { href: "/campaigns",    label: "Email Campaigns",  icon: Megaphone  },
      { href: "/ads-planner",  label: "Paid Ads Planner", icon: TrendingUp },
    ],
  },
  {
    label: "Opportunities",
    items: [
      { href: "/jobs", label: "Jobs & Opportunities", icon: Briefcase },
    ],
  },
  {
    label: "Connections",
    items: [
      { href: "/quick-setup",      label: "Quick Setup",         icon: Rocket       },
      { href: "/meta-connect",     label: "Meta Connect",        icon: Share2       },
      { href: "/google-drive",     label: "Google Drive",        icon: FolderOpen   },
      { href: "/integration-auth", label: "Integrations & Auth", icon: ShieldCheck  },
      { href: "/ecosystem",        label: "Ecosystem Hub",       icon: Layers       },
      { href: "/ecosystem-audit",  label: "Ecosystem Audit",     icon: ClipboardCheck },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/brand-assets",      label: "Brand Assets",      icon: Palette    },
      { href: "/smtp-settings",     label: "SMTP Email",        icon: Mail       },
      { href: "/scheduler",         label: "Scheduler",         icon: Clock      },
      { href: "/setup-guide",       label: "Setup Guide",       icon: BookOpen   },
      { href: "/deployment-status", label: "Deployment Status", icon: Zap        },
      { href: "/project-log",       label: "Project Log",       icon: ScrollText },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap(g => g.items);

const PAGE_LABELS: Record<string, string> = {
  "/":                 "Master Dashboard",
  "/upload":           "New Project",
  "/projects":         "Project Library",
  "/calendar":         "Content Calendar",
  "/templates":        "Templates",
  "/status-board":     "Status Board",
  "/ai-hub":           "AI Content Hub",
  "/planning-leads":   "Planning Leads",
  "/contacts":         "Contacts & CRM",
  "/lead-intake":      "Lead Intake",
  "/website-bridge":   "Website Bridge",
  "/estimator":        "Estimator",
  "/letters":          "Letter Generator",
  "/documents":        "Documents Control",
  "/campaigns":        "Email Campaigns",
  "/ads-planner":      "Paid Ads Planner",
  "/jobs":             "Jobs & Opportunities",
  "/quick-setup":      "Quick Setup",
  "/meta-connect":     "Meta Connect",
  "/google-drive":     "Google Drive",
  "/integration-auth": "Integrations & Auth",
  "/ecosystem":        "Ecosystem Hub",
  "/ecosystem-audit":  "Ecosystem Audit",
  "/brand-assets":     "Brand Assets",
  "/smtp-settings":    "SMTP Email",
  "/scheduler":        "Scheduler",
  "/setup-guide":      "Setup Guide",
  "/deployment-status":"Deployment Status",
  "/project-log":      "Project Log",
};

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const currentLabel =
    PAGE_LABELS[location] ??
    ALL_ITEMS.find(i => i.href !== "/" && location.startsWith(i.href))?.label ??
    "Dashboard";

  const NavContent = () => (
    <div className="flex flex-col h-full bg-[#0a1628] text-white">
      {/* Logo header */}
      <div className="px-5 pt-5 pb-4 border-b border-[#0f1f3d]">
        <Link href="/">
          <DcoreLogo variant="compact" className="w-full cursor-pointer" />
        </Link>
        <p className="text-center text-[9px] text-[#c9a84c] font-semibold uppercase tracking-[0.25em] mt-2 opacity-70">
          Mega Command Platform
        </p>
      </div>

      {/* Nav groups */}
      <div className="flex-1 py-4 px-3 space-y-4 overflow-y-auto">
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest px-3 mb-1">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  location === item.href ||
                  (item.href !== "/" && location.startsWith(item.href));
                return (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-all duration-200 ${
                        isActive
                          ? "bg-[#c9a84c]/15 text-[#c9a84c] font-medium border border-[#c9a84c]/25"
                          : "text-slate-400 hover:text-white hover:bg-[#0f1f3d]"
                      }`}
                    >
                      <item.icon
                        className={`w-4 h-4 shrink-0 ${isActive ? "text-[#c9a84c]" : "text-slate-500"}`}
                      />
                      <span className="text-sm">{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-4 pb-4 pt-3 border-t border-[#0f1f3d]">
        <p className="text-[10px] text-slate-600 leading-relaxed">
          D-Core Construction Ltd<br />
          <span className="text-slate-700">07538 001562</span>
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-[#0a1628] overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-60 flex-col fixed inset-y-0 left-0 border-r border-[#0f1f3d] z-20">
        <NavContent />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:pl-60 h-full relative">
        <header className="h-16 flex items-center justify-between px-4 sm:px-6 bg-[#0a1628] border-b border-[#0f1f3d] sticky top-0 z-10">
          <div className="flex items-center gap-3">
            {/* Mobile menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden text-slate-300 hover:text-white hover:bg-[#0f1f3d]"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-60 p-0 bg-[#0a1628] border-r-[#0f1f3d]">
                <NavContent />
              </SheetContent>
            </Sheet>
            <h2 className="text-lg font-semibold text-white tracking-wide">
              {currentLabel}
            </h2>
          </div>
          <div>
            <Link href="/upload">
              <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white shadow-md shadow-[#f97316]/20">
                <Upload className="w-4 h-4 mr-2" />
                New Project
              </Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#0a1628]">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
