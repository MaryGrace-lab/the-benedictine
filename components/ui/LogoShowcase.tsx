// components/ui/LogoShowcase.tsx — Mobile & Tablet institutional crest highlight
import Image from "next/image";
import { SCHOOL_INFO } from "@/lib/school-info";

export default function LogoShowcase() {
  return (
    <section className="border-b border-border/60 bg-background py-12 lg:hidden">
      <div className="content-container flex flex-col items-center text-center">
        <div className="relative flex size-36 items-center justify-center rounded-full border border-brand-gold/30 bg-card p-4 shadow-card sm:size-44">
          <div className="relative size-full">
            <Image
              src="/logo.png"
              alt={`${SCHOOL_INFO.name} crest`}
              fill
              loading="lazy"
              className="object-contain"
              sizes="(max-width: 640px) 144px, 176px"
            />
          </div>
        </div>
        <h2 className="font-display mt-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {SCHOOL_INFO.subMotto}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {SCHOOL_INFO.tagline} · Building a legacy of holistic education since
          2017
        </p>
      </div>
    </section>
  );
}
