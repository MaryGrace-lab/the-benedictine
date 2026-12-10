// app/(public)/gallery/GalleryPageClient.tsx
"use client";

import React, { useState, useMemo } from "react";
import { galleryImages, categories } from "./_data/galleryImages";
import { PageHero } from "@/components/PublicLayout/PageHero";
import GalleryLightbox from "@/components/ui/GalleryLightbox";

export default function GalleryPageClient() {
  const [filter, setFilter] = useState("All");

  const filteredImages = useMemo(() => {
    const list =
      filter === "All"
        ? galleryImages
        : galleryImages.filter((img) => img.category === filter);
    return list.map((img) => ({
      src: img.src,
      alt: img.title,
      title: img.title,
      category: img.category,
    }));
  }, [filter]);

  return (
    <div className="min-h-screen bg-background">
      <PageHero
        eyebrow="Campus Life"
        title={
          <>
            Our School <span className="text-brand-gold">Gallery</span>
          </>
        }
        description="Explore snapshots of classroom discovery, laboratory practicals, student excursions, and community celebrations."
      />

      <section className="py-14 md:py-20">
        <div className="content-container">
          <div
            className="mb-10 flex flex-wrap items-center gap-2.5"
            role="tablist"
            aria-label="Gallery category filters"
          >
            {categories.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(cat)}
                  className={`min-h-10 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "border border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <GalleryLightbox
            images={filteredImages}
            columns={3}
            aspectRatio="landscape"
          />
        </div>
      </section>
    </div>
  );
}
