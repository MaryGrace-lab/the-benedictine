import React from 'react';
import Image from 'next/image';
import classroomHeroImg from '@/public/classroom.jpg';
import { AnimatedHero, ScrollToProgramsButton } from './AcademicsAnimations';

interface HeroSectionProps {
  scrollToRef: React.RefObject<HTMLDivElement | null>;
}

export default function HeroSection({ scrollToRef }: HeroSectionProps) {
  return (
    <section className="relative h-[80vh] flex items-center overflow-hidden bg-hero">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src={classroomHeroImg}
          alt=""
          fill
          placeholder="blur"
          sizes="100vw"
          className="object-cover opacity-30 scale-105"
          priority
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-hero via-hero/80 to-transparent"
          aria-hidden="true"
        />
      </div>

      <div className="content-container relative z-10">
        <AnimatedHero />

          <ScrollToProgramsButton programsRef={scrollToRef} />

      </div>

      {/* Gradient fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-card to-transparent"
        aria-hidden="true"
      />
    </section>
  );
}