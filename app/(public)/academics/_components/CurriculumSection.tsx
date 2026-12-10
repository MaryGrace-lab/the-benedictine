import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, GraduationCap } from 'lucide-react';
import {
  AnimatedCurriculumText,
  AnimatedCurriculumImageCard,
} from './AcademicsAnimations';
import SubjectList from './SubjectList';
import { CurriculumSection as CurriculumSectionType } from '../_types/academics';

// Icon mapping (only used by this server component to select which icon to show)
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  bookOpen: BookOpen,
  graduationCap: GraduationCap,
};

interface CurriculumSectionProps {
  section: CurriculumSectionType;
  index: number;
}

export default function CurriculumSection({
  section,
  index,
}: CurriculumSectionProps) {
  const isReversed = index % 2 !== 0;
  const IconComponent = ICON_MAP[section.iconKey];

  return (
    <section
      className={`py-32 relative overflow-hidden ${
        isReversed ? 'bg-muted' : 'bg-background'
      }`}
    >
      <div className="content-container">
        <div
          className={`flex flex-col lg:flex-row gap-20 items-center ${
            isReversed ? 'lg:flex-row-reverse' : ''
          }`}
        >
          {/* Image Side (animated) */}
          <AnimatedCurriculumImageCard
            image={section.image}
            title={section.title}
            index={index}
          />

          {/* Text Side (animated wrapper + static content) */}
          <AnimatedCurriculumText>
            {/* Subtitle Pill */}
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-muted border border-border mb-8">
              <span className="text-primary" aria-hidden="true">
                {IconComponent && <IconComponent className="w-5 h-5" />}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                {section.subtitle}
              </span>
            </div>

            <h2 className="text-4xl md:text-5xl font-serif font-medium text-foreground mb-6">
              {section.title}
            </h2>

            <p className="text-lg text-muted-foreground mb-10 leading-relaxed font-light">
              {section.description}
            </p>

            <SubjectList subjects={section.subjects} />

            <Link
              href="/contact"
              className="group inline-flex items-center gap-3 px-8 py-4 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-all shadow-lg active:scale-95"
            >
              Request Prospectus
              <ArrowRight
                className="w-4 h-4 group-hover:translate-x-1 transition-transform"
                aria-hidden="true"
              />
            </Link>
          </AnimatedCurriculumText>
        </div>
      </div>
    </section>
  );
}