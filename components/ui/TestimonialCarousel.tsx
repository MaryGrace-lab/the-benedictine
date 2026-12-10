// components/ui/TestimonialCarousel.tsx
"use client";

import { useState, useEffect } from "react";
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HomeTestimonial } from "@/app/(public)/_data/homepage";

interface TestimonialCarouselProps {
  testimonials: HomeTestimonial[];
}

export default function TestimonialCarousel({
  testimonials,
}: TestimonialCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const hasMultiple = testimonials.length > 1;

  useEffect(() => {
    if (!hasMultiple || isPaused) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [hasMultiple, isPaused, testimonials.length]);

  if (testimonials.length === 0) return null;

  const active = testimonials[currentIndex];

  return (
    <div
      className="relative mx-auto max-w-3xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-7 backdrop-blur-sm sm:p-10">
        <Quote
          className="pointer-events-none absolute right-6 top-6 size-12 text-brand-gold/15"
          aria-hidden="true"
        />

        <div className="mb-5 flex gap-1" aria-label="5 out of 5 stars">
          {Array.from({ length: 5 }).map((_, s) => (
            <Star
              key={s}
              className="size-4 fill-brand-gold text-brand-gold"
              aria-hidden="true"
            />
          ))}
        </div>

        <blockquote className="font-display text-xl italic leading-relaxed text-white/95 sm:text-2xl md:text-3xl">
          &ldquo;{active.content}&rdquo;
        </blockquote>

        <div className="mt-7 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
          <div>
            <p className="text-base font-semibold text-white">{active.name}</p>
            <p className="text-xs uppercase tracking-widest text-brand-gold">
              {active.role}
            </p>
          </div>

          {hasMultiple && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="inverse"
                size="icon"
                className="size-9 rounded-full"
                onClick={() =>
                  setCurrentIndex(
                    (prev) =>
                      (prev - 1 + testimonials.length) % testimonials.length
                  )
                }
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="inverse"
                size="icon"
                className="size-9 rounded-full"
                onClick={() =>
                  setCurrentIndex((prev) => (prev + 1) % testimonials.length)
                }
                aria-label="Next testimonial"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {hasMultiple && (
        <div className="mt-5 flex justify-center gap-2">
          {testimonials.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setCurrentIndex(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentIndex
                  ? "w-8 bg-brand-gold"
                  : "w-2 bg-white/30 hover:bg-white/55"
              }`}
              aria-label={`View testimonial ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
