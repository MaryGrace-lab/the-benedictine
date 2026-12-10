"use client";

// ──────────────────────────────────────────────
// Public Mobile Menu — Radix Sheet Drawer
// Accessible slide-over navigation for < lg viewports.
// ──────────────────────────────────────────────

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  ShieldCheck,
  User,
  Home,
  Info,
  BookOpen,
  UserPlus,
  Phone,
  HelpCircle,
  Newspaper,
  ImageIcon,
  MonitorPlay,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { SCHOOL_INFO } from "@/lib/school-info";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const primaryLinks = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/about", label: "About", icon: Info },
  { href: "/academics", label: "Academics", icon: BookOpen },
  { href: "/admission", label: "Admission", icon: UserPlus },
  { href: "/contact", label: "Contact", icon: Phone },
];

const campusLinks = [
  { href: "/news", label: "News & Events", icon: Newspaper },
  { href: "/gallery", label: "Gallery", icon: ImageIcon },
  { href: "/e-learning", label: "E-Learning", icon: MonitorPlay },
  { href: "/FAQ", label: "FAQ", icon: HelpCircle },
];

const portalOptions = [
  { name: "Student Portal", href: "/student-portal/login", icon: GraduationCap },
  { name: "Teacher Portal", href: "/teacher-portal/login", icon: User },
  { name: "Admin Portal", href: "/admin-portal/login", icon: ShieldCheck },
];

export default function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const pathname = usePathname();

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="flex w-[88vw] max-w-sm flex-col p-0">
        <SheetHeader className="border-b border-border px-5 py-4 text-left">
          <div className="flex items-center gap-3">
            <div className="relative size-9 shrink-0 overflow-hidden rounded-lg border border-border bg-card">
              <Image
                src="/logo.jpg"
                alt=""
                fill
                sizes="36px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <SheetTitle className="font-display truncate text-lg font-bold text-foreground">
                {SCHOOL_INFO.name}
              </SheetTitle>
              <SheetDescription className="text-[11px] uppercase tracking-widest">
                {SCHOOL_INFO.motto}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <nav
          aria-label="Mobile navigation"
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          {/* Quick CTAs */}
          <div className="grid grid-cols-2 gap-2.5">
            <Button asChild className="h-11 rounded-xl font-semibold">
              <Link href="/student-portal/login" onClick={onClose}>
                Check Result
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-xl font-semibold">
              <Link href="/admission/apply" onClick={onClose}>
                Apply Now
              </Link>
            </Button>
          </div>

          {/* Primary Navigation */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Explore
            </p>
            <ul className="space-y-1">
              {primaryLinks.map((link) => {
                const active = isActive(link.href, link.exact);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 font-semibold text-primary"
                          : "text-foreground/85 hover:bg-muted"
                      )}
                    >
                      <link.icon
                        className={cn(
                          "size-4 shrink-0",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                        aria-hidden="true"
                      />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <Separator />

          {/* Campus Life */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Campus Life
            </p>
            <div className="grid grid-cols-2 gap-2">
              {campusLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-muted/40 text-foreground/85 hover:bg-muted"
                    )}
                  >
                    <link.icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate">{link.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Login Portals */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Academic Portals
            </p>
            <ul className="space-y-1.5">
              {portalOptions.map((option) => (
                <li key={option.name}>
                  <Link
                    href={option.href}
                    onClick={onClose}
                    className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-muted/50"
                  >
                    <span className="flex items-center gap-3">
                      <option.icon className="size-4 text-primary" aria-hidden="true" />
                      {option.name}
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="border-t border-border bg-muted/50 px-5 py-3 text-center">
          <p className="text-xs font-medium italic text-muted-foreground">
            {SCHOOL_INFO.tagline} · {SCHOOL_INFO.motto}
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
