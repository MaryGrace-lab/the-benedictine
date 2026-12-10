"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calendar, ArrowRight } from "lucide-react";
import { newsItems, type NewsItem } from "./_data/newsItems";
import { PageHero } from "@/components/PublicLayout/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function NewsPageClient() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeStory, setActiveStory] = useState<NewsItem | null>(null);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(newsItems.map((n) => n.category)))],
    []
  );

  const filtered = useMemo(
    () =>
      selectedCategory === "All"
        ? newsItems
        : newsItems.filter((n) => n.category === selectedCategory),
    [selectedCategory]
  );

  return (
    <div className="min-h-screen bg-background">
      <PageHero
        eyebrow="Academic Calendar & Bulletin"
        title={
          <>
            News &amp; <span className="text-brand-gold">Events</span>
          </>
        }
        description="Stay updated with term schedules, examination dates, campus milestones, and upcoming school activities."
      />

      <section className="py-14 md:py-20">
        <div className="content-container">
          {/* Category Filter Pills */}
          <div
            className="mb-10 flex flex-wrap items-center gap-2.5"
            role="tablist"
            aria-label="Filter news by category"
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-10 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "border border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* News Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-gold/60 hover:shadow-premium"
              >
                <div className="relative h-52 overflow-hidden bg-muted">
                  <div className="absolute left-3.5 top-3.5 z-10">
                    <span className="rounded-full border border-border/50 bg-card/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-card-foreground backdrop-blur-xs">
                      {item.category}
                    </span>
                  </div>
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="mb-3 flex items-center gap-2 text-muted-foreground">
                    <Calendar
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium">{item.date}</span>
                  </div>
                  <h2 className="font-display mb-2.5 text-2xl font-bold leading-snug text-foreground">
                    {item.title}
                  </h2>
                  <p className="mb-5 flex-1 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                    {item.excerpt}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveStory(item)}
                    className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
                  >
                    Read Full Notice
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Story Dialog */}
      <Dialog
        open={Boolean(activeStory)}
        onOpenChange={(open) => !open && setActiveStory(null)}
      >
        <DialogContent className="max-w-2xl overflow-hidden p-0">
          {activeStory && (
            <>
              <div className="relative h-56 w-full bg-muted sm:h-64">
                <Image
                  src={activeStory.image}
                  alt={activeStory.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 672px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <Badge className="absolute bottom-4 left-5 bg-brand-gold text-brand-gold-foreground">
                  {activeStory.category}
                </Badge>
              </div>
              <div className="p-6">
                <DialogHeader className="text-left">
                  <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Calendar className="size-3.5 text-primary" aria-hidden="true" />
                    <span>{activeStory.date}</span>
                  </div>
                  <DialogTitle className="font-display text-2xl font-bold sm:text-3xl">
                    {activeStory.title}
                  </DialogTitle>
                  <DialogDescription className="pt-3 text-base leading-relaxed text-foreground/85">
                    {activeStory.excerpt}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="mt-6 flex-row justify-between gap-2 sm:justify-between">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/contact">Contact School Office</Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setActiveStory(null)}
                  >
                    Close
                  </Button>
                </DialogFooter>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
