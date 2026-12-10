"use client";

import Image from "next/image";
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import type { GalleryImageItem } from "./GalleryLightbox";

export default function GalleryLightboxViewer({
  open,
  onClose,
  images,
  index,
}: {
  open: boolean;
  onClose: () => void;
  images: GalleryImageItem[];
  index: number;
}) {
  return (
    <Lightbox
      open={open}
      close={onClose}
      slides={images.map((img) => ({
        src: img.src,
        alt: img.alt,
        title: img.title,
        description: img.description,
      }))}
      index={index}
      carousel={{ finite: false, preload: 2 }}
      controller={{ closeOnBackdropClick: true }}
      render={{
        slide: ({ slide }) => {
          const currentSlide = slide as GalleryImageItem;
          return (
            <div className="relative flex size-full items-center justify-center">
              <Image
                src={currentSlide.src}
                alt={currentSlide.alt || "Gallery image"}
                fill
                className="object-contain"
                sizes="100vw"
              />
              {(currentSlide.title || currentSlide.description) && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 text-white">
                  {currentSlide.title && (
                    <h3 className="font-display text-xl font-bold">
                      {currentSlide.title}
                    </h3>
                  )}
                  {currentSlide.description && (
                    <p className="mt-0.5 text-sm text-white/85">
                      {currentSlide.description}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        },
      }}
    />
  );
}
