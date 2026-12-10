// components/ui/TestimonialCarousel.tsx
"use client";

import { useState, useEffect } from "react";
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { HomeTestimonial } from "@/app/(public)/_data/homepage";

interface TestimonialCarouselProps {
  testimonials: HomeTestimonial[];
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Mr\.?|Mrs\.?|Miss|Ms\.?|Dr\.?|Rev\.?|Fr\.?)\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
      className="relative mx-auto max-w-2xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <figure className="relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-7 shadow-card sm:px-9 sm:py-9">
        {/* Subtle burnished-gold editorial accent */}
        <div
          className="mx-auto mb-5 h-0.5 w-12 rounded-full bg-brand-gold"
          aria-hidden="true"
        />

        <Quote
          className="pointer-events-none absolute right-6 top-6 size-9 text-brand-gold/15"
          aria-hidden="true"
        />

        {/* Compact 5-star row */}
        <div
          className="mb-4 flex items-center justify-center gap-1"
          aria-label="5 out of 5 stars"
        >
          {Array.from({ length: 5 }).map((_, s) => (
            <Star
              key={s}
              className="size-3.5 fill-brand-gold text-brand-gold"
              aria-hidden="true"
            />
          ))}
        </div>

        {/* Balanced, comfortably scaled quote copy */}
        <blockquote className="mx-auto max-w-xl text-center text-base leading-relaxed text-foreground/90 sm:text-lg">
          &ldquo;{active.content}&rdquo;
        </blockquote>

        {/* Refined Author Lockup */}
        <figcaption className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-border/70 pt-5">
          <Avatar className="size-10 border border-border">
            <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
              {getInitials(active.name)}
            </AvatarFallback>
          </Avatar>
          <div className="text-left">
            <p className="text-sm font-semibold leading-tight text-foreground">
              {active.name}
            </p>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">
              {active.role} · The Benedictine Academy
            </p>
          </div>
        </figcaption>

        {hasMultiple && (
          <div className="mt-5 flex items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 rounded-full"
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
            <div className="flex items-center gap-1.5 px-2">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === currentIndex
                      ? "w-6 bg-primary"
                      : "w-1.5 bg-border hover:bg-muted-foreground/50"
                  }`}
                  aria-label={`View testimonial ${index + 1}`}
                />
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 rounded-full"
              onClick={() =>
                setCurrentIndex((prev) => (prev + 1) % testimonials.length)
              }
              aria-label="Next testimonial"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </figure>
    </div>
  );
}
