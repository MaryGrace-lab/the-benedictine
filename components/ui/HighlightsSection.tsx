// components/ui/HighlightsSection.tsx — Architectural 4-pillar academy highlights
import { GraduationCap, Building2, Star, Trophy } from "lucide-react";
import type {
  HomeHighlight,
  HighlightIconKey,
} from "@/app/(public)/_data/homepage";

interface HighlightsSectionProps {
  highlights: HomeHighlight[];
}

const HIGHLIGHT_ICONS: Record<
  HighlightIconKey,
  React.ComponentType<{ className?: string }>
> = {
  graduationCap: GraduationCap,
  building: Building2,
  star: Star,
  trophy: Trophy,
};

export default function HighlightsSection({
  highlights,
}: HighlightsSectionProps) {
  return (
    <section className="bg-background py-16 md:py-24">
      <div className="content-container">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-primary">
            The Benedictine Difference
          </p>
          <h2 className="font-display mb-3 text-3xl font-bold text-foreground md:text-5xl">
            Why Families Choose Our Academy
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            A disciplined, joyful learning environment grounded in Catholic
            values, modern instruction, and individual student care.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((h, idx) => {
            const Icon = HIGHLIGHT_ICONS[h.icon] ?? Star;
            return (
              <div
                key={h.title}
                className="group relative flex flex-col rounded-2xl border border-border bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand-gold/60 hover:shadow-premium"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div
                    className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-brand-gold group-hover:text-brand-gold-foreground"
                    aria-hidden="true"
                  >
                    <Icon className="size-6" />
                  </div>
                  <span className="font-display text-2xl font-bold text-muted-foreground/30 tabular-nums">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="font-display mb-2 text-2xl font-bold text-foreground">
                  {h.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {h.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
