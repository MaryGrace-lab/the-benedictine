// app/(public)/HomePageClient.tsx
"use client";

import React from 'react';
import { useReducedMotion } from 'framer-motion';

// Import all components
import AnnouncementBar from '@/components/ui/AnnouncementBar';
import HeroSection from '@/components/ui/HeroSection';
import LogoShowcase from '@/components/ui/LogoShowcase';
import AnnouncementsSection from '@/components/ui/AnnouncementsSection';
import HighlightsSection from '@/components/ui/HighlightsSection';
import GallerySection from '@/components/ui/GallerySection';
import TestimonialCarousel from '@/components/ui/TestimonialCarousel';
import CTASection from '@/components/ui/CTASection';
import { galleryImages } from './_data/homepage';
import type {
  HomeStat,
  HomeAnnouncement,
  HomeHighlight,
  HomeTestimonial,
} from './_data/homepage';

interface HomePageClientProps {
  stats: HomeStat[];
  announcements: HomeAnnouncement[];
  highlights: HomeHighlight[];
  testimonials: HomeTestimonial[];
}

export default function HomePageClient({
  stats,
  announcements,
  highlights,
  testimonials,
}: HomePageClientProps) {
  const shouldReduceMotion = useReducedMotion(); // returns boolean | null

  return (
    <div className="flex-1 overflow-x-clip">
        <AnnouncementBar
          text="Admissions are now open for the 2026/2027 academic year."
          linkText="Details"
          linkHref="/admission"
        />

        {/* ✅ Fix: convert null to false */}
        <HeroSection stats={stats} shouldReduceMotion={shouldReduceMotion ?? false} />

        <LogoShowcase />

        <AnnouncementsSection announcements={announcements} />

        <HighlightsSection highlights={highlights} />

        <GallerySection images={galleryImages} />

        {testimonials.length > 0 && (
          <section className="border-t border-border/60 bg-background py-16 md:py-20">
            <div className="content-container">
              <div className="mx-auto mb-10 max-w-xl text-center">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-primary">
                  Community Voices
                </p>
                <h2 className="font-display text-3xl font-bold text-foreground md:text-5xl">
                  What People Say
                </h2>
              </div>
              <TestimonialCarousel testimonials={testimonials} />
            </div>
          </section>
        )}

        <CTASection />
    </div>
  );
}