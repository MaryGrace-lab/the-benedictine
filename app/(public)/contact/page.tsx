import React from 'react';
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import ContactPageClient from './ContactPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact Us',
  description:
    'Get in touch with The Benedictine Academy in Benin City, Edo State. Send us a message, call +234 705 944 3788, or visit our campus off Siluko Road.',
  path: '/contact',
});

export default function ContactPage() {
  return <ContactPageClient />;
}