// ──────────────────────────────────────────────
// Home Page — Server Component
// ──────────────────────────────────────────────

import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import HomePageClient from "./HomePageClient";
import {
  homeStats,
  homeAnnouncements,
  homeHighlights,
  homeTestimonials,
} from "./_data/homepage";

export const metadata: Metadata = buildPageMetadata({
  title: "The Benedictine Academy — Catholic Education Centre",
  absoluteTitle: true,
  description:
    "The Benedictine Academy is a Catholic education centre in Benin City, Edo State. We offer Pre-Nursery, Nursery, Primary, and Secondary programs with online result checking.",
  path: "/",
});

export default function HomePage() {
  return (
    <HomePageClient
      stats={homeStats}
      announcements={homeAnnouncements}
      highlights={homeHighlights}
      testimonials={homeTestimonials}
    />
  );
}