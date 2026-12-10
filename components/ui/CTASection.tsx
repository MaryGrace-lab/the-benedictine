// components/ui/CTASection.tsx — Server Component
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SCHOOL_INFO } from "@/lib/school-info";

export default function CTASection() {
  return (
    <section className="bg-background py-16 md:py-24">
      <div className="content-container">
        <div className="relative overflow-hidden rounded-3xl border border-brand-gold/25 bg-hero px-6 py-12 text-center shadow-premium sm:px-12 md:py-16">
          <div
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-brand-gold/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-primary/25 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-brand-gold">
              {SCHOOL_INFO.admissionsCycle} Admissions Open
            </p>
            <h2 className="font-display mb-4 text-3xl font-bold text-white sm:text-4xl md:text-5xl">
              Ready to Join Our Academy Community?
            </h2>
            <p className="mx-auto mb-8 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
              Begin your child&apos;s journey in an institution dedicated to
              academic mastery, moral integrity, and joyful discovery.
            </p>
            <div className="flex flex-wrap justify-center gap-3.5">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-full bg-brand-gold px-7 font-bold text-brand-gold-foreground shadow-lg hover:bg-brand-gold/90"
              >
                <Link href="/admission/apply">
                  Start Online Application
                  <ArrowRight className="ml-1.5 size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="inverse"
                size="lg"
                className="h-12 rounded-full px-7 font-semibold"
              >
                <Link href="/contact">Schedule a Campus Visit</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
