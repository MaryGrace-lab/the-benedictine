// app/(public)/gallery/page.tsx
import type { Metadata } from 'next';
import GalleryPageClient from './GalleryPageClient';

export const metadata: Metadata = {
  title: 'Campus Gallery',
  description:
    'View photos of our campus, events, and vibrant student life at The Benedictine Academy.',
};

export default function GalleryPage() {
  return <GalleryPageClient />;
}