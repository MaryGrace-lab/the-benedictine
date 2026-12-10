// components/ui/AnnouncementsSection.tsx — Adaptive editorial announcements section
import Link from "next/link";
import { CalendarDays, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { HomeAnnouncement } from "@/app/(public)/_data/homepage";

interface AnnouncementsSectionProps {
  announcements: HomeAnnouncement[];
}

export default function AnnouncementsSection({
  announcements,
}: AnnouncementsSectionProps) {
  if (announcements.length === 0) return null;

  const gridClass =
    announcements.length === 1
      ? "grid-cols-1 max-w-3xl"
      : announcements.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <section className="border-b border-border/60 bg-muted/40 py-16 md:py-20">
      <div className="content-container">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">
              School Bulletin
            </p>
            <h2 className="font-display text-3xl font-bold text-foreground md:text-5xl">
              Latest Announcements
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              Important notices and key academic dates from The Benedictine
              Academy.
            </p>
          </div>
          <Link
            href="/news"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            All News &amp; Events
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className={`grid gap-5 ${gridClass}`}>
          {announcements.map((a) => (
            <article
              key={a.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-gold/60 hover:shadow-premium"
            >
              <div
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-brand-gold to-primary/60 opacity-80"
                aria-hidden="true"
              />
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    variant={
                      a.category === "academic"
                        ? "default"
                        : a.category === "event"
                          ? "secondary"
                          : "outline"
                    }
                    className="capitalize"
                  >
                    {a.category}
                  </Badge>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    {a.date}
                  </span>
                </div>
                <h3 className="font-display mb-2 text-2xl font-bold leading-snug text-foreground">
                  {a.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {a.content}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-border/60">
                <Link
                  href="/admission"
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary hover:underline"
                >
                  Learn More
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
