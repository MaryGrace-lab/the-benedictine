import React from 'react';
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import NewsPageClient from './NewsPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'News & Events',
  description:
    'Stay updated with the latest announcements, academic achievements, school calendar updates, and upcoming events at The Benedictine Academy, Benin City.',
  path: '/news',
});

export default function NewsPage() {
  return <NewsPageClient />;
}