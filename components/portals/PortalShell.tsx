"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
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
  const [open, setOpen] = React.useState(hasPreference ? sidebarState === "true" : true);

  // With no saved preference, follow the viewport: icons on tablet/small laptop,
  // expanded on wide desktops. Runs before paint to avoid a visible jump.
  useIsomorphicLayoutEffect(() => {
    if (hasPreference) return;
    const mql = window.matchMedia(AUTO_COLLAPSE_QUERY);
    const sync = () => setOpen(!mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, [hasPreference]);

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
        <PortalTopBar portalTitle={portalTitle} navItems={navItems} />
        <div className="content-container flex-1 py-5 sm:py-7">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function useActiveHref(navItems: PortalNavItem[]) {
  const pathname = usePathname();
  // Exact-first matching so sibling routes like /students and /students/create never double-highlight
  return React.useMemo(() => {
    const exactMatch = navItems.find((item) => pathname === item.href);
    if (exactMatch) return exactMatch.href;
    const prefixMatches = navItems
      .filter((item) => !item.exact && pathname.startsWith(`${item.href}/`))
      .sort((a, b) => b.href.length - a.href.length);
    return prefixMatches[0]?.href ?? "";
  }, [pathname, navItems]);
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

  // Close the mobile sheet after navigating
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
                  <span className="truncate text-sm font-semibold">The Benedictine Academy</span>
                  <span className="truncate text-xs text-muted-foreground">{portalTitle}</span>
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
                        <Link href={item.href} aria-current={isActive ? "page" : undefined}>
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
              tooltip={userName ? `${userName}${userBadge ? ` · ${userBadge}` : ""}` : "Account settings"}
            >
              <Link href={`/${role}-portal/settings`} aria-label="Account settings">
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                    {initials(userName)}
                  </AvatarFallback>
                </Avatar>
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-sm font-semibold">{userName ?? "Account"}</span>
                  {userBadge && (
                    <span className="truncate text-xs text-muted-foreground">{userBadge}</span>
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
  portalTitle,
  navItems,
}: {
  portalTitle: string;
  navItems: PortalNavItem[];
}) {
  const activeHref = useActiveHref(navItems);
  const current = navItems.find((item) => item.href === activeHref);

  return (
    <header className="no-print sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <SidebarTrigger className="-ml-1.5 text-muted-foreground hover:text-foreground" />
      <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-5" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-muted-foreground">
          {current?.group ? `${portalTitle} · ${current.group}` : portalTitle}
        </p>
        <p className="truncate text-sm font-semibold leading-tight text-foreground sm:text-base">
          {current?.label ?? portalTitle}
        </p>
      </div>
      <ThemeToggle />
    </header>
  );
}
