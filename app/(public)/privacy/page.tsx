import React from 'react';
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import PrivacyPageClient from './PrivacyPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy Policy',
  description:
    'Learn how The Benedictine Academy collects, uses, and protects student, parent, and applicant personal information across our website and portals.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return <PrivacyPageClient />;
}