"use client";

// ──────────────────────────────────────────────
// Public Header — Client Component
// Brand, primary navigation, portal login menu,
// theme toggle and the "Check Result" CTA.
// ──────────────────────────────────────────────
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChevronDown, GraduationCap, User, ShieldCheck,
  Home, Info, BookOpen, UserPlus, Phone, HelpCircle,
  Newspaper, ImageIcon, X, Menu,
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

interface HeaderProps {
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (value: boolean) => void;
}

const navLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/about", label: "About", icon: Info },
  { href: "/academics", label: "Academics", icon: BookOpen },
  { href: "/admission", label: "Admission", icon: UserPlus },
  { href: "/contact", label: "Contact", icon: Phone },
  { href: "/FAQ", label: "FAQ", icon: HelpCircle },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/gallery", label: "Gallery", icon: ImageIcon },
];

const portalOptions = [
  { name: "Admin Portal", href: "/admin-portal/login", icon: ShieldCheck },
  { name: "Teacher Portal", href: "/teacher-portal/login", icon: User },
  { name: "Student Portal", href: "/student-portal/login", icon: GraduationCap },
];

export default function Header({ isMobileMenuOpen, setIsMobileMenuOpen }: HeaderProps) {
  const pathname = usePathname();

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center border-b border-border bg-background/90 backdrop-blur-md md:h-20">
      <div className="content-container flex max-w-[96rem] items-center justify-between gap-3">
        {/* Brand */}
        <Link
          href="/"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:gap-3"
        >
          <div className="relative size-9 shrink-0 md:size-12">
            <Image
              src="/logo.jpg"
              alt="The Benedictine Academy Logo"
              fill
              sizes="(max-width: 768px) 36px, 48px"
              className="rounded-lg border border-border object-cover"
              priority
            />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[13px] font-bold leading-tight text-foreground sm:text-base md:text-xl xl:text-lg 2xl:text-xl">
              The Benedictine Academy
            </span>
            <span className="hidden text-[9px] font-bold uppercase tracking-widest text-muted-foreground sm:block md:text-xs">
              Excellence &amp; Character
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-[11px] font-bold uppercase tracking-wider outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-primary"
                )}
              >
                {link.label}
              </Link>
            );
          })}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="group h-auto gap-1 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-primary data-[state=open]:bg-accent data-[state=open]:text-primary"
              >
                Login Portal
                <ChevronDown className="size-3 transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {portalOptions.map((option) => (
                <DropdownMenuItem key={option.name} asChild>
                  <Link href={option.href}>
                    <option.icon className="size-4 text-primary" aria-hidden="true" />
                    {option.name}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        {/* Right side: theme, CTA, mobile toggle */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Button asChild className="hidden rounded-full px-5 font-bold shadow-sm md:inline-flex">
            <Link href="/student-portal/login">Check Result</Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="size-11 xl:hidden"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
