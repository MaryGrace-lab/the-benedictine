// app/(public)/gallery/page.tsx
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import GalleryPageClient from './GalleryPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Campus Gallery',
  description:
    'Explore photos of our campus, classrooms, science & computer labs, excursions, and vibrant student life at The Benedictine Academy, Benin City.',
  path: '/gallery',
});

export default function GalleryPage() {
  return <GalleryPageClient />;
}