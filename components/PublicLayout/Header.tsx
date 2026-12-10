"use client";

// ──────────────────────────────────────────────
// Public Header — Client Component
// Editorial brand lockup, streamlined lg+ navigation with
// desktop hover-open & non-modal dropdowns (zero scrollbar jump),
// theme toggle, and Check Result CTA.
// ──────────────────────────────────────────────

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  GraduationCap,
  User,
  ShieldCheck,
  Newspaper,
  ImageIcon,
  HelpCircle,
  MonitorPlay,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/portals/ThemeToggle";
import { SCHOOL_INFO } from "@/lib/school-info";

interface HeaderProps {
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (value: boolean) => void;
}

const primaryLinks = [
  { href: "/", label: "Home", exact: true },
  { href: "/about", label: "About" },
  { href: "/academics", label: "Academics" },
  { href: "/admission", label: "Admission" },
  { href: "/contact", label: "Contact" },
];

const campusLifeLinks = [
  { href: "/news", label: "News & Events", icon: Newspaper },
  { href: "/gallery", label: "Campus Gallery", icon: ImageIcon },
  { href: "/e-learning", label: "E-Learning", icon: MonitorPlay },
  { href: "/FAQ", label: "FAQ", icon: HelpCircle },
];

const portalOptions = [
  { name: "Student Portal", href: "/student-portal/login", icon: GraduationCap },
  { name: "Teacher Portal", href: "/teacher-portal/login", icon: User },
  { name: "Admin Portal", href: "/admin-portal/login", icon: ShieldCheck },
];

/**
 * Non-modal navbar dropdown that opens on desktop hover (mouse/pen) AND supports
 * click/keyboard without locking body scroll or hiding the page scrollbar.
 */
function HoverNavDropdown({
  label,
  active = false,
  children,
}: {
  label: string;
  active?: boolean;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const closeTimerRef = React.useRef<number | null>(null);
  const closedByHoverRef = React.useRef(false);

  const clearTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  React.useEffect(() => () => clearTimer(), []);

  const handlePointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    clearTimer();
    closedByHoverRef.current = false;
    setOpen(true);
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    clearTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closedByHoverRef.current = true;
      setOpen(false);
    }, 120);
  };

  return (
    <div
      className="relative"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className={cn(
              "group h-auto gap-1 px-3 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-accent hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground",
              active ? "bg-primary/10 text-primary" : "text-muted-foreground"
            )}
          >
            {label}
            <ChevronDown
              className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={6}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onCloseAutoFocus={(e) => {
            if (closedByHoverRef.current) {
              e.preventDefault();
              closedByHoverRef.current = false;
            }
          }}
          className="w-52"
        >
          {children(() => {
            clearTimer();
            setOpen(false);
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function Header({
  isMobileMenuOpen,
  setIsMobileMenuOpen,
}: HeaderProps) {
  const pathname = usePathname();

  const isLinkActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isCampusLifeActive = campusLifeLinks.some((item) =>
    isLinkActive(item.href)
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center border-b border-border/80 bg-background/90 backdrop-blur-md md:h-20">
      <div className="content-container flex items-center justify-between gap-3">
        {/* Brand Lockup */}
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:gap-3"
        >
          <div className="relative size-9 shrink-0 overflow-hidden rounded-lg border border-border bg-card shadow-xs md:size-11">
            <Image
              src="/logo.jpg"
              alt={`${SCHOOL_INFO.name} crest`}
              fill
              sizes="(max-width: 768px) 36px, 44px"
              className="object-cover"
              priority
            />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="font-display truncate text-base font-bold leading-tight tracking-tight text-foreground sm:text-xl md:text-2xl">
              {SCHOOL_INFO.name}
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:block">
              {SCHOOL_INFO.subMotto}
            </span>
          </div>
        </Link>

        {/* Desktop Navigation — fits cleanly from lg (1024px) */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-0.5 lg:flex"
        >
          {primaryLinks.map((link) => {
            const active = isLinkActive(link.href, link.exact);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wider outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  active
                    ? "bg-primary/10 text-primary after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-brand-gold"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            );
          })}

          {/* Campus Life Hover/Click Dropdown */}
          <HoverNavDropdown label="Campus Life" active={isCampusLifeActive}>
            {(close) =>
              campusLifeLinks.map((item) => {
                const active = isLinkActive(item.href);
                return (
                  <DropdownMenuItem key={item.href} asChild>
                    <Link
                      href={item.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        active && "bg-primary/10 font-semibold text-primary"
                      )}
                    >
                      <item.icon
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                );
              })
            }
          </HoverNavDropdown>

          {/* Login Portals Hover/Click Dropdown */}
          <HoverNavDropdown label="Portals">
            {(close) =>
              portalOptions.map((option) => (
                <DropdownMenuItem key={option.name} asChild>
                  <Link href={option.href} onClick={close}>
                    <option.icon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    {option.name}
                  </Link>
                </DropdownMenuItem>
              ))
            }
          </HoverNavDropdown>
        </nav>

        {/* Right Actions: Theme, CTA, Mobile Sheet Trigger */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Button
            asChild
            size="sm"
            className="hidden h-9 rounded-full px-4 font-semibold shadow-xs sm:inline-flex"
          >
            <Link href="/student-portal/login">Check Result</Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="size-11 lg:hidden"
            aria-label={
              isMobileMenuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
