import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { FaqStructuredData } from '@/components/StructuredData';
import { faqs } from './_data/faqs';
import FAQPageClient from './FAQPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Frequently Asked Questions',
  description:
    'Find answers to common questions about admissions, fees, curriculum, online result checking, and student life at The Benedictine Academy, Benin City.',
  path: '/FAQ',
});

export default function FAQPage() {
  const faqItems = faqs
    .filter((f): f is { q: string; a: string } => typeof f.a === 'string')
    .map((f) => ({ question: f.q, answer: f.a }));

  return (
    <>
      <FaqStructuredData items={faqItems} id="general-faq-structured-data" />
      <FAQPageClient />
    </>
  );
}