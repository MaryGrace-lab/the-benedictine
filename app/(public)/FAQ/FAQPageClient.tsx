"use client";

import React from "react";
import { faqs } from "./_data/faqs";
import { PageHero } from "@/components/PublicLayout/PageHero";
import CTASection from "./_components/CTASection";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function FAQPageClient() {
  return (
    <div className="min-h-screen bg-background">
      <PageHero
        eyebrow="Helpful Information"
        title={
          <>
            Frequently Asked <span className="text-brand-gold">Questions</span>
          </>
        }
        description="Quick, clear answers about admissions, checking results online, school hours, and campus life."
      />

      <section className="bg-muted/40 py-14 md:py-20">
        <div className="content-container max-w-4xl">
          <Accordion
            type="single"
            collapsible
            defaultValue="faq-0"
            className="space-y-3.5"
          >
            {faqs.map((faq, i) => (
              <AccordionItem
                key={faq.q}
                value={`faq-${i}`}
                className="overflow-hidden rounded-2xl border border-border bg-card px-5 shadow-card transition-colors data-[state=open]:border-brand-gold/60 sm:px-7"
              >
                <AccordionTrigger className="font-display py-5 text-left text-lg font-bold text-foreground hover:no-underline sm:text-xl">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="border-t border-border/60 pt-4 pb-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <div className="mt-12">
            <CTASection />
          </div>
        </div>
      </section>
    </div>
  );
}
