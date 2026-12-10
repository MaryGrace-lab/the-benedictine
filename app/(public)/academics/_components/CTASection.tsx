import React from 'react';
import Link from 'next/link';

export default function CTASection({ currentYear }: { currentYear: number }) {
  const nextYear = currentYear + 1;

  return (
    <section className="bg-muted py-20 px-6">
      <div className="max-w-4xl mx-auto text-center border border-border p-12 rounded-3xl bg-white/50 backdrop-blur-sm">
        <h3 className="text-3xl font-serif mb-4">
          Ready to join our community?
        </h3>
        <p className="text-muted-foreground mb-8">
          Admissions for the {currentYear}/{String(nextYear).slice(-2)} academic
          session are now open.
        </p>
        <Link
          href="/admission"
          className="px-10 py-4 border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-all rounded-full font-bold inline-block"
        >
          Start Your Application
        </Link>
      </div>
    </section>
  );
}