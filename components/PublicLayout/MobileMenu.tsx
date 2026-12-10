"use client";

// ──────────────────────────────────────────────
// Mobile Menu — Client Component
// Slide-in navigation for mobile devices.
// ──────────────────────────────────────────────

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown, GraduationCap, ShieldCheck, User,
  Home, Info, BookOpen, UserPlus, Phone, HelpCircle,
  Newspaper, ImageIcon, LockKeyhole,
} from "lucide-react";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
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
  { name: "Admin Portal", href: "/admin-portal/login", icon: ShieldCheck, color: "text-destructive" },
  { name: "Teacher Portal", href: "/teacher-portal/login", icon: User, color: "text-success" },
  { name: "Student Portal", href: "/student-portal/login", icon: GraduationCap, color: "text-blue-600" },
];

export default function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const pathname = usePathname();
  const [isPortalDropdownOpen, setIsPortalDropdownOpen] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="xl:hidden fixed inset-0 z-40 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Menu Panel */}
      <div className="absolute top-[72px] inset-x-4 max-h-[85vh] bg-card rounded-3xl shadow-2xl border border-border overflow-hidden flex flex-col animate-in slide-in-from-top-4 duration-300">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Navigation Grid */}
          <div className="grid grid-cols-2 gap-2 mb-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all ${
                  pathname === link.href
                    ? "bg-primary/10 border-primary/30 text-primary shadow-sm"
                    : "bg-muted/50 border-transparent text-muted-foreground active:bg-muted"
                }`}
              >
                <link.icon
                  className={`w-5 h-5 ${
                    pathname === link.href ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  {link.label}
                </span>
              </Link>
            ))}
          </div>

          {/* Check Result – new CTA */}
          <div className="mb-4">
            <Button asChild size="lg" className="w-full rounded-2xl font-bold">
              <Link href="/student-portal/login" onClick={onClose}>
                Check Result
              </Link>
            </Button>
          </div>

          {/* Portal Dropdown */}
          <div className="space-y-2">
            <Button
              variant="outline"
              onClick={() => setIsPortalDropdownOpen(!isPortalDropdownOpen)}
              aria-expanded={isPortalDropdownOpen}
              className="h-auto w-full justify-between rounded-2xl bg-muted p-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-card flex items-center justify-center shadow-sm">
                  <LockKeyhole className="w-5 h-5 text-primary" />
                </div>
                <span className="text-sm font-bold text-foreground/80">Login Portal</span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${
                  isPortalDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </Button>

            {isPortalDropdownOpen && (
              <div className="ml-4 space-y-2 animate-in slide-in-from-top-2 duration-200">
                {portalOptions.map((option) => (
                  <Link
                    key={option.name}
                    href={option.href}
                    onClick={onClose}
                    className="flex items-center justify-between p-3 bg-card rounded-xl border border-border active:bg-muted transition-all hover:border-primary/30"
                  >
                    <div className="flex items-center gap-3">
                      <option.icon className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium text-muted-foreground">
                        {option.name}
                      </span>
                    </div>
                    <ChevronDown className="w-3 h-3 text-muted-foreground -rotate-90" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Tagline */}
        <div className="p-4 bg-muted border-t border-border text-center">
          <p className="text-[11px] text-muted-foreground font-medium italic">
            Learning in Wisdom
          </p>
        </div>
      </div>
    </div>
  );
}