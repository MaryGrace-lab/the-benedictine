// components/ui/GallerySection.tsx
"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight } from "lucide-react";
import type { GalleryImage } from "@/app/(public)/_data/homepage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const GalleryLightbox = dynamic(
  () => import("@/components/ui/GalleryLightbox"),
  {
    loading: () => (
      <div
        aria-busy="true"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-6"
      >
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="aspect-[4/3] w-full rounded-2xl" />
        ))}
      </div>
    ),
  }
);

interface GallerySectionProps {
  images: GalleryImage[];
}

export default function GallerySection({ images }: GallerySectionProps) {
  if (images.length === 0) return null;

  const displayedImages = images.slice(0, 3);
  const hasMoreImages = images.length > 3;

  return (
    <section className="border-t border-border/60 bg-muted/40 py-16 md:py-24">
      <div className="content-container">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">
              Campus Life
            </p>
            <h2 className="font-display text-3xl font-bold text-foreground md:text-5xl">
              Moments Around Our Academy
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              A glimpse into classrooms, practical labs, excursions, and vibrant
              student life at The Benedictine Academy.
            </p>
          </div>
          {hasMoreImages && (
            <Button
              asChild
              variant="outline"
              className="group rounded-full border-primary/40 px-5 text-primary hover:bg-primary hover:text-primary-foreground"
            >
              <Link href="/gallery" prefetch={true}>
                Explore Full Gallery
                <ArrowRight
                  className="ml-1.5 size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          )}
        </div>

        <GalleryLightbox
          images={displayedImages}
          columns={3}
          aspectRatio="landscape"
        />
      </div>
    </section>
  );
}
