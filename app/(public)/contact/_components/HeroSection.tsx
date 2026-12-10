import React from 'react';

interface HeroSectionProps {
  children: React.ReactNode;
}

export default function HeroSection({ children }: HeroSectionProps) {
  return (
    <section className="relative py-16 md:py-24 bg-hero overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-brand-gold/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
      <div className="content-container relative z-10">
        {children}
      </div>
    </section>
  );
}