// components/PublicLayout/PageHero.tsx — Server Component
// Unified editorial subpage hero with Benedictine gold accents,
// responsive fluid typography, and optional campus photography backdrop.

import * as React from "react";
import Image from "next/image";

interface PageHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  imageSrc?: string;
  imageAlt?: string;
  align?: "left" | "center";
  children?: React.ReactNode;
}

export function PageHero({
  eyebrow,
  title,
  description,
  imageSrc,
  imageAlt = "",
  align = "left",
  children,
}: PageHeroProps) {
  const isCentered = align === "center";

  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-hero py-16 text-hero-foreground sm:py-20 md:py-24">
      {imageSrc ? (
        <>
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-30"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-hero/85 via-hero/75 to-hero"
            aria-hidden="true"
          />
        </>
      ) : (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -right-24 -top-24 size-96 rounded-full bg-brand-gold/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 size-80 rounded-full bg-primary/20 blur-3xl" />
        </div>
      )}

      <div className="content-container relative z-10">
        <div
          className={
            isCentered ? "mx-auto max-w-3xl text-center" : "max-w-3xl text-left"
          }
        >
          {eyebrow && (
            <div
              className={`mb-4 inline-flex items-center gap-2 ${isCentered ? "justify-center" : ""}`}
            >
              <span
                className="h-px w-6 bg-brand-gold"
                aria-hidden="true"
              />
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-brand-gold">
                {eyebrow}
              </span>
              {isCentered && (
                <span
                  className="h-px w-6 bg-brand-gold"
                  aria-hidden="true"
                />
              )}
            </div>
          )}

          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-hero-foreground sm:text-5xl md:text-6xl">
            {title}
          </h1>

          {description && (
            <p
              className={`mt-5 text-base leading-relaxed text-hero-foreground/80 sm:text-lg ${
                isCentered ? "mx-auto max-w-2xl" : "max-w-2xl"
              }`}
            >
              {description}
            </p>
          )}

          {children && <div className="mt-7">{children}</div>}
        </div>
      </div>
    </section>
  );
}
