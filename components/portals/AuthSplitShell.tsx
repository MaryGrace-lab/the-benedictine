"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Shield,
  type LucideIcon,
} from "lucide-react";
import InstallPrompt from "@/components/ui/InstallPrompt";
import { ThemeToggle } from "@/components/portals/ThemeToggle";
import { SCHOOL_INFO } from "@/lib/school-info";
import { cn } from "@/lib/utils";

export type AuthPortalRole = "student" | "teacher" | "admin";

interface PortalTab {
  role: AuthPortalRole;
  label: string;
  href: string;
  icon: LucideIcon;
}

const PORTAL_TABS: PortalTab[] = [
  {
    role: "student",
    label: "Student",
    href: "/student-portal/login",
    icon: BookOpen,
  },
  {
    role: "teacher",
    label: "Teacher",
    href: "/teacher-portal/login",
    icon: GraduationCap,
  },
  {
    role: "admin",
    label: "Admin",
    href: "/admin-portal/login",
    icon: Shield,
  },
];

interface AuthSplitShellProps {
  activeRole: AuthPortalRole;
  eyebrow: string;
  eyebrowIcon: LucideIcon;
  titlePrefix: string;
  titleAccent: string;
  subtitle: string;
  heroImage: string;
  heroImageAlt: string;
  editorialHeading: string;
  editorialSubcopy: string;
  footerNote?: React.ReactNode;
  children: React.ReactNode;
}

export function AuthSplitShell({
  activeRole,
  eyebrow,
  eyebrowIcon: EyebrowIcon,
  titlePrefix,
  titleAccent,
  subtitle,
  heroImage,
  heroImageAlt,
  editorialHeading,
  editorialSubcopy,
  footerNote,
  children,
}: AuthSplitShellProps) {
  return (
    <div className="grid min-h-svh w-full bg-background lg:grid-cols-12">
      {/* ── Left Column: Editorial Campus Brand Panel (Desktop) ── */}
      <aside className="relative hidden overflow-hidden bg-hero text-hero-foreground lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:col-span-6">
        {/* Curated Campus Photography + Deep Espresso Atmospheric Scrim */}
        <Image
          src={heroImage}
          alt={heroImageAlt}
          fill
          priority
          sizes="(min-width: 1280px) 50vw, 42vw"
          className="object-cover object-center brightness-[0.82] dark:brightness-[0.68]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-hero via-hero/75 to-hero/40"
        />
        {/* Subtle Editorial Gold Hairline Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 rounded-2xl border border-brand-gold/25"
        />

        {/* Top Crest & Institutional Wordmark */}
        <div className="relative z-10 p-10 xl:p-12">
          <Link
            href="/"
            className="group inline-flex items-center gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/70 rounded-xl"
          >
            <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-brand-gold/45 bg-card shadow-md">
              <Image
                src="/logo.jpg"
                alt={`${SCHOOL_INFO.name} Crest`}
                fill
                priority
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-gold">
                {SCHOOL_INFO.tagline}
              </p>
              <p className="font-display text-xl font-semibold tracking-tight text-hero-foreground transition-opacity group-hover:opacity-90">
                {SCHOOL_INFO.name}
              </p>
            </div>
          </Link>
        </div>

        {/* Bottom Editorial Statement & School Provenance */}
        <div className="relative z-10 space-y-6 p-10 xl:p-12">
          <div className="h-px w-12 bg-brand-gold/70" aria-hidden="true" />
          <div className="max-w-md space-y-3">
            <p className="font-display text-3xl font-semibold leading-[1.15] tracking-tight text-hero-foreground xl:text-4xl">
              {editorialHeading}
            </p>
            <p className="text-sm leading-relaxed text-hero-foreground/80">
              {editorialSubcopy}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-hero-foreground/15 pt-5 text-xs text-hero-foreground/70">
            <span className="font-medium text-brand-gold">
              Motto: {SCHOOL_INFO.motto}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {SCHOOL_INFO.address.city}, {SCHOOL_INFO.address.state}
            </span>
            <span aria-hidden="true">·</span>
            <span>Est. 2017</span>
          </div>
        </div>
      </aside>

      {/* ── Right Column: Calm Authentication Stage ── */}
      <div className="flex min-h-svh flex-col bg-background lg:col-span-7 xl:col-span-6">
        {/* Top Utility Bar */}
        <header className="flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle />
        </header>

        {/* Centered Form Column */}
        <main className="flex flex-1 flex-col items-center justify-center px-5 pt-2 pb-10 sm:px-8">
          <div className="w-full max-w-[410px] space-y-6">
            {/* Compact Brand Header on Mobile & Tablet (< lg) */}
            <div className="flex items-center gap-3 lg:hidden">
              <div className="relative size-11 shrink-0 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                <Image
                  src="/logo.jpg"
                  alt={`${SCHOOL_INFO.name} Logo`}
                  fill
                  priority
                  sizes="44px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
                  {SCHOOL_INFO.tagline}
                </p>
                <p className="font-display truncate text-lg font-bold leading-tight text-foreground">
                  {SCHOOL_INFO.name}
                </p>
              </div>
            </div>

            {/* Subtle 3-Way Portal Switcher */}
            <nav
              aria-label="Portal sign-in switcher"
              className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/60 p-1"
            >
              {PORTAL_TABS.map(({ role, label, href, icon: Icon }) => {
                const isActive = role === activeRole;
                return (
                  <Link
                    key={role}
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "bg-card text-foreground shadow-xs ring-1 ring-border/70"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-3.5 shrink-0",
                        isActive ? "text-primary" : "opacity-75"
                      )}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Editorial Heading */}
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <EyebrowIcon className="size-3.5" aria-hidden="true" />
                {eyebrow}
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight leading-[1.1] text-foreground sm:text-[2.2rem]">
                {titlePrefix}{" "}
                <span className="italic font-medium text-primary">
                  {titleAccent}
                </span>
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            </div>

            {/* Form Surface */}
            <div className="rounded-2xl border border-border/85 bg-card p-6 shadow-card sm:p-7">
              {children}
            </div>

            {/* Optional Contextual Footer Note */}
            {footerNote && (
              <div className="text-center text-xs text-muted-foreground">
                {footerNote}
              </div>
            )}

            {/* In-Flow PWA Install Prompt */}
            <InstallPrompt />
          </div>
        </main>
      </div>
    </div>
  );
}
