"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Menu,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Users,
  UserPlus,
  Upload,
  FileSpreadsheet,
  FilePenLine,
  CalendarDays,
  GraduationCap,
  Settings,
  FileCheck2,
  UserCircle,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/portals/ThemeToggle";
import { LogoutButton } from "@/components/portals/LogoutButton";

export type PortalIconName =
  | "dashboard"
  | "students"
  | "add-student"
  | "upload"
  | "bulk-upload"
  | "edit-results"
  | "sessions"
  | "teachers"
  | "admissions"
  | "settings"
  | "results"
  | "profile";

const ICON_MAP: Record<PortalIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  students: Users,
  "add-student": UserPlus,
  upload: Upload,
  "bulk-upload": FileSpreadsheet,
  "edit-results": FilePenLine,
  sessions: CalendarDays,
  teachers: GraduationCap,
  admissions: ClipboardList,
  settings: Settings,
  results: FileCheck2,
  profile: UserCircle,
};

export interface PortalNavItem {
  href: string;
  label: string;
  icon: PortalIconName;
  exact?: boolean;
}

interface PortalShellProps {
  role: "admin" | "teacher" | "student";
  portalTitle: string;
  userName?: string;
  userBadge?: string | null;
  navItems: PortalNavItem[];
  children: React.ReactNode;
}

export function PortalShell({
  role,
  portalTitle,
  userName,
  userBadge,
  navItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Close mobile drawer automatically on route change
  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Exact-first matching so sibling routes like /students and /students/create never double-highlight
  const activeHref = React.useMemo(() => {
    const exactMatch = navItems.find((item) => pathname === item.href);
    if (exactMatch) return exactMatch.href;

    const prefixMatches = navItems
      .filter((item) => !item.exact && pathname.startsWith(`${item.href}/`))
      .sort((a, b) => b.href.length - a.href.length);

    return prefixMatches[0]?.href ?? "";
  }, [pathname, navItems]);

  const currentPageLabel = React.useMemo(() => {
    const match = navItems.find((item) => item.href === activeHref);
    return match?.label ?? portalTitle;
  }, [activeHref, navItems, portalTitle]);

  const renderNavLinks = (isCollapsed: boolean, onItemClick?: () => void) => (
    <nav aria-label={`${portalTitle} navigation`} className="flex-1 space-y-1 p-3 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const isActive = activeHref === item.href;

        const linkEl = (
          <Link
            key={item.href}
            href={item.href}
            onClick={onItemClick}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-xs font-semibold"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isCollapsed && "justify-center px-0"
            )}
          >
            <Icon
              className={cn(
                "h-[18px] w-[18px] shrink-0",
                isActive ? "text-sidebar-primary-foreground" : "text-muted-foreground group-hover:text-sidebar-accent-foreground"
              )}
              aria-hidden="true"
            />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );

        if (isCollapsed) {
          return (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          );
        }

        return linkEl;
      })}
    </nav>
  );

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {/* ── Desktop Collapsible Sidebar ── */}
        <aside
          className={cn(
            "no-print hidden md:flex flex-col fixed inset-y-0 left-0 z-30 border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200",
            collapsed ? "w-[72px]" : "w-64"
          )}
        >
          {/* Brand Header */}
          <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-3.5">
            <Link
              href={`/${role}-portal/dashboard`}
              className={cn(
                "flex items-center gap-2.5 min-w-0",
                collapsed && "mx-auto"
              )}
            >
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                <Image
                  src="/logo.jpg"
                  alt="The Benedictine Academy"
                  fill
                  className="object-cover"
                  sizes="36px"
                />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold leading-tight text-sidebar-foreground">
                    Benedictine
                  </p>
                  <p className="truncate text-[11px] font-medium text-muted-foreground">
                    {portalTitle}
                  </p>
                </div>
              )}
            </Link>

            {!collapsed && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}
          </div>

          {collapsed && (
            <div className="flex justify-center pt-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Nav Links */}
          {renderNavLinks(collapsed)}

          {/* Sidebar Footer */}
          <div className="mt-auto border-t border-sidebar-border p-3 space-y-2">
            {!collapsed && userName && (
              <div className="rounded-xl bg-sidebar-accent/70 px-3 py-2">
                <p className="truncate text-xs font-semibold text-sidebar-foreground">
                  {userName}
                </p>
                {userBadge && (
                  <p className="truncate text-[11px] text-muted-foreground mt-0.5">
                    {userBadge}
                  </p>
                )}
              </div>
            )}
            <LogoutButton role={role} collapsed={collapsed} />
          </div>
        </aside>

        {/* ── Main Content Shell (synced with desktop sidebar width) ── */}
        <div
          data-portal-main="true"
          className={cn(
            "flex flex-1 flex-col min-w-0 transition-[padding] duration-200",
            collapsed ? "md:pl-[72px]" : "md:pl-64"
          )}
        >
          {/* Sticky Top Bar (Mobile Drawer Trigger + Page Context + Theme Toggle) */}
          <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/85 backdrop-blur-md px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile Sheet Drawer */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="md:hidden h-9 w-9 shrink-0 rounded-xl"
                    aria-label="Open navigation menu"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="p-0 flex flex-col">
                  <SheetHeader className="border-b border-sidebar-border p-4 text-left">
                    <div className="flex items-center gap-3 pr-6">
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-border bg-card">
                        <Image
                          src="/logo.jpg"
                          alt="The Benedictine Academy"
                          fill
                          className="object-cover"
                          sizes="36px"
                        />
                      </div>
                      <div className="min-w-0">
                        <SheetTitle className="truncate text-sm font-bold">
                          The Benedictine Academy
                        </SheetTitle>
                        <p className="truncate text-xs text-muted-foreground">
                          {portalTitle}
                        </p>
                      </div>
                    </div>
                  </SheetHeader>

                  {renderNavLinks(false, () => setMobileOpen(false))}

                  <Separator />
                  <div className="p-3 space-y-2">
                    {userName && (
                      <div className="rounded-xl bg-sidebar-accent/70 px-3 py-2">
                        <p className="truncate text-xs font-semibold text-sidebar-foreground">
                          {userName}
                        </p>
                        {userBadge && (
                          <p className="truncate text-[11px] text-muted-foreground">
                            {userBadge}
                          </p>
                        )}
                      </div>
                    )}
                    <LogoutButton role={role} />
                  </div>
                </SheetContent>
              </Sheet>

              <div className="min-w-0">
                <p className="truncate text-sm sm:text-base font-bold text-foreground leading-tight">
                  {currentPageLabel}
                </p>
                {userBadge && (
                  <p className="hidden sm:block truncate text-xs text-muted-foreground">
                    {userName ? `${userName} · ${userBadge}` : userBadge}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ThemeToggle />
            </div>
          </header>

          {/* Main Page Content */}
          <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
