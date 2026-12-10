import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CTASection({ currentYear }: { currentYear: number }) {
  const nextYear = currentYear + 1;

  return (
    <section className="border-t border-border bg-muted/50 px-4 py-16 md:py-20">
      <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-card p-8 text-center shadow-card sm:p-12">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-primary">
          {currentYear}/{String(nextYear).slice(-2)} Academic Session
        </p>
        <h3 className="font-display mb-4 text-3xl font-bold text-foreground sm:text-4xl">
          Ready to Join Our Academy?
        </h3>
        <p className="mx-auto mb-8 max-w-xl text-sm text-muted-foreground sm:text-base">
          Admissions for the {currentYear}/{String(nextYear).slice(-2)} academic
          session are now open across Nursery, Primary, and Secondary schools.
        </p>
        <Button asChild size="lg" className="h-12 rounded-full px-8 font-bold">
          <Link href="/admission/apply">
            Start Your Application
            <ArrowRight className="ml-1.5 size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
