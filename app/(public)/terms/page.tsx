import React from 'react';
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import TermsPageClient from './TermsPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms of Service',
  description:
    'Read the terms and conditions governing the use of The Benedictine Academy official website, online admissions, and academic result portals.',
  path: '/terms',
});

export default function TermsPage() {
  return <TermsPageClient />;
}