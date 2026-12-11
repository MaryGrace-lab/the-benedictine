// lib/seo.ts
// Shared SEO metadata builder for public pages

import type { Metadata } from "next";
import { SCHOOL_INFO } from "@/lib/school-info";

interface PageMetadataOptions {
  /** Short subpage title (omitting `| The Benedictine Academy`, unless `absoluteTitle` is true) */
  title: string;
  description: string;
  /** Canonical path starting with `/` (e.g. `/about`, `/admission`, `/`) */
  path: string;
  /** Use title verbatim without appending the template suffix */
  absoluteTitle?: boolean;
  /** Mark utility or coming-soon pages as noindex while still allowing link discovery */
  noIndex?: boolean;
}

export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${SCHOOL_INFO.name} — ${SCHOOL_INFO.tagline}, ${SCHOOL_INFO.address.city}`,
} as const;

export function buildPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  noIndex = false,
}: PageMetadataOptions): Metadata {
  const socialTitle = absoluteTitle
    ? title
    : `${title} | ${SCHOOL_INFO.name}`;
  const canonicalPath = path === "/" ? "/" : path;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: socialTitle,
      description,
      url: canonicalPath,
      siteName: SCHOOL_INFO.name,
      locale: "en_NG",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: ["/twitter-image"],
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
  };
}
