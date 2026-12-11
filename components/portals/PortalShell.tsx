"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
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
  BookOpen,
  Search,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  | "subjects"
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
  subjects: BookOpen,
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
  /** Section label the item is grouped under in the sidebar. */
  group?: string;
}

interface PortalShellProps {
  role: "admin" | "teacher" | "student";
  portalTitle: string;
  userName?: string;
  userBadge?: string | null;
  navItems: PortalNavItem[];
  /** Raw value of the `sidebar_state` cookie ("true" | "false"), read on the server. */
  sidebarState?: string;
  children: React.ReactNode;
}

/** Below this width (tablet / small laptop) the sidebar defaults to icons. */
const AUTO_COLLAPSE_QUERY = "(min-width: 768px) and (max-width: 1279px)";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

function initials(name?: string) {
  if (!name) return "TBA";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function PortalShell({
  role,
  portalTitle,
  userName,
  userBadge,
  navItems,
  sidebarState,
  children,
}: PortalShellProps) {
  const hasPreference = sidebarState === "true" || sidebarState === "false";
  const [open, setOpen] = React.useState(
    hasPreference ? sidebarState === "true" : true
  );

  useIsomorphicLayoutEffect(() => {
    if (hasPreference) return;
    const mql = window.matchMedia(AUTO_COLLAPSE_QUERY);
    const sync = () => setOpen(!mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, [hasPreference]);

  const showStudentBottomBar = role === "student";

  return (
    <SidebarProvider open={open} onOpenChange={setOpen}>
      <PortalSidebar
        role={role}
        portalTitle={portalTitle}
        userName={userName}
        userBadge={userBadge}
        navItems={navItems}
      />
      <SidebarInset data-portal-main="true">
        <PortalTopBar role={role} portalTitle={portalTitle} navItems={navItems} />
        <div
          className={cn(
            "content-container flex-1 py-5 sm:py-7",
            showStudentBottomBar && "pb-24 md:pb-7"
          )}
        >
          {children}
        </div>
        {showStudentBottomBar && <StudentMobileTabBar navItems={navItems} />}
      </SidebarInset>
    </SidebarProvider>
  );
}

function useActiveHref(navItems: PortalNavItem[]) {
  const pathname = usePathname();
  return React.useMemo(() => {
    const exactMatch = navItems.find((item) => pathname === item.href);
    if (exactMatch) return exactMatch.href;
    const prefixMatches = navItems
      .filter((item) => !item.exact && pathname.startsWith(`${item.href}/`))
      .sort((a, b) => b.href.length - a.href.length);
    return prefixMatches[0]?.href ?? "";
  }, [pathname, navItems]);
}

function getSubPageLabel(pathname: string, activeHref: string): string | null {
  if (!activeHref || pathname === activeHref) return null;
  if (
    activeHref.endsWith("/students") &&
    !pathname.endsWith("/students/create")
  ) {
    return "Student Profile";
  }
  if (pathname.endsWith("/results/unlock")) {
    return "Unlock Report Card";
  }
  return null;
}

function PortalSidebar({
  role,
  portalTitle,
  userName,
  userBadge,
  navItems,
}: Omit<PortalShellProps, "children" | "sidebarState">) {
  const pathname = usePathname();
  const activeHref = useActiveHref(navItems);
  const { isMobile, setOpenMobile, state } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  React.useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  const groups = React.useMemo(() => {
    const map = new Map<string, PortalNavItem[]>();
    for (const item of navItems) {
      const key = item.group ?? "Navigation";
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return Array.from(map.entries());
  }, [navItems]);

  return (
    <Sidebar collapsible="icon" className="no-print border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="The Benedictine Academy">
              <Link href={`/${role}-portal/dashboard`}>
                <span className="relative flex size-8 shrink-0 overflow-hidden rounded-lg border border-sidebar-border bg-card shadow-xs">
                  <Image
                    src="/logo.jpg"
                    alt=""
                    fill
                    className="object-cover"
                    sizes="32px"
                  />
                </span>
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-sm font-semibold">
                    The Benedictine Academy
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {portalTitle}
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent aria-label={`${portalTitle} navigation`} role="navigation">
        {groups.map(([label, items]) => (
          <SidebarGroup key={label}>
            <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map((item) => {
                  const Icon = ICON_MAP[item.icon];
                  const isActive = activeHref === item.href;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.label}
                        className={cn(
                          "h-9 font-medium text-sidebar-foreground/80",
                          "data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:font-semibold data-[active=true]:shadow-xs",
                          "data-[active=true]:hover:bg-sidebar-primary data-[active=true]:hover:text-sidebar-primary-foreground"
                        )}
                      >
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                        >
                          <Icon aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarSeparator className="mx-0" />
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              tooltip={
                userName
                  ? `${userName}${userBadge ? ` · ${userBadge}` : ""}`
                  : "Account settings"
              }
            >
              <Link
                href={`/${role}-portal/settings`}
                aria-label="Account settings"
              >
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                    {initials(userName)}
                  </AvatarFallback>
                </Avatar>
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-sm font-semibold">
                    {userName ?? "Account"}
                  </span>
                  {userBadge && (
                    <span className="truncate text-xs text-muted-foreground">
                      {userBadge}
                    </span>
                  )}
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <LogoutButton
              role={role}
              collapsed={collapsed}
              className={cn(collapsed ? "size-8" : "h-9 px-2")}
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function PortalTopBar({
  role,
  portalTitle,
  navItems,
}: {
  role: "admin" | "teacher" | "student";
  portalTitle: string;
  navItems: PortalNavItem[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const activeHref = useActiveHref(navItems);
  const current = navItems.find((item) => item.href === activeHref);
  const subPageLabel = getSubPageLabel(pathname, activeHref);

  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const showQuickJump = role === "admin" || role === "teacher";

  React.useEffect(() => {
    if (!showQuickJump) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showQuickJump]);

  const filteredItems = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.group && item.group.toLowerCase().includes(q))
    );
  }, [navItems, query]);

  return (
    <>
      <header className="no-print sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <SidebarTrigger className="-ml-1.5 text-muted-foreground hover:text-foreground" />
        <Separator
          orientation="vertical"
          className="mr-1 data-[orientation=vertical]:h-5"
        />
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted-foreground">
            {current?.group ? `${portalTitle} · ${current.group}` : portalTitle}
          </p>
          <div className="flex items-center gap-1 truncate text-sm font-semibold leading-tight text-foreground sm:text-base">
            {subPageLabel && current ? (
              <>
                <Link
                  href={current.href}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {current.label}
                </Link>
                <ChevronRight
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="truncate">{subPageLabel}</span>
              </>
            ) : (
              <span className="truncate">{current?.label ?? portalTitle}</span>
            )}
          </div>
        </nav>

        {showQuickJump && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery("");
              setPaletteOpen(true);
            }}
            aria-label="Quick navigation search"
            className="hidden h-8 gap-2 px-2.5 text-xs text-muted-foreground sm:inline-flex"
          >
            <Search className="size-3.5" aria-hidden="true" />
            <span>Quick jump...</span>
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              Ctrl K
            </kbd>
          </Button>
        )}

        <ThemeToggle />
      </header>

      {showQuickJump && (
        <Dialog open={paletteOpen} onOpenChange={setPaletteOpen}>
          <DialogContent className="max-w-md p-0 overflow-hidden">
            <DialogHeader className="border-b border-border px-4 py-3 text-left">
              <DialogTitle className="text-sm font-semibold">
                Quick Portal Navigation
              </DialogTitle>
            </DialogHeader>
            <div className="p-3 space-y-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  autoFocus
                  type="search"
                  placeholder="Jump to a section (e.g. Bulk Results, Students)..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="max-h-72 space-y-1 overflow-y-auto">
                {filteredItems.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    No matching sections found.
                  </p>
                ) : (
                  filteredItems.map((item) => {
                    const Icon = ICON_MAP[item.icon];
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          setPaletteOpen(false);
                          router.push(item.href);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent"
                      >
                        <span className="flex items-center gap-2.5 font-medium text-foreground">
                          <Icon
                            className="size-4 text-primary"
                            aria-hidden="true"
                          />
                          {item.label}
                        </span>
                        {item.group && (
                          <span className="text-[11px] text-muted-foreground">
                            {item.group}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

function StudentMobileTabBar({ navItems }: { navItems: PortalNavItem[] }) {
  const activeHref = useActiveHref(navItems);

  return (
    <nav
      aria-label="Student quick navigation"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4">
        {navItems.slice(0, 4).map((item) => {
          const Icon = ICON_MAP[item.icon];
          const isActive = activeHref === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors",
                isActive
                  ? "font-semibold text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                  isActive && "bg-primary/15 text-primary"
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="truncate">{item.label.replace(/^My\s+/, "")}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
