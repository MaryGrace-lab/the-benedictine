// Server Component — Zero client JS required
import Link from "next/link";
import { BookOpen, GraduationCap, Clock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ELearningPageClient() {
  return (
    <div className="relative flex min-h-[75vh] items-center justify-center overflow-hidden bg-background px-4 py-16">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 -right-40 size-80 rounded-full bg-brand-gold/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 size-80 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-2xl text-center">
        <div className="mb-8 flex justify-center gap-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <BookOpen className="size-7 text-primary" aria-hidden="true" />
          </div>
          <div className="rounded-2xl border border-brand-gold/30 bg-card p-4 shadow-card">
            <GraduationCap className="size-7 text-foreground" aria-hidden="true" />
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <Clock className="size-7 text-primary" aria-hidden="true" />
          </div>
        </div>

        <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-primary">
          Digital Learning Initiative
        </p>
        <h1 className="font-display mb-5 text-4xl font-bold text-foreground sm:text-5xl md:text-6xl">
          E-Learning Portal
        </h1>

        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-brand-gold/40 bg-brand-gold/15 px-5 py-1.5">
          <span className="size-2 rounded-full bg-brand-gold" aria-hidden="true" />
          <span className="text-sm font-semibold tracking-wide text-foreground">
            Coming Soon
          </span>
        </div>

        <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          We are crafting an interactive digital learning experience for
          Benedictine Academy students — complete with structured lessons,
          guided assignments, and revision resources.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="rounded-full px-6 font-semibold">
            <Link href="/student-portal/login">
              Open Student Portal
              <ArrowRight className="ml-1.5 size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full px-6 font-semibold">
            <Link href="/academics">Explore Academics</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
