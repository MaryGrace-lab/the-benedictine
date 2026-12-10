"use client";

import { useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { Expand } from "lucide-react";

const GalleryLightboxViewer = dynamic(() => import("./GalleryLightboxViewer"), {
  ssr: false,
});

export interface GalleryImageItem {
  src: string;
  alt: string;
  title?: string;
  description?: string;
  category?: string;
}

interface GalleryLightboxProps {
  images: GalleryImageItem[];
  columns?: 2 | 3 | 4;
  aspectRatio?: "square" | "video" | "portrait" | "landscape";
}

export default function GalleryLightbox({
  images,
  columns = 3,
  aspectRatio = "landscape",
}: GalleryLightboxProps) {
  const [open, setOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const aspectRatioClass = {
    square: "aspect-square",
    video: "aspect-video",
    portrait: "aspect-[3/4]",
    landscape: "aspect-[4/3]",
  }[aspectRatio];

  const columnsClass = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  }[columns];

  if (images.length === 0) return null;

  return (
    <>
      <div className={`grid ${columnsClass} gap-4 md:gap-6`}>
        {images.map((image, index) => (
          <button
            key={`${image.src}-${index}`}
            type="button"
            onClick={() => {
              setCurrentIndex(index);
              setOpen(true);
            }}
            aria-label={`View ${image.title || image.alt} in full screen`}
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-premium focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <div
              className={`relative ${aspectRatioClass} w-full overflow-hidden bg-muted`}
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent opacity-80 transition-opacity duration-300 sm:opacity-60 sm:group-hover:opacity-90" />

              <span className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs transition-transform duration-200 group-hover:scale-105">
                <Expand className="size-3.5" aria-hidden="true" />
              </span>

              {(image.title || image.category) && (
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  {image.category && (
                    <span className="mb-1 inline-block rounded-full bg-brand-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-gold-foreground">
                      {image.category}
                    </span>
                  )}
                  {image.title && (
                    <p className="font-display text-lg font-bold leading-snug">
                      {image.title}
                    </p>
                  )}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      {open && (
        <GalleryLightboxViewer
          open={open}
          onClose={() => setOpen(false)}
          images={images}
          index={currentIndex}
        />
      )}
    </>
  );
}
