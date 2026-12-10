// components/ui/CTASection.tsx
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function CTASection() {
  return (
    <section className="py-16">
      <div className="content-container">
        <div className="relative overflow-hidden rounded-2xl shadow-xl p-8 md:p-12 text-center bg-gradient-to-br from-hero via-brand-gold/30 to-hero animate-gradient border border-white/10">
          <div className="absolute inset-0 bg-black/20" aria-hidden="true" />

          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
              Ready to Join Our Community?
            </h2>
            <p className="text-white/90 max-w-xl mx-auto mb-8 text-base md:text-lg">
              Take the first step towards a transformative educational experience. Applications for
              the new academic year are now open.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button asChild
                  variant="default"
                  size="lg"
                  className="bg-brand-gold hover:bg-brand-gold/90 text-brand-gold-foreground font-bold shadow-lg shadow-brand-gold/30"
                >
                <Link href="/admission">
                  Start Application
                </Link>
              </Button>
              <Button asChild
                  variant="inverse"
                  size="lg"
                 
                >
                <Link href="/contact">
                  Contact Us
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}