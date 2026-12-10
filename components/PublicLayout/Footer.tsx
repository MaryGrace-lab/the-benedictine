// ──────────────────────────────────────────────
// Public Footer — Server Component
// Complete site navigation, admissions shortcuts, portals,
// legal links, and unified school contact info.
// ──────────────────────────────────────────────

import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  User,
  GraduationCap,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import { SCHOOL_INFO } from "@/lib/school-info";

const exploreLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/academics", label: "Academics" },
  { href: "/news", label: "News & Events" },
  { href: "/gallery", label: "Campus Gallery" },
  { href: "/e-learning", label: "E-Learning" },
  { href: "/FAQ", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

const admissionsLinks = [
  { href: "/admission", label: "Admissions Overview" },
  { href: "/admission/apply", label: "Apply Online" },
  { href: "/admission/track", label: "Track Application" },
];

const portalOptions = [
  { name: "Student Portal", href: "/student-portal/login", icon: GraduationCap },
  { name: "Teacher Portal", href: "/teacher-portal/login", icon: User },
  { name: "Admin Portal", href: "/admin-portal/login", icon: ShieldCheck },
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-hero pt-14 pb-[calc(6rem+env(safe-area-inset-bottom))] text-hero-foreground/80">
      <div className="content-container">
        <div className="mb-12 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Mission */}
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-3">
              <Image
                src="/logo.jpg"
                alt={`${SCHOOL_INFO.name} crest`}
                width={40}
                height={40}
                className="rounded-lg border border-white/15 bg-white p-0.5 shadow-sm"
              />
              <div>
                <span className="font-display block text-xl font-bold leading-tight text-hero-foreground">
                  {SCHOOL_INFO.name}
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-gold">
                  {SCHOOL_INFO.tagline}
                </span>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-hero-foreground/75">
              Empowering the next generation with values-based Catholic
              education, academic rigour, technical proficiency, and moral
              leadership in Benin City.
            </p>
            <p className="font-display text-sm italic text-brand-gold">
              &ldquo;{SCHOOL_INFO.motto}&rdquo;
            </p>
          </div>

          {/* Explore */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-hero-foreground">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-hero-foreground/75 transition-colors hover:text-brand-gold"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Admissions & Portals */}
          <div className="space-y-7 lg:col-span-2">
            <div>
              <h3 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-hero-foreground">
                Admissions
              </h3>
              <ul className="space-y-2.5 text-sm">
                {admissionsLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-hero-foreground/75 transition-colors hover:text-brand-gold"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-hero-foreground">
                Academic Portals
              </h3>
              <ul className="space-y-2.5 text-sm">
                {portalOptions.map((portal) => (
                  <li key={portal.name}>
                    <Link
                      href={portal.href}
                      className="flex items-center gap-2 text-hero-foreground/75 transition-colors hover:text-brand-gold"
                    >
                      <portal.icon
                        className="size-4 shrink-0 text-brand-gold"
                        aria-hidden="true"
                      />
                      {portal.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Contact & Hours */}
          <div className="space-y-6 lg:col-span-4">
            <div>
              <h3 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-hero-foreground">
                Contact Details
              </h3>
              <ul className="space-y-3 text-sm text-hero-foreground/80">
                <li className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-brand-gold"
                    aria-hidden="true"
                  />
                  <span>{SCHOOL_INFO.address.full}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone
                    className="size-4 shrink-0 text-brand-gold"
                    aria-hidden="true"
                  />
                  <a
                    href={SCHOOL_INFO.phone.href}
                    className="transition-colors hover:text-brand-gold"
                  >
                    {SCHOOL_INFO.phone.display}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail
                    className="size-4 shrink-0 text-brand-gold"
                    aria-hidden="true"
                  />
                  <a
                    href={SCHOOL_INFO.email.href}
                    className="break-all transition-colors hover:text-brand-gold"
                  >
                    {SCHOOL_INFO.email.display}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-hero-foreground">
                School Hours
              </h3>
              <div className="max-w-64 space-y-1.5 text-xs">
                {SCHOOL_INFO.hours.map((row) => (
                  <div
                    key={row.shortDays}
                    className={
                      "closed" in row && row.closed
                        ? "flex justify-between pt-0.5 font-semibold italic text-brand-gold"
                        : "flex justify-between border-b border-white/10 pb-1.5"
                    }
                  >
                    <span
                      className={
                        "closed" in row && row.closed
                          ? undefined
                          : "text-hero-foreground/75"
                      }
                    >
                      {row.shortDays}
                    </span>
                    <span
                      className={
                        "closed" in row && row.closed
                          ? undefined
                          : "tabular-nums text-hero-foreground"
                      }
                    >
                      {row.shortTime}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar — crisp readable contrast */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-hero-foreground/75 md:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <p>
              &copy; {new Date().getFullYear()} {SCHOOL_INFO.name}. All rights
              reserved.
            </p>
            <span className="hidden text-hero-foreground/30 sm:inline">·</span>
            <div className="flex items-center gap-4">
              <Link
                href="/privacy"
                className="transition-colors hover:text-brand-gold"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="transition-colors hover:text-brand-gold"
              >
                Terms of Use
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <p>
              Built by{" "}
              <a
                href="https://wa.me/2348109421176"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand-gold transition-colors hover:underline"
              >
                Mary Umoize
              </a>
            </p>
            <span className="text-hero-foreground/30">|</span>
            <a
              href="https://wa.me/2348109421176"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-hero-foreground"
            >
              <Phone className="size-3.5 text-brand-gold" aria-hidden="true" />
              <span>+234 810 942 1176</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
