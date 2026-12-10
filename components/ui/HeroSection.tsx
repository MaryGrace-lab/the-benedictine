// components/ui/HeroSection.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import heroCampusImg from "@/public/1.jpg";
import { ArrowRight, BookOpen, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HomeStat } from "@/app/(public)/_data/homepage";
import CountUp from "./CountUp";
import { ICON_MAP } from "@/lib/constants";
import { SCHOOL_INFO } from "@/lib/school-info";

interface HeroSectionProps {
  stats: HomeStat[];
  shouldReduceMotion: boolean;
}

export default function HeroSection({
  stats,
  shouldReduceMotion,
}: HeroSectionProps) {
  return (
    <section className="relative flex flex-col justify-between overflow-hidden bg-hero text-hero-foreground">
      {/* Campus Backdrop */}
      <Image
        src={heroCampusImg}
        alt=""
        fill
        placeholder="blur"
        className="object-cover object-center"
        priority
        loading="eager"
        sizes="100vw"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-hero/92 via-hero/80 to-hero/65"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-hero via-transparent to-hero/30"
        aria-hidden="true"
      />

      {/* Main Editorial Hero Content */}
      <div className="content-container relative z-10 py-14 sm:py-20 lg:py-24">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-10 lg:flex-row lg:gap-14">
          <div className="flex-1 text-left">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-gold/35 bg-white/10 px-4 py-1.5 text-xs font-semibold text-hero-foreground backdrop-blur-md sm:text-sm">
              <BookOpen
                className="size-4 shrink-0 text-brand-gold"
                aria-hidden="true"
              />
              <span>
                Admissions Open · {SCHOOL_INFO.admissionsCycle} Academic Session
              </span>
            </div>

            <h1 className="font-display mb-6 text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
              Nurturing Minds,
              <br />
              <span className="text-brand-gold">Building Character</span>
            </h1>

            <p className="mb-8 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              At {SCHOOL_INFO.name}, we provide a holistic Catholic education
              that cultivates intellectual excellence, technical fluency, and
              moral leadership in Benin City since 2017.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-full bg-brand-gold px-7 font-bold text-brand-gold-foreground shadow-lg hover:bg-brand-gold/90"
              >
                <Link href="/admission/apply">
                  Apply for Admission
                  <ArrowRight className="ml-1.5 size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="inverse"
                size="lg"
                className="h-12 rounded-full px-6 font-semibold"
              >
                <Link href="/student-portal/login">
                  <GraduationCap className="mr-1.5 size-4" aria-hidden="true" />
                  Student Portal
                </Link>
              </Button>
            </div>
          </div>

          {/* Framed Institutional Crest on Desktop */}
          <div className="hidden shrink-0 lg:block">
            <div className="relative flex size-64 items-center justify-center rounded-full border border-brand-gold/25 bg-white/5 p-6 backdrop-blur-xs shadow-premium xl:size-72">
              <div
                className="pointer-events-none absolute inset-3 rounded-full border border-white/10"
                aria-hidden="true"
              />
              <div className="relative size-full">
                <Image
                  src="/logo.png"
                  alt={`${SCHOOL_INFO.name} official crest`}
                  fill
                  className="object-contain drop-shadow-2xl"
                  sizes="256px"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Architectural Stats Plinth — flows cleanly without fragile negative padding */}
      <div className="relative z-20 w-full">
        <div className="content-container">
          <div className="overflow-hidden rounded-t-2xl border border-b-0 border-white/15 bg-hero/95 shadow-2xl backdrop-blur-md">
            <div className="grid grid-cols-2 divide-x divide-white/10 md:grid-cols-4">
              {stats.map((s) => {
                const IconComponent = ICON_MAP[s.key];
                const numericMatch = s.value.match(/(\d+)/);
                const numericEnd = numericMatch
                  ? parseInt(numericMatch[0], 10)
                  : 0;
                const suffix = s.value.replace(/\d+/, "");

                return (
                  <div
                    key={s.label}
                    className="flex items-center justify-center gap-3.5 border-b border-white/10 px-4 py-5 transition-colors hover:bg-white/5 md:border-b-0 md:px-6 md:py-7"
                  >
                    <div
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold md:size-12"
                      aria-hidden="true"
                    >
                      {IconComponent && (
                        <IconComponent className="size-5 md:size-6" />
                      )}
                    </div>
                    <div className="min-w-0 text-left">
                      <div className="text-xl font-bold leading-none tracking-tight tabular-nums text-white md:text-3xl">
                        {shouldReduceMotion ? (
                          s.value
                        ) : (
                          <CountUp
                            end={numericEnd}
                            suffix={suffix}
                            duration={1600}
                          />
                        )}
                      </div>
                      <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-widest text-white/70 md:text-xs">
                        {s.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
