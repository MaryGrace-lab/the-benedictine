// components/ui/HighlightsSection.tsx
"use client";

import { motion } from "framer-motion";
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

export default function HighlightsSection({ highlights }: HighlightsSectionProps) {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-3">
            Why Choose The Benedictine Academy?
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Discover what makes our academy a premier institution for holistic education
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {highlights.map((h, i) => {
            const Icon = HIGHLIGHT_ICONS[h.icon] ?? Star;
            return (
              <motion.div
                key={h.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  delay: i * 0.1,
                  type: "spring",
                  stiffness: 300,
                  damping: 20,
                }}
                whileHover={{
                  scale: 1.05,
                  boxShadow:
                    "0 0 30px -8px rgba(234, 179, 8, 0.3), 0 0 60px -12px rgba(234, 179, 8, 0.15)",
                  borderColor: "rgba(234, 179, 8, 0.5)",
                }}
                className="text-center p-6 rounded-xl bg-card shadow-card border-2 border-transparent hover:border-[#eab308]/50 transition-all"
              >
                <div
                  className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-display font-semibold text-foreground mb-2">
                  {h.title}
                </h3>
                <p className="text-sm text-muted-foreground">{h.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
